// Multi-lock combo scoring, barrel-roll evade bonuses, afterburner fuel, lives, and floating callouts.

import { FLIGHT_CONFIG, SCORING_CONFIG } from './gameConfig.js';

const STORAGE_KEY = 'corona_breaker_flight_scores_v1';

function readStoredScores() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [58400, 34200, 16500];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((n) => Number(n) || 0).slice(0, 3);
    }
  } catch {
    // Ignore storage issues under sandboxed contexts
  }
  return [58400, 34200, 16500];
}

function writeStoredScores(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 3)));
  } catch {
    // Ignore storage issues
  }
}

export function createLockOnScoring() {
  let topScores = readStoredScores();

  const state = {
    score: 0,
    highScore: topScores[0] ?? 58400,
    topScores,
    multiplier: 1,
    chainTimer: 0,
    maxChain: 1,
    kills: 0,
    evades: 0,
    afterburner: 100,
    lives: FLIGHT_CONFIG.startLives,
    credits: FLIGHT_CONFIG.startCredits,
    nextOneUp: SCORING_CONFIG.oneUpInterval,
    isNewHigh: false,
    callouts: [],
  };

  function reset(keepCredits = false) {
    state.score = 0;
    state.multiplier = 1;
    state.chainTimer = 0;
    state.maxChain = 1;
    state.kills = 0;
    state.evades = 0;
    state.afterburner = 100;
    state.lives = FLIGHT_CONFIG.startLives;
    if (!keepCredits) state.credits = FLIGHT_CONFIG.startCredits;
    state.nextOneUp = SCORING_CONFIG.oneUpInterval;
    state.isNewHigh = false;
    state.callouts.length = 0;
  }

  function addCallout(text, x, y, z, color = '#2cf6ff') {
    state.callouts.push({ text, x, y, z, color, life: 0.95, maxLife: 0.95 });
    if (state.callouts.length > 14) state.callouts.shift();
  }

  function awardPoints(basePoints, boostBonus = false) {
    const pts = Math.round(basePoints * state.multiplier * (boostBonus ? 1.5 : 1.0));
    state.score += pts;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      state.isNewHigh = true;
    }
    while (state.score >= state.nextOneUp) {
      state.nextOneUp += SCORING_CONFIG.oneUpInterval;
      if (state.lives < FLIGHT_CONFIG.maxLives) {
        state.lives += 1;
        addCallout('1-UP EXTRA JET!', 0, 10, -25, '#7eff3b');
      }
    }
    return pts;
  }

  function registerKill(basePoints, x, y, z, label = null, byMissile = false, boostActive = false) {
    state.kills += 1;
    state.chainTimer = SCORING_CONFIG.chainDecaySec;
    if (byMissile || state.kills % 2 === 0) {
      state.multiplier = Math.min(SCORING_CONFIG.maxMultiplier, state.multiplier + 1);
      if (state.multiplier > state.maxChain) state.maxChain = state.multiplier;
    }
    state.afterburner = Math.min(100, state.afterburner + (byMissile ? 10 : 6));
    const pts = awardPoints(basePoints + (byMissile ? SCORING_CONFIG.missileBonus : 0), boostActive);
    addCallout(label ? `${label} +${pts.toLocaleString('en-US')}` : `+${pts}`, x, y + 1.2, z, byMissile ? '#ffd24c' : '#2cf6ff');
    return pts;
  }

  function registerEvade(x, y, z) {
    state.evades += 1;
    state.chainTimer = SCORING_CONFIG.chainDecaySec;
    state.multiplier = Math.min(SCORING_CONFIG.maxMultiplier, state.multiplier + 1);
    if (state.multiplier > state.maxChain) state.maxChain = state.multiplier;
    state.afterburner = Math.min(100, state.afterburner + 16);
    const pts = awardPoints(SCORING_CONFIG.evadeBonus);
    addCallout(`BARREL EVADE +${pts}`, x, y + 1.5, z, '#3dff9c');
    return pts;
  }

  function recordFinalScore() {
    const merged = [...topScores, state.score].sort((a, b) => b - a).slice(0, 3);
    topScores = merged;
    state.topScores = merged;
    state.highScore = merged[0] ?? state.highScore;
    writeStoredScores(merged);
  }

  function update(dt) {
    if (state.chainTimer > 0) {
      state.chainTimer = Math.max(0, state.chainTimer - dt);
      if (state.chainTimer === 0 && state.multiplier > 1) {
        state.multiplier = Math.max(1, Math.floor(state.multiplier * 0.5));
        if (state.multiplier > 1) state.chainTimer = SCORING_CONFIG.chainDecaySec * 0.5;
      }
    }
    for (let i = state.callouts.length - 1; i >= 0; i -= 1) {
      state.callouts[i].life -= dt;
      if (state.callouts[i].life <= 0) state.callouts.splice(i, 1);
    }
  }

  return {
    state,
    reset,
    addCallout,
    awardPoints,
    registerKill,
    registerEvade,
    recordFinalScore,
    update,
  };
}
