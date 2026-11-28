import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchAllCalendarEvents } from '../../api/calendarApi.js';
import { fetchActiveUsers } from '../../api/profileApi.js';
import {
  STATUS_LIST,
  compressAvatarImage,
  getBannerBackgroundStyle,
  getUserBadges,
  leaveMeetSession,
  readActiveMeetSession,
  readProfileSnapshot,
  saveProfileSnapshot,
  syncScheduledMeetPresence,
} from '../../utils/profileUtils.js';
import ProfileConnectionsTab from './components/ProfileConnectionsTab.jsx';
import ProfileEditModal from './components/ProfileEditModal.jsx';
import {
  IconCamera,
  IconCheck,
  IconEdit,
  IconLink,
  IconMessage,
  IconSettings,
  IconShield,
  IconUser,
  IconVideo,
} from './components/ProfileIcons.jsx';
import ProfileOverviewTab from './components/ProfileOverviewTab.jsx';

const TABS = [
  { id: 'about', label: 'Despre & Profil', icon: IconUser },
  { id: 'connections', label: 'Cont & Integrări', icon: IconLink },
];

export default function ForMeDashboard({ currentUser, setCurrentUser }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const statusFlyoutRef = useRef(null);

  const uid = currentUser?.id;
  const username = currentUser?.username || currentUser?.email || 'User';
  const email = currentUser?.email || '';
  const initial = username[0].toUpperCase();

  // Profil local sincronizat cu TopBar
  const [profile, setProfile] = useState(() => readProfileSnapshot(uid, currentUser));
  const [activeTab, setActiveTab] = useState('about');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isStatusFlyoutOpen, setIsStatusFlyoutOpen] = useState(false);
  const [avatarHover, setAvatarHover] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [activeMeet, setActiveMeet] = useState(() => readActiveMeetSession(uid));

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(''), 3200);
  }, []);

  // Reîncarcă profilul local la update extern (ex: TopBar)
  useEffect(() => {
    const syncLocal = () => setProfile(readProfileSnapshot(uid, currentUser));
    window.addEventListener('profile_updated', syncLocal);
    return () => window.removeEventListener('profile_updated', syncLocal);
  }, [uid, currentUser]);

  // Previne scroll-ul paginii când modalul este deschis
  useEffect(() => {
    if (!isEditModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isEditModalOpen]);

  // Închide flyout-ul de status la click în afară
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (statusFlyoutRef.current && !statusFlyoutRef.current.contains(e.target)) {
        setIsStatusFlyoutOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Sincronizare utilizator + detectare Meet activ
  useEffect(() => {
    if (!uid) return undefined;
    let cancelled = false;

    const refreshUserAndMeet = async () => {
      const [userRes, calRes] = await Promise.allSettled([
        fetchActiveUsers(),
        fetchAllCalendarEvents(),
      ]);
      if (cancelled) return;

      if (userRes.status === 'fulfilled' && Array.isArray(userRes.value)) {
        const freshUser = userRes.value.find((u) => u.id === uid) || null;
        if (freshUser && setCurrentUser) {
          setCurrentUser((prev) => {
            const merged = { ...(prev || {}), ...freshUser };
            if (JSON.stringify(merged) === JSON.stringify(prev)) return prev;
            try { localStorage.setItem('currentUser', JSON.stringify(merged)); } catch { /* ignore storage quota */ }
            return merged;
          });
        }
      }

      let events = [];
      if (calRes.status === 'fulfilled' && Array.isArray(calRes.value)) {
        events = calRes.value;
      }
      try {
        const localRaw = JSON.parse(localStorage.getItem('calendar_local_events') || '[]');
        if (Array.isArray(localRaw)) events = [...events, ...localRaw];
      } catch { /* ignore */ }

      const meetNow = syncScheduledMeetPresence(uid, currentUser, events);
      if (!cancelled) {
        setActiveMeet(meetNow);
        setProfile(readProfileSnapshot(uid, currentUser));
      }
    };

    refreshUserAndMeet();
    const timer = window.setInterval(refreshUserAndMeet, 15000);
    const onMeetEvent = () => {
      setActiveMeet(readActiveMeetSession(uid));
      setProfile(readProfileSnapshot(uid, currentUser));
    };
    window.addEventListener('meet_presence_updated', onMeetEvent);
    window.addEventListener('calendar_events_updated', refreshUserAndMeet);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('meet_presence_updated', onMeetEvent);
      window.removeEventListener('calendar_events_updated', refreshUserAndMeet);
    };
  }, [uid, currentUser, setCurrentUser]);

  const handleQuickStatus = (nextStatus) => {
    setIsStatusFlyoutOpen(false);
    saveProfileSnapshot(uid, { status: nextStatus });
    setProfile((prev) => ({ ...prev, status: nextStatus }));
    showToast(`Status actualizat: ${nextStatus.label}`);
  };

  const handleLeaveMeet = () => {
    leaveMeetSession(uid, activeMeet?.id);
    setActiveMeet(null);
    setProfile(readProfileSnapshot(uid, currentUser));
    showToast('Ai ieșit din ședința Meet. Statusul anterior a fost restaurat.');
  };

  const handleDirectAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarImage(file, 256);
      saveProfileSnapshot(uid, { avatar: compressed });
      setProfile((prev) => ({ ...prev, avatar: compressed }));
      showToast('Fotografia de profil a fost actualizată.');
    } catch (err) {
      showToast(err.message || 'Imagine invalidă.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveModal = (updatedFields) => {
    saveProfileSnapshot(uid, updatedFields);
    setProfile(readProfileSnapshot(uid, currentUser));
    setIsEditModalOpen(false);
    showToast('Profilul tău a fost actualizat.');
  };

  const handleSaveStatusNote = (noteText) => {
    saveProfileSnapshot(uid, { statusNote: noteText });
    setProfile((prev) => ({ ...prev, statusNote: noteText.trim() }));
    showToast(noteText.trim() ? 'Mesaj de status actualizat.' : 'Mesaj de status șters.');
  };

  const handleToggleNotifPref = (prefKey) => {
    const nextPrefs = {
      ...profile.notifPrefs,
      [prefKey]: !profile.notifPrefs?.[prefKey],
    };
    saveProfileSnapshot(uid, { notifPrefs: nextPrefs });
    setProfile((prev) => ({ ...prev, notifPrefs: nextPrefs }));
  };

  const badges = getUserBadges(currentUser);

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 60px)',
        backgroundColor: '#f1f5f9',
        padding: '24px 20px 40px',
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        color: '#0f172a',
        position: 'relative',
      }}
    >
      <style>{`
        @keyframes fadeInScale {
          from { opacity: 0; transform: scale(0.97) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes modalPopIn {
          0%   { opacity: 0; transform: scale(0.94) translateY(-10px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes flyoutPop {
          from { opacity: 0; transform: translateY(-6px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .profile-hero-card {
          animation: fadeInScale 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>

      {/* Bara superioară navigare */}
      <div
        style={{
          maxWidth: '800px',
          margin: '0 auto 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          style={{
            padding: '8px 15px',
            backgroundColor: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '13px',
            color: '#475569',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          ← Înapoi la Dashboard
        </button>

        <button
          type="button"
          onClick={() => setIsEditModalOpen(true)}
          style={{
            padding: '9px 18px',
            backgroundColor: '#5865F2',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            cursor: 'pointer',
            fontWeight: '700',
            fontSize: '13px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 12px rgba(88, 101, 242, 0.3)',
          }}
        >
          <IconEdit size={15} color="#ffffff" />
          <span>Editează Profilul</span>
        </button>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            padding: '11px 18px',
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
            fontWeight: '600',
            fontSize: '13px',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            animation: 'flyoutPop 0.2s ease',
          }}
        >
          <IconCheck size={14} color="#34d399" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ══ CARD PRINCIPAL PROFIL ══ */}
      <div
        className="profile-hero-card"
        style={{
          maxWidth: '800px',
          margin: '0 auto',
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 14px 36px rgba(15, 23, 42, 0.06)',
          overflow: 'visible',
          position: 'relative',
        }}
      >
        {/* Banner superior */}
        <div
          style={{
            height: '180px',
            borderTopLeftRadius: '19px',
            borderTopRightRadius: '19px',
            position: 'relative',
            transition: 'all 0.2s ease',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'flex-end',
            padding: '16px',
            ...getBannerBackgroundStyle(profile.bannerColor, profile.bannerStyle),
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.34)',
              backdropFilter: 'blur(6px)',
              color: '#ffffff',
              fontSize: '11px',
              padding: '4px 10px',
              borderRadius: '8px',
              fontWeight: '700',
              letterSpacing: '0.03em',
            }}
          >
            Proiect IS Workspace
          </div>
        </div>

        {/* Zona Avatar & Acțiuni */}
        <div
          style={{
            padding: '0 28px',
            marginTop: '-54px',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            position: 'relative',
            zIndex: 5,
          }}
        >
          <div
            ref={statusFlyoutRef}
            style={{ position: 'relative' }}
            onMouseEnter={() => setAvatarHover(true)}
            onMouseLeave={() => setAvatarHover(false)}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleDirectAvatarUpload}
              style={{ display: 'none' }}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              title="Apasă pentru a schimba fotografia de profil"
              style={{
                width: '106px',
                height: '106px',
                borderRadius: '50%',
                backgroundColor: profile.bannerColor,
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '42px',
                fontWeight: '800',
                border: '6px solid #ffffff',
                boxShadow: '0 6px 18px rgba(0,0,0,0.14)',
                overflow: 'hidden',
                cursor: 'pointer',
                position: 'relative',
              }}
            >
              {profile.avatar ? (
                <img src={profile.avatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                initial
              )}

              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: 'rgba(15, 23, 42, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: avatarHover ? 1 : 0,
                  transition: 'opacity 0.15s ease',
                }}
              >
                <IconCamera size={24} color="#ffffff" />
              </div>
            </div>

            {/* Dot status interactiv */}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setIsStatusFlyoutOpen((o) => !o); }}
              title={`Status: ${profile.status.label} (Apasă pentru a schimba)`}
              style={{
                position: 'absolute',
                bottom: '4px',
                right: '4px',
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                backgroundColor: profile.status.dot,
                border: '4px solid #ffffff',
                boxShadow: '0 2px 6px rgba(0,0,0,0.22)',
                cursor: 'pointer',
                padding: 0,
              }}
            />

            {/* Flyout selector status */}
            {isStatusFlyoutOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: 'absolute',
                  top: '112px',
                  left: 0,
                  width: '240px',
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  boxShadow: '0 14px 36px rgba(15, 23, 42, 0.18)',
                  padding: '6px',
                  zIndex: 200,
                  animation: 'flyoutPop 0.15s ease',
                }}
              >
                <div style={{ padding: '6px 10px', fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Schimbă Statusul
                </div>
                {STATUS_LIST.map((s) => {
                  const isSel = profile.status.id === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => handleQuickStatus(s)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        backgroundColor: isSel ? '#f1f5f9' : 'transparent',
                      }}
                    >
                      <div style={{ width: '11px', height: '11px', borderRadius: '50%', backgroundColor: s.dot, flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: isSel ? '700' : '600', fontSize: '12px', color: '#0f172a' }}>{s.label}</div>
                        <div style={{ fontSize: '10px', color: '#94a3b8' }}>{s.desc}</div>
                      </div>
                      {isSel && <IconCheck size={13} color="#5865F2" />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Acțiuni rapide dreapta */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setIsStatusFlyoutOpen((o) => !o)}
              style={{
                padding: '8px 13px',
                backgroundColor: '#ffffff',
                color: '#334155',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
              }}
            >
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: profile.status.dot }} />
              <span>{profile.status.label}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/messages')}
              style={actionBtnStyle}
            >
              <IconMessage size={14} color="#334155" />
              <span>Mesagerie</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/settings')}
              style={actionBtnStyle}
            >
              <IconSettings size={14} color="#334155" />
              <span>Setări</span>
            </button>
          </div>
        </div>

        {/* Detalii identitate & indicator Meet */}
        <div style={{ padding: '16px 28px 28px' }}>
          <div>
            <div style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {profile.displayName || username}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>@{username}</span>
              {profile.pronouns && (
                <>
                  <span style={{ fontSize: '12px', color: '#cbd5e1' }}>•</span>
                  <span style={{ fontSize: '12px', color: '#475569', backgroundColor: '#f1f5f9', padding: '1px 8px', borderRadius: '6px', fontWeight: '600' }}>
                    {profile.pronouns}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Indicator Meet Activ (trecut automat pe Nu deranja) */}
          {activeMeet && (
            <div
              style={{
                marginTop: '12px',
                padding: '9px 14px',
                borderRadius: '10px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#991b1b', fontWeight: '700' }}>
                <IconVideo size={14} color="#dc2626" />
                <span>În apel Meet: „{activeMeet.title}” · Status setat automat pe Nu deranja</span>
              </div>
              <button
                type="button"
                onClick={handleLeaveMeet}
                style={{
                  padding: '4px 10px',
                  borderRadius: '7px',
                  border: '1px solid #fca5a5',
                  backgroundColor: '#ffffff',
                  color: '#b91c1c',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Ieși din Meet
              </button>
            </div>
          )}

          {/* Badge-uri reale ale contului */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
            {badges.map((b) => (
              <span
                key={b.id}
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  color: b.color,
                  backgroundColor: b.bg,
                  border: `1px solid ${b.border}`,
                  padding: '3px 10px',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                {b.isAdmin ? <IconShield size={12} color={b.color} /> : <IconCheck size={12} color={b.color} />}
                <span>{b.label}</span>
              </span>
            ))}
          </div>

          <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '18px 0 14px' }} />

          {/* Tab-uri navigare profil (2 tab-uri curate) */}
          <div
            style={{
              display: 'flex',
              gap: '6px',
              borderBottom: '2px solid #f1f5f9',
              paddingBottom: '2px',
              marginBottom: '18px',
              overflowX: 'auto',
            }}
          >
            {TABS.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '9px 15px',
                    border: 'none',
                    borderBottom: isActive ? '3px solid #5865F2' : '3px solid transparent',
                    backgroundColor: isActive ? '#f8fafc' : 'transparent',
                    color: isActive ? '#5865F2' : '#64748b',
                    fontWeight: isActive ? '800' : '600',
                    fontSize: '13px',
                    borderRadius: '8px 8px 0 0',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <TabIcon size={15} color={isActive ? '#5865F2' : '#64748b'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'about' && (
            <ProfileOverviewTab
              profile={profile}
              email={email}
              onSaveStatusNote={handleSaveStatusNote}
            />
          )}

          {activeTab === 'connections' && (
            <ProfileConnectionsTab
              currentUser={currentUser}
              email={email}
              notifPrefs={profile.notifPrefs}
              onToggleNotifPref={handleToggleNotifPref}
              onToast={showToast}
            />
          )}
        </div>
      </div>

      {/* Modal Editare Profil Redesigned */}
      {isEditModalOpen && (
        <ProfileEditModal
          onClose={() => setIsEditModalOpen(false)}
          currentUser={currentUser}
          initialSnapshot={profile}
          onSave={handleSaveModal}
        />
      )}
    </div>
  );
}

const actionBtnStyle = {
  padding: '8px 14px',
  backgroundColor: '#f1f5f9',
  color: '#334155',
  border: '1px solid #e2e8f0',
  borderRadius: '10px',
  cursor: 'pointer',
  fontWeight: '700',
  fontSize: '12px',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
};
