/**
 * Trackit — Popup Script
 */

import { todayKey, getDayData, getGoals, formatTime } from '../lib/storage.js';
import { CATEGORIES } from '../lib/categories.js';
import { calculateFocusScore, getScoreInfo } from '../lib/focus.js';
import { calculateGoalProgress, getStatusColor } from '../lib/goals.js';
import { renderGauge } from '../lib/charts.js';

// ── Init ──

document.addEventListener('DOMContentLoaded', async () => {
  setDate();
  await loadData();

  // Dashboard buttons
  document.getElementById('openDashboard').addEventListener('click', openDashboard);
  document.getElementById('openDashboardBtn').addEventListener('click', openDashboard);
});

function setDate() {
  const now = new Date();
  const options = { weekday: 'long', month: 'short', day: 'numeric' };
  document.getElementById('currentDate').textContent = now.toLocaleDateString('en-US', options);
}

function openDashboard() {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/dashboard.html') });
}

async function loadData() {
  const today = todayKey();
  const dayData = await getDayData(today);
  const goals = await getGoals();

  renderFocusScore(dayData, goals);
  renderStats(dayData);
  renderTopDomains(dayData);
  renderGoals(dayData, goals);
}

// ── Focus Score ──

function renderFocusScore(dayData, goals) {
  const score = dayData ? calculateFocusScore(dayData, goals) : 0;
  const info = getScoreInfo(score);

  const canvas = document.getElementById('gaugeCanvas');
  renderGauge(canvas, score, info.color, 160);

  const label = document.getElementById('scoreLabel');
  label.textContent = `${info.emoji} ${info.label}`;
  label.style.color = info.color;
}

// ── Stats ──

function renderStats(dayData) {
  if (!dayData) return;

  const totalMs = Object.values(dayData.domains).reduce((s, d) => s + d.totalMs, 0);
  document.getElementById('totalTime').textContent = formatTime(totalMs);
  document.getElementById('totalSites').textContent = Object.keys(dayData.domains).length;

  // Productive percentage
  let productiveMs = 0;
  for (const info of Object.values(dayData.domains)) {
    if (CATEGORIES[info.category]?.productive) productiveMs += info.totalMs;
  }
  const pct = totalMs > 0 ? Math.round((productiveMs / totalMs) * 100) : 0;
  const pctEl = document.getElementById('productivePercent');
  pctEl.textContent = `${pct}%`;
  pctEl.style.color = pct >= 60 ? 'var(--success)' : pct >= 40 ? 'var(--warning)' : 'var(--danger)';
}

// ── Top Domains ──

function renderTopDomains(dayData) {
  const container = document.getElementById('topDomains');
  if (!dayData || Object.keys(dayData.domains).length === 0) return;

  const sorted = Object.entries(dayData.domains)
    .sort(([, a], [, b]) => b.totalMs - a.totalMs)
    .slice(0, 5);

  container.innerHTML = sorted.map(([domain, info], i) => {
    const cat = CATEGORIES[info.category] || CATEGORIES.other;
    return `
      <div class="domain-item">
        <div class="domain-rank rank-${i + 1}">${i + 1}</div>
        <div class="domain-info">
          <div class="domain-name">${escapeHtml(domain)}</div>
          <div class="domain-category" style="color: ${cat.color}">${cat.icon} ${cat.label}</div>
        </div>
        <div class="domain-time">${formatTime(info.totalMs)}</div>
      </div>
    `;
  }).join('');
}

// ── Goals ──

function renderGoals(dayData, goals) {
  const container = document.getElementById('goalsList');
  if (!goals || goals.length === 0) return;

  const progress = calculateGoalProgress(goals, dayData);
  const top3 = progress.slice(0, 3);

  container.innerHTML = top3.map(goal => {
    const statusColor = getStatusColor(goal.status);
    const barColor = goal.status === 'exceeded' ? 'var(--danger)' :
                     goal.status === 'at_risk' ? 'var(--warning)' :
                     goal.status === 'achieved' ? 'var(--success)' : 'var(--accent-primary)';
    const pct = Math.min(goal.progress, 100);
    const statusLabel = goal.status.replace('_', ' ');

    return `
      <div class="goal-item">
        <div class="goal-header">
          <span class="goal-label">${escapeHtml(goal.label)}</span>
          <span class="goal-status" style="color: ${statusColor}">${statusLabel}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${pct}%; background: ${barColor};"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ── Helpers ──

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
