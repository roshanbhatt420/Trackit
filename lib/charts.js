/**
 * Custom chart rendering using Canvas API.
 * No external dependencies — all charts rendered natively.
 */

const DPR = window.devicePixelRatio || 1;

/** Setup a canvas for HiDPI rendering */
function setupCanvas(canvas, width, height) {
  canvas.width = width * DPR;
  canvas.height = height * DPR;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(DPR, DPR);
  return ctx;
}

/**
 * Render a circular gauge (focus score).
 */
export function renderGauge(canvas, score, color = '#7c3aed', size = 160) {
  const ctx = setupCanvas(canvas, size, size);
  const center = size / 2;
  const radius = size / 2 - 12;
  const lineWidth = 10;

  // Background ring
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Score arc
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + (Math.PI * 2 * score / 100);
  ctx.beginPath();
  ctx.arc(center, center, radius, startAngle, endAngle);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 15;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Score text
  ctx.fillStyle = '#f1f5f9';
  ctx.font = `bold ${size * 0.25}px 'Inter', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(score, center, center - 6);

  // Label
  ctx.fillStyle = '#ffffffff';
  ctx.font = `${size * 0.085}px 'Inter', sans-serif`;
  ctx.fillText('FOCUS SCORE', center, center + size * 0.14);
}

/**
 * Render a donut chart.
 * @param {Array} data - [{ label, value, color }]
 */
export function renderDonut(canvas, data, size = 200) {
  const ctx = setupCanvas(canvas, size, size);
  const center = size / 2;
  const outerRadius = size / 2 - 10;
  const innerRadius = outerRadius * 0.62;
  const total = data.reduce((s, d) => s + d.value, 0);

  if (total === 0) {
    ctx.beginPath();
    ctx.arc(center, center, outerRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = outerRadius - innerRadius;
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = "14px 'Inter', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('No data', center, center);
    return;
  }

  let currentAngle = -Math.PI / 2;
  for (const item of data) {
    const sliceAngle = (item.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(center, center, outerRadius, currentAngle, currentAngle + sliceAngle);
    ctx.arc(center, center, innerRadius, currentAngle + sliceAngle, currentAngle, true);
    ctx.closePath();
    ctx.fillStyle = item.color;
    ctx.fill();
    currentAngle += sliceAngle;
  }

  // Center hole shadow
  ctx.beginPath();
  ctx.arc(center, center, innerRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#141420';
  ctx.fill();
}

/**
 * Render a horizontal bar chart.
 * @param {Array} data - [{ label, value, color, maxValue? }]
 */
export function renderBarChart(canvas, data, width = 400, height = 250) {
  const ctx = setupCanvas(canvas, width, height);
  const padding = { top: 20, right: 20, bottom: 30, left: 100 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const barHeight = Math.min(28, chartH / data.length - 6);
  const maxVal = Math.max(...data.map(d => d.value), 1);

  data.forEach((item, i) => {
    const y = padding.top + i * (chartH / data.length) + (chartH / data.length - barHeight) / 2;
    const barW = (item.value / maxVal) * chartW;

    // Bar background
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    ctx.roundRect(padding.left, y, chartW, barHeight, 4);
    ctx.fill();

    // Bar
    if (barW > 0) {
      ctx.fillStyle = item.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(padding.left, y, Math.max(barW, 4), barHeight, 4);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Label
    ctx.fillStyle = '#cbd5e1';
    ctx.font = "12px 'Inter', sans-serif";
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, padding.left - 10, y + barHeight / 2);

    // Value
    ctx.fillStyle = '#94a3b8';
    ctx.font = "11px 'Inter', sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText(item.valueLabel || '', padding.left + barW + 8, y + barHeight / 2);
  });
}

/**
 * Render a vertical bar chart for weekly usage.
 * @param {Array} data - [{ label, value, valueLabel, color }]
 */
export function renderVerticalBarChart(canvas, data, width = 500, height = 280) {
  const ctx = setupCanvas(canvas, width, height);
  const padding = { top: 30, right: 20, bottom: 40, left: 50 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const barWidth = Math.min(32, (chartW / data.length) * 0.6);

  if (!data || data.length === 0) {
    ctx.fillStyle = 'var(--text-muted)';
    ctx.font = "14px 'Inter', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('No data yet', width / 2, height / 2);
    return;
  }

  const maxVal = Math.max(...data.map(d => d.value), 3600000); // minimum scale 1 hour

  // Y-axis scale function
  const yScale = (val) => padding.top + chartH - (val / maxVal) * chartH;

  // Grid lines
  const gridSteps = 4;
  ctx.strokeStyle = 'var(--border-subtle)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= gridSteps; i++) {
    const y = padding.top + (chartH / gridSteps) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(padding.left + chartW, y);
    ctx.stroke();

    // Y-axis label
    const val = maxVal - (maxVal / gridSteps) * i;
    const hours = (val / 3600000).toFixed(1);
    ctx.fillStyle = 'var(--text-muted)';
    ctx.font = "11px 'Inter', sans-serif";
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${hours}h`, padding.left - 10, y);
  }

  // Bars
  data.forEach((item, i) => {
    const x = padding.left + (chartW / data.length) * i + ((chartW / data.length) - barWidth) / 2;
    const y = yScale(item.value);
    const h = chartH - (y - padding.top);

    if (h > 0) {
      ctx.fillStyle = item.color || 'var(--text-secondary)';
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, h, [4, 4, 0, 0]);
      ctx.fill();
    }

    // X-axis label
    ctx.fillStyle = 'var(--text-muted)';
    ctx.font = "11px 'Inter', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(item.label, x + barWidth / 2, padding.top + chartH + 10);

    // Value label
    if (item.valueLabel && item.value > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'bottom';
      ctx.fillText(item.valueLabel, x + barWidth / 2, y - 6);
    }
  });
}

/**
 * Render a line chart (focus score trend).
 * @param {Array} data - [{ label, value }]
 */
export function renderLineChart(canvas, data, width = 400, height = 200) {
  const ctx = setupCanvas(canvas, width, height);
  const padding = { top: 20, right: 20, bottom: 40, left: 40 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const maxVal = Math.max(...data.map(d => d.value), 100);

  if (data.length === 0) return;

  // Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(padding.left + chartW, y);
    ctx.stroke();
  }

  // Points
  const points = data.map((d, i) => ({
    x: padding.left + (i / Math.max(data.length - 1, 1)) * chartW,
    y: padding.top + chartH - (d.value / maxVal) * chartH,
    ...d
  }));

  // Gradient fill
  const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.beginPath();
  ctx.moveTo(points[0].x, padding.top + chartH);
  points.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.strokeStyle = 'var(--text-primary)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Dots and labels
  points.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'var(--text-primary)';
    ctx.fill();
    ctx.strokeStyle = 'var(--bg-surface)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // X label
    ctx.fillStyle = '#64748b';
    ctx.font = "10px 'Inter', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(p.label, p.x, height - padding.bottom + 18);

    // Value label
    ctx.fillStyle = '#cbd5e1';
    ctx.font = "10px 'Inter', sans-serif";
    ctx.fillText(p.value, p.x, p.y - 10);
  });
}

/**
 * Render an hourly heatmap (7 days × 24 hours grid).
 * @param {container} container - DOM element to render into
 * @param {Array} weekData - Array of { date, data } objects (7 days)
 */
export function renderHeatmap(container, weekData) {
  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'heatmap-grid';

  // Header row (hours)
  const headerRow = document.createElement('div');
  headerRow.className = 'heatmap-row heatmap-header';
  headerRow.innerHTML = '<div class="heatmap-label"></div>';
  for (let h = 0; h < 24; h++) {
    const cell = document.createElement('div');
    cell.className = 'heatmap-cell-header';
    cell.textContent = h % 3 === 0 ? `${h}` : '';
    headerRow.appendChild(cell);
  }
  grid.appendChild(headerRow);

  // Find max value for color scaling
  let maxSeconds = 0;
  weekData.forEach(({ data }) => {
    if (data?.hourly) {
      data.hourly.forEach(s => { if (s > maxSeconds) maxSeconds = s; });
    }
  });
  if (maxSeconds === 0) maxSeconds = 3600;

  // Day rows
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  weekData.forEach(({ date, data }) => {
    const row = document.createElement('div');
    row.className = 'heatmap-row';

    const label = document.createElement('div');
    label.className = 'heatmap-label';
    const d = new Date(date + 'T00:00:00');
    label.textContent = dayNames[d.getDay()];
    row.appendChild(label);

    const hourly = data?.hourly || new Array(24).fill(0);
    for (let h = 0; h < 24; h++) {
      const cell = document.createElement('div');
      cell.className = 'heatmap-cell';
      const intensity = hourly[h] / maxSeconds;
      if (intensity > 0) {
        const alpha = 0.15 + intensity * 0.85;
        cell.style.backgroundColor = `rgba(255, 255, 255, ${alpha * 0.8})`;
      }
      const mins = Math.round(hourly[h] / 60);
      cell.title = `${dayNames[d.getDay()]} ${h}:00 — ${mins}m`;
      row.appendChild(cell);
    }
    grid.appendChild(row);
  });

  container.appendChild(grid);
}
