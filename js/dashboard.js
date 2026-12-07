(() => {
  "use strict";
  const data = window.IC_DATA;
  const usage = data.usageOn(data.demoToday);
  const reference = data.dailyReferenceMinutes;
  const formatMinutes = minutes => minutes >= 60
    ? Math.floor(minutes / 60) + "h " + String(minutes % 60).padStart(2, "0") + "m"
    : minutes + "m";
  const apps = [...usage.apps].sort((a, b) => b.actualMinutes - a.actualMinutes);
  const total = usage.totalMinutes;
  document.getElementById("usage-total").textContent = formatMinutes(total);
  const progress = document.getElementById("usage-progress");
  progress.max = reference;
  progress.value = Math.min(total, reference);
  progress.textContent = total + " of " + reference + " minutes";
  const difference = reference - total;
  document.getElementById("usage-note").textContent =
    (difference >= 0
      ? difference + " minutes remaining of the demo daily reference."
      : -difference + " minutes over the demo daily reference.") +
    " Based on " + usage.sessions.length + " session" + (usage.sessions.length === 1 ? "" : "s") + " on this date.";
  const list = document.getElementById("app-list");
  apps.forEach(app => {
    const row = list.querySelector('[href$="app=' + app.id + '"]');
    row.querySelector(".app-time").textContent = formatMinutes(app.actualMinutes);
    row.href = window.IC_NAV.href("intention", { app: app.id });
    list.append(row.parentElement);
  });
})();
