import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getBrowserNotificationPermission,
  playNotificationChime,
  requestBrowserNotificationPermission,
  triggerDesktopNotification,
} from '../../../utils/notificationService.js';
import {
  clearGitHubConnection,
  parseGitHubUsername,
  readGitHubConnection,
  saveGitHubConnection,
} from '../../../utils/profileUtils.js';
import { GitHubMark, GoogleMark, IconBell, IconCalendar, IconLink } from './ProfileIcons.jsx';

export default function ProfileConnectionsTab({
  currentUser,
  email,
  notifPrefs,
  onToggleNotifPref,
  onToast,
}) {
  const navigate = useNavigate();
  const uid = currentUser?.id;

  const isGoogleSynced = Boolean(currentUser?.googleSynced || currentUser?.googleId);
  const hasCalendarToken = Boolean(localStorage.getItem('google_access_token'));

  // Permisiune notificări browser
  const [browserPerm, setBrowserPerm] = useState(() => getBrowserNotificationPermission());

  // Conectare cont GitHub (doar legare cont, fără proiecte / statistici)
  const [githubConn, setGithubConn] = useState(() => readGitHubConnection(uid));
  const [showGithubForm, setShowGithubForm] = useState(false);
  const [githubInput, setGithubInput] = useState('');
  const [connectingGit, setConnectingGit] = useState(false);
  const [githubErr, setGithubErr] = useState('');

  const handleConnectGitHub = async (e) => {
    e.preventDefault();
    const parsed = parseGitHubUsername(githubInput);
    if (!parsed || !/^[a-zA-Z0-9-]+$/.test(parsed)) {
      setGithubErr('Introdu un username GitHub valid (ex: alexcmp20 sau github.com/alexcmp20).');
      return;
    }

    setConnectingGit(true);
    setGithubErr('');
    let profileData = {
      connected: true,
      username: parsed,
      displayName: parsed,
      avatarUrl: null,
      profileUrl: `https://github.com/${parsed}`,
      connectedAt: new Date().toISOString(),
    };

    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(parsed)}`);
      if (res.status === 404) {
        setGithubErr(`Contul GitHub „@${parsed}” nu a fost găsit.`);
        setConnectingGit(false);
        return;
      }
      if (res.ok) {
        const gh = await res.json();
        profileData = {
          connected: true,
          username: gh.login || parsed,
          displayName: gh.name || gh.login || parsed,
          avatarUrl: gh.avatar_url || null,
          profileUrl: gh.html_url || `https://github.com/${parsed}`,
          connectedAt: new Date().toISOString(),
        };
      }
    } catch {
      // Dacă browserul e offline / rate-limited, salvăm legătura direct cu username-ul introdus
    }

    saveGitHubConnection(uid, profileData);
    setGithubConn(profileData);
    setShowGithubForm(false);
    setGithubInput('');
    setConnectingGit(false);
    if (onToast) onToast(`Contul GitHub @${profileData.username} a fost conectat.`);
  };

  const handleDisconnectGitHub = () => {
    clearGitHubConnection(uid);
    setGithubConn(null);
    setGithubErr('');
    if (onToast) onToast('Contul GitHub a fost deconectat.');
  };

  const handleRequestBrowserPerm = async (e) => {
    e.stopPropagation();
    const result = await requestBrowserNotificationPermission();
    setBrowserPerm(result);
    if (result === 'granted') {
      triggerDesktopNotification({
        title: 'Notificări desktop activate',
        body: 'Vei primi alerte discrete pentru mesaje noi și ședințe din Calendar.',
      });
      if (onToast) onToast('Notificările desktop au fost activate în browser.');
    } else if (result === 'denied') {
      if (onToast) onToast('Permisiunea a fost blocată din setările browserului.');
    }
  };

  const handleTestSound = (e) => {
    e.stopPropagation();
    const played = playNotificationChime('message');
    if (onToast) {
      onToast(played ? 'Semnal audio de notificare redat.' : 'AudioContext indisponibil în acest browser.');
    }
  };

  const prefItems = [
    {
      key: 'soundEnabled',
      title: 'Sunet discret la mesaje și alerte',
      desc: 'Redă un semnal audio (Web Audio) la mesaje noi pe WebSocket',
      hasTestSound: true,
    },
    {
      key: 'meetingAlerts',
      title: 'Memento automat cu 10 min înainte de ședințe',
      desc: 'Te anunță înainte să înceapă o ședință programată în Calendar',
    },
    {
      key: 'browserNotifications',
      title: 'Notificări desktop în browser',
      desc:
        browserPerm === 'granted'
          ? 'Permisiune acordată în acest browser'
          : browserPerm === 'denied'
          ? 'Permisiunea este blocată din setările browserului'
          : 'Afișează alerte native chiar dacă tab-ul este în fundal',
      hasPermissionBtn: true,
    },
    {
      key: 'muteOnDnd',
      title: 'Silențios automat pe «Nu deranja» (inclusiv în Meet)',
      desc: 'Oprește sunetele și alertele popup cât timp ești în apel Meet sau pe Nu deranja',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeInScale 0.2s ease' }}>
      <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Conexiuni Cont & Preferințe
      </div>

      {/* ── 1. GOOGLE CALENDAR & CONT GOOGLE (Stare Reală din Backend) ── */}
      <div
        style={{
          padding: '18px 20px',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <GoogleMark size={22} />
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: '800', fontSize: '15px', color: '#0f172a' }}>
                Google Calendar & Autentificare
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '99px',
                  backgroundColor: isGoogleSynced ? '#ecfdf5' : '#fffbeb',
                  color: isGoogleSynced ? '#059669' : '#b45309',
                  border: `1px solid ${isGoogleSynced ? '#a7f3d0' : '#fde68a'}`,
                }}
              >
                {isGoogleSynced ? 'Sincronizat' : 'Nesincronizat'}
              </span>
            </div>

            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {isGoogleSynced
                ? `Cont asociat: ${email || currentUser?.email || 'Cont Google'}`
                : 'Conectează contul Google din Setări pentru login rapid și sincronizare calendar.'}
            </div>

            {isGoogleSynced && (
              <div style={{ fontSize: '11px', color: hasCalendarToken ? '#2563eb' : '#64748b', marginTop: '4px', fontWeight: '600' }}>
                {hasCalendarToken
                  ? 'Sesiune Google Calendar API activă în acest browser'
                  : 'Sesiunea browserului pentru evenimente Google se poate reactiva din Calendar'}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(isGoogleSynced ? '/calendar' : '/settings')}
          style={{
            padding: '8px 14px',
            borderRadius: '9px',
            border: isGoogleSynced ? '1px solid #cbd5e1' : 'none',
            backgroundColor: isGoogleSynced ? '#f8fafc' : '#5865F2',
            color: isGoogleSynced ? '#1e293b' : '#ffffff',
            fontSize: '12px',
            fontWeight: '700',
            cursor: 'pointer',
            flexShrink: 0,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <IconCalendar size={14} color={isGoogleSynced ? '#1e293b' : '#ffffff'} />
          <span>{isGoogleSynced ? 'Deschide Calendar' : 'Conectează în Setări'}</span>
        </button>
      </div>

      {/* ── 2. CONECTARE CONT GITHUB (strict legare cont, fără proiecte) ── */}
      <div
        style={{
          padding: '18px 20px',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              {githubConn?.avatarUrl ? (
                <img src={githubConn.avatarUrl} alt="GitHub" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <GitHubMark size={22} color="#ffffff" />
              )}
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: '800', fontSize: '15px', color: '#0f172a' }}>
                  Cont GitHub
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: '800',
                    padding: '2px 8px',
                    borderRadius: '99px',
                    backgroundColor: githubConn ? '#ecfdf5' : '#f1f5f9',
                    color: githubConn ? '#059669' : '#64748b',
                    border: `1px solid ${githubConn ? '#a7f3d0' : '#cbd5e1'}`,
                  }}
                >
                  {githubConn ? 'Conectat' : 'Neconectat'}
                </span>
              </div>

              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>
                {githubConn
                  ? `@${githubConn.username}${githubConn.displayName && githubConn.displayName !== githubConn.username ? ` · ${githubConn.displayName}` : ''}`
                  : 'Asociază-ți contul GitHub cu profilul tău din echipă.'}
              </div>
            </div>
          </div>

          {githubConn ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <a
                href={githubConn.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '8px 13px',
                  borderRadius: '9px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  color: '#0f172a',
                  fontSize: '12px',
                  fontWeight: '700',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <IconLink size={13} color="#334155" />
                <span>Deschide Profil ↗</span>
              </a>
              <button
                type="button"
                onClick={handleDisconnectGitHub}
                style={{
                  padding: '8px 12px',
                  borderRadius: '9px',
                  border: '1px solid #fecaca',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Deconectează
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowGithubForm((s) => !s);
                setGithubErr('');
              }}
              style={{
                padding: '8px 14px',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: '#0f172a',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
              }}
            >
              <GitHubMark size={14} color="#ffffff" />
              <span>Conectează GitHub</span>
            </button>
          )}
        </div>

        {!githubConn && showGithubForm && (
          <form
            onSubmit={handleConnectGitHub}
            style={{
              marginTop: '14px',
              paddingTop: '14px',
              borderTop: '1px solid #f1f5f9',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={githubInput}
                onChange={(e) => setGithubInput(e.target.value)}
                placeholder="Username sau link GitHub (ex: alexcmp20)"
                autoFocus
                style={{
                  flex: 1,
                  minWidth: '210px',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                }}
              />
              <button
                type="submit"
                disabled={connectingGit}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#5865F2',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: connectingGit ? 'wait' : 'pointer',
                  opacity: connectingGit ? 0.75 : 1,
                }}
              >
                {connectingGit ? 'Se verifică...' : 'Salvează Conexiunea'}
              </button>
              <button
                type="button"
                onClick={() => setShowGithubForm(false)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#64748b',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Anulează
              </button>
            </div>
            {githubErr && (
              <div style={{ fontSize: '12px', color: '#dc2626', fontWeight: '600' }}>
                {githubErr}
              </div>
            )}
          </form>
        )}
      </div>

      {/* ── 3. PREFERINȚE NOTIFICĂRI ECHIPĂ (Conectate real la Browser & Audio) ── */}
      <div
        style={{
          padding: '18px 20px',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <IconBell size={16} color="#5865F2" />
            <span style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>
              Preferințe Notificări Echipă
            </span>
          </div>
          <span style={{ fontSize: '11px', color: '#64748b' }}>
            Active instant în TopBar și Calendar
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {prefItems.map((item) => {
            const enabled = Boolean(notifPrefs?.[item.key]);
            return (
              <div
                key={item.key}
                onClick={() => onToggleNotifPref(item.key)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid #f1f5f9',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>{item.title}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{item.desc}</div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                  {item.hasTestSound && enabled && (
                    <button
                      type="button"
                      onClick={handleTestSound}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '7px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                        color: '#334155',
                        fontSize: '11px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                    >
                      Testează sunet
                    </button>
                  )}

                  {item.hasPermissionBtn && browserPerm === 'default' && (
                    <button
                      type="button"
                      onClick={handleRequestBrowserPerm}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '7px',
                        border: 'none',
                        backgroundColor: '#5865F2',
                        color: '#ffffff',
                        fontSize: '11px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                    >
                      Activează în browser
                    </button>
                  )}

                  {/* Switch curat */}
                  <div
                    style={{
                      width: '40px',
                      height: '22px',
                      borderRadius: '99px',
                      backgroundColor: enabled ? '#5865F2' : '#cbd5e1',
                      position: 'relative',
                      transition: 'background-color 0.15s ease',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        backgroundColor: '#ffffff',
                        position: 'absolute',
                        top: '3px',
                        left: enabled ? '21px' : '3px',
                        transition: 'left 0.15s ease',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
