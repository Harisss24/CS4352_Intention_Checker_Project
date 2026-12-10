(() => {
  "use strict";
  const data = window.IC_DATA;
  const allSessions = data.sessions();
  const nav = window.IC_NAV;
  const insights = window.IC_INSIGHTS; // rule engine in js/insights-rules.js
  const params = new URLSearchParams(location.search);
  const view = document.getElementById("view");
  const appsById = new Map(data.apps.map(app => [app.id, app]));
  const sessionsById = new Map(allSessions.map(session => [session.id, session]));
  const DEFAULT_APP = "instagram";

  // ---------- Calculations and formatting ----------

  const { parseDate, formatDuration, overrun } = data;
  const formatDate = iso => parseDate(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const shortDate = iso => parseDate(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const minutesOfDay = hhmm => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  function formatClock(total) {
    const minutes = ((Math.floor(total) % 1440) + 1440) % 1440;
    const h = Math.floor(minutes / 60);
    return (h % 12 || 12) + ":" + String(minutes % 60).padStart(2, "0") + " " + (h < 12 ? "AM" : "PM");
  }
  function timeRange(s) {
    const start = minutesOfDay(s.startedAt);
    const elapsedEnd = Date.parse(s.endedAt);
    const end = new Date(elapsedEnd);
    const endMinutes = Number.isFinite(elapsedEnd) ? end.getHours() * 60 + end.getMinutes() : start + s.actualMinutes;
    return formatClock(start) + " – " + formatClock(endMinutes);
  }

  // Overrun is actual minus intended: positive = over, zero or negative = within.
  const status = s => overrun(s) > 0 ? "over" : "within";
  function describeDifference(diff) {
    if (diff > 0) return formatDuration(diff) + " over";
    if (diff < 0) return formatDuration(-diff) + " under";
    return "right on time";
  }
  const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1);
  const signed = diff => (diff > 0 ? "+" : diff < 0 ? "−" : "") + formatDuration(Math.abs(diff));

  // Plain-language answer to "which session exceeded its intended time more?"
  const sessionLabel = s => (appsById.get(s.appId) || { name: s.appId }).name + " on " + shortDate(s.date);
  function verdict(a, b) {
    const da = overrun(a), db = overrun(b);
    if (Math.max(da, db) <= 0) return "Neither session went over its intended time.";
    if (da === db) return "Both sessions went over by the same amount (" + formatDuration(da) + ").";
    const [more, less] = da > db ? [a, b] : [b, a];
    return sessionLabel(more) + " exceeded its intended time more: " + describeDifference(overrun(more)) +
      ", while " + sessionLabel(less) + " was " + describeDifference(overrun(less)) + ".";
  }

  // Returns [a, b] only for two existing sessions from different dates.
  function parseCompare(value) {
    const ids = (value || "").split(",");
    if (ids.length !== 2) return null;
    const pair = ids.map(id => sessionsById.get(id.trim()));
    if (!pair[0] || !pair[1] || pair[0].date === pair[1].date) return null;
    return pair;
  }

  // ---------- Routes (the URL is the view state, so Back, refresh and links all work) ----------

  const selfHref = query => "session-details.html?" + new URLSearchParams(query);
  const routes = {
    details: id => selfHref({ id }),
    pick: id => selfHref({ pick: id }),
    compare: (a, b) => selfHref({ compare: a.id + "," + b.id }),
    insights: (compare, appId, tab) => selfHref(Object.assign(
      { view: "insights" }, compare ? { compare } : appId ? { app: appId } : {}, tab && tab !== "overview" ? { tab } : {})),
    action: (appId, compare, tab) => selfHref({
      view: "action", app: appId,
      ...(compare && { compare }),
      ...(tab !== "overview" && { tab })
    })
  };

  // ---------- DOM helpers ----------

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (value === false || value == null) return;
      if (key === "class") node.className = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    node.append(...withoutEmpty(children));
    return node;
  }

  // Optional sections are written as `condition && el(...)`; drop the falsy ones so "null" never renders.
  function withoutEmpty(children) {
    return children.flat().filter(child => child != null && child !== false && child !== "");
  }
  const mount = (...sections) => view.append(...withoutEmpty(sections));

  function setView({ page, heading, back }) {
    document.getElementById("page-title").textContent = heading;
    document.title = heading + " · Intention Checker";
    const backLink = document.getElementById("back-link");
    backLink.hidden = !back;
    if (back) {
      backLink.href = back.href;
      document.getElementById("back-label").textContent = "Back to " + back.label;
    }
    document.body.dataset.page = page;
    nav.render(page);
  }

  const appBadge = app => el("span", { class: "app-icon app-icon-" + app.id, "aria-hidden": "true" }, app.badge);
  const button = (label, href, variant) => el("a", { class: "button" + (variant ? " button-" + variant : ""), href }, label);

  function detailList(rows) {
    return el("dl", { class: "detail-list" }, rows.map(([term, value, className]) =>
      el("div", {}, el("dt", {}, term), el("dd", { class: className }, value))));
  }

  // Intended vs actual as two bars on a shared scale; minutes are always printed as text too.
  function usageBars(s) {
    const scale = Math.max(s.intendedMinutes, s.actualMinutes, 1);
    const bar = (label, minutes, kind) => el("div", { class: "usage-bar" },
      el("span", {}, label),
      el("span", { class: "usage-bar-track", "aria-hidden": "true" },
        el("span", { class: "usage-bar-fill is-" + kind, style: "width:" + (minutes / scale * 100) + "%" })),
      el("span", { class: "usage-bar-value" }, formatDuration(minutes)));
    return el("div", { class: "usage-bars" },
      bar("Intended", s.intendedMinutes, "intended"),
      bar("Actual", s.actualMinutes, status(s)));
  }

  // ---------- Views ----------

  function renderDetails(s) {
    const app = appsById.get(s.appId);
    const diff = overrun(s);
    setView({ page: "calendar", heading: app.name + " Session", back: { href: nav.href("calendar", { date: s.date }), label: "Calendar" } });
    mount(
      el("section", { class: "card", "aria-labelledby": "summary-heading" },
        el("div", { class: "session-app" }, appBadge(app),
          el("div", {}, el("h2", { id: "summary-heading" }, formatDate(s.date)), el("p", { class: "muted" }, timeRange(s)))),
        el("p", { class: "status-pill is-" + status(s) }, capitalize(describeDifference(diff))),
        usageBars(s),
        detailList([
          ["Date", formatDate(s.date)],
          ["Time", timeRange(s)],
          ["Intended time", formatDuration(s.intendedMinutes)],
          ["Actual time", formatDuration(s.actualMinutes), "is-" + status(s) + "-text"],
          ["Difference", signed(diff) + " (" + describeDifference(diff) + ")", "is-" + status(s) + "-text"],
          ["Reason", s.reason]
        ])),
      s.note && el("section", { class: "card", "aria-labelledby": "notes-heading" },
        el("h2", { id: "notes-heading" }, "Notes"), el("p", { class: "note-text" }, s.note)),
      el("section", { class: "card", "aria-labelledby": "compare-heading" },
        el("h2", { id: "compare-heading" }, "Compare with another day"),
        el("p", { class: "muted section-hint" }, "See whether this session ran over more than one from a different date."),
        button("Compare Sessions", routes.pick(s.id))));
  }

  function renderPicker(base) {
    const app = appsById.get(base.appId);
    const candidates = allSessions
      .filter(s => s.appId === base.appId && s.date !== base.date)
      .sort((a, b) => b.date.localeCompare(a.date));
    setView({ page: "calendar", heading: "Compare Sessions", back: { href: routes.details(base.id), label: "session details" } });
    mount(
      el("section", { class: "card", "aria-labelledby": "pick-heading" },
        el("h2", { id: "pick-heading" }, "Choose a second session"),
        el("p", { class: "muted section-hint" }, "Comparing with " + app.name + " on " + formatDate(base.date) +
          " (" + describeDifference(overrun(base)) + "). Pick a session from a different date."),
        candidates.length
          ? el("ul", { class: "candidate-list" }, candidates.map(s => el("li", {},
            el("a", { class: "card candidate", href: routes.compare(base, s) },
              el("span", { class: "candidate-title" }, formatDate(s.date), el("span", { class: "chevron", "aria-hidden": "true" }, "›")),
              el("small", { class: "muted" }, s.reason + " · " + formatDuration(s.actualMinutes) + " of " + formatDuration(s.intendedMinutes)),
              el("small", { class: "is-" + status(s) + "-text" }, capitalize(describeDifference(overrun(s))))))))
          : el("p", { class: "notice" }, "No other " + app.name + " sessions on different dates yet.")),
      button("Find a date in the Calendar", nav.href("calendar", { date: base.date, compareWith: base.id }), "secondary"));
  }

  function compareCard(s, highlighted) {
    const diff = overrun(s);
    return el("section", { class: "card compare-card" + (highlighted ? " is-highlight" : ""), "aria-label": (appsById.get(s.appId) || { name: s.appId }).name + " session on " + formatDate(s.date) },
      el("span", { class: "compare-flag" + (highlighted ? "" : " is-placeholder"), "aria-hidden": highlighted ? null : "true" }, "Exceeded more"),
      el("div", { class: "compare-app" }, appBadge(appsById.get(s.appId) || { id: s.appId, name: s.appId, badge: "?" }), el("span", {}, (appsById.get(s.appId) || { name: s.appId }).name)),
      el("h2", {}, shortDate(s.date)),
      el("p", { class: "compare-diff is-" + status(s) + "-text" }, signed(diff)),
      el("p", { class: "muted" }, describeDifference(diff)),
      usageBars(s),
      detailList([
        ["Reason", s.reason],
        ["Intended", formatDuration(s.intendedMinutes)],
        ["Actual", formatDuration(s.actualMinutes)]
      ]));
  }

  function renderCompare(pair) {
    const [a, b] = pair;
    const da = overrun(a), db = overrun(b);
    setView({ page: "calendar", heading: "Compare Sessions", back: { href: routes.details(a.id), label: "session details" } });
    mount(
      el("section", { class: "card verdict", "aria-labelledby": "verdict-heading" },
        el("h2", { id: "verdict-heading" }, "Result"), el("p", {}, verdict(a, b))),
      el("div", { class: "compare-grid" },
        compareCard(a, da > db && da > 0),
        compareCard(b, db > da && db > 0)),
      button("View Insights", routes.insights(a.id + "," + b.id)),
      button("Compare a different session", routes.pick(a.id), "quiet"));
  }

  const INSIGHT_TABS = ["overview", "patterns", "tips", "charts"];

  // Accessible tabs (WAI-ARIA tabs pattern): one panel visible at a time, arrow keys move between tabs,
  // and the choice is written to the URL (?tab=) with replaceState so refresh keeps it but Back isn't cluttered.
  function tabbedPanels(panels, initialId, onChange) {
    const tabs = new Map(), sections = new Map();
    const tablist = el("div", { class: "insight-tabs", role: "tablist", "aria-label": "Insight sections" });
    panels.forEach(p => {
      const tab = el("button", { type: "button", role: "tab", class: "insight-tab", id: "tab-" + p.id, "aria-controls": "panel-" + p.id },
        el("span", {}, p.label), p.count != null && " ", p.count != null && el("span", { class: "tab-count" }, String(p.count)));
      tab.addEventListener("click", () => select(p.id));
      tabs.set(p.id, tab);
      tablist.append(tab);
      sections.set(p.id, el("div", { class: "insight-panel", role: "tabpanel", id: "panel-" + p.id, "aria-labelledby": "tab-" + p.id, tabindex: "-1" }, p.content));
    });

    function select(id, moveFocus) {
      tabs.forEach((tab, key) => {
        tab.setAttribute("aria-selected", String(key === id));
        tab.tabIndex = key === id ? 0 : -1;
        sections.get(key).hidden = key !== id;
      });
      if (moveFocus) tabs.get(id).focus();
      try {
        const url = new URL(location.href);
        if (id === "overview") url.searchParams.delete("tab"); else url.searchParams.set("tab", id);
        history.replaceState(null, "", url);
      } catch (_) { /* some file:// setups block history changes; the tab still works */ }
      onChange(id);
    }

    tablist.addEventListener("keydown", event => {
      const ids = [...tabs.keys()];
      const tab = event.target.closest("[role=tab]");
      const current = tab ? ids.indexOf(tab.id.replace("tab-", "")) : -1;
      const next = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: ids.length - 1 }[event.key];
      if (next == null || current < 0) return;
      event.preventDefault();
      select(ids[(next + ids.length) % ids.length], true);
    });

    // Buttons inside a panel (e.g. "4 patterns to notice") jump to another tab.
    const wrapper = el("div", { class: "insight-tabs-wrap" }, tablist, [...sections.values()]);
    wrapper.addEventListener("click", event => {
      const jump = event.target.closest("[data-go-tab]");
      if (!jump) return;
      select(jump.dataset.goTab, true);
      tablist.scrollIntoView({ block: "nearest" });
    });
    select(initialId);
    return wrapper;
  }

  // Switch Insights between apps; each row previews how often that app went over.
  function appSwitcher(currentId) {
    return el("section", { class: "card", "aria-labelledby": "apps-heading" },
      el("h2", { id: "apps-heading" }, "Choose an app"),
      el("ul", { class: "app-switch" }, insights.compareApps(allSessions, data.apps).map(row =>
        el("li", {}, el("a", {
          class: "app-switch-link",
          href: routes.insights(null, row.app.id),
          "data-app": row.app.id,
          "aria-current": row.app.id === currentId ? "page" : null
        },
          appBadge(row.app),
          el("span", { class: "app-switch-name" }, row.app.name),
          el("small", { class: "muted" }, row.overCount + " of " + row.count + " over"))))));
  }

  // Titled cards for wins and alerts. The heading word ("Going well" / "Notice") carries meaning without color.
  function insightList(items, kind) {
    return el("ul", { class: "insight-list" }, items.map(item =>
      el("li", { class: "insight-item is-" + kind },
        el("strong", {}, item.title),
        el("p", {}, item.detail))));
  }

  function renderInsights(appId, pair) {
    const app = appsById.get(appId);
    const compare = pair && pair[0].id + "," + pair[1].id;
    const sessions = allSessions.filter(s => s.appId === appId);
    setView({ page: "insights", heading: "Insights", back: pair && { href: routes.compare(...pair), label: "comparison" } });

    if (!sessions.length) {
      mount(appSwitcher(appId), el("p", { class: "notice" }, "No " + app.name + " sessions recorded yet."));
      return;
    }
    const result = insights.analyze(sessions, app.name);
    const totals = result.stats.minutesByPart;
    const peak = totals.find(t => t.part === result.stats.peakPart);
    const over = sessions.filter(s => overrun(s) > 0);
    const average = Math.round(sessions.reduce((sum, s) => sum + overrun(s), 0) * 60 / sessions.length) / 60;
    const worst = sessions.reduce((max, s) => overrun(s) > overrun(max) ? s : max);
    const maxDuration = Math.max(...sessions.map(s => s.actualMinutes), 1 / 60);

    const initialTab = INSIGHT_TABS.includes(params.get("tab")) ? params.get("tab") : "overview";
    const countOf = (n, word) => n + " " + word + (n === 1 ? "" : "s");
    const jumpTo = (tab, label) => el("button", { type: "button", class: "button button-quiet glance-button", "data-go-tab": tab },
      el("span", {}, label), el("span", { class: "chevron", "aria-hidden": "true" }, "›"));

    // ---- Overview tab: the encouraging summary first, then shortcuts into the other tabs ----
    const overview = [
      pair && el("section", { class: "card verdict", "aria-labelledby": "from-compare-heading" },
        el("h2", { id: "from-compare-heading" }, "From your comparison"), el("p", {}, verdict(...pair))),
      el("section", { class: "card", "aria-labelledby": "wins-heading" },
        el("h2", { id: "wins-heading" }, "What's going well"),
        insightList(result.wins, "win")),
      el("section", { class: "card", "aria-labelledby": "glance-heading" },
        el("h2", { id: "glance-heading" }, "At a glance"),
        el("div", { class: "glance-actions" },
          jumpTo("patterns", result.alerts.length ? countOf(result.alerts.length, "pattern") + " to notice" : "No patterns need attention"),
          jumpTo("tips", countOf(result.recommendations.length, "recommendation") + " and ideas to try"),
          jumpTo("charts", "Your usage charts")))
    ];

    // ---- Patterns tab ----
    const patterns = [
      el("section", { class: "card", "aria-labelledby": "alerts-heading" },
        el("h2", { id: "alerts-heading" }, "Patterns to notice"),
        el("p", { class: "muted section-hint" }, "Based on time of day, session length, your reasons, and how often you stayed on plan."),
        result.alerts.length
          ? insightList(result.alerts, "alert")
          : el("p", { class: "empty-insight" }, "No patterns need attention right now. Nice work."))
    ];

    // ---- Tips tab: recommendations, then alternative activities ----
    const tips = [
      el("section", { class: "card", "aria-labelledby": "recs-heading" },
        el("h2", { id: "recs-heading" }, "Recommendations for you"),
        el("ol", { class: "rec-list" }, result.recommendations.map(rec =>
          el("li", {},
            el("strong", {}, rec.title),
            el("p", {}, rec.detail),
            rec.action === "settings" && button("Adjust " + app.name + " reminders", nav.href("settings", { app: app.id }), "quiet"))))),
      el("section", { class: "card", "aria-labelledby": "activities-heading" },
        el("h2", { id: "activities-heading" }, "Try instead"),
        el("p", { class: "muted section-hint" }, "Ideas for when you want a break from scrolling."),
        el("ul", { class: "activity-list" }, result.activities.map(activity =>
          el("li", { class: "activity" + (activity.suggested ? " is-suggested" : "") },
            el("strong", {}, activity.label),
            activity.suggested && el("span", { class: "suggested-tag" }, "Suggested for you"),
            el("p", { class: "muted" }, activity.detail)))))
    ];

    // ---- Charts tab: the original Task 4 charts and stats ----
    const charts = [
      el("section", { class: "card", "aria-labelledby": "time-heading" },
        el("h2", { id: "time-heading" }, "Usage by time of day"),
        el("ol", { class: "time-chart", "aria-label": app.name + " minutes by time of day" }, totals.map(t =>
          el("li", { class: t === peak ? "is-top" : null },
            el("span", {}, formatDuration(t.minutes)),
            el("span", { class: "bar", "aria-hidden": "true", style: "height:" + (peak?.minutes ? t.minutes / peak.minutes * 70 : 0) + "%" }),
            el("span", {}, t.part.label)))),
        el("p", {}, peak?.minutes ? "You tend to spend more time on " + app.name + " " + peak.part.phrase + "." : "No elapsed time recorded yet.")),
      el("section", { class: "card", "aria-labelledby": "daily-heading" },
        el("h2", { id: "daily-heading" }, "Session time by date"),
        el("p", { class: "muted" }, "Green: within intention. Orange: exceeded intention. Values show elapsed time / goal."),
        el("ul", { class: "daily-chart" }, sessions.slice().sort((a,b) => a.date.localeCompare(b.date)).map(s =>
          el("li", {}, el("a", { href: routes.details(s.id) }, shortDate(s.date) + ": " + formatDuration(s.actualMinutes) + " / " + formatDuration(s.intendedMinutes) + " - " + describeDifference(overrun(s)),
            el("span", { class: "daily-bar is-" + status(s), "aria-hidden": "true", style: "width:" + (s.actualMinutes / maxDuration * 100) + "%" })))))),
      el("section", { class: "card", "aria-labelledby": "pattern-heading" },
        el("h2", { id: "pattern-heading" }, "Intended vs. actual"),
        el("ul", { class: "stat-list" },
          el("li", {}, over.length + " of " + sessions.length + " sessions went over the intended time."),
          el("li", {}, "On average, sessions were " + describeDifference(average) + "."),
          overrun(worst) > 0 && el("li", {}, "Largest overrun: " + worst.reason + " on " + shortDate(worst.date) + " (" + describeDifference(overrun(worst)) + ").")))
    ];

    const switcher = appSwitcher(appId);
    // Keep the open tab when switching apps.
    const planLink = button("View Action Plan", routes.action(appId, compare, initialTab));
    function syncInsightLinks(tab) {
      switcher.querySelectorAll("[data-app]").forEach(link => {
        link.href = routes.insights(link.dataset.app === appId ? compare : null, link.dataset.app, tab);
      });
      planLink.href = routes.action(appId, compare, tab);
    }

    mount(
      switcher,
      tabbedPanels([
        { id: "overview", label: "Overview", content: overview },
        { id: "patterns", label: "Patterns", count: result.alerts.length, content: patterns },
        { id: "tips", label: "Tips", count: result.recommendations.length, content: tips },
        { id: "charts", label: "Charts", content: charts }
      ], initialTab, syncInsightLinks),
      el("p", { class: "muted data-note" }, "Based on " + countOf(sessions.length, app.name + " session") + " in demo history."),
      planLink);
  }

  function renderAction(appId, pair) {
    const app = appsById.get(appId);
    const compare = pair && pair[0].id + "," + pair[1].id;
    const sessions = allSessions.filter(s => s.appId === appId);
    const worst = sessions.length ? sessions.reduce((max, s) => overrun(s) > overrun(max) ? s : max) : null;
    const goals = insights.analyze(sessions, app.name).recommendations;
    const tab = INSIGHT_TABS.includes(params.get("tab")) ? params.get("tab") : "overview";
    const settings = { app: app.id, from: "action" };
    if (compare) settings.compare = compare;
    if (tab !== "overview") settings.tab = tab;
    setView({ page: "insights", heading: "Action Plan", back: { href: routes.insights(compare, appId, tab), label: "Insights" } });
    mount(
      el("section", { class: "card", "aria-labelledby": "plan-heading" },
        el("h2", { id: "plan-heading" }, "Set up " + app.name + " reminders"),
        el("p", { class: "muted section-hint" }, worst && overrun(worst) > 0
          ? "Your largest overrun was " + formatDuration(overrun(worst)) + " during a " + worst.reason + " session on " + shortDate(worst.date) +
            ". A reminder while you use the app can help you notice before a quick check runs long."
          : "A reminder while you use the app can help you keep sessions close to your intention."),
        el("ol", { class: "plan-steps" },
          el("li", {}, "Turn on reminders for " + app.name + "."),
          el("li", {}, "Choose how often you want to be reminded."),
          el("li", {}, "Pick how you're notified (sound, vibration or in-app).")),
        button("Open " + app.name + " reminder settings", nav.href("settings", settings))),
      goals.length && el("section", { class: "card", "aria-labelledby": "goals-heading" },
        el("h2", { id: "goals-heading" }, "Habit goals to try this week"),
        el("p", { class: "muted section-hint" }, "Picked from your " + app.name + " insights. Start with one."),
        el("ul", { class: "goal-list" }, goals.map(goal =>
          el("li", {}, el("strong", {}, goal.title), el("p", {}, goal.detail))))));
  }

  function renderNotFound(message) {
    setView({ page: "calendar", heading: "Session Not Found", back: { href: nav.href("calendar"), label: "Calendar" } });
    mount(
      el("section", { class: "card", role: "alert" },
        el("h2", {}, "We couldn't open that session"),
        el("p", { class: "muted section-hint" }, message)));
  }

  // ---------- Router ----------

  const requestedView = params.get("view");
  const pair = parseCompare(params.get("compare"));
  const appId = pair ? pair[0].appId : appsById.has(params.get("app")) ? params.get("app") : DEFAULT_APP;

  if (requestedView === "action") renderAction(appId, pair);
  else if (requestedView === "insights") renderInsights(appId, pair);
  else if (params.has("compare")) {
    if (pair) renderCompare(pair);
    else renderNotFound("A comparison needs two existing sessions from different dates. Open a session and choose Compare Sessions to pick another one.");
  } else if (params.has("pick")) {
    const base = sessionsById.get(params.get("pick"));
    if (base) renderPicker(base);
    else renderNotFound("The session you started comparing from doesn't exist. Choose a date in the Calendar to find a session.");
  } else if (params.has("id")) {
    const session = sessionsById.get(params.get("id"));
    if (session) renderDetails(session);
    else renderNotFound("No session matches that link. Choose a date in the Calendar to find a session.");
  } else renderInsights(appId, null);
  window.addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
})();
