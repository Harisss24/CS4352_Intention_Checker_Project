(() => {
  "use strict";

  const ACTIVE_KEY = "ic.currentIntention";
  const HISTORY_KEY = "ic.demoSessions";
  const apps = Object.freeze({ instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" });
  const reasons = ["Messages", "Friends", "Entertainment", "Create content"];
  const durations = [5, 10, 15, 30];

  function elapsedSeconds(startedAt, now = Date.now()) {
    return Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000));
  }

  function readHistory() {
    let history;
    try {
      history = JSON.parse(localStorage.getItem(HISTORY_KEY));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    return Array.isArray(history) ? history : [];
  }

  function readActive() {
    try {
      const session = JSON.parse(localStorage.getItem(ACTIVE_KEY));
      const startedAt = Date.parse(session?.createdAt);
      if (session?.status !== "active" || !Object.hasOwn(apps, session.appId)
        || !reasons.includes(session.reason) || !durations.includes(session.intendedMinutes)
        || !Number.isFinite(startedAt) || startedAt > Date.now()) return null;

      // Sessions saved by older versions did not have IDs.
      const id = typeof session.id === "string" && session.id
        ? session.id
        : `session-${session.appId}-${startedAt}`;
      if (readHistory().some(record => record?.id === id)) return null;
      return { ...session, id };
    } catch {
      return null;
    }
  }

  function start(appId, reason, intendedMinutes) {
    const now = Date.now();
    const id = globalThis.crypto?.randomUUID?.() ?? `session-${now}-${Math.random().toString(36).slice(2)}`;
    const session = { id, appId, reason, intendedMinutes, createdAt: new Date(now).toISOString(), status: "active" };
    try {
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(session));
      return { session, saved: true };
    } catch {
      return { session, saved: false };
    }
  }

  function findCompleted(id) {
    try {
      return readHistory().find(record => record?.id === id);
    } catch {
      return undefined;
    }
  }

  function buildRecord(session, endedAt) {
    const startDate = new Date(session.createdAt);
    const pad = value => String(value).padStart(2, "0");
    const actualSeconds = elapsedSeconds(session.createdAt, endedAt);
    return {
      id: session.id,
      appId: session.appId,
      date: `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())}`,
      startedAt: `${pad(startDate.getHours())}:${pad(startDate.getMinutes())}`,
      reason: session.reason,
      intendedMinutes: session.intendedMinutes,
      actualMinutes: actualSeconds / 60,
      actualSeconds,
      endedAt: new Date(endedAt).toISOString()
    };
  }

  function complete(record) {
    // Capture the active ID before writing the record. A completed ID stops being resumable.
    const activeId = readActive()?.id;
    try {
      const history = readHistory();
      const existing = history.find(entry => entry?.id === record.id);
      if (existing) return existing;
      localStorage.setItem(HISTORY_KEY, JSON.stringify([...history, record]));
    } catch {
      return null;
    }
    if (activeId === record.id) {
      // The history record still suppresses Resume if removing the active key fails.
      try { localStorage.removeItem(ACTIVE_KEY); } catch {}
    }
    return record;
  }

  window.IC_SESSIONS = Object.freeze({
    apps, activeKey: ACTIVE_KEY, historyKey: HISTORY_KEY,
    elapsedSeconds, readActive, readHistory, start, findCompleted, buildRecord, complete
  });
})();
