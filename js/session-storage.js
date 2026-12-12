(() => {
  "use strict";

  const ACTIVE_KEY = "ic.currentIntention";
  const HISTORY_KEY = "ic.demoSessions";
  const apps = Object.freeze({ instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" });
  const reasons = ["Messages", "Friends", "Entertainment", "Create content"];
  const durations = [5, 10, 15, 30];

  // Intentions may use one of the guided choices or a concise user-provided reason.
  // Keep this contract here so an active session can be restored and updated safely.
  function normalizeReason(value) {
    const normalized = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
    return normalized.length >= 1 && normalized.length <= 80 ? normalized : "";
  }

  function validMinutes(value) {
    const minutes = Number(value);
    return Number.isInteger(minutes) && minutes >= 1 && minutes <= 240 ? minutes : 0;
  }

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
      const reason = normalizeReason(session?.reason);
      const intendedMinutes = validMinutes(session?.intendedMinutes);
      if (session?.status !== "active" || !Object.hasOwn(apps, session.appId)
        || !reason || !intendedMinutes
        || !Number.isFinite(startedAt) || startedAt > Date.now()) return null;

      // Sessions saved by older versions did not have IDs.
      const id = typeof session.id === "string" && session.id
        ? session.id
        : `session-${session.appId}-${startedAt}`;
      if (readHistory().some(record => record?.id === id)) return null;
      return { ...session, id, reason, intendedMinutes };
    } catch {
      return null;
    }
  }

  function start(appId, reason, intendedMinutes) {
    reason = normalizeReason(reason);
    intendedMinutes = validMinutes(intendedMinutes);
    if (!Object.hasOwn(apps, appId) || !reason || !intendedMinutes) return { session: null, saved: false };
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

  function updateActive(id, reason, intendedMinutes) {
    const active = readActive();
    reason = normalizeReason(reason);
    intendedMinutes = validMinutes(intendedMinutes);
    if (!active || active.id !== id || !reason || !intendedMinutes) return { session: null, saved: false };
    const session = { ...active, reason, intendedMinutes };
    try {
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(session));
      return { session, saved: true };
    } catch {
      return { session: active, saved: false };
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
    reasons, durations, normalizeReason, validMinutes,
    elapsedSeconds, readActive, readHistory, start, updateActive, findCompleted, buildRecord, complete
  });
})();
