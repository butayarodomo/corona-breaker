// Risk-reward Graze-to-Overdrive scoring, multiplier chains, 1-UPs, and local top scores.

import { PLAYER_CONFIG, SCORING_CONFIG } from './gameConfig.js';

const STORAGE_KEY = 'corona_breaker_highscores_v1';

function readStoredScores() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [42500, 24800, 12400];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((n) => Number(n) || 0).slice(0, 3);
    }
  } catch {
    // Ignore storage errors under restricted browser contexts
  }
  return [42500, 24800, 12400];
}

function writeStoredScores(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 3)));
  } catch {
    // Ignore storage errors
  }
}

export function createGrazeScoring() {
  let topScores = readStoredScores();

  const state = {
    score: 0,
    highScore: topScores[0] ?? 42500,
    topScores,
    multiplier: 1,
    chainTimer: 0,
    maxChain: 1,
    grazeCount: 0,
    coronaCharge: 0,
    lives: PLAYER_CONFIG.startLives,
    credits: PLAYER_CONFIG.startCredits,
    nextOneUp: SCORING_CONFIG.oneUpInterval,
    isNewHigh: false,
    callouts: [],
  };

  function reset(keepCredits = false) {
    state.score = 0;
    state.multiplier = 1;
    state.chainTimer = 0;
    state.maxChain = 1;
    state.grazeCount = 0;
    state.coronaCharge = 0;
    state.lives = PLAYER_CONFIG.startLives;
    if (!keepCredits) state.credits = PLAYER_CONFIG.startCredits;
    state.nextOneUp = SCORING_CONFIG.oneUpInterval;
    state.isNewHigh = false;
    state.callouts.length = 0;
  }

  function addCallout(text, x, z, color = '#2cf6ff') {
    state.callouts.push({ text, x, z, color, life: 0.9, maxLife: 0.9 });
    if (state.callouts.length > 14) state.callouts.shift();
  }

  function awardPoints(basePoints) {
    const pts = Math.round(basePoints * state.multiplier);
    state.score += pts;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      state.isNewHigh = true;
    }
    while (state.score >= state.nextOneUp) {
      state.nextOneUp += SCORING_CONFIG.oneUpInterval;
      if (state.lives < PLAYER_CONFIG.maxLives) {
        state.lives += 1;
        addCallout('1-UP EXTRA SHIP!', 0, -2, '#7eff3b');
      }
    }
    return pts;
  }

  function registerGraze(x, z) {
    state.grazeCount += 1;
    state.chainTimer = SCORING_CONFIG.chainDecaySec;
    if (state.grazeCount % 3 === 0 && state.multiplier < SCORING_CONFIG.maxMultiplier) {
      state.multiplier += 1;
      if (state.multiplier > state.maxChain) state.maxChain = state.multiplier;
    }
    state.coronaCharge = Math.min(100, state.coronaCharge + SCORING_CONFIG.grazeCoronaGain);
    const pts = awardPoints(SCORING_CONFIG.grazePoints);
    if (state.grazeCount % 2 === 1) {
      addCallout(`GRAZE +${pts}`, x, z - 1.1, '#2cf6ff');
    }
    return pts;
  }

  function registerKill(basePoints, x, z, label = null) {
    state.chainTimer = SCORING_CONFIG.chainDecaySec;
    state.coronaCharge = Math.min(100, state.coronaCharge + SCORING_CONFIG.killCoronaGain);
    const pts = awardPoints(basePoints);
    addCallout(label ? `${label} +${pts.toLocaleString('en-US')}` : `+${pts}`, x, z - 1.2, '#ffd24c');
    return pts;
  }

  function registerShard(x, z) {
    state.chainTimer = Math.max(state.chainTimer, SCORING_CONFIG.chainDecaySec * 0.6);
    state.coronaCharge = Math.min(100, state.coronaCharge + SCORING_CONFIG.shardCoronaGain);
    return awardPoints(SCORING_CONFIG.shardPoints);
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
    registerGraze,
    registerKill,
    registerShard,
    recordFinalScore,
    update,
  };
}
