/**
 * Focus Score Calculator (0–100 scale)
 * 
 * Components:
 *   productiveRatio  → 0–40 pts (time on productive categories / total time)
 *   switchPenalty    → 0–25 pts (fewer tab switches = higher score)
 *   streakBonus      → 0–20 pts (consecutive productive hours without distraction)
 *   goalAdherence    → 0–15 pts (% of goals met)
 */

import { CATEGORIES } from './categories.js';

/**
 * Calculate the focus score for a day's data.
 * @param {object} dayData - The day record from storage
 * @param {Array} goals - User goals array
 * @returns {number} Score between 0 and 100
 */
export function calculateFocusScore(dayData, goals = []) {
  if (!dayData || !dayData.domains || Object.keys(dayData.domains).length === 0) {
    return 0;
  }

  const productiveRatio = calcProductiveRatio(dayData);
  const switchPenalty = calcSwitchScore(dayData);
  const streakBonus = calcStreakBonus(dayData);
  const goalAdherence = calcGoalAdherence(dayData, goals);

  return Math.round(
    Math.min(100, productiveRatio + switchPenalty + streakBonus + goalAdherence)
  );
}

/** Productive time ratio (0–40 pts) */
function calcProductiveRatio(dayData) {
  let productiveMs = 0;
  let totalMs = 0;

  for (const [, info] of Object.entries(dayData.domains)) {
    totalMs += info.totalMs;
    if (CATEGORIES[info.category]?.productive) {
      productiveMs += info.totalMs;
    }
  }

  if (totalMs === 0) return 0;
  return (productiveMs / totalMs) * 40;
}

/** Tab switch score (0–25 pts) — fewer switches = higher score */
function calcSwitchScore(dayData) {
  const switches = dayData.tabSwitches || 0;
  // 0 switches = 25 pts, 100+ switches = ~5 pts
  if (switches <= 10) return 25;
  if (switches >= 100) return 5;
  return 25 - ((switches - 10) / 90) * 20;
}

/** Streak bonus (0–20 pts) — consecutive productive hours */
function calcStreakBonus(dayData) {
  const hourly = dayData.hourly || [];
  // Count hours with significant activity (>5 min)
  const activeHours = hourly.filter(s => s > 300).length;
  if (activeHours === 0) return 0;

  // Reward sustained activity: more active hours = higher score
  // 8+ active hours = max 20 pts
  return Math.min(20, (activeHours / 8) * 20);
}

/** Goal adherence (0–15 pts) */
function calcGoalAdherence(dayData, goals) {
  if (!goals || goals.length === 0) return 7; // Neutral score if no goals set

  let metCount = 0;
  for (const goal of goals) {
    if (isGoalMet(dayData, goal)) metCount++;
  }

  return (metCount / goals.length) * 15;
}

/** Check if a specific goal is met for the day */
function isGoalMet(dayData, goal) {
  const categoryTime = getCategoryTime(dayData, goal.category);

  switch (goal.type) {
    case 'time_limit':
      return categoryTime <= goal.targetMs;
    case 'time_target':
      return categoryTime >= goal.targetMs;
    case 'visit_limit': {
      const visits = getCategoryVisits(dayData, goal.category, goal.domain);
      return visits <= goal.targetVisits;
    }
    default:
      return false;
  }
}

/** Get total time for a category */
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
 * Get the focus score label and color based on score.
 */
export function getScoreInfo(score) {
  if (score >= 80) return { label: 'Excellent', color: '#10b981', emoji: '🔥' };
  if (score >= 60) return { label: 'Good', color: '#3b82f6', emoji: '👍' };
  if (score >= 40) return { label: 'Fair', color: '#f59e0b', emoji: '⚡' };
  if (score >= 20) return { label: 'Low', color: '#f97316', emoji: '⚠️' };
  return { label: 'Poor', color: '#ef4444', emoji: '💤' };
}
