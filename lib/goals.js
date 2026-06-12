/**
 * Goals CRUD and progress tracking.
 */

import { getGoals, setGoals } from './storage.js';
import { CATEGORIES } from './categories.js';

/** Generate a unique goal ID */
function generateId() {
  return 'goal_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/**
 * Create a new goal.
 * @param {object} goalData - { type, category, targetMs?, targetVisits?, domain?, label }
 */
export async function createGoal(goalData) {
  const goals = await getGoals();
  const goal = {
    id: generateId(),
    type: goalData.type,          // 'time_limit' | 'time_target' | 'visit_limit'
    category: goalData.category,
    targetMs: goalData.targetMs || 0,
    targetVisits: goalData.targetVisits || 0,
    domain: goalData.domain || null,
    label: goalData.label,
    createdAt: new Date().toISOString().split('T')[0],
    active: true
  };
  goals.push(goal);
  await setGoals(goals);
  return goal;
}

/** Delete a goal by ID */
export async function deleteGoal(id) {
  const goals = await getGoals();
  const filtered = goals.filter(g => g.id !== id);
  await setGoals(filtered);
}

/** Toggle goal active state */
export async function toggleGoal(id) {
  const goals = await getGoals();
  const goal = goals.find(g => g.id === id);
  if (goal) goal.active = !goal.active;
  await setGoals(goals);
}

/**
 * Calculate progress for all goals against a day's data.
 * @returns {Array} Goals with progress info
 */
export function calculateGoalProgress(goals, dayData) {
  if (!dayData) {
    return goals.map(g => ({ ...g, current: 0, progress: 0, status: 'on_track' }));
  }

  return goals.filter(g => g.active).map(goal => {
    let current = 0;
    let progress = 0;
    let status = 'on_track';

    if (goal.type === 'time_limit') {
      current = getCategoryTime(dayData, goal.category);
      progress = goal.targetMs > 0 ? (current / goal.targetMs) * 100 : 0;
      if (progress >= 100) status = 'exceeded';
      else if (progress >= 80) status = 'at_risk';
    } else if (goal.type === 'time_target') {
      current = getCategoryTime(dayData, goal.category);
      progress = goal.targetMs > 0 ? (current / goal.targetMs) * 100 : 0;
      if (progress >= 100) status = 'achieved';
      else if (progress >= 50) status = 'on_track';
      else status = 'behind';
    } else if (goal.type === 'visit_limit') {
      current = getCategoryVisits(dayData, goal.category, goal.domain);
      progress = goal.targetVisits > 0 ? (current / goal.targetVisits) * 100 : 0;
      if (progress >= 100) status = 'exceeded';
      else if (progress >= 80) status = 'at_risk';
    }

    return { ...goal, current, progress: Math.min(progress, 150), status };
  });
}

/** Get total time for a category from day data */
function getCategoryTime(dayData, category) {
  let total = 0;
  for (const info of Object.values(dayData.domains)) {
    if (info.category === category) total += info.totalMs;
  }
  return total;
}

/** Get visit count for a category or specific domain */
function getCategoryVisits(dayData, category, domain) {
  if (domain && dayData.domains[domain]) {
    return dayData.domains[domain].visits;
  }
  let total = 0;
  for (const info of Object.values(dayData.domains)) {
    if (info.category === category) total += info.visits;
  }
  return total;
}

/**
 * Check if any goals have been exceeded, for notification purposes.
 */
export function getExceededGoals(goals, dayData) {
  const progress = calculateGoalProgress(goals, dayData);
  return progress.filter(g =>
    (g.type === 'time_limit' && g.status === 'exceeded') ||
    (g.type === 'visit_limit' && g.status === 'exceeded')
  );
}

/** Get status color */
export function getStatusColor(status) {
  switch (status) {
    case 'achieved': return '#10b981';
    case 'on_track': return '#3b82f6';
    case 'at_risk': return '#f59e0b';
    case 'exceeded': return '#ef4444';
    case 'behind': return '#f97316';
    default: return '#64748b';
  }
}
