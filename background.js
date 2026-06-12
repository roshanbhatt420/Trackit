/**
 * Trackit — Background Service Worker
 * Handles tab tracking, idle detection, alarms, and notifications.
 */

import { categorize } from './lib/categories.js';
import { calculateFocusScore } from './lib/focus.js';
import { getExceededGoals } from './lib/goals.js';
import {
  todayKey, createDayRecord, getDayData, setDayData,
  getGoals, getCategoryOverrides, getSettings, cleanupOldData
} from './lib/storage.js';

// ── State ──
let activeTabInfo = null;  // { domain, startTime }
let tabSwitchCount = 0;
let notifiedGoals = new Set(); // Avoid duplicate notifications per session

// ── Tab Tracking ──

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  await flushTracking();
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    startTracking(tab.url);
  } catch (e) { /* tab may not exist */ }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url && tab.active) {
    await flushTracking();
    startTracking(changeInfo.url);
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    await flushTracking();
    activeTabInfo = null;
  } else {
    try {
      const [tab] = await chrome.tabs.query({ active: true, windowId });
      if (tab?.url) {
        await flushTracking();
        startTracking(tab.url);
      }
    } catch (e) { /* window may not have tabs */ }
  }
});

// ── Idle Detection ──

chrome.idle.setDetectionInterval(120); // 2 minutes

chrome.idle.onStateChanged.addListener(async (state) => {
  if (state === 'idle' || state === 'locked') {
    await flushTracking();
    activeTabInfo = null;
  } else if (state === 'active') {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url) startTracking(tab.url);
    } catch (e) {}
  }
});

// ── Tracking Logic ──

function startTracking(url) {
  try {
    const urlObj = new URL(url);
    if (!urlObj.hostname ||
        urlObj.protocol === 'chrome:' ||
        urlObj.protocol === 'chrome-extension:' ||
        urlObj.protocol === 'about:' ||
        urlObj.protocol === 'edge:') {
      return;
    }
    activeTabInfo = { domain: urlObj.hostname, startTime: Date.now() };
    tabSwitchCount++;
  } catch (e) { /* invalid URL */ }
}

async function flushTracking() {
  if (!activeTabInfo) return;

  const elapsed = Date.now() - activeTabInfo.startTime;
  if (elapsed < 1000) return; // Ignore sub-second visits

  const domain = activeTabInfo.domain;
  activeTabInfo = null;

  try {
    const today = todayKey();
    const overrides = await getCategoryOverrides();
    const dayData = (await getDayData(today)) || createDayRecord();

    // Update domain data
    if (!dayData.domains[domain]) {
      dayData.domains[domain] = {
        totalMs: 0,
        visits: 0,
        category: categorize(domain, overrides)
      };
    }
    dayData.domains[domain].totalMs += elapsed;
    dayData.domains[domain].visits++;

    // Update hourly
    const hour = new Date().getHours();
    dayData.hourly[hour] += Math.round(elapsed / 1000);

    // Update totals
    dayData.tabSwitches = tabSwitchCount;
    dayData.totalMs = Object.values(dayData.domains)
      .reduce((sum, d) => sum + d.totalMs, 0);

    // Calculate focus score
    const goals = await getGoals();
    dayData.focusScore = calculateFocusScore(dayData, goals);

    await setDayData(today, dayData);

    // Check goals for notifications
    await checkGoalNotifications(dayData, goals);
  } catch (e) {
    console.error('Trackit: Error recording time', e);
  }
}

// ── Goal Notifications ──

async function checkGoalNotifications(dayData, goals) {
  const settings = await getSettings();
  if (!settings.notificationsEnabled) return;

  const exceeded = getExceededGoals(goals, dayData);
  for (const goal of exceeded) {
    if (!notifiedGoals.has(goal.id)) {
      notifiedGoals.add(goal.id);
      chrome.notifications.create(`goal_${goal.id}`, {
        type: 'basic',
        iconUrl: 'assets/icons/icon128.png',
        title: '⚠️ Trackit — Goal Exceeded',
        message: `You've exceeded your goal: "${goal.label}"`,
        priority: 2
      });
    }
  }
}

// ── Alarms ──

// Setup weekly cleanup and daily reset alarms
chrome.runtime.onInstalled.addListener(() => {
  // Cleanup old data every day
  chrome.alarms.create('trackit_cleanup', { periodInMinutes: 1440 });

  // Reset notification state at midnight
  chrome.alarms.create('trackit_daily_reset', { periodInMinutes: 1440 });

  // Periodic flush (every 30 seconds via keepalive)
  chrome.alarms.create('trackit_flush', { periodInMinutes: 0.5 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  switch (alarm.name) {
    case 'trackit_cleanup':
      await cleanupOldData();
      break;
    case 'trackit_daily_reset':
      tabSwitchCount = 0;
      notifiedGoals.clear();
      break;
    case 'trackit_flush':
      await flushTracking();
      // Re-start tracking for current tab
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.url) startTracking(tab.url);
      } catch (e) {}
      break;
  }
});

// ── Startup ──

chrome.runtime.onStartup.addListener(async () => {
  await cleanupOldData();
  tabSwitchCount = 0;
  notifiedGoals.clear();
});

console.log('Trackit service worker started');
