(() => {
  "use strict";
  const reminders = window.IC_REMINDERS;
  const apps = { instagram: { name: "Instagram", badge: "Ig" }, tiktok: { name: "TikTok", badge: "Tk" }, youtube: { name: "YouTube", badge: "▶" } };
  const drafts = new Map();
  const byId = id => document.getElementById(id);
  let currentApp = null;
  const controls = { enabled: byId("reminders-enabled"), frequency: byId("reminder-frequency"), custom: byId("custom-reminder-minutes"), sound: byId("reminder-sound"), vibration: byId("reminder-vibration"), inApp: byId("reminder-in-app") };

  function readStore() {
    try {
      const store = reminders.readStore();
      byId("storage-warning").hidden = true;
      return store;
    } catch {
      byId("storage-warning").textContent = "Saved preferences could not be read. Default settings are shown; saving will try to store your choices again.";
      byId("storage-warning").hidden = false;
      return {};
    }
  }

  function confirmNavigation(event) {
    event.preventDefault();
    event.returnValue = true;
  }

  function readForm() {
    return {
      enabled: controls.enabled.checked,
      frequencyMinutes: Number(controls.frequency.value === "custom" ? controls.custom.value : controls.frequency.value),
      vibration: controls.vibration.checked,
      notificationStyle: controls.sound.checked ? (controls.inApp.checked ? "sound-and-in-app" : "sound") : (controls.inApp.checked ? "in-app" : "silent")
    };
  }

  function updateControls() {
    const enabled = controls.enabled.checked;
    const custom = controls.frequency.value === "custom";
    byId("frequency-controls").disabled = !enabled;
    byId("custom-frequency").hidden = !custom;
    controls.custom.disabled = !custom;
    byId("notification-controls").disabled = !enabled;
    byId("preview-button").disabled = !enabled || !reminders.validMinutes(readForm().frequencyMinutes);
    byId("disabled-note").hidden = enabled;
    byId("silent-note").hidden = !enabled || controls.sound.checked || controls.vibration.checked || controls.inApp.checked;
  }

  function closePreview() {
    byId("reminder-preview").hidden = true;
    byId("preview-button").setAttribute("aria-expanded", "false");
  }

  function updateOverview(store) {
    Object.keys(apps).forEach(id => {
      const settings = reminders.forApp(id, store);
      const { message, sound, vibration } = reminders.cues(settings);
      byId("summary-" + id).textContent = !settings.enabled ? "Off · Preferences kept"
        : message || sound || vibration ? "On · Every " + reminders.minutesText(settings.frequencyMinutes) : "On · No cues selected";
    });
  }

  function renderRoute(focusHeading = false) {
    const params = new URL(location.href).searchParams;
    const requestedApp = params.get("app");
    currentApp = Object.hasOwn(apps, requestedApp) ? requestedApp : null;
    const store = readStore();
    const back = byId("settings-back");
    const from = params.get("from");
    back.hidden = !currentApp;
    back.href = "reminders.html";
    byId("settings-back-label").textContent = "Back to Settings";
    if (currentApp && from === "action") {
      byId("settings-back-label").textContent = "Back to Action Plan";
      const action = new URL("session-details.html", location.href);
      action.searchParams.set("view", "action");
      action.searchParams.set("app", currentApp);
      for (const key of ["compare", "tab"]) {
        if (params.has(key)) action.searchParams.set(key, params.get(key));
      }
      back.href = action.href;
    }
    if (currentApp && (from === "session" || from === "intention")) {
      byId("settings-back-label").textContent = from === "session" ? "Back to Session" : "Back to Intention";
      back.href = "intention.html?app=" + currentApp;
    }
    updateOverview(store);
    byId("settings-overview").hidden = currentApp !== null;
    byId("app-settings").hidden = currentApp === null;
    byId("save-status").textContent = "";
    byId("save-error").hidden = true;
    controls.custom.setAttribute("aria-invalid", "false");
    closePreview();
    if (!currentApp) {
      byId("settings-title").textContent = "Settings";
      document.title = "Settings · Intention Checker";
      if (requestedApp) {
        byId("storage-warning").textContent = "That app is not supported. Choose Instagram, TikTok or YouTube below.";
        byId("storage-warning").hidden = false;
      }
      if (focusHeading) byId("settings-title").focus();
      return;
    }
    const app = apps[currentApp];
    const draft = drafts.get(currentApp);
    const settings = draft?.settings || reminders.forApp(currentApp, store);
    const preset = reminders.presets.includes(settings.frequencyMinutes);
    byId("settings-title").textContent = app.name + " reminders";
    document.title = app.name + " reminders · Intention Checker";
    controls.enabled.checked = settings.enabled;
    controls.frequency.value = draft?.frequencyChoice ?? (preset ? String(settings.frequencyMinutes) : "custom");
    controls.custom.value = draft?.customMinutes ?? (preset ? "" : String(settings.frequencyMinutes));
    controls.vibration.checked = settings.vibration;
    controls.sound.checked = ["sound", "sound-and-in-app"].includes(settings.notificationStyle);
    controls.inApp.checked = ["in-app", "sound-and-in-app"].includes(settings.notificationStyle);
    byId("draft-note").textContent = drafts.has(currentApp) ? "Unsaved changes. Select Save changes to keep them after refresh." : "";
    updateControls();
    if (focusHeading) byId("settings-title").focus();
  }

  document.querySelectorAll(".settings-app, .settings-back").forEach(link => {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.pathname !== location.pathname) return;
      event.preventDefault();
      history.pushState(null, "", link.href);
      renderRoute(true);
    });
  });
  window.addEventListener("popstate", () => renderRoute(true));
  function markDraft() {
    if (!currentApp) return;
    drafts.set(currentApp, { settings: readForm(), frequencyChoice: controls.frequency.value, customMinutes: controls.custom.value });
    window.addEventListener("beforeunload", confirmNavigation);
    byId("save-status").textContent = "";
    byId("save-error").hidden = true;
    controls.custom.setAttribute("aria-invalid", "false");
    byId("draft-note").textContent = "Unsaved changes. Select Save changes to keep them after refresh.";
    closePreview();
    updateControls();
  }
  byId("reminder-form").addEventListener("change", markDraft);
  controls.custom.addEventListener("input", markDraft);
  byId("preview-button").addEventListener("click", () => {
    if (!currentApp || !controls.enabled.checked) return;
    const settings = readForm();
    if (!reminders.validMinutes(settings.frequencyMinutes)) return;
    const { message, sound, vibration } = reminders.cues(settings);
    const timing = "After " + reminders.minutesText(settings.frequencyMinutes) + " on " + apps[currentApp].name;
    byId("preview-message").textContent = message ? timing + ", you’d see: Is this still what you intended?"
      : sound || vibration ? timing + ", the demo would show a simulated cue." : "There are no active cues to preview.";
    const previewStyle = byId("preview-style");
    previewStyle.textContent = reminders.cueText(settings);
    previewStyle.hidden = !previewStyle.textContent;
    byId("reminder-preview").hidden = false;
    byId("preview-button").setAttribute("aria-expanded", "true");
    byId("preview-heading").focus();
  });
  byId("dismiss-preview").addEventListener("click", () => { closePreview(); byId("preview-button").focus(); });
  byId("reminder-form").addEventListener("submit", event => {
    event.preventDefault();
    if (!currentApp) return;
    const settings = readForm();
    if (settings.enabled && !reminders.validMinutes(settings.frequencyMinutes)) {
      byId("save-status").textContent = "";
      byId("save-error").textContent = "Enter a whole reminder interval from 1 to " + reminders.maxMinutes + " minutes.";
      byId("save-error").hidden = false;
      controls.custom.setAttribute("aria-invalid", "true");
      controls.custom.focus();
      return;
    }
    const store = readStore();
    const keptInterval = !reminders.validMinutes(settings.frequencyMinutes);
    if (keptInterval) settings.frequencyMinutes = reminders.forApp(currentApp, store).frequencyMinutes;
    try {
      // Re-read on save to preserve settings saved for other apps or in another tab.
      const updated = { ...store, [currentApp]: settings };
      localStorage.setItem(reminders.key, JSON.stringify(updated));
      drafts.delete(currentApp);
      if (!drafts.size) window.removeEventListener("beforeunload", confirmNavigation);
      if (keptInterval) renderRoute();
      byId("storage-warning").hidden = true;
      byId("save-error").hidden = true;
      byId("save-status").textContent = apps[currentApp].name + " reminder settings saved.";
      byId("draft-note").textContent = "";
      updateOverview(updated);
    } catch {
      byId("save-status").textContent = "";
      byId("save-error").textContent = "Your settings could not be saved. Browser storage may be blocked or full. Your choices are still here; allow storage and try Save Changes again.";
      byId("save-error").hidden = false;
    }
  });
  renderRoute();
})();
