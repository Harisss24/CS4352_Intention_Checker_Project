(() => {
  "use strict";
  const data = window.IC_DATA;
  const reference = data.dailyReferenceMinutes;
  const list = document.getElementById("app-list");
  const rows = new Map(data.apps.map(app => [
    app.id, list.querySelector('.app-row[href$="app=' + app.id + '"]')
  ]));
  function showUsage() {
    const date = data.usageDate();
    const usage = data.usageOn(date);
    const total = usage.totalMinutes;
    const dateLabel = data.parseDate(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    document.getElementById("usage-date").textContent = dateLabel + (date === data.demoToday ? " · Demo reference date" : "");
    document.getElementById("usage-calendar").href = window.IC_NAV.href("calendar", { date });
    document.getElementById("usage-total").textContent = data.formatDuration(total);
    const progress = document.getElementById("usage-progress");
    progress.max = reference;
    progress.value = Math.min(total, reference);
    progress.textContent = data.formatDuration(total) + " of " + data.formatDuration(reference);
    const difference = reference - total;
    document.getElementById("usage-note").textContent =
      data.formatDuration(Math.abs(difference)) +
      (difference >= 0 ? " remaining of the demo daily reference." : " over the demo daily reference.") +
      " Based on " + usage.sessions.length + " session" + (usage.sessions.length === 1 ? "" : "s") + " on this date.";

    [...usage.apps].sort((a, b) => b.actualMinutes - a.actualMinutes).forEach(app => {
      const row = rows.get(app.id);
      row.querySelector(".app-time").textContent = data.formatDuration(app.actualMinutes);
      row.href = window.IC_NAV.href("intention", { app: app.id });
      list.append(row.parentElement);
    });
  }

  const sessions = window.IC_SESSIONS;
  const activeCard = document.getElementById("active-session-card");
  function showActiveSession() {
    const session = sessions.readActive();
    activeCard.hidden = !session;
    if (!session) return;
    document.getElementById("active-session-description").textContent =
      `${sessions.apps[session.appId]} · ${session.reason} · ${session.intendedMinutes} min goal`;
    document.getElementById("resume-session").href = window.IC_NAV.href("intention", { app: session.appId });
  }

  window.addEventListener("pageshow", () => {
    showUsage();
    showActiveSession();
  });
  window.addEventListener("storage", event => {
    if ([null, sessions.activeKey, sessions.historyKey].includes(event.key)) showActiveSession();
    if (event.key === null || event.key === sessions.historyKey) showUsage();
  });
  showUsage();
  showActiveSession();
})();
