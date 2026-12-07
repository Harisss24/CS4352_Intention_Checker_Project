(() => {
  "use strict";
  const fixtures = window.IC_SESSION_DATA;
  const STORAGE_KEY = "ic.demoSessions";
  const DEMO_TODAY = "2026-10-15";
  const DAILY_REFERENCE_MINUTES = 120;
  const apps = fixtures.apps;
  const appIds = new Set(apps.map(app => app.id));

  const pad = n => String(n).padStart(2, "0");
  function parseDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return null;
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
  }
  const isFuture = iso => iso > DEMO_TODAY;
  const overrun = s => s.actualMinutes - s.intendedMinutes;
  const isMinutes = n => Number.isInteger(n) && n > 0 && n <= 24 * 60;
  const isClock = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || "");

  function isValidCompleted(s) {
    return s && typeof s === "object" &&
      typeof s.id === "string" && s.id.startsWith("demo-") &&
      appIds.has(s.appId) && parseDate(s.date) && !isFuture(s.date) &&
      isClock(s.startedAt) && typeof s.reason === "string" && s.reason.length > 0 &&
      isMinutes(s.intendedMinutes) && isMinutes(s.actualMinutes);
  }

  function readCompleted() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(parsed) ? parsed.filter(isValidCompleted) : [];
    } catch (_) {
      return [];
    }
  }

  const byDateThenTime = (a, b) => a.date.localeCompare(b.date) || (a.startedAt || "").localeCompare(b.startedAt || "");

  function sessions() {
    return fixtures.sessions
      .filter(s => !isFuture(s.date))
      .concat(readCompleted())
      .sort(byDateThenTime);
  }

  const sessionById = id => sessions().find(s => s.id === id) || null;
  const sessionsOn = iso => sessions().filter(s => s.date === iso);

  function usageOn(iso) {
    const list = sessionsOn(iso);
    const perApp = apps.map(app => ({
      ...app,
      actualMinutes: list.filter(s => s.appId === app.id).reduce((sum, s) => sum + s.actualMinutes, 0)
    }));
    return { date: iso, sessions: list, apps: perApp, totalMinutes: perApp.reduce((sum, a) => sum + a.actualMinutes, 0) };
  }

  function addCompletedSession({ appId, reason, intendedMinutes, actualMinutes, startedAt }) {
    const when = new Date(startedAt || Date.now());
    const session = {
      id: "demo-" + when.getTime(),
      appId,
      date: DEMO_TODAY,
      startedAt: pad(when.getHours()) + ":" + pad(when.getMinutes()),
      reason,
      intendedMinutes,
      actualMinutes,
      note: "Completed in this demo"
    };
    if (!isValidCompleted(session)) return null;
    try {
      const list = readCompleted().filter(s => s.id !== session.id);
      list.push(session);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return session;
    } catch (_) {
      return null;
    }
  }

  window.IC_DATA = Object.freeze({
    apps,
    demoToday: DEMO_TODAY,
    dailyReferenceMinutes: DAILY_REFERENCE_MINUTES,
    parseDate,
    isFuture,
    overrun,
    sessions,
    sessionById,
    sessionsOn,
    usageOn,
    addCompletedSession
  });
})();
