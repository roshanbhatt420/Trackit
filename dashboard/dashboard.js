/**
 * Trackit — Dashboard Script
 * Full dashboard with all charts, goals management, heatmap, box plot, and weekly summary.
 */

import { todayKey, getDayData, getGoals, getMultipleDays, formatTime, formatTimeShort } from '../lib/storage.js';
import { CATEGORIES, isProductive } from '../lib/categories.js';
import { calculateFocusScore, getScoreInfo } from '../lib/focus.js';
import { createGoal, deleteGoal, calculateGoalProgress, getStatusColor } from '../lib/goals.js';
import { renderGauge, renderDonut, renderLineChart, renderVerticalBarChart, renderHeatmap } from '../lib/charts.js';

let weekData = [];
let todayData = null;
let goals = [];

// ── Init ──

document.addEventListener('DOMContentLoaded', async () => {
  await loadAllData();
  renderAll();
  setupGoalModal();
});

async function loadAllData() {
  const days = await getMultipleDays(7);
  weekData = days;
  todayData = days[0]?.data || null;
  goals = await getGoals();
}

function renderAll() {
  renderHeader();
  renderFocusScore();
  renderCategories();
  renderQuickStats();
  renderGoals();
  renderBarPlotChart();
  renderHeatmapChart();
  renderWeeklySummary();
  renderDomainLeaderboard();
}

// ── Header ──

function renderHeader() {
  const now = new Date();
  const endDate = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const startD = new Date(now);
  startD.setDate(startD.getDate() - 6);
  const startDate = startD.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  document.getElementById('dateRange').textContent = `${startDate} — ${endDate}`;

  const score = todayData ? calculateFocusScore(todayData, goals) : 0;
  document.getElementById('headerScore').textContent = score;
  document.getElementById('headerScore').style.color = getScoreInfo(score).color;

  const totalMs = todayData ? Object.values(todayData.domains).reduce((s, d) => s + d.totalMs, 0) : 0;
  document.getElementById('headerTime').textContent = formatTimeShort(totalMs);
}

// ── Focus Score ──

function renderFocusScore() {
  const score = todayData ? calculateFocusScore(todayData, goals) : 0;
  const info = getScoreInfo(score);

  renderGauge(document.getElementById('focusGauge'), score, info.color, 200);

  document.getElementById('scoreMeta').innerHTML = `
    <div style="font-size: 18px; font-weight: 700; color: ${info.color};">${info.emoji} ${info.label}</div>
    <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">Today's performance</div>
  `;

  // Focus trend (7 days)
  const trendData = weekData.map(({ date, data }) => {
    const s = data ? calculateFocusScore(data, goals) : 0;
    const d = new Date(date + 'T00:00:00');
    return { label: d.toLocaleDateString('en-US', { weekday: 'short' }), value: s };
  }).reverse();

  const trendCanvas = document.getElementById('trendChart');
  const rect = trendCanvas.parentElement.getBoundingClientRect();
  renderLineChart(trendCanvas, trendData, Math.max(rect.width - 20, 300), 140);
}

// ── Categories ──

function renderCategories() {
  if (!todayData || Object.keys(todayData.domains).length === 0) {
    document.getElementById('categoryLegend').innerHTML =
      '<p class="text-muted" style="font-size:13px">No activity yet</p>';
    renderDonut(document.getElementById('donutChart'), [], 180);
    return;
  }

  // Aggregate by category
  const catTotals = {};
  for (const info of Object.values(todayData.domains)) {
    const cat = info.category || 'other';
    catTotals[cat] = (catTotals[cat] || 0) + info.totalMs;
  }

  const sorted = Object.entries(catTotals).sort(([, a], [, b]) => b - a);
  const chartData = sorted.map(([cat, ms]) => ({
    label: CATEGORIES[cat]?.label || cat,
    value: ms,
    color: CATEGORIES[cat]?.color || '#64748b'
  }));

  renderDonut(document.getElementById('donutChart'), chartData, 180);

  // Legend
  document.getElementById('categoryLegend').innerHTML = sorted.slice(0, 6).map(([cat, ms]) => {
    const c = CATEGORIES[cat] || CATEGORIES.other;
    return `
      <div class="legend-item">
        <span class="legend-dot" style="background:${c.color}"></span>
        <span>${c.icon} ${c.label}</span>
        <span class="legend-value">${formatTimeShort(ms)}</span>
      </div>
    `;
  }).join('');
}

// ── Quick Stats ──

function renderQuickStats() {
  const container = document.getElementById('quickStats');

  let totalMs = 0, productiveMs = 0, totalSites = 0, totalVisits = 0;
  if (todayData) {
    for (const info of Object.values(todayData.domains)) {
      totalMs += info.totalMs;
      totalVisits += info.visits;
      if (isProductive(info.category)) productiveMs += info.totalMs;
    }
    totalSites = Object.keys(todayData.domains).length;
  }

  const productivePct = totalMs > 0 ? Math.round((productiveMs / totalMs) * 100) : 0;
  const switches = todayData?.tabSwitches || 0;
  const activeHours = todayData ? todayData.hourly.filter(s => s > 0).length : 0;

  const stats = [
    { label: 'Total Screen Time', value: formatTime(totalMs) },
    { label: 'Productive Time', value: formatTime(productiveMs), color: 'var(--success)' },
    { label: 'Productive %', value: `${productivePct}%`, color: productivePct >= 60 ? 'var(--success)' : productivePct >= 40 ? 'var(--warning)' : 'var(--danger)' },
    { label: 'Sites Visited', value: totalSites },
    { label: 'Tab Switches', value: switches },
    { label: 'Active Hours', value: activeHours },
    { label: 'Total Visits', value: totalVisits },
  ];

  container.innerHTML = stats.map(s => `
    <div class="quick-stat">
      <span class="quick-stat-label">${s.label}</span>
      <span class="quick-stat-value" style="${s.color ? `color:${s.color}` : ''}">${s.value}</span>
    </div>
  `).join('');
}

// ── Goals ──

function renderGoals() {
  const container = document.getElementById('goalsList');
  if (goals.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1">
        <p class="empty-state-text">No goals set yet. Click "Add Goal" to get started!</p>
      </div>
    `;
    return;
  }

  const progress = calculateGoalProgress(goals, todayData);
  container.innerHTML = progress.map(goal => {
    const statusColor = getStatusColor(goal.status);
    const barColor = goal.status === 'exceeded' ? 'var(--danger)' :
      goal.status === 'at_risk' ? 'var(--warning)' :
        goal.status === 'achieved' ? 'var(--success)' : 'var(--accent-primary)';
    const pct = Math.min(goal.progress, 100);
    const statusText = goal.status.replace('_', ' ');

    let currentLabel = '';
    if (goal.type === 'visit_limit') {
      currentLabel = `${goal.current} / ${goal.targetVisits} visits`;
    } else {
      currentLabel = `${formatTimeShort(goal.current)} / ${formatTimeShort(goal.targetMs)}`;
    }

    const catInfo = CATEGORIES[goal.category] || CATEGORIES.other;

    return `
      <div class="goal-card">
        <div class="goal-card-header">
          <div>
            <div class="goal-card-label">${escapeHtml(goal.label)}</div>
            <div class="goal-card-type"> ${catInfo.label} · ${goal.type.replace('_', ' ')}</div>
          </div>
          <span class="badge badge-${goal.status === 'exceeded' ? 'danger' : goal.status === 'at_risk' ? 'warning' : goal.status === 'achieved' ? 'success' : 'info'}">${statusText}</span>
        </div>
        <div class="goal-card-progress">
          <div class="progress-bar" style="height: 8px;">
            <div class="progress-fill" style="width: ${pct}%; background: ${barColor};"></div>
          </div>
        </div>
        <div class="goal-card-footer">
          <span class="goal-card-stats">${currentLabel}</span>
          <button class="btn btn-danger btn-sm" onclick="window._deleteGoal('${goal.id}')">Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

// Expose delete to onclick
window._deleteGoal = async (id) => {
  await deleteGoal(id);
  goals = await getGoals();
  renderGoals();
};

function setupGoalModal() {
  const modal = document.getElementById('goalModal');
  const typeSelect = document.getElementById('goalType');
  const categorySelect = document.getElementById('goalCategory');

  // Populate categories
  for (const [key, cat] of Object.entries(CATEGORIES)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = `${cat.icon} ${cat.label}`;
    categorySelect.appendChild(opt);
  }

  // Toggle time/visit input
  typeSelect.addEventListener('change', () => {
    const isVisit = typeSelect.value === 'visit_limit';
    document.getElementById('timeInputGroup').style.display = isVisit ? 'none' : '';
    document.getElementById('visitInputGroup').style.display = isVisit ? '' : 'none';
  });

  document.getElementById('addGoalBtn').addEventListener('click', () => {
    modal.style.display = 'flex';
  });

  document.getElementById('cancelGoal').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });

  document.getElementById('saveGoal').addEventListener('click', async () => {
    const type = typeSelect.value;
    const category = categorySelect.value;
    const label = document.getElementById('goalLabel').value.trim();
    if (!label) { alert('Please enter a label'); return; }

    const goalData = { type, category, label };
    if (type === 'visit_limit') {
      goalData.targetVisits = parseInt(document.getElementById('goalVisits').value) || 10;
    } else {
      goalData.targetMs = (parseFloat(document.getElementById('goalHours').value) || 1) * 3600000;
    }

    await createGoal(goalData);
    goals = await getGoals();
    modal.style.display = 'none';
    renderGoals();

    // Reset form
    document.getElementById('goalLabel').value = '';
  });
}

// ── Bar Plot ──

function renderBarPlotChart() {
  const dailyTotals = weekData.map(({ data }) => {
    if (!data) return 0;
    return Object.values(data.domains).reduce((s, d) => s + d.totalMs, 0);
  }).reverse();

  const labels = weekData.map(({ date }) => {
    const d = new Date(date + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  }).reverse();

  const chartData = labels.map((label, i) => ({
    label,
    value: dailyTotals[i],
    valueLabel: formatTimeShort(dailyTotals[i]),
    color: "#ffffff"

  }));

  const canvas = document.getElementById('barPlotChart');
  if (canvas) {
    renderVerticalBarChart(canvas, chartData, 500, 280);
  }
}

// ── Heatmap ──

function renderHeatmapChart() {
  renderHeatmap(document.getElementById('heatmapContainer'), [...weekData].reverse());
}

// ── Weekly Summary ──

function renderWeeklySummary() {
  const container = document.getElementById('weeklySummary');

  let totalMs = 0, productiveMs = 0, totalSites = new Set(), activeDays = 0;
  let dailyTotals = [];

  weekData.forEach(({ data }) => {
    if (!data) { dailyTotals.push(0); return; }
    let dayTotal = 0;
    for (const [domain, info] of Object.entries(data.domains)) {
      totalMs += info.totalMs;
      dayTotal += info.totalMs;
      totalSites.add(domain);
      if (isProductive(info.category)) productiveMs += info.totalMs;
    }
    dailyTotals.push(dayTotal);
    if (dayTotal > 0) activeDays++;
  });

  const avgDaily = activeDays > 0 ? totalMs / activeDays : 0;
  const productivePct = totalMs > 0 ? Math.round((productiveMs / totalMs) * 100) : 0;
  const avgScore = weekData.reduce((s, { data }) => s + (data ? calculateFocusScore(data, goals) : 0), 0) / 7;

  // Find most active day
  let maxDay = '', maxMs = 0;
  weekData.forEach(({ date, data }) => {
    if (!data) return;
    const dm = Object.values(data.domains).reduce((s, d) => s + d.totalMs, 0);
    if (dm > maxMs) { maxMs = dm; maxDay = new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' }); }
  });

  const summaryItems = [
    { label: 'Total Screen Time', value: formatTime(totalMs) },
    { label: 'Daily Average', value: formatTime(avgDaily) },
    { label: 'Productive %', value: `${productivePct}%`, color: productivePct >= 60 ? 'var(--success)' : 'var(--warning)' },
    { label: 'Avg Focus Score', value: Math.round(avgScore).toString(), color: getScoreInfo(Math.round(avgScore)).color },
    { label: 'Unique Sites', value: totalSites.size },
    { label: 'Active Days', value: `${activeDays}/7` },
    { label: 'Most Active Day', value: maxDay || '—' },
  ];

  container.innerHTML = summaryItems.map(s => `
    <div class="summary-stat">
      <span class="summary-label">${s.label}</span>
      <span class="summary-value" style="${s.color ? `color:${s.color}` : ''}">${s.value}</span>
    </div>
  `).join('');
}

// ── Domain Leaderboard ──

function renderDomainLeaderboard() {
  const container = document.getElementById('domainLeaderboard');

  // Aggregate across all days
  const domainTotals = {};
  weekData.forEach(({ data }) => {
    if (!data) return;
    for (const [domain, info] of Object.entries(data.domains)) {
      if (!domainTotals[domain]) {
        domainTotals[domain] = { totalMs: 0, category: info.category };
      }
      domainTotals[domain].totalMs += info.totalMs;
    }
  });

  const sorted = Object.entries(domainTotals)
    .sort(([, a], [, b]) => b.totalMs - a.totalMs)
    .slice(0, 10);

  if (sorted.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏆</div>
        <p class="empty-state-text">No browsing data yet</p>
      </div>
    `;
    return;
  }

  const maxMs = sorted[0][1].totalMs;

  container.innerHTML = sorted.map(([domain, info], i) => {
    const cat = CATEGORIES[info.category] || CATEGORIES.other;
    const pct = (info.totalMs / maxMs) * 100;
    const rankClass = i < 3 ? `top-${i + 1}` : '';

    return `
      <div class="leader-item">
        <div class="leader-rank ${rankClass}">${i + 1}</div>
        <span class="leader-domain">${escapeHtml(domain)}</span>
        <span class="leader-cat" style="background:${cat.color}15; color:${cat.color}">${cat.icon}</span>
        <div class="leader-bar-bg">
          <div class="leader-bar-fill" style="width:${pct}%; background:${cat.color}"></div>
        </div>
        <span class="leader-time">${formatTime(info.totalMs)}</span>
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
