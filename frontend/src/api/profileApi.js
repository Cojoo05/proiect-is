import { API_BASE_URL } from '../config.js';

const USERS_API = `${API_BASE_URL}/api/users`;
const NOTIF_API = `${API_BASE_URL}/api/notifications`;

export async function fetchActiveUsers() {
  const res = await fetch(USERS_API);
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function authenticateUser(username, password) {
  const res = await fetch(`${USERS_API}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return { ok: false, error: errText || 'Nume de utilizator sau parolă incorectă.' };
  }
  return { ok: true };
}

export async function fetchUnreadNotifications(userId) {
  if (!userId) return [];
  const res = await fetch(`${NOTIF_API}/user/${userId}/unread`);
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function markNotificationAsRead(notifId) {
  if (!notifId) return false;
  const res = await fetch(`${NOTIF_API}/${notifId}/read`, { method: 'PUT' });
  return res.ok;
}
