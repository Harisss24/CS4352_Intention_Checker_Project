(() => {
  'use strict';
  const key = 'ic.reminderSettings';
  const presets = [5, 10, 15, 30];
  const maxMinutes = 240;
  const defaults = { enabled: true, frequencyMinutes: 10, vibration: true, notificationStyle: 'in-app' };
  const styles = ['in-app', 'sound', 'sound-and-in-app', 'silent'];

  function validMinutes(value) {
    return Number.isInteger(value) && value >= 1 && value <= maxMinutes;
  }

  function normalize(value) {
    const settings = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    return {
      enabled: typeof settings.enabled === 'boolean' ? settings.enabled : defaults.enabled,
      frequencyMinutes: validMinutes(settings.frequencyMinutes) ? settings.frequencyMinutes : defaults.frequencyMinutes,
      vibration: typeof settings.vibration === 'boolean' ? settings.vibration : defaults.vibration,
      notificationStyle: styles.includes(settings.notificationStyle) ? settings.notificationStyle : defaults.notificationStyle
    };
  }

  function readStore() {
    const raw = localStorage.getItem(key);
    const store = raw === null ? {} : JSON.parse(raw);
    if (!store || typeof store !== 'object' || Array.isArray(store)) throw new Error('Invalid reminder settings');
    return store;
  }

  function forApp(appId, store) {
    return normalize(Object.hasOwn(store, appId) ? store[appId] : null);
  }

  function cues(settings) {
    const style = settings.notificationStyle;
    return {
      message: style === 'in-app' || style === 'sound-and-in-app',
      sound: style === 'sound' || style === 'sound-and-in-app',
      vibration: settings.vibration
    };
  }

  function cueText(settings) {
    const { sound, vibration } = cues(settings);
    if (sound && vibration) return 'Simulated sound and vibration.';
    if (sound) return 'Simulated sound.';
    if (vibration) return 'Simulated vibration.';
    return '';
  }

  function dueAt(elapsedSeconds, settings) {
    const { message, sound, vibration } = cues(settings);
    if (!settings.enabled || !(message || sound || vibration)) return 0;
    const intervalSeconds = settings.frequencyMinutes * 60;
    return Math.floor(elapsedSeconds / intervalSeconds) * intervalSeconds;
  }

  function minutesText(minutes) {
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  }

  window.IC_REMINDERS = { key, presets, maxMinutes, validMinutes, normalize, readStore, forApp, cues, cueText, dueAt, minutesText };
})();
