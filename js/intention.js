(() => {
  'use strict';
  const sessions = window.IC_SESSIONS;
  const apps = sessions.apps;
  const asked = new URLSearchParams(location.search).get('app')?.toLowerCase();
  const appId = Object.hasOwn(apps, asked) ? asked : 'instagram';
  let state = {appId, reason: '', intendedMinutes: 0};
  let interval;
  let pendingRecord;
  let view = 'form';
  const form = document.querySelector('#intention-form');
  const error = document.querySelector('#form-error');
  const views = [...document.querySelectorAll('[data-view]')];

  function show(name) {
    view = name;
    views.forEach(v => v.hidden = v.dataset.view !== name);
    const heading = document.querySelector(`[data-view="${name}"] h1`);
    heading.tabIndex = -1;
    heading.focus();
  }
  function paint() {
    document.querySelectorAll('[data-app-name]').forEach(n => n.textContent = apps[state.appId]);
    document.querySelectorAll('[data-reason]').forEach(n => n.textContent = state.reason);
    document.querySelectorAll('[data-duration]').forEach(n => n.textContent = state.intendedMinutes);
    const link = document.querySelector('#app-reminders');
    link.href = 'reminders.html?app=' + state.appId;
    link.textContent = apps[state.appId] + ' reminder settings';
  }
  function formatTime(seconds) {
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }

  function tick() {
    const seconds = sessions.elapsedSeconds(state.createdAt);
    document.querySelector('#session-timer').textContent = formatTime(seconds);
    document.querySelector('#timer-goal').textContent = seconds >= state.intendedMinutes * 60
      ? 'Your demo intention time has been reached.'
      : state.intendedMinutes + ' minute intention';
  }

  function showActive(session, saved = true) {
    state = session;
    document.querySelector('#session-storage-note').hidden = saved;
    paint();
    show('active');
    clearInterval(interval);
    tick();
    interval = setInterval(tick, 1000);
  }

  function showSummary(record, saved) {
    clearInterval(interval);
    const difference = record.actualSeconds - record.intendedMinutes * 60;
    document.querySelector('#actual-duration').textContent = formatTime(record.actualSeconds);
    document.querySelector('#duration-difference').textContent = difference === 0
      ? 'On goal'
      : formatTime(Math.abs(difference)) + (difference < 0 ? ' under goal' : ' over goal');
    document.querySelector('#goal-feedback').textContent = difference < 0
      ? 'You finished within your time goal.'
      : difference === 0
        ? 'You met your time goal exactly.'
        : 'You went past your time goal. A shorter check-in or a reminder may help next time.';
    document.querySelector('#save-session-failure').hidden = saved;
    const historyLink = document.querySelector('#view-session-history');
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
      return;
    }
    if (view !== 'form') return;
    const active = sessions.readActive();
    if (active && (!asked || active.appId === appId)) {
      showActive(active);
      return;
    }
    const notice = document.querySelector('#other-session');
    notice.hidden = !active;
    form.hidden = Boolean(active);
    if (active) {
      document.querySelector('#other-session-message').textContent =
        `Your ${apps[active.appId]} session is still active. Finish it before starting another.`;
      document.querySelector('#other-session-resume').href = window.IC_NAV.href('intention', { app: active.appId });
    }
  }

  document.querySelectorAll('[data-group]').forEach(group => group.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    group.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (group.dataset.group === 'reason') state.reason = b.dataset.value;
    else state.intendedMinutes = Number(b.dataset.value);
    error.hidden = true;
  }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (view !== 'form') return;
    syncSession();
    if (view !== 'form') return;
    if (form.hidden) {
      document.querySelector('#other-session-resume').focus();
      return;
    }
    if (!state.reason || !state.intendedMinutes) {
      error.textContent = 'Choose both a reason and an intended duration before starting.';
      error.hidden = false;
      return;
    }
    const started = sessions.start(state.appId, state.reason, state.intendedMinutes);
    showActive(started.session, started.saved);
  });
  document.querySelector('#keep-going').onclick = e => e.currentTarget.textContent = 'Continuing demo session';
  document.querySelector('#close-app').onclick = () => {
    if (view !== 'active') return;
    pendingRecord = sessions.buildRecord(state, Date.now());
    saveSummary();
  };
  document.querySelector('#retry-save').onclick = () => {
    if (pendingRecord) saveSummary();
  };
  window.addEventListener('pageshow', syncSession);
  window.addEventListener('storage', event => {
    if ([null, sessions.activeKey, sessions.historyKey].includes(event.key)) syncSession();
  });
  paint();
  syncSession();
})();
