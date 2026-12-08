/* Rule-based insights for the Insights page (Issue #18).
   Pure functions with no DOM access: sessions in, patterns / alerts / wins / recommendations out.
   The browser gets it as window.IC_INSIGHTS; Node tests get it through require(). Every rule runs on
   the fixed demo sessions, so the same data always produces the same advice. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.IC_INSIGHTS = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  // Every threshold lives here so the team can tune the rules without touching the logic below.
  const RULES = Object.freeze({
    nightStartHour: 21,         // 9 PM
    nightEndHour: 5,            // 5 AM
    nightSessionsAlert: 2,      // late-night sessions needed to raise the pattern...
    nightShareAlert: 0.3,       // ...or this share of all minutes
    overRateAlert: 0.5,         // half or more of sessions over the intention
    reasonMinSessions: 2,       // a reason needs this many sessions before we judge it
    reasonAvgOverrunAlert: 5,   // average minutes over for a reason to count as running long
    longSessionMinutes: 30,
    longSessionsAlert: 2,
    trendMinSessions: 4,        // need at least two per half to call a trend
    improvementMinutes: 3,      // recent average must beat the earlier one by this much
    streakMin: 2,
    maxRecommendations: 3
  });

  const DAY_PARTS = Object.freeze([
    { id: "morning", label: "Morning", phrase: "in the morning", from: 5, to: 12 },
    { id: "afternoon", label: "Afternoon", phrase: "in the afternoon", from: 12, to: 17 },
    { id: "evening", label: "Evening", phrase: "in the evening", from: 17, to: 21 },
    { id: "night", label: "Night", phrase: "at night", from: 21, to: 29 } // 9 PM – 5 AM, wrapping past midnight
  ]);

  // Alternatives the issue asks for. `bestFor` ties each one to the time of day it suits most.
  const ACTIVITIES = Object.freeze([
    { id: "walk", label: "Go for a walk", detail: "Ten minutes outside resets your focus.", bestFor: "afternoon" },
    { id: "read", label: "Read", detail: "A few pages of a book, especially before bed.", bestFor: "night" },
    { id: "exercise", label: "Exercise", detail: "Stretch, do a quick workout, or play a sport.", bestFor: "morning" },
    { id: "study", label: "Study", detail: "Review notes or finish one small assignment task.", bestFor: "evening" },
    { id: "break", label: "Take a screen-free break", detail: "Put your phone in another room for ten minutes.", bestFor: null }
  ]);

  // ---------- Small helpers ----------

  const hourOf = s => Number(s.startedAt.split(":")[0]);
  const overrun = s => s.actualMinutes - s.intendedMinutes;
  const isOver = s => overrun(s) > 0;
  const isNight = s => { const h = hourOf(s); return h >= RULES.nightStartHour || h < RULES.nightEndHour; };
  const total = values => values.reduce((sum, v) => sum + v, 0);
  const average = values => values.length ? Math.round(total(values) / values.length) : 0;
  const chronological = (a, b) => (a.date + a.startedAt).localeCompare(b.date + b.startedAt);
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");

  function dayPartOf(s) {
    let hour = hourOf(s);
    if (hour < 5) hour += 24;
    return DAY_PARTS.find(part => hour >= part.from && hour < part.to);
  }

  function describeDifference(diff) {
    if (diff > 0) return diff + " min over";
    if (diff < 0) return -diff + " min under";
    return "right on time";
  }

  function groupByReason(list) {
    const groups = new Map();
    list.forEach(s => {
      if (!groups.has(s.reason)) groups.set(s.reason, []);
      groups.get(s.reason).push(s);
    });
    return [...groups].map(([reason, sessions]) => ({
      reason,
      sessions,
      avgOverrun: average(sessions.map(overrun)),
      withinCount: sessions.filter(s => !isOver(s)).length
    }));
  }

  // ---------- Patterns ----------

  // Raw numbers that the rules (and the page) read from.
  function measure(list) {
    const night = list.filter(isNight);
    const minutesByPart = DAY_PARTS.map(part => ({
      part,
      minutes: total(list.filter(s => dayPartOf(s) === part).map(s => s.actualMinutes))
    }));
    return {
      count: list.length,
      overCount: list.filter(isOver).length,
      withinCount: list.filter(s => !isOver(s)).length,
      totalMinutes: total(list.map(s => s.actualMinutes)),
      avgOverrun: average(list.map(overrun)),
      nightCount: night.length,
      nightMinutes: total(night.map(s => s.actualMinutes)),
      nightAvgOverrun: average(night.map(overrun)),
      longOver: list.filter(s => s.actualMinutes >= RULES.longSessionMinutes && isOver(s)),
      peakPart: minutesByPart.reduce((best, t) => t.minutes > best.minutes ? t : best).part,
      minutesByPart,
      reasons: groupByReason(list)
    };
  }

  // ---------- Rules: alerts (patterns worth noticing) ----------

  function findAlerts(list, stats) {
    const alerts = [];
    const nightShare = stats.totalMinutes ? stats.nightMinutes / stats.totalMinutes : 0;
    if (stats.nightCount >= RULES.nightSessionsAlert || (stats.nightCount && nightShare >= RULES.nightShareAlert)) {
      alerts.push({
        id: "night",
        title: "Late-night use",
        detail: stats.nightCount + " of " + stats.count + " sessions started after 9 PM" +
          (stats.nightAvgOverrun > 0 ? " and ran " + describeDifference(stats.nightAvgOverrun) + " on average" : "") +
          ". Late scrolling can cut into sleep."
      });
    }

    const longReason = stats.reasons
      .filter(r => r.sessions.length >= RULES.reasonMinSessions && r.avgOverrun >= RULES.reasonAvgOverrunAlert)
      .sort((a, b) => b.avgOverrun - a.avgOverrun)[0];
    if (longReason) {
      alerts.push({
        id: "reason",
        reason: longReason.reason,
        title: longReason.reason + " sessions run long",
        detail: "Your " + longReason.reason + " sessions averaged " + describeDifference(longReason.avgOverrun) +
          " your goal across " + plural(longReason.sessions.length, "session") + "."
      });
    }

    if (stats.overCount / stats.count >= RULES.overRateAlert) {
      alerts.push({
        id: "often-over",
        title: "Often going over",
        detail: stats.overCount + " of " + stats.count + " sessions went past your intended time. " +
          "That happens to most people, and an earlier check-in can help."
      });
    }

    if (stats.longOver.length >= RULES.longSessionsAlert) {
      alerts.push({
        id: "long",
        title: "Long sessions",
        detail: plural(stats.longOver.length, "session") + " lasted " + RULES.longSessionMinutes +
          " minutes or more and went past your intention."
      });
    }
    return alerts;
  }

  // ---------- Rules: wins (positive reinforcement) ----------

  function findWins(list, stats, appName) {
    const wins = [];

    if (list.length >= RULES.trendMinSessions) {
      const half = Math.floor(list.length / 2);
      const earlier = average(list.slice(0, half).map(overrun));
      const recent = average(list.slice(-half).map(overrun));
      if (earlier - recent >= RULES.improvementMinutes) {
        wins.push({
          id: "improving",
          title: "You're getting closer to your goals",
          detail: "Your earlier sessions averaged " + describeDifference(earlier) +
            ". Your recent ones average " + describeDifference(recent) + "."
        });
      }
    }

    let streak = 0;
    for (let i = list.length - 1; i >= 0 && !isOver(list[i]); i--) streak++;
    if (streak >= RULES.streakMin) {
      wins.push({
        id: "streak",
        title: "On-track streak",
        detail: "Your last " + streak + " " + appName + " sessions stayed within your intention."
      });
    }

    const steadyReason = stats.reasons
      .filter(r => r.sessions.length >= RULES.reasonMinSessions && r.withinCount === r.sessions.length)
      .sort((a, b) => b.sessions.length - a.sessions.length)[0];
    if (steadyReason) {
      wins.push({
        id: "steady-reason",
        title: steadyReason.reason + " sessions on track",
        detail: "Your " + steadyReason.reason + " sessions stayed within your goal " +
          steadyReason.withinCount + " of " + steadyReason.sessions.length + " times."
      });
    }

    // Always leave the user with something encouraging, even when no rule above fires.
    if (!wins.length) {
      wins.push(stats.withinCount
        ? { id: "within", title: "Every on-plan session counts",
            detail: "You stayed within your intention in " + stats.withinCount + " of " + stats.count + " sessions." }
        : { id: "awareness", title: "You're building awareness",
            detail: "Setting an intention and checking how it went is how habits start to change." });
    }
    return wins;
  }

  // ---------- Rules: recommendations (one per alert, most relevant first) ----------

  function recommend(alerts, appName) {
    const byAlert = {
      night: () => ({
        id: "wind-down", activity: "read",
        title: "Set a wind-down time",
        detail: "Try putting " + appName + " away by 9 PM. If you want something to do instead, read a few pages with the screen off."
      }),
      reason: alert => ({
        id: "plan-reason", activity: "walk",
        title: "Plan " + alert.reason + " time on purpose",
        detail: "Before your next " + alert.reason + " session, pick a shorter goal and decide what you'll do right after, like a short walk."
      }),
      "often-over": () => ({
        id: "remind-sooner", action: "settings",
        title: "Get reminded sooner",
        detail: "Set " + appName + " reminders every 5 minutes so you get a check-in before a quick look turns into a long session."
      }),
      long: () => ({
        id: "take-break", activity: "break",
        title: "Take a screen-free break",
        detail: "When a session reaches about 20 minutes, pause for 5: stretch, get some water, or step outside."
      })
    };
    const recs = alerts.map(alert => byAlert[alert.id](alert));
    if (!recs.length) {
      recs.push({
        id: "keep-going",
        title: "Keep your routine",
        detail: "What you're doing is working. Keep choosing a reason and a time before you open " + appName + "."
      });
    }
    return recs.slice(0, RULES.maxRecommendations);
  }

  // Suggested activity first: the one tied to a recommendation, else the one that fits the busiest time of day.
  function suggestActivities(recs, peakPart) {
    const fromRec = recs.find(r => r.activity);
    const suggestedId = fromRec ? fromRec.activity
      : (ACTIVITIES.find(a => peakPart && a.bestFor === peakPart.id) || ACTIVITIES[ACTIVITIES.length - 1]).id;
    return ACTIVITIES
      .map(a => ({ id: a.id, label: a.label, detail: a.detail, suggested: a.id === suggestedId }))
      .sort((a, b) => b.suggested - a.suggested);
  }

  // ---------- Public API ----------

  function analyze(sessions, appName) {
    const list = sessions.slice().sort(chronological);
    if (!list.length) {
      return { stats: null, alerts: [], wins: [], recommendations: [], activities: suggestActivities([], null) };
    }
    const stats = measure(list);
    const alerts = findAlerts(list, stats);
    const recommendations = recommend(alerts, appName);
    return {
      stats,
      alerts,
      wins: findWins(list, stats, appName),
      recommendations,
      activities: suggestActivities(recommendations, stats.peakPart)
    };
  }

  // One row per app for the app switcher: how much time and how often it went over.
  function compareApps(sessions, apps) {
    return apps.map(app => {
      const list = sessions.filter(s => s.appId === app.id);
      return {
        app,
        count: list.length,
        overCount: list.filter(isOver).length,
        totalMinutes: total(list.map(s => s.actualMinutes))
      };
    });
  }

  return Object.freeze({ RULES, DAY_PARTS, ACTIVITIES, analyze, compareApps, dayPartOf, describeDifference });
});
