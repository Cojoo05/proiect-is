import test from 'node:test';
import assert from 'node:assert/strict';

// Mock minimalist pentru localStorage și window în mediul Node
function installBrowserMocks() {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
  globalThis.window = {
    dispatchEvent: () => true,
  };
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };
  globalThis.Event = class Event {
    constructor(type) {
      this.type = type;
    }
  };
  return store;
}

installBrowserMocks();

const {
  STATUS_LIST,
  clearGitHubConnection,
  enterMeetSession,
  getBannerBackgroundStyle,
  getLocalDateKey,
  getSavedAccounts,
  getUserBadges,
  leaveMeetSession,
  parseGitHubUsername,
  readGitHubConnection,
  readProfileSnapshot,
  rememberSavedAccount,
  removeSavedAccount,
  saveGitHubConnection,
  saveProfileSnapshot,
  shiftHexColor,
  syncScheduledMeetPresence,
} = await import('../utils/profileUtils.js');

test('STATUS_LIST folosește label-ul Online și include dnd', () => {
  assert.equal(STATUS_LIST[0].id, 'online');
  assert.equal(STATUS_LIST[0].label, 'Online');
  assert.ok(STATUS_LIST.some((s) => s.id === 'dnd' && s.label === 'Nu deranja'));
});

test('getLocalDateKey formatează data locală YYYY-MM-DD', () => {
  const d = new Date(2026, 10, 28, 23, 55, 0);
  assert.equal(getLocalDateKey(d), '2026-11-28');
});

test('getBannerBackgroundStyle suportă toate cele 4 stiluri de banner', () => {
  const solid = getBannerBackgroundStyle('#5a3d5c', 'solid');
  assert.equal(solid.backgroundImage, 'none');

  const gradient = getBannerBackgroundStyle('#5a3d5c', 'gradient');
  assert.ok(gradient.backgroundImage.includes('linear-gradient'));

  const dots = getBannerBackgroundStyle('#1d4ed8', 'dots');
  assert.ok(dots.backgroundImage.includes('radial-gradient'));

  const grid = getBannerBackgroundStyle('#059669', 'grid');
  assert.ok(grid.backgroundImage.includes('linear-gradient(rgba(255,255,255,0.12)'));
  assert.equal(shiftHexColor('#000000', 16), '#101010');
});

test('getUserBadges nu include Core Team Member și reflectă rolul + starea Google', () => {
  const regularBadges = getUserBadges({ role: 'User', googleSynced: false });
  assert.equal(regularBadges.length, 1);
  assert.equal(regularBadges[0].label, 'User');
  assert.ok(!regularBadges.some((b) => b.label.includes('Core Team')));

  const adminSyncedBadges = getUserBadges({ role: 'Admin', hasAdminAccess: true, googleSynced: true });
  assert.equal(adminSyncedBadges.length, 2);
  assert.equal(adminSyncedBadges[0].label, 'Admin Workspace');
  assert.equal(adminSyncedBadges[1].label, 'Google Calendar Sincronizat');
});

test('parseGitHubUsername și conectarea/deconectarea contului GitHub funcționează corect', () => {
  localStorage.clear();
  assert.equal(parseGitHubUsername('@alexcmp20'), 'alexcmp20');
  assert.equal(parseGitHubUsername('https://github.com/alexcmp20/proiect-is?tab=repositories'), 'alexcmp20');

  saveGitHubConnection(7, { connected: true, username: 'alexcmp20', profileUrl: 'https://github.com/alexcmp20' });
  assert.equal(readGitHubConnection(7)?.username, 'alexcmp20');

  clearGitHubConnection(7);
  assert.equal(readGitHubConnection(7), null);
});

test('enterMeetSession & leaveMeetSession comută pe Nu deranja și restaurează statusul anterior', () => {
  localStorage.clear();
  saveProfileSnapshot(1, { status: STATUS_LIST[0] }); // Online

  enterMeetSession(1, { id: 'm-1', title: 'Daily Meet', endTime: '23:59' });
  assert.equal(readProfileSnapshot(1, { id: 1 }).status.id, 'dnd');

  leaveMeetSession(1, 'm-1');
  assert.equal(readProfileSnapshot(1, { id: 1 }).status.id, 'online');
});

test('syncScheduledMeetPresence detectează ședința live a utilizatorului și revine la terminare', () => {
  localStorage.clear();
  saveProfileSnapshot(10, { status: STATUS_LIST[1] }); // Inactiv / Pauză

  const fakeNow = new Date(2026, 10, 28, 14, 15, 0);
  const events = [
    {
      id: 'ev-10',
      userId: 10,
      title: 'Arhitectură Sprint',
      eventDate: '2026-11-28',
      startTime: '14:00',
      endTime: '15:00',
      hasVideoMeet: true,
      meetLink: 'https://meet.google.com/new',
    },
  ];

  const during = syncScheduledMeetPresence(10, { id: 10, email: 'a@test.com' }, events, fakeNow);
  assert.ok(during);
  assert.equal(during.title, 'Arhitectură Sprint');
  assert.equal(readProfileSnapshot(10, { id: 10 }).status.id, 'dnd');

  const afterNow = new Date(2026, 10, 28, 15, 5, 0);
  const after = syncScheduledMeetPresence(10, { id: 10, email: 'a@test.com' }, events, afterNow);
  assert.equal(after, null);
  assert.equal(readProfileSnapshot(10, { id: 10 }).status.id, 'idle');
});

test('rememberSavedAccount și removeSavedAccount gestionează comutarea stil Instagram fără parole', () => {
  localStorage.clear();
  rememberSavedAccount({ id: 1, username: 'alex', email: 'a@test.ro', role: 'Admin', password: 'secret' });
  rememberSavedAccount({ id: 2, username: 'maria', email: 'm@test.ro', role: 'User' });

  const list = getSavedAccounts();
  assert.equal(list.length, 2);
  assert.equal(list[0].username, 'maria');
  assert.equal(list[1].password, undefined);

  const afterRemove = removeSavedAccount(1);
  assert.equal(afterRemove.length, 1);
  assert.equal(afterRemove[0].id, 2);
});
