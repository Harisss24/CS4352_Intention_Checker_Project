(() => {
  'use strict';
  const KEY = 'ic.currentIntention', SESSIONS_KEY = 'ic.demoSessions';
  const apps = {instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube'};
  const presets = ['Messages', 'Friends', 'Entertainment', 'Create content'];
  const asked = new URLSearchParams(location.search).get('app')?.toLowerCase();
  let state = {appId: Object.hasOwn(apps, asked) ? asked : 'instagram', reason: '', intendedMinutes: 0};
  let startedAt = 0, interval;
  const $ = selector => document.querySelector(selector);
  const views = [...document.querySelectorAll('[data-view]')];
  const error = $('#form-error'), formStatus = $('#form-status'), editStatus = $('#edit-status');
  const normalizeReason = value => {
    const result = String(value || '').trim().replace(/\s+/g, ' ');
    return result.length && result.length <= 80 ? result : '';
  };
  const validMinutes = value => {
    const result = Number(value);
    return Number.isInteger(result) && result >= 1 && result <= 240 ? result : 0;
  };
  function status(node, message) { node.textContent = message; node.hidden = !message; }
  function show(name) {
    views.forEach(view => view.hidden = view.dataset.view !== name);
    const heading = $(`[data-view="${name}"] h1`); heading.tabIndex = -1; heading.focus();
  }
  function paint() {
    document.querySelectorAll('[data-app-name]').forEach(node => node.textContent = apps[state.appId]);
    document.querySelectorAll('[data-reason]').forEach(node => node.textContent = state.reason);
    document.querySelectorAll('[data-duration]').forEach(node => node.textContent = state.intendedMinutes);
    $('#app-reminders').href = 'reminders.html?app=' + state.appId;
    $('#app-reminders').textContent = apps[state.appId] + ' reminder settings';
  }
  function tick() {
    const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    $('#session-timer').textContent = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
    $('#timer-goal').textContent = seconds >= state.intendedMinutes * 60 ? 'Your demo intention time has been reached.' : state.intendedMinutes + ' minute intention';
  }
  function startTimer() { clearInterval(interval); tick(); interval = setInterval(tick, 1000); }
  function saveActive() {
    try { localStorage.setItem(KEY, JSON.stringify({...state, status: 'active', createdAt: new Date(startedAt).toISOString()})); return true; } catch (_) { return false; }
  }
  function customReasonVisible() {
    const selected = $('[data-group="reason"] button[data-value="Other"]')?.getAttribute('aria-pressed') === 'true';
    $('#custom-reason-wrap').hidden = !selected; $('#custom-reason').required = selected;
    if (selected) $('#custom-reason').focus();
  }
  function formValues() {
    const selectedReason = $('[data-group="reason"] button[aria-pressed="true"]')?.dataset.value;
    const reason = selectedReason === 'Other' ? normalizeReason($('#custom-reason').value) : normalizeReason(selectedReason);
    const presetDuration = $('[data-group="duration"] button[aria-pressed="true"]')?.dataset.value;
    return {reason, intendedMinutes: validMinutes(presetDuration || $('#custom-duration').value)};
  }
  function formError(message) { error.textContent = message; error.hidden = false; status(formStatus, ''); }

  document.querySelectorAll('[data-group]').forEach(group => group.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button) return;
    group.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    if (group.dataset.group === 'reason') customReasonVisible(); else $('#custom-duration').value = '';
    error.hidden = true;
  }));
  $('#custom-duration').addEventListener('input', () => { document.querySelectorAll('[data-group="duration"] button').forEach(item => item.setAttribute('aria-pressed', 'false')); error.hidden = true; });
  $('#intention-form').addEventListener('submit', event => {
    event.preventDefault(); const next = formValues();
    if (!next.reason && !next.intendedMinutes) return formError('Choose a reason and enter an intended duration from 1 to 240 minutes.');
    if (!next.reason) return formError('Choose a reason. For Other, enter up to 80 characters describing your reason.');
    if (!next.intendedMinutes) return formError('Enter a whole intended duration from 1 to 240 minutes.');
    state = {...state, ...next}; startedAt = Date.now();
    if (!saveActive()) return formError('Your session could not be saved in this browser. Please check storage permissions and try again.');
    paint(); show('active'); startTimer();
  });
  $('#keep-going').onclick = event => event.currentTarget.textContent = 'Continuing demo session';
  $('#edit-intention').addEventListener('click', () => {
    $('#active-intention-form').hidden = false;
    const standard = presets.includes(state.reason); $('#active-reason').value = standard ? state.reason : 'Other';
    $('#active-custom-reason').value = standard ? '' : state.reason; $('#active-custom-reason-wrap').hidden = standard;
    $('#active-duration').value = state.intendedMinutes; status(editStatus, ''); $('#active-reason').focus();
  });
  $('#cancel-edit').onclick = () => { $('#active-intention-form').hidden = true; status(editStatus, ''); };
  $('#active-reason').addEventListener('change', event => {
    const other = event.target.value === 'Other'; $('#active-custom-reason-wrap').hidden = !other; $('#active-custom-reason').required = other;
    if (other) $('#active-custom-reason').focus();
  });
  $('#active-intention-form').addEventListener('submit', event => {
    event.preventDefault();
    const choice = $('#active-reason').value;
    const reason = choice === 'Other' ? normalizeReason($('#active-custom-reason').value) : normalizeReason(choice);
    const intendedMinutes = validMinutes($('#active-duration').value);
    if (!reason) return status(editStatus, 'Enter an Other reason with 1 to 80 characters.');
    if (!intendedMinutes) return status(editStatus, 'Enter a whole intended duration from 1 to 240 minutes.');
    const previous = state;
    state = {...state, reason, intendedMinutes};
    if (!saveActive()) { state = previous; return status(editStatus, 'Your changes could not be saved in this browser. Please try again.'); }
    paint(); tick(); status(editStatus, 'Intention updated. Your elapsed session time is still running.');
  });
  function completedSession() {
    const date = new Date(startedAt), pad = value => String(value).padStart(2, '0');
    return {id: 'demo-' + Date.now(), appId: state.appId, date: date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()), startedAt: pad(date.getHours()) + ':' + pad(date.getMinutes()), reason: state.reason, intendedMinutes: state.intendedMinutes, actualMinutes: Math.max(1, Math.ceil((Date.now() - startedAt) / 60000)), note: 'Completed in the simulated Intention Checker session.'};
  }
  $('#close-app').onclick = () => {
    clearInterval(interval); const session = completedSession(); $('#actual-duration').textContent = session.actualMinutes;
    try {
      const existing = JSON.parse(localStorage.getItem(SESSIONS_KEY));
      localStorage.setItem(SESSIONS_KEY, JSON.stringify([...(Array.isArray(existing) ? existing : []), session]));
      localStorage.removeItem(KEY); $('#summary-history-status').textContent = 'Saved to your demo session history.';
    } catch (_) { $('#summary-history-status').textContent = 'This summary could not be saved to browser history.'; }
    show('summary');
  };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)), timestamp = Date.parse(saved?.createdAt);
    const reason = normalizeReason(saved?.reason), intendedMinutes = validMinutes(saved?.intendedMinutes);
    if (saved?.status === 'active' && Object.hasOwn(apps, saved.appId) && (!asked || asked === saved.appId) && reason && intendedMinutes && Number.isFinite(timestamp) && timestamp <= Date.now()) {
      state = {appId: saved.appId, reason, intendedMinutes}; startedAt = timestamp; paint(); show('active'); startTimer();
    }
  } catch (_) {}
  paint();
})();
