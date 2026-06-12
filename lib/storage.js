/**
 * Storage helpers for Trackit.
 * All data stored in chrome.storage.local with 7-day retention.
 */

const RETENTION_DAYS = 7;

/** Get today's date key */
export function todayKey() {
  return new Date().toISOString().split('T')[0];
}

/** Get a date key for N days ago */
export function dateKey(daysAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

/** Get all date keys for the last N days */
export function getDateKeys(days = RETENTION_DAYS) {
  return Array.from({ length: days }, (_, i) => dateKey(i));
}

/** Create an empty day record */
export function createDayRecord() {
  return {
    domains: {},
    hourly: new Array(24).fill(0),
    focusScore: 0,
    tabSwitches: 0,
    totalMs: 0
  };
}

/** Read a day's data */
export async function getDayData(date) {
  const result = await chrome.storage.local.get(date);
  return result[date] || null;
}

/** Write a day's data */
export async function setDayData(date, data) {
  await chrome.storage.local.set({ [date]: data });
}

/** Get multiple days of data */
export async function getMultipleDays(days = RETENTION_DAYS) {
  const keys = getDateKeys(days);
  const result = await chrome.storage.local.get(keys);
  return keys.map(key => ({ date: key, data: result[key] || null }));
}

/** Clean up data older than retention period */
export async function cleanupOldData() {
  const allData = await chrome.storage.local.get(null);
  const validKeys = new Set(getDateKeys(RETENTION_DAYS));
  const keysToRemove = [];

  for (const key of Object.keys(allData)) {
    // Only remove date-formatted keys (YYYY-MM-DD)
    if (/^\d{4}-\d{2}-\d{2}$/.test(key) && !validKeys.has(key)) {
      keysToRemove.push(key);
    }
  }

  if (keysToRemove.length > 0) {
    await chrome.storage.local.remove(keysToRemove);
  }
}

/** Get/set user goals */
export async function getGoals() {
  const result = await chrome.storage.local.get('trackit_goals');
  return result.trackit_goals || [];
}

export async function setGoals(goals) {
  await chrome.storage.local.set({ trackit_goals: goals });
}

/** Get/set user category overrides */
export async function getCategoryOverrides() {
  const result = await chrome.storage.local.get('trackit_overrides');
  return result.trackit_overrides || {};
}

export async function setCategoryOverrides(overrides) {
  await chrome.storage.local.set({ trackit_overrides: overrides });
}

/** Get/set settings */
export async function getSettings() {
  const result = await chrome.storage.local.get('trackit_settings');
  return result.trackit_settings || { idleTimeout: 120, notificationsEnabled: true };
}

export async function setSettings(settings) {
  await chrome.storage.local.set({ trackit_settings: settings });
}

/** Format milliseconds to human readable */
export function formatTime(ms) {
  if (ms < 1000) return '0s';
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

/** Format ms to short time (e.g., "2.5h") */
export function formatTimeShort(ms) {
  const hours = ms / 3600000;
  if (hours >= 1) return `${hours.toFixed(1)}h`;
  const minutes = ms / 60000;
  if (minutes >= 1) return `${Math.round(minutes)}m`;
  return `${Math.round(ms / 1000)}s`;
}
