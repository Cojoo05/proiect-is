import { API_BASE_URL } from '../config.js';

const CAL_API = `${API_BASE_URL}/api/calendar`;
const NOTIF_API = `${API_BASE_URL}/api/notifications`;

export async function fetchAllCalendarEvents() {
  const res = await fetch(`${CAL_API}/events`);
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function fetchProjectCalendarEvents(projectId) {
  if (!projectId) return [];
  const res = await fetch(`${CAL_API}/project/${projectId}`);
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function createCalendarEvent(payload) {
  const res = await fetch(`${CAL_API}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function updateCalendarEvent(eventId, payload) {
  if (!eventId) return null;
  const res = await fetch(`${CAL_API}/events/${eventId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function deleteCalendarEvent(eventId) {
  if (!eventId) return false;
  const res = await fetch(`${CAL_API}/events/${eventId}`, { method: 'DELETE' });
  return res.ok;
}

export async function sendMeetingInviteEmails(payload) {
  const res = await fetch(`${CAL_API}/send-invite-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function sendCalendarInviteNotifications(payload) {
  const res = await fetch(`${NOTIF_API}/calendar-invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function fetchGoogleCalendarEvents(accessToken, timeMin, timeMax) {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (res.status === 401) {
    const err = new Error('Token expirat');
    err.status = 401;
    throw err;
  }
  if (!res.ok) return { items: [] };
  return res.json();
}

export async function createGoogleCalendarEvent(accessToken, eventBody) {
  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventBody),
    }
  );
  return res.ok;
}
