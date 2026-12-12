const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadData() {
  const now = new Date(2026, 11, 8, 14, 5).getTime();
  class TestDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [now]));
    }
    static now() { return now; }
  }
  const entries = new Map();
  const window = {};
  const localStorage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key)
  };
  const context = vm.createContext({ window, localStorage, Date: TestDate });
  for (const file of ['session-storage.js', 'session-data.js', 'data.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', file), 'utf8'), context, { filename: file });
  }
  return { now, data: window.IC_DATA, records: window.IC_SESSIONS, localStorage };
}

test('saved timer records appear on their local date, including sessions under a minute', () => {
  const { now, data, records } = loadData();
  assert.equal(data.usageDate(), data.demoToday);
  const original = data.usageOn(data.demoToday);
  assert.equal(original.totalMinutes, 65);

  const { session } = records.start('instagram', 'Messages', 10);
  const record = records.buildRecord(session, now + 45_000);
  records.complete(record);
  records.complete(record);

  assert.equal(data.usageDate(), '2026-12-08');
  assert.equal(data.usageOn('2026-12-08').sessions.length, 1);
  assert.equal(data.usageOn('2026-12-08').totalMinutes, 0.75);
  assert.equal(data.usageOn(data.demoToday).totalMinutes, original.totalMinutes);
  assert.equal(data.formatDuration(data.sessionById(record.id).actualMinutes), '45 sec');
  assert.equal(data.formatDuration(-data.overrun(record)), '9 min 15 sec');
  assert.equal(records.readActive(), null);
});

test('older demo records still load and future records do not appear in history', () => {
  const { data, localStorage } = loadData();
  const session = { appId: 'tiktok', reason: 'Messages', intendedMinutes: 5, startedAt: '14:05' };
  localStorage.setItem('ic.demoSessions', JSON.stringify([
    { ...session, id: 'demo-1', date: '2026-10-15', actualMinutes: 2 },
    { ...session, id: 'short', date: '2026-12-08', actualMinutes: 0, actualSeconds: 0 },
    { ...session, id: 'future', date: '2026-12-09', actualMinutes: 2 }
  ]));
  assert.equal(data.sessionById('demo-1').actualMinutes, 2);
  assert.equal(data.sessionById('short').actualMinutes, 0);
  assert.equal(data.sessionById('future'), null);
  assert.equal(data.isFuture('2026-10-16'), false);
  assert.equal(data.sessionsOn('2026-10-16').length, 0);
  assert.equal(data.isFuture('2026-12-09'), true);
});

test('custom active intentions validate, persist, and update without resetting identity or start time', () => {
  const { now, records, localStorage, data } = loadData();
  const { session, saved } = records.start('instagram', '  Check   a club update  ', 47);
  assert.equal(saved, true);
  assert.equal(session.reason, 'Check a club update');
  assert.equal(session.intendedMinutes, 47);
  assert.equal(records.readActive().id, session.id);

  const updated = records.updateActive(session.id, 'Finish project notes', 120);
  assert.equal(updated.saved, true);
  assert.equal(updated.session.id, session.id);
  assert.equal(updated.session.createdAt, session.createdAt);
  assert.equal(updated.session.reason, 'Finish project notes');
  assert.equal(updated.session.intendedMinutes, 120);

  const record = records.buildRecord(updated.session, now + 90_000);
  records.complete(record);
  const stored = data.sessionById(session.id);
  assert.equal(stored.reason, 'Finish project notes');
  assert.equal(stored.intendedMinutes, 120);
  assert.equal(stored.actualMinutes, 1.5);
  assert.equal(records.readActive(), null);
  assert.ok(localStorage.getItem('ic.demoSessions'));
});

test('custom intention validation rejects invalid durations and reasons while retaining legacy preset sessions', () => {
  const { records, localStorage } = loadData();
  for (const minutes of [0, -1, 1.5, 241, 'not-a-number']) {
    assert.equal(records.validMinutes(minutes), 0);
    assert.equal(records.start('instagram', 'Messages', minutes).session, null);
  }
  assert.equal(records.validMinutes(1), 1);
  assert.equal(records.validMinutes(240), 240);
  assert.equal(records.normalizeReason('  A   valid reason '), 'A valid reason');
  assert.equal(records.normalizeReason(''), '');
  assert.equal(records.normalizeReason('x'.repeat(81)), '');

  localStorage.setItem('ic.currentIntention', JSON.stringify({
    id: 'legacy-active', appId: 'tiktok', reason: 'Messages', intendedMinutes: 10,
    createdAt: new Date(2026, 11, 8, 14, 0).toISOString(), status: 'active'
  }));
  assert.equal(records.readActive().id, 'legacy-active');
});
