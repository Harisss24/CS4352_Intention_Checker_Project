(() => {
  'use strict';
  const sessions = window.IC_SESSIONS;
  const reminders = window.IC_REMINDERS;
  const dismissalKey = 'ic.dismissedDemoReminder';
  const apps = sessions.apps;
  const asked = new URLSearchParams(location.search).get('app')?.toLowerCase();
  const appId = Object.hasOwn(apps, asked) ? asked : 'instagram';
  const presetReasons = sessions.reasons;
  let state = {appId, reason: '', intendedMinutes: 0};
  let interval;
  let pendingRecord;
  let view = 'form';
  let reminderSettings;
  let dismissedAt = 0;
  let displayedAt = 0;
  const $ = selector => document.querySelector(selector);
  const form = $('#intention-form');
  const error = $('#form-error');
  const views = [...document.querySelectorAll('[data-view]')];
  const reminder = $('#session-reminder');

  function show(name) {
    view = name;
    views.forEach(item => item.hidden = item.dataset.view !== name);
    const heading = $(`[data-view="${name}"] h1`);
    heading.tabIndex = -1;
    heading.focus();
  }
  function setStatus(node, message) {
    node.textContent = message;
    node.hidden = !message;
  }
  function paint() {
    document.querySelectorAll('[data-app-name]').forEach(node => node.textContent = apps[state.appId]);
    document.querySelectorAll('[data-reason]').forEach(node => node.textContent = state.reason);
    document.querySelectorAll('[data-duration]').forEach(node => node.textContent = state.intendedMinutes);
    const link = $('#app-reminders');
    link.href = 'reminders.html?app=' + state.appId + '&from=intention';
    link.textContent = apps[state.appId] + ' reminder settings';
    $('#active-reminder-settings').href = 'reminders.html?app=' + state.appId + '&from=session';
  }
  function formatTime(seconds) {
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }
  function tick() {
    const seconds = sessions.elapsedSeconds(state.createdAt);
    $('#session-timer').textContent = formatTime(seconds);
    $('#timer-goal').textContent = seconds >= state.intendedMinutes * 60
      ? 'Your demo intention time has been reached.'
      : state.intendedMinutes + ' minute intention';
    if (document.hidden) return;
    const dueAt = reminders.dueAt(seconds, reminderSettings);
    // Resume at the most recent scheduled check-in without replaying missed intervals.
    const shouldShow = dueAt > dismissedAt;
    if (shouldShow && (reminder.hidden || dueAt !== displayedAt)) {
      const { message } = reminders.cues(reminderSettings);
      const interval = reminderSettings.frequencyMinutes + '-minute';
      const checkIn = message
        ? `It’s time for your ${interval} check-in. Is ${apps[state.appId]} still helping with your intention?`
        : `Your ${interval} check-in for ${apps[state.appId]} is due.`;
      const cues = reminders.cueText(reminderSettings);
      $('#session-reminder-message').textContent = checkIn;
      setStatus($('#session-reminder-cues'), cues);
      $('#session-reminder-announcement').textContent = [checkIn, cues].filter(Boolean).join(' ');
      displayedAt = dueAt;
    }
    if (!shouldShow && !reminder.hidden) {
      $('#session-reminder-announcement').textContent = '';
      if (reminder.contains(document.activeElement)) $('#session-timer').focus();
    }
    reminder.hidden = !shouldShow;
  }
  function refreshReminderSettings() {
    let store;
    try {
      store = reminders.readStore();
    } catch {
      store = {};
    }
    reminderSettings = reminders.forApp(state.appId, store);
    displayedAt = 0;
    tick();
  }
  function readDismissal(sessionId) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(dismissalKey));
      if (saved?.id === sessionId && Number.isSafeInteger(saved.at) && saved.at > 0) return saved.at;
    } catch {
      // Dismissal still works in memory when tab storage is unavailable.
    }
    return 0;
  }
  function showActive(session, saved = true) {
    state = session;
    dismissedAt = readDismissal(state.id);
    $('#session-storage-note').hidden = saved;
    paint();
    show('active');
    clearInterval(interval);
    refreshReminderSettings();
    interval = setInterval(tick, 1000);
  }
  function showSummary(record, saved) {
    clearInterval(interval);
    const difference = record.actualSeconds - record.intendedMinutes * 60;
    $('#actual-duration').textContent = formatTime(record.actualSeconds);
    $('#duration-difference').textContent = difference === 0
      ? 'On goal'
      : formatTime(Math.abs(difference)) + (difference < 0 ? ' under goal' : ' over goal');
    $('#goal-feedback').textContent = difference < 0
      ? 'You finished within your time goal.'
      : difference === 0 ? 'You met your time goal exactly.'
        : 'You went past your time goal. A shorter check-in or a reminder may help next time.';
    $('#save-session-failure').hidden = saved;
    const historyLink = $('#view-session-history');
    historyLink.hidden = !saved;
    if (saved) historyLink.href = window.IC_NAV.href('calendar', { date: record.date });
    if (view !== 'summary' || saved) show('summary');
  }
  function saveSummary() {
    const savedRecord = sessions.complete(pendingRecord);
    showSummary(savedRecord ?? pendingRecord, Boolean(savedRecord));
    if (savedRecord) pendingRecord = undefined;
  }
  function syncSession() {
    if (view === 'active') {
      const completed = sessions.findCompleted(state.id);
      if (completed) showSummary(completed, true);
      else refreshReminderSettings();
      return;
    }
    if (view !== 'form') return;
    const active = sessions.readActive();
    if (active && (!asked || active.appId === appId)) return showActive(active);
    const notice = $('#other-session');
    notice.hidden = !active;
    form.hidden = Boolean(active);
    if (active) {
      $('#other-session-message').textContent = `Your ${apps[active.appId]} session is still active. Finish it before starting another.`;
      $('#other-session-resume').href = window.IC_NAV.href('intention', { app: active.appId });
    }
  }
  function setNewOtherVisibility(other, focus = false) {
    $('#custom-reason-wrap').hidden = !other;
    $('#custom-reason').required = other;
    if (other && focus) $('#custom-reason').focus();
  }
  function setActiveOtherVisibility(other, focus = false) {
    $('#active-custom-reason-wrap').hidden = !other;
    $('#active-custom-reason').required = other;
    if (other && focus) $('#active-custom-reason').focus();
  }
  function formValues() {
    const selectedReason = $('[data-group="reason"] button[aria-pressed="true"]')?.dataset.value;
    const reason = sessions.normalizeReason(selectedReason === 'Other' ? $('#custom-reason').value : selectedReason);
    const presetDuration = $('[data-group="duration"] button[aria-pressed="true"]')?.dataset.value;
    return {reason, intendedMinutes: sessions.validMinutes(presetDuration || $('#custom-duration').value)};
  }
  function formError(message) {
    error.textContent = message;
    error.hidden = false;
    setStatus($('#form-status'), '');
  }

  document.querySelectorAll('[data-group]').forEach(group => group.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    group.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    if (group.dataset.group === 'reason') setNewOtherVisibility(button.dataset.value === 'Other', button.dataset.value === 'Other');
    else $('#custom-duration').value = '';
    error.hidden = true;
  }));
  $('#custom-duration').addEventListener('input', () => {
    document.querySelectorAll('[data-group="duration"] button').forEach(item => item.setAttribute('aria-pressed', 'false'));
    error.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (view !== 'form') return;
    syncSession();
    if (view !== 'form') return;
    if (form.hidden) return $('#other-session-resume').focus();
    const next = formValues();
    if (!next.reason && !next.intendedMinutes) return formError('Choose a reason and enter an intended duration from 1 to 240 minutes.');
    if (!next.reason) return formError('Choose a reason. For Other, enter up to 80 characters describing your reason.');
    if (!next.intendedMinutes) return formError('Enter a whole intended duration from 1 to 240 minutes.');
    const started = sessions.start(state.appId, next.reason, next.intendedMinutes);
    if (!started.session) return formError('Your session could not be saved in this browser. Please check storage permissions and try again.');
    showActive(started.session, started.saved);
  });
  $('#keep-going').onclick = () => {
    dismissedAt = displayedAt;
    try {
      sessionStorage.setItem(dismissalKey, JSON.stringify({ id: state.id, at: dismissedAt }));
    } catch {
      // The reminder remains dismissed for this page visit.
    }
    tick();
  };
  $('#edit-intention').onclick = () => {
    const standard = presetReasons.includes(state.reason);
    $('#active-reason').value = standard ? state.reason : 'Other';
    $('#active-custom-reason').value = standard ? '' : state.reason;
    setActiveOtherVisibility(!standard);
    $('#active-duration').value = state.intendedMinutes;
    setStatus($('#edit-status'), '');
    $('#active-intention-form').hidden = false;
    $('#active-reason').focus();
  };
  $('#active-reason').addEventListener('change', event => setActiveOtherVisibility(event.target.value === 'Other', event.target.value === 'Other'));
  $('#cancel-edit').onclick = () => {
    $('#active-intention-form').hidden = true;
    setStatus($('#edit-status'), '');
    $('#edit-intention').focus();
  };
  $('#active-intention-form').addEventListener('submit', event => {
    event.preventDefault();
    const choice = $('#active-reason').value;
    const reason = sessions.normalizeReason(choice === 'Other' ? $('#active-custom-reason').value : choice);
    const intendedMinutes = sessions.validMinutes($('#active-duration').value);
    if (!reason) return setStatus($('#edit-status'), 'Enter an Other reason with 1 to 80 characters.');
    if (!intendedMinutes) return setStatus($('#edit-status'), 'Enter a whole intended duration from 1 to 240 minutes.');
    const updated = sessions.updateActive(state.id, reason, intendedMinutes);
    if (!updated.saved) return setStatus($('#edit-status'), 'Your changes could not be saved in this browser. Please try again.');
    state = updated.session;
    paint();
    tick();
    setStatus($('#edit-status'), 'Intention updated. Your elapsed session time is still running.');
  });
  $('#close-app').onclick = () => {
    if (view !== 'active') return;
    pendingRecord = sessions.buildRecord(state, Date.now());
    saveSummary();
  };
  $('#retry-save').onclick = () => { if (pendingRecord) saveSummary(); };
  window.addEventListener('pageshow', syncSession);
  document.addEventListener('visibilitychange', () => {
    if (view === 'active' && !document.hidden) tick();
  });
  window.addEventListener('storage', event => {
    if ([null, sessions.activeKey, sessions.historyKey].includes(event.key)) syncSession();
    else if (view === 'active' && event.key === reminders.key) refreshReminderSettings();
  });
  paint();
  syncSession();
})();
