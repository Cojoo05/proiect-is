import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_BASE_URL, WS_BASE_URL } from '../config.js';
import SockJS from 'sockjs-client/dist/sockjs.min.js';
import { Client } from '@stomp/stompjs';
import { fetchAllCalendarEvents } from '../api/calendarApi.js';
import {
  authenticateUser,
  fetchActiveUsers,
  fetchUnreadNotifications,
  markNotificationAsRead,
} from '../api/profileApi.js';
import {
  findUpcomingMeetingReminders,
  getAlertedMeetingIds,
  markMeetingReminderAlerted,
  playNotificationChime,
  shouldDeliverAlert,
  triggerDesktopNotification,
} from '../utils/notificationService.js';
import {
  STATUS_LIST,
  enterMeetSession,
  getBannerBackgroundStyle,
  getUserBadges,
  leaveMeetSession,
  readActiveMeetSession,
  readProfileSnapshot,
  rememberSavedAccount,
  removeSavedAccount,
  statusStorageKey,
  syncScheduledMeetPresence,
} from '../utils/profileUtils.js';

const POLL_INTERVAL = 15_000;

/* ── Paleta culori avatar deterministă ── */
const AVATAR_COLORS = ['#5a3d5c','#1d4ed8','#065f46','#991b1b','#92400e','#5b21b6','#0e7490','#9d174d'];
function getUserColor(str) {
  if (!str) return AVATAR_COLORS[0];
  let h = 0;
  for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export default function TopBar({ currentUser, setCurrentUser }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [open,        setOpen]        = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [invitations,          setInvitations]          = useState([]);
  const [recentConversations,  setRecentConversations]  = useState([]);
  const [calendarNotifs,       setCalendarNotifs]       = useState([]);

  const [readMsgIds, setReadMsgIds] = useState(() => {
    try { const s = localStorage.getItem(`read_conv_msgs_${currentUser?.id}`); return s ? JSON.parse(s) : {}; } catch { return {}; }
  });

  const dropdownRef = useRef(null);
  const profileRef  = useRef(null);
  const stompClientRef = useRef(null);

  /* ── Profile state (sincronizat cu ForMeDashboard) ── */
  const uid      = currentUser?.id;
  const username = currentUser?.username || currentUser?.email || 'User';
  const initial  = username[0].toUpperCase();
  const accentColor = getUserColor(username);

  const [profileSnap, setProfileSnap] = useState(() => readProfileSnapshot(uid, currentUser));
  const [showStatus,   setShowStatus]   = useState(false);
  const [showAccounts, setShowAccounts] = useState(false);

  // Meet activ, alerte pre-ședință (10 min) & Switcher conturi (stil Instagram)
  const [activeMeet, setActiveMeet] = useState(() => readActiveMeetSession(uid));
  const [upcomingMeetingAlert, setUpcomingMeetingAlert] = useState(null);
  const [savedAccounts, setSavedAccounts] = useState(() => rememberSavedAccount(currentUser));
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [addAccForm, setAddAccForm] = useState({ username: '', password: '' });
  const [addAccError, setAddAccError] = useState('');
  const [addAccLoading, setAddAccLoading] = useState(false);

  const avatar      = profileSnap.avatar;
  const status      = profileSnap.status || STATUS_LIST[0];
  const bannerColor = profileSnap.bannerColor || accentColor;
  const bannerStyle = profileSnap.bannerStyle || 'gradient';
  const displayName = profileSnap.rawDisplayName || '';
  const statusNote  = profileSnap.statusNote || '';
  const memberSince = profileSnap.memberSince || '14 Oct 2026';
  const badges      = getUserBadges(currentUser);

  // Sync profile when updated from the full profile page
  useEffect(() => {
    const handleProfileSync = () => {
      setProfileSnap(readProfileSnapshot(uid, currentUser));
    };
    window.addEventListener('profile_updated', handleProfileSync);
    return () => window.removeEventListener('profile_updated', handleProfileSync);
  }, [uid, currentUser]);

  // Redă alertă conform preferințelor & statusului Nu deranja
  const notifyUserEvent = useCallback((kind, title, body, routePath) => {
    const snap = readProfileSnapshot(uid, currentUser);
    const statusId = snap?.status?.id || 'online';
    const notifPrefs = snap?.notifPrefs || {};

    if (shouldDeliverAlert({ statusId, notifPrefs, kind: 'sound' })) {
      playNotificationChime(kind);
    }
    if (shouldDeliverAlert({ statusId, notifPrefs, kind: 'browser' })) {
      triggerDesktopNotification({
        title,
        body,
        onClick: routePath ? () => navigate(routePath) : undefined,
      });
    }
  }, [uid, currentUser, navigate]);

  // Verificare globală Meet activ (trecere automată pe „Nu deranja”) + mementouri 10 min înainte
  const checkActiveMeetPresence = useCallback(async () => {
    if (!uid) return;
    let events = [];
    try {
      events = await fetchAllCalendarEvents();
    } catch { /* fallback local only */ }
    try {
      const localRaw = JSON.parse(localStorage.getItem('calendar_local_events') || '[]');
      if (Array.isArray(localRaw)) events = [...events, ...localRaw];
    } catch { /* ignore */ }

    const currentMeet = syncScheduledMeetPresence(uid, currentUser, events);
    setActiveMeet(currentMeet);

    const latestSnap = readProfileSnapshot(uid, currentUser);
    setProfileSnap(latestSnap);

    // Memento cu 10 min înainte de ședințe
    if (shouldDeliverAlert({ statusId: latestSnap.status?.id, notifPrefs: latestSnap.notifPrefs, kind: 'meeting' })) {
      const upcoming = findUpcomingMeetingReminders(
        events,
        uid,
        currentUser?.email,
        new Date(),
        getAlertedMeetingIds(uid),
        10
      );
      if (upcoming.length > 0) {
        const nextMeeting = upcoming[0];
        markMeetingReminderAlerted(uid, nextMeeting.id);
        setUpcomingMeetingAlert(nextMeeting);
        notifyUserEvent(
          'meeting',
          `Ședință în ${nextMeeting.minutesUntil === 0 ? 'câteva clipe' : `${nextMeeting.minutesUntil} min`}`,
          `${nextMeeting.title} (${nextMeeting.startTime})`,
          '/calendar'
        );
      }
    }
  }, [uid, currentUser, notifyUserEvent]);

  const handleLeaveMeet = () => {
    leaveMeetSession(uid, activeMeet?.id);
    setActiveMeet(null);
    setProfileSnap(readProfileSnapshot(uid, currentUser));
  };

  // Comutare instant între conturi conectate (stil Instagram)
  const handleSwitchAccount = async (targetAccount) => {
    if (!targetAccount?.id || String(targetAccount.id) === String(uid)) return;
    try {
      const allUsers = await fetchActiveUsers();
      const fresh = allUsers.find((u) => String(u.id) === String(targetAccount.id)) || null;
      if (!fresh && allUsers.length > 0) {
        setSavedAccounts(removeSavedAccount(targetAccount.id));
        return;
      }
      if (fresh) {
        rememberSavedAccount(fresh);
        localStorage.setItem('currentUser', JSON.stringify(fresh));
        setProfileOpen(false);
        setShowAccounts(false);
        if (setCurrentUser) setCurrentUser(fresh);
        return;
      }
    } catch { /* fallback local snapshot if backend temporary offline */ }

    rememberSavedAccount(targetAccount);
    localStorage.setItem('currentUser', JSON.stringify(targetAccount));
    setProfileOpen(false);
    setShowAccounts(false);
    if (setCurrentUser) setCurrentUser(targetAccount);
  };

  const handleUnlinkSavedAccount = (e, targetId) => {
    e.stopPropagation();
    setSavedAccounts(removeSavedAccount(targetId));
  };

  const handleAddAccountSubmit = async (e) => {
    e.preventDefault();
    if (!addAccForm.username.trim() || !addAccForm.password) {
      setAddAccError('Completează username-ul și parola.');
      return;
    }
    setAddAccLoading(true);
    setAddAccError('');
    try {
      const authRes = await authenticateUser(addAccForm.username.trim(), addAccForm.password);
      if (!authRes.ok) {
        setAddAccError(authRes.error);
        setAddAccLoading(false);
        return;
      }

      const allUsers = await fetchActiveUsers();
      const targetUser = allUsers.find((u) => u.username === addAccForm.username.trim()) || null;

      if (!targetUser) {
        setAddAccError('Contul nu a fost găsit sau este arhivat.');
        setAddAccLoading(false);
        return;
      }

      const updatedList = rememberSavedAccount(targetUser);
      setSavedAccounts(updatedList);
      localStorage.setItem('currentUser', JSON.stringify(targetUser));
      setAddAccountOpen(false);
      setProfileOpen(false);
      setAddAccForm({ username: '', password: '' });
      if (setCurrentUser) setCurrentUser(targetUser);
    } catch {
      setAddAccError('Eroare de conexiune la server.');
    } finally {
      setAddAccLoading(false);
    }
  };

  const pickStatus = (s) => {
    setProfileSnap(prev => ({ ...prev, status: s }));
    setShowStatus(false);
    try { localStorage.setItem(statusStorageKey(uid), JSON.stringify(s)); } catch { /* ignore storage quota */ }
    window.dispatchEvent(new Event('profile_updated'));
  };

  const markConvAsRead = useCallback((convId, lastMsgId) => {
    if (!currentUser?.id || !convId) return;
    setReadMsgIds(prev => {
      const next = { ...prev, [convId]: lastMsgId || true };
      try { localStorage.setItem(`read_conv_msgs_${currentUser.id}`, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [currentUser?.id]);

  const isConvUnread = useCallback((conv) => {
    const last = conv?.lastMessage || conv?.lastMsg;
    if (!last) return false;
    const senderId = last.senderId ?? last.sender?.id;
    if (senderId && Number(senderId) === Number(currentUser?.id)) return false;
    if (readMsgIds[conv.id] && (readMsgIds[conv.id] === last.id || readMsgIds[conv.id] === true)) return false;
    if (conv.unreadCount !== undefined && conv.unreadCount !== null) return Number(conv.unreadCount) > 0;
    if (last.isRead !== undefined) return !last.isRead;
    return true;
  }, [currentUser?.id, readMsgIds]);

  const unreadMsgCount = recentConversations.filter(isConvUnread).length;
  const totalCount     = invitations.length + unreadMsgCount + calendarNotifs.length;

  const fetchCalendarNotifs = useCallback(async () => {
    if (!currentUser?.id) return;
    try { const d = await fetchUnreadNotifications(currentUser.id); setCalendarNotifs(d); } catch { /* ignore */ }
  }, [currentUser?.id]);

  const handleMarkNotifRead = async (notifId) => {
    try { await markNotificationAsRead(notifId); setCalendarNotifs(prev => prev.filter(n => n.id !== notifId)); } catch { /* ignore */ }
  };

  const fetchInvitations = useCallback(async () => {
    if (!currentUser?.id) return;
    try { const res = await fetch(`${API_BASE_URL}/api/projects/invitations/user/${currentUser.id}`); if (res.ok) { const d = await res.json(); setInvitations(Array.isArray(d) ? d : []); } } catch {}
  }, [currentUser?.id]);

  const fetchRecentMessages = useCallback(async () => {
    if (!currentUser?.id) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/chat/conversations?userId=${currentUser.id}`);
      if (res.ok) {
        const data = await res.json();
        const convsWithMessages = (Array.isArray(data) ? data : [])
          .filter(conv => Boolean(conv.lastMessage || conv.lastMsg))
          .sort((a, b) => new Date(b.lastMessage?.sentAt || 0) - new Date(a.lastMessage?.sentAt || 0));
        setRecentConversations(convsWithMessages);
      }
    } catch {}
  }, [currentUser?.id]);

  // ── Listen for custom event when messages are read in MessagesPage ─────────
  useEffect(() => {
    const handleMessagesReadEvent = (e) => {
      if (e.detail?.conversationId) {
        markConvAsRead(e.detail.conversationId, e.detail.lastMessageId);
      }
    };
    window.addEventListener('messages-read', handleMessagesReadEvent);
    return () => window.removeEventListener('messages-read', handleMessagesReadEvent);
  }, [markConvAsRead]);

  // ── Polling ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser?.id) return;
    fetchInvitations();
    fetchRecentMessages();
    fetchCalendarNotifs();
    checkActiveMeetPresence();
    const timer = setInterval(() => {
      fetchInvitations();
      fetchRecentMessages();
      fetchCalendarNotifs();
      checkActiveMeetPresence();
    }, POLL_INTERVAL);

    const onMeetUpdate = () => checkActiveMeetPresence();
    window.addEventListener('meet_presence_updated', onMeetUpdate);
    window.addEventListener('calendar_events_updated', onMeetUpdate);
    return () => {
      clearInterval(timer);
      window.removeEventListener('meet_presence_updated', onMeetUpdate);
      window.removeEventListener('calendar_events_updated', onMeetUpdate);
    };
  }, [fetchInvitations, fetchRecentMessages, fetchCalendarNotifs, checkActiveMeetPresence, currentUser?.id]);

  // ── WebSocket for real-time message events ─────────────────────────────────
  useEffect(() => {
    if (!currentUser?.id) return;
    let client = null;
    try {
      client = new Client({
        webSocketFactory: () => new SockJS(WS_BASE_URL),
        reconnectDelay: 5000,
        onConnect: () => {
          client.subscribe(`/topic/chat/users/${currentUser.id}/notifications`, () => {
            fetchRecentMessages();
            notifyUserEvent('message', 'Mesaj nou în Workspace', 'Ai primit un mesaj direct sau pe canal.', '/messages');
          });
          client.subscribe(`/topic/users/${currentUser.id}/invitations`, () => {
            fetchInvitations();
            notifyUserEvent('message', 'Invitație nouă în echipă', 'Ai primit o invitație la un proiect.', '/projects');
          });
          client.subscribe(`/topic/users/${currentUser.id}/notifications`, () => {
            fetchCalendarNotifs();
            notifyUserEvent('meeting', 'Notificare nouă', 'Verifică clopoțelul din TopBar.', '/calendar');
          });
        },
        onStompError: () => {},
      });
      client.activate();
      stompClientRef.current = client;
    } catch (_) {}
    return () => {
      try { stompClientRef.current?.deactivate(); } catch (_) {}
    };
  }, [currentUser?.id, fetchRecentMessages, fetchInvitations, fetchCalendarNotifs]);

  // ── Close dropdowns on outside click ─────────────────────────────────────
  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
        setShowStatus(false);
        setShowAccounts(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // ── Prevent background scroll when profile popup is open ───────────────────
  useEffect(() => {
    if (profileOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [profileOpen]);

  // ── Logout ────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    setProfileOpen(false);
    localStorage.removeItem('currentUser');
    if (setCurrentUser) setCurrentUser(null);
    navigate('/login');
  };

  // ── Accept / Decline invitation ───────────────────────────────────────────
  const handleAccept = async (invitationId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/projects/invitations/${invitationId}/accept`, { method: 'POST' });
      if (res.ok) {
        setInvitations(prev => prev.filter(i => i.id !== invitationId));
        // Auto-refresh Projects list if user is currently on the Projects page
        window.dispatchEvent(new CustomEvent('project-invitation-accepted', { detail: { invitationId } }));
      }
    } catch (_) {}
  };

  const handleDecline = async (invitationId) => {
    try {
      await fetch(`${API_BASE_URL}/api/projects/invitations/${invitationId}/decline`, { method: 'POST' });
      setInvitations(prev => prev.filter(i => i.id !== invitationId));
    } catch (_) {}
  };

  // ── Navigate to conversation and mark as read ──────────────────────────────
  const handleOpenConversation = (conv) => {
    const last = conv.lastMessage || conv.lastMsg;
    markConvAsRead(conv.id, last?.id);

    // Call backend mark as read
    fetch(`${API_BASE_URL}/api/chat/conversations/${conv.id}/read?userId=${currentUser?.id}`, {
      method: 'POST',
    }).catch(() => {});

    setOpen(false);

    const otherId =
      conv.participants?.find(p => Number(p.id) !== Number(currentUser?.id))?.id
      ?? conv.otherUserId;

    if (conv.id) {
      navigate(`/messages?convId=${conv.id}${otherId ? `&userId=${otherId}` : ''}`);
    } else if (otherId) {
      navigate(`/messages?userId=${otherId}`);
    } else {
      navigate('/messages');
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      const now = new Date();
      const diffMs = now - d;
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'acum';
      if (diffMins < 60) return `${diffMins}m`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h`;
      return d.toLocaleDateString('ro-RO', { day: '2-digit', month: 'short' });
    } catch (_) {
      return '';
    }
  };

  return (
    <>
    {/* Spacer: keeps page content below the fixed bar */}
    <div style={{ height: '60px' }} />
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '60px',
        boxSizing: 'border-box',
        padding: '0 24px',
        backgroundColor: '#e5e7eb',
        borderBottom: '1px solid #cbd5e1',
        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      {/* ── Left Branding Badge & Back to Dashboard ──────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div
          onClick={() => navigate('/dashboard')}
          title="Mergi la Dashboard"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: '#5a3d5c',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontSize: '18px',
              boxShadow: '0 2px 5px rgba(90, 61, 92, 0.25)',
              flexShrink: 0,
            }}
          >
            P
          </div>
          <span
            style={{
              margin: 0,
              fontSize: '1.2rem',
              color: '#0f172a',
              fontWeight: '700',
              lineHeight: '1.2',
              letterSpacing: '-0.01em',
            }}
          >
            Workspace
          </span>
        </div>

        {location.pathname !== '/dashboard' && (
          <button
            onClick={() => navigate('/dashboard')}
            title="Înapoi la Dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = '#f1f5f9';
              e.currentTarget.style.borderColor = '#94a3b8';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = '#ffffff';
              e.currentTarget.style.borderColor = '#cbd5e1';
            }}
          >
            <span style={{ fontSize: '13px' }}>⬅️</span>
            <span>Dashboard</span>
          </button>
        )}
      </div>

      {/* ── Right Actions (Meet pill + Bell + Profile) ───────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      {activeMeet && (
        <div
          title={`În ședință: ${activeMeet.title} (status setat automat pe Nu deranja)`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '5px 11px',
            borderRadius: '99px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: '12px',
            fontWeight: '700',
            maxWidth: '230px',
          }}
        >
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ef4444', flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            În Meet: {activeMeet.title}
          </span>
          <button
            type="button"
            onClick={handleLeaveMeet}
            title="Încheie starea de Meet"
            style={{
              background: 'none',
              border: 'none',
              color: '#dc2626',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
              padding: '0 2px',
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>
      )}
      {/* ── Bell ───────────────────────────────────────────────────────── */}
      <div ref={dropdownRef} style={{ position: 'relative' }}>
        <button
          onClick={() => setOpen(o => !o)}
          title="Notificări"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            border: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            position: 'relative',
            padding: 0,
          }}
        >
          🔔
          {totalCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-3px',
                right: '-3px',
                backgroundColor: '#ef4444',
                color: '#fff',
                borderRadius: '50%',
                width: '18px',
                height: '18px',
                fontSize: '10px',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
              }}
            >
              {totalCount > 9 ? '9+' : totalCount}
            </span>
          )}
        </button>

        {/* ── Dropdown ───────────────────────────────────────────────────── */}
        {open && (
          <div
            style={{
              position: 'absolute',
              top: '46px',
              right: 0,
              width: '350px',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.14)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              fontFamily: 'sans-serif',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: '700', fontSize: '14px', color: '#1e293b' }}>
                Notificări
              </span>
              {totalCount > 0 ? (
                <span
                  style={{
                    backgroundColor: '#f6eff7',
                    color: '#5a3d5c',
                    borderRadius: '99px',
                    padding: '2px 8px',
                    fontSize: '12px',
                    fontWeight: '600',
                  }}
                >
                  {totalCount} {totalCount === 1 ? 'nouă' : 'noi'}
                </span>
              ) : (
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>Toate citite</span>
              )}
            </div>

            {/* Body */}
            <div style={{ maxHeight: '420px', overflowY: 'auto' }}>

                            {/* Notifications */}
              {calendarNotifs.length > 0 && (
                <div>
                  {calendarNotifs.filter(n => n.type === 'announcement').length > 0 && (
                    <div>
                      <div style={sectionLabelStyle}>Anunțuri</div>
                      {calendarNotifs.filter(n => n.type === 'announcement').map(n => (
                        <div key={n.id} style={notifRowStyle}>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '20px', flexShrink: 0 }}>📢</span>
                            <div style={{ flex: 1 }}>
                              <div style={notifTitleStyle}>{n.title}</div>
                              <div style={notifSubStyle}>{n.message}</div>
                              {n.createdAt && (
                                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
                                  🕒 {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              )}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '8px', paddingLeft: '30px' }}>
                            <button
                              onClick={() => {
                                handleMarkNotifRead(n.id);
                                setOpen(false);
                                navigate('/announcements');
                              }}
                              style={acceptBtnStyle}
                            >
                              📢 Vezi anunțul
                            </button>
                            <button
                              onClick={() => handleMarkNotifRead(n.id)}
                              style={declineBtnStyle}
                            >
                              Marchează citit
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {calendarNotifs.filter(n => n.type === 'task_assigned').length > 0 && (
                    <div>
                      <div style={sectionLabelStyle}>Task-uri Atribuite</div>
                      {calendarNotifs.filter(n => n.type === 'task_assigned').map(n => (
                        <div key={n.id} style={notifRowStyle}>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '20px', flexShrink: 0 }}>📋</span>
                            <div style={{ flex: 1 }}>
                              <div style={notifTitleStyle}>{n.title}</div>
                              <div style={notifSubStyle}>{n.message}</div>
                              {n.createdAt && (
                                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
                                  🕒 {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              )}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '8px', paddingLeft: '30px' }}>
                            <button
                              onClick={() => {
                                handleMarkNotifRead(n.id);
                                setOpen(false);
                                navigate('/tasks');
                              }}
                              style={acceptBtnStyle}
                            >
                              📋 Vezi Task-uri
                            </button>
                            <button
                              onClick={() => handleMarkNotifRead(n.id)}
                              style={declineBtnStyle}
                            >
                              Marchează citit
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {calendarNotifs.filter(n => n.type !== 'task_assigned' && n.type !== 'announcement').length > 0 && (
                    <div>
                      <div style={sectionLabelStyle}>Invitații Ședințe Google Meet</div>
                      {calendarNotifs.filter(n => n.type !== 'task_assigned' && n.type !== 'announcement').map(n => (
                        <div key={n.id} style={notifRowStyle}>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '20px', flexShrink: 0 }}>🎥</span>
                            <div style={{ flex: 1 }}>
                              <div style={notifTitleStyle}>{n.title}</div>
                              <div style={notifSubStyle}>{n.message}</div>
                              {n.eventDate && (
                                <div style={{ fontSize: '11px', color: '#2563eb', fontWeight: '700', marginTop: '3px' }}>
                                  📅 {n.eventDate} {n.eventStartTime ? `la ${n.eventStartTime}` : ''}
                                </div>
                              )}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '8px', paddingLeft: '30px' }}>
                            {n.meetLink && (
                              <a
                                href={n.meetLink}
                                target="_blank"
                                rel="noreferrer"
                                style={{ ...acceptBtnStyle, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                onClick={() => {
                                  handleMarkNotifRead(n.id);
                                  enterMeetSession(uid, {
                                    id: `notif-meet-${n.id}`,
                                    title: n.title || 'Ședință Google Meet',
                                    meetLink: n.meetLink,
                                    date: n.eventDate,
                                  });
                                }}
                              >
                                🎥 Intră în Meet
                              </a>
                            )}
                            <button
                              onClick={() => handleMarkNotifRead(n.id)}
                              style={declineBtnStyle}
                            >
                              Marchează citit
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Invitations */}
              {invitations.length > 0 && (
                <div>
                  <div style={sectionLabelStyle}>Invitații la proiect</div>
                  {invitations.map(inv => (
                    <div key={inv.id} style={notifRowStyle}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                        <span style={{ fontSize: '20px', flexShrink: 0 }}>📁</span>
                        <div>
                          <div style={notifTitleStyle}>{inv.project?.name ?? 'Proiect'}</div>
                          <div style={notifSubStyle}>Ai fost invitat să te alături acestui proiect.</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px', paddingLeft: '30px' }}>
                        <button
                          onClick={() => handleAccept(inv.id)}
                          style={acceptBtnStyle}
                          onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#4a3050')}
                          onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#5a3d5c')}
                        >
                          Acceptă
                        </button>
                        <button
                          onClick={() => handleDecline(inv.id)}
                          style={declineBtnStyle}
                          onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#e2e8f0')}
                          onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#f1f5f9')}
                        >
                          Refuză
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Messages list (keeps both unread and read recent messages) */}
              {recentConversations.length > 0 && (
                <div>
                  <div style={sectionLabelStyle}>Mesaje</div>
                  {recentConversations.map(conv => {
                    const last = conv.lastMessage || conv.lastMsg;
                    const otherUser = conv.participants?.find(
                      p => Number(p.id) !== Number(currentUser?.id)
                    );
                    const rawSenderName =
                      last?.senderName ||
                      last?.senderUsername ||
                      last?.sender?.username ||
                      otherUser?.username ||
                      otherUser?.email?.split('@')[0] ||
                      (conv.name ? conv.name : 'Utilizator');

                    const displayName = conv.type === 'GROUP' && conv.name && rawSenderName !== conv.name
                      ? `${rawSenderName} (${conv.name})`
                      : (conv.type === 'GROUP' && conv.name ? conv.name : rawSenderName);

                    const preview = last?.content ?? last?.text ?? '';
                    const unread = isConvUnread(conv);
                    const timeStr = formatTime(last?.sentAt);

                    return (
                      <div
                        key={conv.id}
                        onClick={() => handleOpenConversation(conv)}
                        style={{
                          ...notifRowStyle,
                          cursor: 'pointer',
                          display: 'flex',
                          gap: '10px',
                          alignItems: 'center',
                          backgroundColor: unread ? '#faf5fb' : 'transparent',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = unread ? '#f5eef7' : '#f8fafc')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = unread ? '#faf5fb' : 'transparent')}
                      >
                        <span style={{ fontSize: '20px', flexShrink: 0, opacity: unread ? 1 : 0.6 }}>💬</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span
                              style={{
                                fontSize: '13px',
                                fontWeight: unread ? '700' : '500',
                                color: unread ? '#1e293b' : '#64748b',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {displayName}
                            </span>
                            {timeStr && (
                              <span style={{ fontSize: '11px', color: '#94a3b8', marginLeft: '6px', flexShrink: 0 }}>
                                {timeStr}
                              </span>
                            )}
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: unread ? '#334155' : '#94a3b8',
                              fontWeight: unread ? '600' : '400',
                              marginTop: '2px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {preview || '(mesaj)'}
                          </div>
                        </div>
                        {unread && (
                          <span
                            title="Necitit"
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              backgroundColor: '#5a3d5c',
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Empty state */}
              {invitations.length === 0 && recentConversations.length === 0 && calendarNotifs.length === 0 && (
                <div style={{ padding: '36px 18px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>
                  <div style={{ fontSize: '30px', marginBottom: '10px' }}>🎉</div>
                  Nicio notificare disponibilă.
                </div>
              )}
            </div>
          </div>
        )}
      </div>


      {/* ── Avatar + profile card ──────────────────────── */}
      <div ref={profileRef} style={{ position: 'relative' }}>
        {/* Avatar button */}
        <div
          onClick={() => setProfileOpen(o => !o)}
          title="Profilul meu"
          style={{
            width: '38px', height: '38px', borderRadius: '50%',
            overflow: 'hidden', cursor: 'pointer', flexShrink: 0,
            border: profileOpen ? `2px solid ${bannerColor}` : '2px solid #d8b4e2',
            boxShadow: profileOpen ? `0 0 0 3px ${bannerColor}33` : '0 2px 6px rgba(90,61,92,0.2)',
            position: 'relative', transition: 'all 0.15s',
          }}
        >
          {avatar
            ? <img src={avatar} alt="avatar" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
            : <div style={{ width:'100%', height:'100%', backgroundColor: bannerColor, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'15px', fontWeight:'700', userSelect:'none' }}>{initial}</div>
          }
          {/* Status dot mic pe avatar */}
          <div style={{
            position:'absolute', bottom:'1px', right:'1px',
            width:'11px', height:'11px', borderRadius:'50%',
            backgroundColor: status.dot, border:'2px solid #e5e7eb',
          }} />
        </div>

        {/* ── Profile card popup ── */}
        {profileOpen && (
          <div style={{
            position: 'absolute', top: '50px', right: 0,
            width: '300px', borderRadius: '16px',
            backgroundColor: '#ffffff',
            boxShadow: '0 20px 50px rgba(0,0,0,0.18), 0 0 1px rgba(0,0,0,0.1)',
            border: '1px solid #e2e8f0',
            overflow: 'visible', zIndex: 10000,
            animation: 'profileCardIn 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
          }}>
            <style>{`
              @keyframes profileCardIn {
                from { opacity: 0; transform: translateY(-8px) scale(0.97); }
                to   { opacity: 1; transform: translateY(0)   scale(1); }
              }
              @keyframes flyoutIn {
                from { opacity: 0; transform: translateX(8px) scale(0.96); }
                to   { opacity: 1; transform: translateX(0) scale(1); }
              }
            `}</style>

            {/* Banner color/style - click enters profile */}
            <div
              onClick={() => { setProfileOpen(false); navigate('/for-me'); }}
              title="Apasă pentru a deschide profilul"
              style={{
                height: '76px', position: 'relative', cursor: 'pointer',
                borderTopLeftRadius: '15px', borderTopRightRadius: '15px',
                ...getBannerBackgroundStyle(bannerColor, bannerStyle),
              }}
            />

            {/* Avatar overlapping banner — click → profil mare */}
            <div style={{ padding: '0 16px', marginTop: '-38px', marginBottom: '8px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <div style={{ position: 'relative', cursor: 'pointer' }}
                onClick={() => { setProfileOpen(false); navigate('/for-me'); }}
                title="Deschide profilul"
              >
                <div style={{
                  width: '74px', height: '74px', borderRadius: '50%',
                  overflow: 'hidden', border: '4px solid #ffffff',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                  backgroundColor: bannerColor,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {avatar
                    ? <img src={avatar} alt="av" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontSize: '28px', fontWeight: '800', color: '#fff', userSelect: 'none' }}>{initial}</span>
                  }
                </div>
                {/* Status dot pe avatar - Deschide selectorul în stânga */}
                <div
                  onClick={e => {
                    e.stopPropagation();
                    setShowStatus(s => !s);
                    setShowAccounts(false);
                  }}
                  style={{
                    position: 'absolute', bottom: '3px', right: '3px',
                    width: '22px', height: '22px', borderRadius: '50%',
                    backgroundColor: status.dot, border: '3px solid #ffffff',
                    cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'transform 0.15s ease',
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.2)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                  title={`Status: ${status.label} (Apasă pentru a alege statusul)`}
                />
              </div>

              {/* Tag subtil profil dreapta */}
              <div
                onClick={() => { setProfileOpen(false); navigate('/for-me'); }}
                style={{
                  padding: '5px 12px',
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  marginBottom: '6px',
                  transition: 'all 0.15s'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#e2e8f0'; e.currentTarget.style.color = '#0f172a'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.color = '#475569'; }}
                title="Deschide profilul complet"
              >
                <span>Profil</span>
                <span style={{ fontSize: '10px' }}>↗</span>
              </div>
            </div>

            {/* Name + username + badges */}
            <div style={{ padding: '0 16px 12px' }}>
              <div
                onClick={() => { setProfileOpen(false); navigate('/for-me'); }}
                style={{ fontWeight: '800', fontSize: '16px', color: '#0f172a', letterSpacing: '-0.01em', cursor: 'pointer' }}
                title="Deschide profilul complet"
              >
                {displayName || username}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', color: '#64748b' }}>@{username}</span>
                {profileSnap.pronouns && (
                  <>
                    <span style={{ fontSize: '11px', color: '#cbd5e1' }}>•</span>
                    <span style={{ fontSize: '11px', color: '#475569' }}>{profileSnap.pronouns}</span>
                  </>
                )}
              </div>

              {/* Badge-uri reale + dată membru */}
              <div style={{ display: 'flex', gap: '6px', marginTop: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                {badges.map(b => (
                  <span
                    key={b.id}
                    style={{
                      fontSize: '10px',
                      fontWeight: '700',
                      color: b.color,
                      backgroundColor: b.bg,
                      border: `1px solid ${b.border}`,
                      padding: '2px 7px',
                      borderRadius: '6px',
                    }}
                  >
                    {b.label}
                  </span>
                ))}
                <span style={{ fontSize: '11px', color: '#94a3b8', marginLeft: 'auto', fontWeight: '600' }}>
                  Membru din {memberSince}
                </span>
              </div>

              {/* Status note sau indicator Meet activ */}
              {activeMeet && (
                <div style={{
                  marginTop: '8px',
                  fontSize: '11px',
                  color: '#991b1b',
                  fontWeight: '700',
                  backgroundColor: '#fef2f2',
                  padding: '6px 8px',
                  borderRadius: '8px',
                  border: '1px solid #fecaca',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    🔴 În Meet: {activeMeet.title}
                  </span>
                  <button
                    type="button"
                    onClick={handleLeaveMeet}
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #fca5a5',
                      borderRadius: '5px',
                      color: '#b91c1c',
                      fontSize: '10px',
                      fontWeight: '700',
                      padding: '2px 6px',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    Ieși
                  </button>
                </div>
              )}

              {statusNote && (
                <div style={{
                  marginTop: '8px',
                  fontSize: '11px',
                  color: '#475569',
                  lineHeight: 1.35,
                  backgroundColor: '#f8fafc',
                  padding: '5px 8px',
                  borderRadius: '6px',
                  border: '1px solid #f1f5f9',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {statusNote}
                </div>
              )}
            </div>

            {/* Divider */}
            <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '0 16px' }} />

            {/* Menu items (Discord style cu acordion inline fără ferestre plutitoare în stânga) */}
            <div style={{ padding: '8px', borderBottomLeftRadius: '15px', borderBottomRightRadius: '15px' }}>

              {/* Status row trigger cu flyout în STÂNGA (ca pe Discord) */}
              <div
                style={{ position: 'relative' }}
                onMouseEnter={() => setShowStatus(true)}
                onMouseLeave={() => setShowStatus(false)}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowStatus(s => !s);
                    setShowAccounts(false);
                  }}
                  style={{
                    ...discordMenuItemStyle,
                    backgroundColor: showStatus ? '#f8fafc' : 'transparent',
                  }}
                >
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: status.dot, flexShrink: 0 }} />
                  <span style={{ flex: 1, fontWeight: '600' }}>{status.label}</span>
                  <span style={{ color: showStatus ? '#5865F2' : '#cbd5e1', fontSize: '13px', fontWeight: '700' }}>‹</span>
                </button>

                {/* Sub-menu Flyout Status la STÂNGA (Stil Discord) */}
                {showStatus && (
                  <div
                    onClick={e => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      top: '-10px',
                      right: '100%',
                      paddingRight: '6px', // Bridge ca mouse-ul să nu piardă hover-ul când trece în stânga
                      zIndex: 10005,
                      animation: 'flyoutIn 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    <div style={{
                      width: '230px',
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      boxShadow: '0 12px 36px rgba(0,0,0,0.18)',
                      padding: '6px',
                    }}>
                      <div style={{ padding: '6px 10px', fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        Schimbă Statusul
                      </div>
                      {STATUS_LIST.map(s => {
                        const isSel = status.id === s.id;
                        return (
                          <div
                            key={s.id}
                            onClick={() => {
                              pickStatus(s);
                              setShowStatus(false);
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              backgroundColor: isSel ? '#f1f5f9' : 'transparent',
                              transition: 'background 0.1s ease',
                            }}
                            onMouseEnter={e => { if (!isSel) e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                            onMouseLeave={e => { if (!isSel) e.currentTarget.style.backgroundColor = 'transparent'; }}
                          >
                            <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: s.dot, flexShrink: 0 }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: isSel ? '700' : '600', fontSize: '12px', color: isSel ? '#0f172a' : '#334155' }}>
                                {s.label}
                              </div>
                              <div style={{ fontSize: '10px', color: '#94a3b8' }}>{s.desc}</div>
                            </div>
                            {isSel && <span style={{ color: '#5865F2', fontWeight: '800', fontSize: '12px' }}>✓</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Switch Accounts row trigger (inline, curat) */}
              <div>
                <button
                  onClick={() => {
                    setShowAccounts(a => !a);
                    setShowStatus(false);
                  }}
                  style={{
                    ...discordMenuItemStyle,
                    backgroundColor: showAccounts ? '#f8fafc' : 'transparent',
                  }}
                >
                  <span style={{ fontSize: '14px', width: '20px', textAlign: 'center' }}>👥</span>
                  <span style={{ flex: 1, fontWeight: '600' }}>Schimbă Cont</span>
                  <span style={{ color: showAccounts ? '#5865F2' : '#94a3b8', fontSize: '11px', fontWeight: '700' }}>
                    {showAccounts ? '▴' : '▾'}
                  </span>
                </button>

                {/* Sub-menu Switch Accounts stil Instagram */}
                {showAccounts && (
                  <div style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    padding: '6px',
                    margin: '4px 0 6px',
                  }}>
                    <div style={{ padding: '4px 8px 6px', fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Conturi Conectate ({savedAccounts.length})
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '190px', overflowY: 'auto' }}>
                      {savedAccounts.map(acc => {
                        const isActiveAcc = String(acc.id) === String(uid);
                        const accSnap = readProfileSnapshot(acc.id, acc);
                        const accInitial = (acc.username || 'U')[0].toUpperCase();
                        const accBg = accSnap.bannerColor || getUserColor(acc.username);
                        const accStatus = accSnap.status || STATUS_LIST[0];

                        return (
                          <div
                            key={acc.id}
                            onClick={() => !isActiveAcc && handleSwitchAccount(acc)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '9px',
                              padding: '7px 9px',
                              borderRadius: '8px',
                              backgroundColor: isActiveAcc ? '#ffffff' : 'transparent',
                              boxShadow: isActiveAcc ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                              cursor: isActiveAcc ? 'default' : 'pointer',
                              transition: 'background 0.12s ease',
                            }}
                            onMouseEnter={e => { if (!isActiveAcc) e.currentTarget.style.backgroundColor = '#ffffff'; }}
                            onMouseLeave={e => { if (!isActiveAcc) e.currentTarget.style.backgroundColor = 'transparent'; }}
                          >
                            <div style={{ position: 'relative', flexShrink: 0 }}>
                              <div style={{
                                width: '28px', height: '28px', borderRadius: '50%',
                                overflow: 'hidden', backgroundColor: accBg,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: '#fff', fontSize: '11px', fontWeight: '700',
                              }}>
                                {accSnap.avatar
                                  ? <img src={accSnap.avatar} alt={acc.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  : accInitial
                                }
                              </div>
                              <div style={{
                                position: 'absolute', bottom: '-1px', right: '-1px',
                                width: '9px', height: '9px', borderRadius: '50%',
                                backgroundColor: accStatus.dot, border: '2px solid #ffffff',
                              }} />
                            </div>

                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: '700', fontSize: '12px', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {accSnap.displayName || acc.username}
                              </div>
                              <div style={{ fontSize: '10px', color: isActiveAcc ? '#16a34a' : '#64748b', fontWeight: isActiveAcc ? '600' : '500' }}>
                                {isActiveAcc ? '● Activ acum' : `@${acc.username}`}
                              </div>
                            </div>

                            {isActiveAcc ? (
                              <span style={{ color: '#5865F2', fontWeight: '800', fontSize: '12px' }}>✓</span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => handleUnlinkSavedAccount(e, acc.id)}
                                title="Elimină din lista de comutare"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: '#94a3b8',
                                  fontSize: '12px',
                                  cursor: 'pointer',
                                  padding: '2px 4px',
                                  borderRadius: '4px',
                                }}
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ height: '1px', backgroundColor: '#e2e8f0', margin: '6px 0' }} />

                    <button
                      type="button"
                      onClick={() => {
                        setAddAccForm({ username: '', password: '' });
                        setAddAccError('');
                        setAddAccountOpen(true);
                      }}
                      style={{
                        ...discordMenuItemStyle,
                        fontSize: '12px',
                        padding: '6px 8px',
                        color: '#4338ca',
                        fontWeight: '700',
                      }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = '#ffffff'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <span style={{ fontSize: '13px' }}>➕</span>
                      <span style={{ flex: 1 }}>Adaugă alt cont</span>
                    </button>
                  </div>
                )}
              </div>

              <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '4px 0' }} />

              {/* Nav links */}
              {[
                { icon: '📅', label: 'Calendar & Ședințe', path: '/calendar' },
                { icon: '✅', label: 'Task-uri Kanban',    path: '/tasks' },
                { icon: '⚙️', label: 'Setări Workspace',   path: '/settings' },
              ].map(item => (
                <button
                  key={item.path}
                  onClick={() => { setProfileOpen(false); navigate(item.path); }}
                  style={discordMenuItemStyle}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <span style={{ fontSize: '14px', width: '20px', textAlign: 'center' }}>{item.icon}</span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                </button>
              ))}

              <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '4px 0' }} />

              {/* Logout */}
              <button
                onClick={handleLogout}
                style={{
                  ...discordMenuItemStyle,
                  color: '#ef4444',
                  fontWeight: '600'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fef2f2'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <span style={{ fontSize: '14px', width: '20px', textAlign: 'center' }}>🚪</span>
                <span>Deconectare</span>
              </button>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>

    {/* Banner alertă ședință în 10 minute */}
    {upcomingMeetingAlert && (
      <div
        style={{
          position: 'fixed',
          bottom: '22px',
          right: '22px',
          zIndex: 10040,
          width: '320px',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #bfdbfe',
          boxShadow: '0 14px 36px rgba(15, 23, 42, 0.18)',
          padding: '14px 16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: '800', color: '#2563eb', textTransform: 'uppercase' }}>
              Ședința începe {upcomingMeetingAlert.minutesUntil === 0 ? 'acum' : `în ${upcomingMeetingAlert.minutesUntil} min`}
            </div>
            <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', marginTop: '3px' }}>
              {upcomingMeetingAlert.title}
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
              Ora {upcomingMeetingAlert.startTime}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setUpcomingMeetingAlert(null)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '14px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
          {upcomingMeetingAlert.meetLink && (
            <a
              href={upcomingMeetingAlert.meetLink}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                enterMeetSession(uid, upcomingMeetingAlert);
                setUpcomingMeetingAlert(null);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                backgroundColor: '#1a73e8',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: '700',
                textDecoration: 'none',
              }}
            >
              🎥 Intră în Meet
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setUpcomingMeetingAlert(null);
              navigate('/calendar');
            }}
            style={{
              padding: '6px 11px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#334155',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Vezi Calendar
          </button>
        </div>
      </div>
    )}

    {/* Modal Adaugă Cont pentru comutare rapidă stil Instagram */}
    {addAccountOpen && (
      <div
        onClick={() => setAddAccountOpen(false)}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.5)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10050,
          padding: '16px',
        }}
      >
        <div
          onClick={e => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: '370px',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
            padding: '22px 24px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
                Adaugă un cont
              </h3>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                Vei putea comuta instant între conturi, ca pe Instagram
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAddAccountOpen(false)}
              style={{ background: 'none', border: 'none', fontSize: '16px', color: '#94a3b8', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleAddAccountSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                Username
              </label>
              <input
                type="text"
                value={addAccForm.username}
                onChange={e => setAddAccForm(p => ({ ...p, username: e.target.value }))}
                placeholder="Nume de utilizator"
                autoFocus
                style={{
                  width: '100%', boxSizing: 'border-box', padding: '9px 12px',
                  borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
                Parolă
              </label>
              <input
                type="password"
                value={addAccForm.password}
                onChange={e => setAddAccForm(p => ({ ...p, password: e.target.value }))}
                placeholder="Parola contului"
                style={{
                  width: '100%', boxSizing: 'border-box', padding: '9px 12px',
                  borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none',
                }}
              />
            </div>

            {addAccError && (
              <div style={{ fontSize: '12px', color: '#dc2626', fontWeight: '600', backgroundColor: '#fef2f2', padding: '8px 10px', borderRadius: '8px', border: '1px solid #fecaca' }}>
                {addAccError}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setAddAccountOpen(false)}
                style={{
                  padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff', color: '#64748b', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
                }}
              >
                Anulează
              </button>
              <button
                type="submit"
                disabled={addAccLoading}
                style={{
                  padding: '8px 16px', borderRadius: '8px', border: 'none',
                  backgroundColor: '#5865F2', color: '#ffffff', fontSize: '12px', fontWeight: '700',
                  cursor: addAccLoading ? 'wait' : 'pointer',
                }}
              >
                {addAccLoading ? 'Se conectează...' : 'Conectează & Comută'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
    </>
  );
}

// ── Shared mini styles ────────────────────────────────────────────────────────
const sectionLabelStyle = {
  padding: '8px 18px 4px',
  fontSize: '11px',
  fontWeight: '700',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: '#94a3b8',
};

const notifRowStyle = {
  padding: '12px 18px',
  borderBottom: '1px solid #f8fafc',
  transition: 'background 0.1s',
};

const notifTitleStyle = {
  fontSize: '13px',
  fontWeight: '600',
  color: '#1e293b',
};

const notifSubStyle = {
  fontSize: '12px',
  color: '#64748b',
  marginTop: '2px',
};

const acceptBtnStyle = {
  padding: '4px 14px',
  backgroundColor: '#5a3d5c',
  color: '#fff',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: '600',
  transition: 'background 0.15s',
};

const discordMenuItemStyle = {
  width: '100%',
  padding: '8px 10px',
  backgroundColor: 'transparent',
  border: 'none',
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  cursor: 'pointer',
  fontSize: '13px',
  color: '#334155',
  fontWeight: '500',
  textAlign: 'left',
  borderRadius: '8px',
  transition: 'all 0.1s ease',
  boxSizing: 'border-box',
};
