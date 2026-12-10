// Rule tests for js/insights-rules.js (Issue #18). Run: node --test tests/insights-rules.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

// session-data.js is a browser script that writes to window.IC_SESSION_DATA.
global.window = {};
require(path.join(__dirname, '../js/session-data.js'));
const data = global.window.IC_SESSION_DATA;
delete global.window;
const insights = require(path.join(__dirname, '../js/insights-rules.js'));

const sessionsFor = appId => data.sessions.filter(s => s.appId === appId);
const ids = list => list.map(item => item.id);
const session = (startedAt, intendedMinutes, actualMinutes, reason = 'Messages', date = '2026-10-01') =>
  ({ id: date + startedAt, appId: 'instagram', date, startedAt, reason, intendedMinutes, actualMinutes });

test('Instagram demo data: on-plan content creation is celebrated and Entertainment is flagged', () => {
  const r = insights.analyze(sessionsFor('instagram'), 'Instagram');
  assert.deepEqual(ids(r.wins), ['steady-reason']);
  assert.deepEqual(ids(r.alerts), ['reason']);
  assert.equal(r.alerts[0].reason, 'Entertainment');
  assert.equal(r.recommendations[0].id, 'plan-reason');
});

test('Recent on-plan sessions earn an improvement and streak message', () => {
  const list = [
    session('14:00', 10, 30, 'Entertainment', '2026-10-01'),
    session('14:00', 10, 20, 'Entertainment', '2026-10-02'),
    session('14:00', 10, 9, 'Messages', '2026-10-03'),
    session('14:00', 10, 8, 'Messages', '2026-10-04')
  ];
  const wins = ids(insights.analyze(list, 'Instagram').wins);
  assert.ok(wins.includes('improving'));
  assert.ok(wins.includes('streak'));
});

test('TikTok demo data: late-night use and frequent overruns raise alerts', () => {
  const r = insights.analyze(sessionsFor('tiktok'), 'TikTok');
  assert.deepEqual(ids(r.alerts), ['night', 'reason', 'often-over', 'long']);
  assert.match(r.alerts[0].detail, /^3 of 9 sessions started after 9 PM/);
  assert.equal(r.recommendations.length, insights.RULES.maxRecommendations);
  assert.equal(r.recommendations[0].id, 'wind-down');
  assert.equal(r.activities[0].id, 'read', 'wind-down recommendation should suggest reading first');
});

test('night rule wraps past midnight', () => {
  const r = insights.analyze([session('23:30', 10, 20), session('01:15', 10, 25, 'Messages', '2026-10-02')], 'Instagram');
  assert.ok(ids(r.alerts).includes('night'));
});

test('all sessions on plan: no alerts, a "keep going" recommendation, still a win', () => {
  const r = insights.analyze([session('10:00', 15, 10), session('14:00', 15, 15, 'Messages', '2026-10-02')], 'Instagram');
  assert.deepEqual(r.alerts, []);
  assert.deepEqual(ids(r.recommendations), ['keep-going']);
  assert.ok(r.wins.length >= 1);
});

test('every session over: still ends with an encouraging message', () => {
  const r = insights.analyze([session('10:00', 5, 20, 'A'), session('14:00', 5, 20, 'B', '2026-10-02')], 'Instagram');
  assert.deepEqual(ids(r.wins), ['awareness']);
});

test('no sessions: returns empty results without throwing', () => {
  const r = insights.analyze([], 'Instagram');
  assert.equal(r.stats, null);
  assert.deepEqual([r.alerts, r.wins, r.recommendations], [[], [], []]);
  assert.equal(r.activities.length, 5);
});

test('suggests every alternative activity from the issue, exactly one highlighted', () => {
  const r = insights.analyze(sessionsFor('instagram'), 'Instagram');
  assert.deepEqual(ids(r.activities).sort(), ['break', 'exercise', 'read', 'study', 'walk']);
  assert.equal(r.activities.filter(a => a.suggested).length, 1);
  assert.equal(r.activities[0].suggested, true);
});

test('language stays supportive and nonjudgmental for every app', () => {
  const judgmental = /\b(bad|fail\w*|addict\w*|lazy|wast\w*|should|must|stop|never|too much)\b/i;
  for (const app of data.apps) {
    const r = insights.analyze(sessionsFor(app.id), app.name);
    for (const item of [...r.alerts, ...r.wins, ...r.recommendations, ...r.activities]) {
      assert.doesNotMatch(item.title + ' ' + item.detail, judgmental, app.name + ': ' + item.title);
    }
  }
});

test('analyze does not reorder or mutate the shared demo data', () => {
  const before = JSON.stringify(data.sessions);
  insights.analyze(data.sessions.slice(), 'All');
  assert.equal(JSON.stringify(data.sessions), before);
});

test('compareApps summarizes each app', () => {
  const rows = insights.compareApps(data.sessions, data.apps);
  const tiktok = rows.find(r => r.app.id === 'tiktok');
  assert.deepEqual([tiktok.overCount, tiktok.count], [7, 9]);
});
