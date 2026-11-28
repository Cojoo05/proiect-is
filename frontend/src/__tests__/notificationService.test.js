import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  clear: () => { store.clear(); },
};

const {
  findUpcomingMeetingReminders,
  parseTimeToMinutes,
  shouldDeliverAlert,
} = await import('../utils/notificationService.js');

test('shouldDeliverAlert blochează sunete și notificări când statusul este Nu deranja și muteOnDnd este activ', () => {
  assert.equal(
    shouldDeliverAlert({
      statusId: 'dnd',
      notifPrefs: { soundEnabled: true, browserNotifications: true, muteOnDnd: true },
      kind: 'sound',
    }),
    false
  );

  assert.equal(
    shouldDeliverAlert({
      statusId: 'dnd',
      notifPrefs: { soundEnabled: true, muteOnDnd: false },
      kind: 'sound',
    }),
    true
  );

  assert.equal(
    shouldDeliverAlert({
      statusId: 'online',
      notifPrefs: { soundEnabled: false, browserNotifications: true, muteOnDnd: true },
      kind: 'sound',
    }),
    false
  );
  assert.equal(
    shouldDeliverAlert({
      statusId: 'online',
      notifPrefs: { soundEnabled: false, browserNotifications: true, muteOnDnd: true },
      kind: 'browser',
    }),
    true
  );
});

test('parseTimeToMinutes parsează corect orele valide și respinge valorile invalide', () => {
  assert.equal(parseTimeToMinutes('09:30'), 570);
  assert.equal(parseTimeToMinutes('00:00'), 0);
  assert.equal(parseTimeToMinutes('25:10'), null);
  assert.equal(parseTimeToMinutes('invalid'), null);
});

test('findUpcomingMeetingReminders detectează doar ședințele în următoarele 10 minute', () => {
  const now = new Date(2026, 10, 28, 13, 52, 0);
  const events = [
    {
      id: 'due-soon',
      userId: 5,
      title: 'Review UI',
      eventDate: '2026-11-28',
      startTime: '14:00',
      meetLink: 'https://meet.google.com/new',
    },
    {
      id: 'too-late',
      userId: 5,
      title: 'Mai târziu',
      eventDate: '2026-11-28',
      startTime: '14:30',
    },
    {
      id: 'delayed-ev',
      userId: 5,
      title: 'Amânată',
      eventDate: '2026-11-28',
      startTime: '13:55',
      isDelayed: true,
    },
    {
      id: 'other-user',
      userId: 99,
      title: 'Alt coleg',
      eventDate: '2026-11-28',
      startTime: '13:58',
      attendees: 'coleg@test.com',
    },
    {
      id: 'invited-ev',
      userId: 99,
      title: 'Invitat pe email',
      eventDate: '2026-11-28',
      startTime: '13:59',
      attendees: 'alex@test.com',
    },
  ];

  const reminders = findUpcomingMeetingReminders(events, 5, 'alex@test.com', now, new Set(), 10);
  assert.equal(reminders.length, 2);
  assert.equal(reminders[0].id, 'due-soon');
  assert.equal(reminders[0].minutesUntil, 8);
  assert.equal(reminders[1].id, 'invited-ev');
  assert.equal(reminders[1].minutesUntil, 7);

  // Exclude evenimentele deja alertate
  const afterAlerted = findUpcomingMeetingReminders(
    events,
    5,
    'alex@test.com',
    now,
    new Set(['due-soon', 'invited-ev']),
    10
  );
  assert.equal(afterAlerted.length, 0);
});
