(() => {
  "use strict";
  const fixtures = window.IC_SESSION_DATA;
  const sessionRecords = window.IC_SESSIONS;
  const DEMO_TODAY = "2026-10-15";
  const DAILY_REFERENCE_MINUTES = 120;
  const apps = fixtures.apps;
  const appIds = new Set(apps.map(app => app.id));

  const pad = n => String(n).padStart(2, "0");
  function parseDate(iso) {
    if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
  }
  function localToday() {
    const now = new Date();
    return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  }
  const isFuture = iso => iso > localToday();
  const secondsOf = s => s.actualSeconds ?? Math.round(s.actualMinutes * 60);
  const overrun = s => (secondsOf(s) - s.intendedMinutes * 60) / 60;
  const isMinutes = n => Number.isInteger(n) && n > 0 && n <= 24 * 60;
  const isClock = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || "");

  function isValidCompleted(s) {
    return s && typeof s === "object" &&
      typeof s.id === "string" && s.id.length > 0 &&
      appIds.has(s.appId) && parseDate(s.date) && !isFuture(s.date) &&
      isClock(s.startedAt) && typeof s.reason === "string" && s.reason.length > 0 &&
      isMinutes(s.intendedMinutes) && Number.isFinite(s.actualMinutes) && s.actualMinutes >= 0 &&
      Number.isSafeInteger(secondsOf(s)) && secondsOf(s) >= 0;
  }

  function readCompleted() {
    try {
      return sessionRecords.readHistory().filter(isValidCompleted).map(s => ({
        ...s,
        actualMinutes: secondsOf(s) / 60,
        completedInDemo: true
      }));
    } catch {
      return [];
    }
  }

  function usageDate() {
    const latest = readCompleted().reduce((date, session) => session.date > date ? session.date : date, "");
    return latest || (isFuture(DEMO_TODAY) ? localToday() : DEMO_TODAY);
  }

  const byDateThenTime = (a, b) => a.date.localeCompare(b.date) || (a.startedAt || "").localeCompare(b.startedAt || "");

  function sessions() {
    return fixtures.sessions
      .filter(s => s.date <= DEMO_TODAY && !isFuture(s.date))
      .concat(readCompleted())
      .sort(byDateThenTime);
  }

  const sessionById = id => sessions().find(s => s.id === id) || null;
  const sessionsOn = iso => sessions().filter(s => s.date === iso);

  function usageOn(iso) {
    const list = sessionsOn(iso);
    const perApp = apps.map(app => ({
      ...app,
      actualMinutes: list.filter(s => s.appId === app.id).reduce((sum, s) => sum + secondsOf(s), 0) / 60
    }));
    return { date: iso, sessions: list, apps: perApp, totalMinutes: list.reduce((sum, s) => sum + secondsOf(s), 0) / 60 };
  }

  function formatDuration(minutes) {
    const seconds = Math.round(minutes * 60);
    const wholeMinutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    if (!remainder) return wholeMinutes + " min";
    return (wholeMinutes ? wholeMinutes + " min " : "") + remainder + " sec";
  }

  window.IC_DATA = Object.freeze({
    apps,
    demoToday: DEMO_TODAY,
    dailyReferenceMinutes: DAILY_REFERENCE_MINUTES,
    parseDate,
    localToday,
    isFuture,
    overrun,
    formatDuration,
    sessions,
    sessionById,
    sessionsOn,
    usageOn,
    usageDate
  });
})();
