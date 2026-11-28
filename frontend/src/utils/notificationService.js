import { getLocalDateKey } from './profileUtils.js';

/**
 * Verifică statusul permisiunii Notification API în browserul curent.
 */
export function getBrowserNotificationPermission() {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

/**
 * Solicită utilizatorului permisiunea pentru notificări native în browser.
 */
export async function requestBrowserNotificationPermission() {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission || 'default';
  }
}

/**
 * Decide dacă o alertă (audio / browser / memento) trebuie livrată conform statusului și preferințelor.
 */
export function shouldDeliverAlert({ statusId = 'online', notifPrefs = {}, kind = 'sound' } = {}) {
  const prefs = {
    soundEnabled: true,
    meetingAlerts: true,
    browserNotifications: true,
    muteOnDnd: true,
    ...(notifPrefs || {}),
  };

  if (statusId === 'dnd' && prefs.muteOnDnd) {
    return false;
  }

  if (kind === 'sound') return Boolean(prefs.soundEnabled);
  if (kind === 'browser') return Boolean(prefs.browserNotifications);
  if (kind === 'meeting') return Boolean(prefs.meetingAlerts);
  return true;
}

/**
 * Redă un semnal audio discret folosind Web Audio API (fără fișiere MP3 externe).
 * Returnează true dacă sunetul a fost redat cu succes.
 */
export function playNotificationChime(kind = 'message') {
  if (typeof window === 'undefined') return false;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tones =
      kind === 'meeting'
        ? [
            { freq: 587.33, start: 0, duration: 0.14 },
            { freq: 783.99, start: 0.12, duration: 0.18 },
            { freq: 987.77, start: 0.25, duration: 0.24 },
          ]
        : [
            { freq: 659.25, start: 0, duration: 0.12 },
            { freq: 880.0, start: 0.1, duration: 0.18 },
          ];

    tones.forEach(({ freq, start, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.075, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });

    window.setTimeout(() => {
      try { ctx.close(); } catch { /* ignore */ }
    }, 900);
    return true;
  } catch {
    return false;
  }
}

/**
 * Afișează o notificare nativă de browser dacă permisiunea este acordată.
 */
export function triggerDesktopNotification({ title, body, tag, onClick } = {}) {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return null;
  if (Notification.permission !== 'granted' || !title) return null;

  try {
    const notif = new Notification(title, {
      body: body || '',
      tag: tag || undefined,
      silent: true,
    });
    if (typeof onClick === 'function') {
      notif.onclick = () => {
        try { window.focus(); } catch { /* ignore */ }
        onClick();
        notif.close();
      };
    }
    return notif;
  } catch {
    return null;
  }
}

/**
 * Convertește un șir HH:MM în minute de la miezul nopții.
 */
export function parseTimeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return null;
  const [hStr, mStr] = hhmm.trim().split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Identifică ședințele care încep în următoarele `windowMinutes` minute (implicit 10 min)
 * și pentru care nu s-a emis încă un memento.
 */
export function findUpcomingMeetingReminders(
  events = [],
  uid,
  userEmail = '',
  now = new Date(),
  alertedIds = new Set(),
  windowMinutes = 10
) {
  if (!Array.isArray(events) || !uid) return [];
  const todayKey = getLocalDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const normalizedEmail = (userEmail || '').trim().toLowerCase();

  return events
    .filter((ev) => {
      const evDate = ev.date || ev.eventDate;
      if (evDate !== todayKey || ev.allDay || ev.isDelayed || ev.completed) return false;
      const startMin = parseTimeToMinutes(ev.startTime);
      if (startMin === null) return false;

      const diff = startMin - nowMinutes;
      if (diff < 0 || diff > windowMinutes) return false;

      const evId = String(ev.id || ev.backendId || `${ev.title}-${ev.startTime}`);
      if (alertedIds.has(evId)) return false;

      const isCreator = ev.userId && String(ev.userId) === String(uid);
      const isInvited =
        normalizedEmail && ev.attendees && String(ev.attendees).toLowerCase().includes(normalizedEmail);
      const isLocalOwner = !ev.userId && !ev.isGoogle;
      return Boolean(isCreator || isInvited || isLocalOwner);
    })
    .map((ev) => {
      const startMin = parseTimeToMinutes(ev.startTime);
      const minutesUntil = Math.max(0, startMin - nowMinutes);
      return {
        id: String(ev.id || ev.backendId || `${ev.title}-${ev.startTime}`),
        title: ev.title || 'Ședință programată',
        startTime: ev.startTime,
        endTime: ev.endTime || '',
        meetLink: ev.meetLink || (ev.hasVideoMeet || ev.hasGoogleMeet ? 'https://meet.google.com/new' : ''),
        minutesUntil,
      };
    });
}

const alertedStorageKey = (uid) => `meeting_reminders_alerted_${uid || 'guest'}_${getLocalDateKey()}`;

export function getAlertedMeetingIds(uid) {
  if (typeof sessionStorage === 'undefined') return new Set();
  try {
    const raw = JSON.parse(sessionStorage.getItem(alertedStorageKey(uid)) || '[]');
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

export function markMeetingReminderAlerted(uid, meetId) {
  if (typeof sessionStorage === 'undefined' || !meetId) return;
  try {
    const current = getAlertedMeetingIds(uid);
    current.add(String(meetId));
    sessionStorage.setItem(alertedStorageKey(uid), JSON.stringify([...current]));
  } catch { /* ignore */ }
}
