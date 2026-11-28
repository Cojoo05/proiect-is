import { isAdminUser } from '../theme.js';

/* ── Chei localStorage unificate (sincronizate între ForMeDashboard & TopBar) ── */
export const avatarStorageKey      = (uid) => `profile_avatar_${uid || 'guest'}`;
export const statusStorageKey      = (uid) => `profile_status_${uid || 'guest'}`;
export const bannerColorKey        = (uid) => `profile_banner_${uid || 'guest'}`;
export const bannerStyleKey        = (uid) => `profile_banner_style_${uid || 'guest'}`;
export const displayNameStorageKey = (uid) => `profile_display_name_${uid || 'guest'}`;
export const pronounsStorageKey    = (uid) => `profile_pronouns_${uid || 'guest'}`;
export const memberSinceStorageKey = (uid) => `profile_member_since_${uid || 'guest'}`;
export const statusNoteStorageKey  = (uid) => `profile_status_note_${uid || 'guest'}`;
export const notifPrefsStorageKey  = (uid) => `profile_notif_prefs_${uid || 'guest'}`;
export const githubConnStorageKey  = (uid) => `profile_github_conn_${uid || 'guest'}`;

/* ── Chei detectare Meet activ & auto-DND ── */
export const activeMeetSessionKey  = (uid) => `active_meet_session_${uid || 'guest'}`;
export const preMeetStatusKey      = (uid) => `pre_meet_status_${uid || 'guest'}`;
export const dismissedMeetKey      = (uid) => `dismissed_meet_id_${uid || 'guest'}`;

/* ── Cheie listă conturi conectate (switcher stil Instagram) ── */
export const SAVED_ACCOUNTS_KEY    = 'saved_workspace_accounts';

export const DEFAULT_BANNER_COLOR = '#5a3d5c';
export const DEFAULT_MEMBER_SINCE = '14 Oct 2026';

export const STATUS_LIST = [
  { id: 'online',    label: 'Online',          dot: '#22c55e', desc: 'Disponibil pentru echipă și apeluri' },
  { id: 'idle',      label: 'Inactiv / Pauză', dot: '#f59e0b', desc: 'Departe de birou momentan' },
  { id: 'dnd',       label: 'Nu deranja',      dot: '#ef4444', desc: 'În ședință sau focus · Fără alerte' },
  { id: 'invisible', label: 'Apare offline',   dot: '#94a3b8', desc: 'Navighezi discret fără prezență activă' },
];

export const PRESET_BANNERS = [
  { color: '#5a3d5c', secondary: '#7c5a7e', label: 'Prună Workspace' },
  { color: '#5865F2', secondary: '#818cf8', label: 'Indigo Teams' },
  { color: '#1d4ed8', secondary: '#3b82f6', label: 'Albastru Regal' },
  { color: '#0e7490', secondary: '#06b6d4', label: 'Cyan Oceanic' },
  { color: '#059669', secondary: '#10b981', label: 'Smarald' },
  { color: '#d97706', secondary: '#f59e0b', label: 'Chihlimbar' },
  { color: '#dc2626', secondary: '#f87171', label: 'Rubin' },
  { color: '#db2777', secondary: '#f472b6', label: 'Magenta' },
  { color: '#4338ca', secondary: '#6366f1', label: 'Cobalt' },
  { color: '#0f172a', secondary: '#334155', label: 'Slate Închis' },
];

export const BANNER_PATTERNS = [
  { id: 'gradient', label: 'Gradient', desc: 'Tranziție fină de culoare' },
  { id: 'solid',    label: 'Simplu',   desc: 'Fundal uniform minimalist' },
  { id: 'dots',     label: 'Puncte',   desc: 'Textură discretă geometrică' },
  { id: 'grid',     label: 'Grilă',    desc: 'Linii arhitecturale fine' },
];

export const STATUS_NOTE_PRESETS = [
  { text: 'Online pentru call rapid', tag: 'Call' },
  { text: 'În sesiune de lucru concentrat', tag: 'Focus' },
  { text: 'În ședință cu echipa', tag: 'Ședință' },
  { text: 'Pauză scurtă, revin imediat', tag: 'Pauză' },
];

export const DEFAULT_NOTIF_PREFS = {
  soundEnabled: true,
  meetingAlerts: true,
  browserNotifications: true,
  muteOnDnd: true,
};

/**
 * Returnează data locală în format YYYY-MM-DD fără decalaj UTC (previne erori după miezul nopții).
 */
export function getLocalDateKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Ajustează o culoare HEX pentru a genera automat o nuanță secundară de gradient.
 */
export function shiftHexColor(hex, amount = 28) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return '#7c5a7e';
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '#7c5a7e';
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Generează stilul CSS al banner-ului (culoare simplă, gradient sau textură discretă).
 */
export function getBannerBackgroundStyle(baseColor, patternId = 'gradient') {
  const safeColor = baseColor || DEFAULT_BANNER_COLOR;
  const preset = PRESET_BANNERS.find((p) => p.color.toLowerCase() === safeColor.toLowerCase());
  const secondary = preset?.secondary || shiftHexColor(safeColor, 32);

  if (patternId === 'solid') {
    return { backgroundColor: safeColor, backgroundImage: 'none' };
  }
  if (patternId === 'dots') {
    return {
      backgroundColor: safeColor,
      backgroundImage: `radial-gradient(rgba(255,255,255,0.22) 1.5px, transparent 1.5px), linear-gradient(135deg, ${safeColor} 0%, ${secondary} 100%)`,
      backgroundSize: '18px 18px, 100% 100%',
    };
  }
  if (patternId === 'grid') {
    return {
      backgroundColor: safeColor,
      backgroundImage: `linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(135deg, ${safeColor} 0%, ${secondary} 100%)`,
      backgroundSize: '22px 22px, 22px 22px, 100% 100%',
    };
  }
  return {
    backgroundColor: safeColor,
    backgroundImage: `linear-gradient(135deg, ${safeColor} 0%, ${secondary} 100%)`,
  };
}

/**
 * Construiește exclusiv badge-urile reale ale contului.
 */
export function getUserBadges(currentUser) {
  const badges = [];
  const admin = isAdminUser(currentUser);
  const roleLabel = currentUser?.role ? String(currentUser.role).trim() : 'Membru';

  badges.push({
    id: 'role',
    label: admin ? 'Admin Workspace' : roleLabel,
    color: admin ? '#5a3d5c' : '#475569',
    bg: admin ? '#f6eff7' : '#f1f5f9',
    border: admin ? '#e2cce4' : '#e2e8f0',
    isAdmin: admin,
  });

  if (currentUser?.googleSynced || currentUser?.googleId) {
    badges.push({
      id: 'google',
      label: 'Google Calendar Sincronizat',
      color: '#059669',
      bg: '#ecfdf5',
      border: '#a7f3d0',
      isAdmin: false,
    });
  }

  return badges;
}

/**
 * Citește în siguranță întregul profil local al utilizatorului curent.
 */
export function readProfileSnapshot(uid, currentUser) {
  const username = currentUser?.username || currentUser?.email || 'User';

  let status = STATUS_LIST[0];
  try {
    const rawStatus = JSON.parse(localStorage.getItem(statusStorageKey(uid)));
    if (rawStatus?.id) {
      status = STATUS_LIST.find((s) => s.id === rawStatus.id) || STATUS_LIST[0];
    }
  } catch { /* fallback default */ }

  let notifPrefs = { ...DEFAULT_NOTIF_PREFS };
  try {
    const rawPrefs = JSON.parse(localStorage.getItem(notifPrefsStorageKey(uid)));
    if (rawPrefs && typeof rawPrefs === 'object') {
      notifPrefs = { ...DEFAULT_NOTIF_PREFS, ...rawPrefs };
    }
  } catch { /* fallback default */ }

  const safeGet = (key, fallback = '') => {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  };

  return {
    displayName: safeGet(displayNameStorageKey(uid), '') || username,
    rawDisplayName: safeGet(displayNameStorageKey(uid), ''),
    pronouns: safeGet(pronounsStorageKey(uid), ''),
    statusNote: safeGet(statusNoteStorageKey(uid), ''),
    bannerColor: safeGet(bannerColorKey(uid), DEFAULT_BANNER_COLOR) || DEFAULT_BANNER_COLOR,
    bannerStyle: safeGet(bannerStyleKey(uid), 'gradient') || 'gradient',
    avatar: safeGet(avatarStorageKey(uid), null),
    memberSince: safeGet(memberSinceStorageKey(uid), DEFAULT_MEMBER_SINCE) || DEFAULT_MEMBER_SINCE,
    status,
    notifPrefs,
  };
}

/**
 * Salvează profilul și emite eveniment global pentru sincronizare instantă cu TopBar.
 */
export function saveProfileSnapshot(uid, data) {
  try {
    if (data.displayName !== undefined) localStorage.setItem(displayNameStorageKey(uid), data.displayName.trim());
    if (data.pronouns !== undefined)    localStorage.setItem(pronounsStorageKey(uid), data.pronouns.trim());
    if (data.statusNote !== undefined)  localStorage.setItem(statusNoteStorageKey(uid), data.statusNote.trim());
    if (data.bannerColor !== undefined) localStorage.setItem(bannerColorKey(uid), data.bannerColor);
    if (data.bannerStyle !== undefined) localStorage.setItem(bannerStyleKey(uid), data.bannerStyle);
    if (data.notifPrefs !== undefined) {
      localStorage.setItem(notifPrefsStorageKey(uid), JSON.stringify(data.notifPrefs));
    }
    if (data.avatar !== undefined) {
      if (data.avatar) localStorage.setItem(avatarStorageKey(uid), data.avatar);
      else localStorage.removeItem(avatarStorageKey(uid));
    }
    if (data.status !== undefined) {
      localStorage.setItem(statusStorageKey(uid), JSON.stringify(data.status));
    }
    window.dispatchEvent(new Event('profile_updated'));
    return true;
  } catch {
    return false;
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   CONECTARE CONT GITHUB (strict legare cont, fără proiecte/statistici)
══════════════════════════════════════════════════════════════════════════ */

export function parseGitHubUsername(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let clean = raw.trim();
  clean = clean.replace(/^https?:\/\/(www\.)?github\.com\//i, '');
  clean = clean.replace(/^@/, '').split('/')[0].split('?')[0].trim();
  return clean;
}

export function readGitHubConnection(uid) {
  try {
    const raw = JSON.parse(localStorage.getItem(githubConnStorageKey(uid)) || 'null');
    if (raw?.connected && raw?.username) return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveGitHubConnection(uid, conn) {
  try {
    localStorage.setItem(githubConnStorageKey(uid), JSON.stringify(conn));
    window.dispatchEvent(new Event('profile_updated'));
    return true;
  } catch {
    return false;
  }
}

export function clearGitHubConnection(uid) {
  try {
    localStorage.removeItem(githubConnStorageKey(uid));
    window.dispatchEvent(new Event('profile_updated'));
  } catch { /* ignore */ }
}

/* ══════════════════════════════════════════════════════════════════════════
   PREZENȚĂ MEET ACTIV & COMUTARE AUTOMATĂ PE „NU DERANJA”
══════════════════════════════════════════════════════════════════════════ */

function readCurrentStatusSafe(uid) {
  try {
    const parsed = JSON.parse(localStorage.getItem(statusStorageKey(uid)) || 'null');
    if (parsed?.id) return STATUS_LIST.find((s) => s.id === parsed.id) || STATUS_LIST[0];
  } catch { /* fallback */ }
  return STATUS_LIST[0];
}

export function readActiveMeetSession(uid, now = new Date()) {
  if (!uid) return null;
  try {
    const raw = JSON.parse(localStorage.getItem(activeMeetSessionKey(uid)) || 'null');
    if (!raw) return null;
    const today = getLocalDateKey(now);
    const nowHM = now.toTimeString().substring(0, 5);
    if (raw.date && raw.date !== today) {
      localStorage.removeItem(activeMeetSessionKey(uid));
      return null;
    }
    if (raw.endTime && nowHM > raw.endTime) {
      localStorage.removeItem(activeMeetSessionKey(uid));
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

function applyAutoDndStatus(uid) {
  const current = readCurrentStatusSafe(uid);
  const dndStatus = STATUS_LIST.find((s) => s.id === 'dnd') || STATUS_LIST[2];
  try {
    if (!localStorage.getItem(preMeetStatusKey(uid))) {
      localStorage.setItem(preMeetStatusKey(uid), JSON.stringify(current));
    }
    if (current.id !== 'dnd') {
      localStorage.setItem(statusStorageKey(uid), JSON.stringify(dndStatus));
      window.dispatchEvent(new Event('profile_updated'));
    }
  } catch { /* ignore */ }
}

function restorePreMeetStatusIfNeeded(uid) {
  try {
    const rawPrev = localStorage.getItem(preMeetStatusKey(uid));
    if (!rawPrev) return;
    localStorage.removeItem(preMeetStatusKey(uid));
    const current = readCurrentStatusSafe(uid);
    if (current.id === 'dnd') {
      const parsedPrev = JSON.parse(rawPrev);
      const restored = STATUS_LIST.find((s) => s.id === parsedPrev?.id) || STATUS_LIST[0];
      localStorage.setItem(statusStorageKey(uid), JSON.stringify(restored));
      window.dispatchEvent(new Event('profile_updated'));
    }
  } catch { /* ignore */ }
}

/**
 * Marchează intrarea utilizatorului într-un Meet și trece automat statusul pe „Nu deranja”.
 */
export function enterMeetSession(uid, meetInfo = {}) {
  if (!uid) return;
  const session = {
    id: meetInfo.id || `manual-meet-${Date.now()}`,
    title: meetInfo.title || 'Ședință Google Meet',
    meetLink: meetInfo.meetLink || 'https://meet.google.com/new',
    date: meetInfo.date || getLocalDateKey(),
    endTime: meetInfo.endTime || '',
    startedAt: new Date().toISOString(),
    source: meetInfo.source || 'manual',
  };
  try {
    localStorage.removeItem(dismissedMeetKey(uid));
    localStorage.setItem(activeMeetSessionKey(uid), JSON.stringify(session));
  } catch { /* ignore */ }
  applyAutoDndStatus(uid);
  window.dispatchEvent(new CustomEvent('meet_presence_updated', { detail: session }));
}

/**
 * Închide starea de Meet activ și revine la statusul anterior (ex: Online).
 */
export function leaveMeetSession(uid, meetId = null) {
  if (!uid) return;
  try {
    localStorage.removeItem(activeMeetSessionKey(uid));
    if (meetId) {
      localStorage.setItem(dismissedMeetKey(uid), String(meetId));
    }
  } catch { /* ignore */ }
  restorePreMeetStatusIfNeeded(uid);
  window.dispatchEvent(new CustomEvent('meet_presence_updated', { detail: null }));
}

/**
 * Verifică dacă utilizatorul are în acest moment o ședință Meet activă (programată sau accesată)
 * și sincronizează automat starea pe „Nu deranja”, respectiv revine la terminarea ședinței.
 */
export function syncScheduledMeetPresence(uid, currentUser, events = [], now = new Date()) {
  if (!uid) return null;

  const manualSession = readActiveMeetSession(uid, now);
  const todayKey = getLocalDateKey(now);
  const nowHM = now.toTimeString().substring(0, 5);
  const userEmail = (currentUser?.email || '').trim().toLowerCase();

  let dismissedId = null;
  try { dismissedId = localStorage.getItem(dismissedMeetKey(uid)); } catch { /* ignore */ }

  const liveScheduled = (Array.isArray(events) ? events : []).find((ev) => {
    const evDate = ev.date || ev.eventDate;
    if (evDate !== todayKey || ev.allDay || ev.isDelayed) return false;
    const hasMeet = Boolean(ev.meetLink || ev.hasVideoMeet || ev.hasGoogleMeet);
    if (!hasMeet) return false;
    const start = ev.startTime || '';
    const end = ev.endTime || '23:59';
    if (!start || nowHM < start || nowHM > end) return false;

    const isCreator = ev.userId && String(ev.userId) === String(uid);
    const isInvited = userEmail && ev.attendees && String(ev.attendees).toLowerCase().includes(userEmail);
    const isLocalOwner = !ev.userId && !ev.isGoogle;
    return Boolean(isCreator || isInvited || isLocalOwner);
  });

  if (manualSession) {
    applyAutoDndStatus(uid);
    return manualSession;
  }

  if (liveScheduled) {
    const schedId = String(liveScheduled.id || liveScheduled.backendId || liveScheduled.title);
    if (dismissedId !== schedId) {
      applyAutoDndStatus(uid);
      return {
        id: schedId,
        title: liveScheduled.title || 'Ședință în desfășurare',
        meetLink: liveScheduled.meetLink || 'https://meet.google.com/new',
        date: todayKey,
        endTime: liveScheduled.endTime || '',
        source: 'scheduled',
      };
    }
    return null;
  }

  try { localStorage.removeItem(dismissedMeetKey(uid)); } catch { /* ignore */ }
  restorePreMeetStatusIfNeeded(uid);
  return null;
}

/* ══════════════════════════════════════════════════════════════════════════
   ACCOUNT SWITCHER STIL INSTAGRAM (comutare rapidă între conturi conectate)
══════════════════════════════════════════════════════════════════════════ */

export function getSavedAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_ACCOUNTS_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((acc) => acc && acc.id && acc.username) : [];
  } catch {
    return [];
  }
}

export function rememberSavedAccount(userObj) {
  if (!userObj?.id || !userObj?.username) return getSavedAccounts();
  const sanitized = {
    id: userObj.id,
    username: userObj.username,
    email: userObj.email || '',
    role: userObj.role || 'User',
    hasAdminAccess: Boolean(userObj.hasAdminAccess),
    googleId: userObj.googleId || null,
    googleSynced: Boolean(userObj.googleSynced || userObj.googleId),
    lastUsedAt: new Date().toISOString(),
  };

  try {
    const existing = getSavedAccounts();
    const filtered = existing.filter((a) => String(a.id) !== String(sanitized.id));
    const next = [sanitized, ...filtered];
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [sanitized];
  }
}

export function removeSavedAccount(userId) {
  try {
    const next = getSavedAccounts().filter((a) => String(a.id) !== String(userId));
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

/**
 * Redimensionează automat o imagine avatar încărcată la max 256x256 WEBP
 * pentru a evita depășirea cotei localStorage.
 */
export function compressAvatarImage(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Nu s-a putut citi fișierul selectat.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Fișierul selectat nu este o imagine validă.'));
      img.onload = () => {
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(ev.target.result);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.88));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}
