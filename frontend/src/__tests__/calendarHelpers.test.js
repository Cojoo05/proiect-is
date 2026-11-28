import test from 'node:test';
import assert from 'node:assert/strict';

import { formatRelativeDate, getDayName, pad2 } from '../pages/CalendarComponents/calendarTheme.js';

test('pad2 adaugă zero în față pentru o singură cifră', () => {
  assert.equal(pad2(4), '04');
  assert.equal(pad2(12), '12');
});

test('formatRelativeDate returnează etichete corecte în română', () => {
  const refNow = new Date(2026, 10, 28, 15, 0, 0);
  assert.equal(formatRelativeDate('2026-11-28', refNow), 'Astăzi');
  assert.equal(formatRelativeDate('2026-11-29', refNow), 'Mâine');
  assert.equal(formatRelativeDate('2026-11-27', refNow), 'Ieri');
  assert.equal(formatRelativeDate('2026-12-01', refNow), 'În 3 zile');
});

test('getDayName returnează numele zilei în română', () => {
  assert.equal(getDayName('2026-11-28'), 'Sâmbătă');
  assert.equal(getDayName('2026-11-30'), 'Luni');
});
