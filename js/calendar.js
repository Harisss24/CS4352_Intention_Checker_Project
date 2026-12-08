(() => {
  "use strict";
  const data = window.IC_DATA;
  const nav = window.IC_NAV;
  const params = new URLSearchParams(location.search);
  const DEMO_TODAY = data.demoToday;
  const today = data.localToday();

  const appsById = new Map(data.apps.map(app => [app.id, app]));
  const allSessions = data.sessions();
  const sessionsById = new Map(allSessions.map(s => [s.id, s]));
  const sessionsByDate = new Map();
  allSessions.forEach(s => {
    if (!sessionsByDate.has(s.date)) sessionsByDate.set(s.date, []);
    sessionsByDate.get(s.date).push(s);
  });

  const grid = document.getElementById("day-grid");
  const monthLabel = document.getElementById("month-label");
  const monthSummary = document.getElementById("month-summary");
  const dayHeading = document.getElementById("day-heading");
  const daySummary = document.getElementById("day-summary");
  const sessionList = document.getElementById("session-list");
  const compareShortcut = document.getElementById("compare-shortcut");

  const pad = n => String(n).padStart(2, "0");
  const toIso = (y, m, d) => y + "-" + pad(m + 1) + "-" + pad(d);
  const parseIso = data.parseDate;
  const longDate = iso => parseIso(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const shortDate = iso => parseIso(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  const appOf = s => appsById.get(s.appId) || { id: s.appId, name: s.appId, badge: "?" };
  const detailsHref = query => "session-details.html?" + new URLSearchParams(query);

  function formatClock(hhmm) {
    if (!hhmm) return "";
    const [h, m] = hhmm.split(":").map(Number);
    return (h % 12 || 12) + ":" + pad(m) + " " + (h < 12 ? "AM" : "PM");
  }

  const overrun = data.overrun;
  function describeDifference(diff) {
    if (diff > 0) return data.formatDuration(diff) + " over";
    if (diff < 0) return data.formatDuration(-diff) + " under";
    return "right on time";
  }
  function dayStatus(iso) {
    if (data.isFuture(iso)) return "future";
    const list = sessionsByDate.get(iso);
    if (!list || !list.length) return "none";
    return list.some(s => overrun(s) > 0) ? "over" : "within";
  }
  const statusText = {
    over: "exceeded intended time",
    within: "within intended time",
    none: "no usage",
    future: "upcoming, no usage yet"
  };

  const compareBase = sessionsById.get(params.get("compareWith")) || null;
  const requested = parseIso(params.get("date"));
  let selected = requested ? params.get("date") : data.usageDate();
  const firstDate = parseIso(selected);
  let view = { year: firstDate.getFullYear(), month: firstDate.getMonth() };

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (value === false || value == null) return;
      if (key === "class") node.className = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    node.append(...children.flat().filter(c => c != null && c !== false && c !== ""));
    return node;
  }

  function updateUrl() {
    const next = new URLSearchParams();
    next.set("date", selected);
    if (compareBase) next.set("compareWith", compareBase.id);
    history.replaceState(null, "", "?" + next);
  }

  function renderCompareBanner() {
    if (!compareBase) return;
    document.getElementById("compare-banner").hidden = false;
    document.getElementById("compare-text").textContent =
      "Comparing with " + appOf(compareBase).name + " on " + shortDate(compareBase.date) +
      ". Pick a date, then choose a session from a different date.";
    document.getElementById("compare-cancel").href = detailsHref({ id: compareBase.id });
  }

  function renderCompareShortcut() {
    if (compareBase) {
      compareShortcut.hidden = true;
      return;
    }
    const list = sessionsByDate.get(selected) || [];
    compareShortcut.hidden = false;
    if (list.length === 1) {
      const s = list[0];
      compareShortcut.href = detailsHref({ pick: s.id });
      compareShortcut.removeAttribute("aria-disabled");
      compareShortcut.textContent = "Compare the " + appOf(s).name + " session from " + shortDate(s.date);
    } else if (list.length > 1) {
      compareShortcut.href = "#session-list";
      compareShortcut.removeAttribute("aria-disabled");
      compareShortcut.textContent = "Choose one of " + list.length + " sessions from " + shortDate(selected) + " to compare";
    } else {
      compareShortcut.removeAttribute("href");
      compareShortcut.setAttribute("aria-disabled", "true");
      compareShortcut.textContent = "Select a date with sessions to compare";
    }
  }

  function renderMonth(focusIso) {
    const { year, month } = view;
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    monthLabel.textContent = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    const monthStart = toIso(year, month, 1);
    const monthSessions = allSessions.filter(s => s.date.startsWith(monthStart.slice(0, 8)));
    const overCount = monthSessions.filter(s => overrun(s) > 0).length;
    if (data.isFuture(monthStart)) {
      monthSummary.textContent = "This month is in the future. There is no usage yet.";
    } else if (monthSessions.length) {
      monthSummary.textContent = plural(monthSessions.length, "session") + " this month · " + overCount + " exceeded intended time";
    } else {
      monthSummary.textContent = "No sessions recorded this month.";
    }

    const selectedDate = parseIso(selected);
    const inThisMonth = selectedDate && selectedDate.getFullYear() === year && selectedDate.getMonth() === month;
    const tabTarget = focusIso || (inThisMonth ? selected : monthStart);

    grid.replaceChildren();
    for (let i = 0; i < first.getDay(); i++) grid.append(el("span", { class: "day-spacer", "aria-hidden": "true" }));

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = toIso(year, month, d);
      const status = dayStatus(iso);
      const count = (sessionsByDate.get(iso) || []).length;
      const isToday = iso === today;
      const isSelected = iso === selected;
      const label = longDate(iso) + (isToday ? ", today" : "") + (isSelected ? ", selected" : "") + ", " +
        (count ? plural(count, "session") + ", " : "") + statusText[status];
      grid.append(el("button", {
        type: "button",
        class: "day is-" + status + (isToday ? " is-today" : "") + (isSelected ? " is-selected" : ""),
        "data-date": iso,
        "aria-label": label,
        "aria-pressed": isSelected ? "true" : "false",
        "aria-current": isToday ? "date" : null,
        tabindex: iso === tabTarget ? "0" : "-1"
      },
        el("span", { class: "day-number" }, String(d)),
        el("span", { class: "marker is-" + status, "aria-hidden": "true" })));
    }
    if (focusIso) {
      const target = grid.querySelector('[data-date="' + focusIso + '"]');
      if (target) target.focus();
    }
  }

  function sessionActions(s) {
    if (!compareBase) {
      return [
        el("a", { class: "button button-quiet session-link", href: detailsHref({ id: s.id }) }, "View details"),
        el("a", { class: "button button-secondary session-link", href: detailsHref({ pick: s.id }) }, "Compare")
      ];
    }
    if (s.id === compareBase.id) return [el("p", { class: "muted session-note" }, "Session you are comparing from")];
    if (s.date === compareBase.date) return [el("p", { class: "muted session-note" }, "Same date as your first session. Pick another date.")];
    return [el("a", { class: "button session-link", href: detailsHref({ compare: compareBase.id + "," + s.id }) },
      "Compare with " + appOf(compareBase).name + " on " + shortDate(compareBase.date))];
  }

  function renderDay() {
    const list = sessionsByDate.get(selected) || [];
    dayHeading.textContent = longDate(selected) + (selected === DEMO_TODAY ? " · Demo reference date" : "");
    document.getElementById("sample-history-link").hidden = Boolean(compareBase) ||
      selected.slice(0, 7) === DEMO_TODAY.slice(0, 7) || data.isFuture(DEMO_TODAY);
    sessionList.replaceChildren();
    renderCompareShortcut();

    if (data.isFuture(selected)) {
      daySummary.textContent = "This date is in the future. There is no usage to show yet.";
      sessionList.append(el("li", { class: "empty-state" }, "Choose today or an earlier date to review sessions."));
      return;
    }

    if (!list.length) {
      daySummary.textContent = "No sessions recorded on this date.";
      sessionList.append(el("li", { class: "empty-state" },
        compareBase ? "Choose a date with a marker to find a session to compare." : "Try a date with a green or orange marker."));
      return;
    }

    const intended = list.reduce((sum, s) => sum + s.intendedMinutes, 0);
    const actual = list.reduce((sum, s) => sum + s.actualMinutes, 0);
    daySummary.textContent = plural(list.length, "session") + " · " + data.formatDuration(actual) + " used of " + data.formatDuration(intended) + " intended";

    list.forEach(s => {
      const app = appOf(s);
      const diff = overrun(s);
      const status = diff > 0 ? "over" : "within";
      const disabled = compareBase && s.date === compareBase.date;
      sessionList.append(el("li", { class: "session-card" + (disabled ? " is-disabled" : "") },
        el("div", { class: "session-main" },
          el("span", { class: "app-icon app-icon-" + app.id, "aria-hidden": "true" }, app.badge),
          el("div", { class: "session-body" },
            el("h3", { class: "session-title" }, app.name, s.startedAt && el("span", { class: "muted session-time" }, formatClock(s.startedAt))),
            el("p", { class: "muted session-reason" }, "Reason: " + s.reason),
            el("p", { class: "session-minutes" }, "Intended " + data.formatDuration(s.intendedMinutes) + " · Actual " + data.formatDuration(s.actualMinutes)),
            el("p", { class: "status-pill is-" + status }, describeDifference(diff)),
            s.completedInDemo && el("p", { class: "muted session-note" }, "Completed in this demo"))),
        el("div", { class: "session-actions" }, sessionActions(s))));
    });
  }

  function selectDate(iso, focus) {
    const date = parseIso(iso);
    if (!date) return;
    selected = iso;
    if (date.getFullYear() !== view.year || date.getMonth() !== view.month) {
      view = { year: date.getFullYear(), month: date.getMonth() };
    }
    renderMonth(focus ? iso : null);
    renderDay();
    updateUrl();
  }

  function shiftMonth(delta) {
    const next = new Date(view.year, view.month + delta, 1);
    const monthStart = toIso(next.getFullYear(), next.getMonth(), 1);
    selectDate(today.startsWith(monthStart.slice(0, 7)) ? today : monthStart, false);
  }

  grid.addEventListener("click", event => {
    const button = event.target.closest("button[data-date]");
    if (button) selectDate(button.dataset.date, true);
  });

  grid.addEventListener("keydown", event => {
    const button = event.target.closest("button[data-date]");
    if (!button) return;
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const current = parseIso(button.dataset.date);
    let target = null;
    if (event.key in steps) {
      target = new Date(current.getFullYear(), current.getMonth(), current.getDate() + steps[event.key]);
    } else if (event.key === "Home") {
      target = new Date(current.getFullYear(), current.getMonth(), 1);
    } else if (event.key === "End") {
      target = new Date(current.getFullYear(), current.getMonth() + 1, 0);
    } else return;
    event.preventDefault();
    if (target.getFullYear() !== view.year || target.getMonth() !== view.month) {
      view = { year: target.getFullYear(), month: target.getMonth() };
    }
    renderMonth(toIso(target.getFullYear(), target.getMonth(), target.getDate()));
  });

  compareShortcut.addEventListener("click", event => {
    if (compareShortcut.getAttribute("aria-disabled") === "true") event.preventDefault();
  });

  document.getElementById("prev-month").addEventListener("click", () => shiftMonth(-1));
  document.getElementById("next-month").addEventListener("click", () => shiftMonth(1));

  renderCompareBanner();
  renderMonth();
  renderDay();
  if (requested || compareBase) updateUrl();
  if (nav) nav.render("calendar");
  window.addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
})();
