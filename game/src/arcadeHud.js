// Fighter-jet arcade HUD: lock-on diamonds, weapon upgrade tier, aim reticle, Mach meter, Title & Game Over.

import * as THREE from 'three';
import { WEAPON_TIERS } from './gameConfig.js';

export function createArcadeHud(rootEl, camera) {
  const projVec = new THREE.Vector3();

  rootEl.innerHTML = `
    <div class="hud-top">
      <div class="hud-corner hud-left">
        <div class="hud-label">PILOT LIVES</div>
        <div class="lives-row" id="hud-lives"></div>
        <div class="left-meta">
          <span class="credits-pill" id="hud-credits">CREDITS 03</span>
          <span class="mach-pill" id="hud-mach">MACH 1.6</span>
        </div>
      </div>

      <div class="hud-center">
        <div class="score-cluster">
          <div class="score-block">
            <span class="hud-label">SCORE</span>
            <span class="score-value" id="hud-score">000,000</span>
          </div>
          <div class="wave-badge">
            <span class="wave-tag">WAVE</span>
            <span class="wave-num" id="hud-wave">01</span>
          </div>
          <div class="score-block hi-block">
            <span class="hud-label">HI-SCORE</span>
            <span class="hi-value" id="hud-hiscore">058,400</span>
          </div>
        </div>
        <div class="chain-row">
          <div class="chain-pill" id="hud-chain">×1 CHAIN</div>
          <div class="graze-pill" id="hud-kills">KILLS 00</div>
        </div>
      </div>

      <div class="hud-corner hud-right">
        <div class="corona-header">
          <span class="hud-label wpn-name" id="hud-wpn-name">LV.1 TWIN VULCAN</span>
          <div class="wpn-pips" id="hud-wpn-pips"></div>
        </div>
        <div class="corona-header">
          <span class="hud-label">MULTI-LOCK SALVO</span>
          <div class="lock-pips" id="hud-locks"></div>
        </div>
        <div class="corona-header">
          <span class="hud-label">AFTERBURNER [SHIFT]</span>
          <span class="corona-pct" id="hud-boost-pct">100%</span>
        </div>
        <div class="corona-track">
          <div class="corona-fill" id="hud-boost-fill"></div>
        </div>
        <div class="controls-mini">
          <span class="key-pill" id="hud-salvo-hint">[E / R-CLICK] FIRE</span>
          <button class="hud-btn" id="btn-mute" type="button">[M] AUDIO</button>
          <button class="hud-btn" id="btn-restart" type="button">[R] RETRY</button>
        </div>
      </div>
    </div>

    <div class="boss-bar hidden" id="hud-boss-bar">
      <div class="boss-title" id="hud-boss-name">HYPERION-IX FLYING SKY-CARRIER</div>
      <div class="boss-track"><div class="boss-fill" id="hud-boss-fill"></div></div>
    </div>

    <div class="wave-banner hidden" id="hud-wave-banner">
      <div class="banner-wave" id="banner-wave-num">WAVE 01</div>
      <div class="banner-title" id="banner-wave-title">SUNLIT ARCHIPELAGO</div>
      <div class="banner-sub" id="banner-wave-sub">SWEEP TARGETS TO LOCK • [E] LAUNCH SALVO</div>
    </div>

    <div class="missile-warning hidden" id="hud-missile-warn">⚠ MISSILE INCOMING — PRESS [Q] BARREL ROLL!</div>

    <div class="aim-reticle hidden" id="hud-reticle"></div>
    <div class="locks-layer" id="hud-locks-layer"></div>
    <div class="callouts-layer" id="hud-callouts"></div>

    <div class="overlay hidden" id="overlay-title">
      <div class="title-card">
        <div class="eyebrow">SUPERSONIC 3D CHASE-CAM JET COMBAT</div>
        <h1 class="game-title">CORONA BREAKER</h1>
        <p class="title-tagline">Sweep your reticle to <strong>MULTI-LOCK ×6</strong> enemy jets, unleash curved missile salvos, and hit <strong>AFTERBURNER</strong> through canyon skies.</p>
        <div class="title-stats">
          <div class="stat-chip"><span>WASD / ARROWS</span>FLIGHT STEER</div>
          <div class="stat-chip"><span>MOUSE / SPACE</span>AIM &amp; VULCAN</div>
          <div class="stat-chip"><span>E / R-CLICK</span>HOMING SALVO</div>
          <div class="stat-chip"><span>SHIFT / Q</span>BOOST / ROLL</div>
        </div>
        <div class="title-scores" id="title-top-scores"></div>
        <div class="title-actions">
          <button class="primary-cta" id="btn-start" type="button">PRESS ENTER OR CLICK TO SCRAMBLE</button>
          <div class="credits-ready" id="title-credits">CREDITS 03 · 3 LIVES</div>
        </div>
      </div>
    </div>

    <div class="overlay hidden" id="overlay-pause">
      <div class="modal-card">
        <div class="modal-tag">AUTOPILOT HOLD</div>
        <h2 class="modal-heading">PAUSED</h2>
        <p class="modal-sub">Press <strong>[P]</strong> or <strong>[ESC]</strong> to resume flight, or <strong>[R]</strong> for instant restart.</p>
        <div class="modal-actions">
          <button class="primary-cta" id="btn-resume" type="button">RESUME FLIGHT</button>
          <button class="secondary-cta" id="btn-pause-restart" type="button">INSTANT RESTART [R]</button>
        </div>
      </div>
    </div>

    <div class="overlay hidden" id="overlay-gameover">
      <div class="modal-card gameover-card">
        <div class="death-badge" id="go-death-reason">SHOT DOWN BY HYPERION HOMING MISSILE — WAVE 05</div>
        <h2 class="gameover-title">GAME OVER</h2>
        <div class="final-score-box">
          <span class="final-label">FINAL SCORE</span>
          <span class="final-value" id="go-final-score">000,000</span>
          <span class="new-hi hidden" id="go-new-hi">NEW HIGH SCORE!</span>
        </div>
        <div class="go-grid">
          <div class="go-cell"><span>HIGH SCORE</span><strong id="go-hiscore">058,400</strong></div>
          <div class="go-cell"><span>WAVE REACHED</span><strong id="go-wave">01</strong></div>
          <div class="go-cell"><span>MAX CHAIN</span><strong id="go-chain">×1</strong></div>
          <div class="go-cell"><span>TARGETS DOWN</span><strong id="go-kills">0</strong></div>
        </div>
        <div class="modal-actions">
          <button class="primary-cta" id="btn-retry" type="button">PLAY AGAIN [ENTER / R]</button>
        </div>
      </div>
    </div>
  `;

  const el = {
    lives: rootEl.querySelector('#hud-lives'),
    credits: rootEl.querySelector('#hud-credits'),
    mach: rootEl.querySelector('#hud-mach'),
    score: rootEl.querySelector('#hud-score'),
    wave: rootEl.querySelector('#hud-wave'),
    hiscore: rootEl.querySelector('#hud-hiscore'),
    chain: rootEl.querySelector('#hud-chain'),
    kills: rootEl.querySelector('#hud-kills'),
    wpnName: rootEl.querySelector('#hud-wpn-name'),
    wpnPips: rootEl.querySelector('#hud-wpn-pips'),
    lockPips: rootEl.querySelector('#hud-locks'),
    boostPct: rootEl.querySelector('#hud-boost-pct'),
    boostFill: rootEl.querySelector('#hud-boost-fill'),
    salvoHint: rootEl.querySelector('#hud-salvo-hint'),
    btnMute: rootEl.querySelector('#btn-mute'),
    btnRestart: rootEl.querySelector('#btn-restart'),
    bossBar: rootEl.querySelector('#hud-boss-bar'),
    bossName: rootEl.querySelector('#hud-boss-name'),
    bossFill: rootEl.querySelector('#hud-boss-fill'),
    waveBanner: rootEl.querySelector('#hud-wave-banner'),
    bannerNum: rootEl.querySelector('#banner-wave-num'),
    bannerTitle: rootEl.querySelector('#banner-wave-title'),
    bannerSub: rootEl.querySelector('#banner-wave-sub'),
    missileWarn: rootEl.querySelector('#hud-missile-warn'),
    reticle: rootEl.querySelector('#hud-reticle'),
    locksLayer: rootEl.querySelector('#hud-locks-layer'),
    callouts: rootEl.querySelector('#hud-callouts'),
    overlayTitle: rootEl.querySelector('#overlay-title'),
    titleScores: rootEl.querySelector('#title-top-scores'),
    titleCredits: rootEl.querySelector('#title-credits'),
    btnStart: rootEl.querySelector('#btn-start'),
    overlayPause: rootEl.querySelector('#overlay-pause'),
    btnResume: rootEl.querySelector('#btn-resume'),
    btnPauseRestart: rootEl.querySelector('#btn-pause-restart'),
    overlayGameOver: rootEl.querySelector('#overlay-gameover'),
    goDeathReason: rootEl.querySelector('#go-death-reason'),
    goFinalScore: rootEl.querySelector('#go-final-score'),
    goNewHi: rootEl.querySelector('#go-new-hi'),
    goHiScore: rootEl.querySelector('#go-hiscore'),
    goWave: rootEl.querySelector('#go-wave'),
    goChain: rootEl.querySelector('#go-chain'),
    goKills: rootEl.querySelector('#go-kills'),
    btnRetry: rootEl.querySelector('#btn-retry'),
  };

  let lastLives = -1;
  let lastLockCount = -1;
  let lastMaxLocks = -1;
  let lastWeaponLevel = -1;
  let lastTitleScoresKey = '';
  let lastLockHtml = '';
  let lastCalloutHtml = '';

  function renderLives(count) {
    if (count === lastLives) return;
    lastLives = count;
    let html = '';
    for (let i = 0; i < 5; i += 1) {
      html += `<span class="life-pip ${i < count ? 'active' : 'lost'}" aria-hidden="true">▲</span>`;
    }
    el.lives.innerHTML = html;
  }

  function renderWeaponTier(level) {
    if (level === lastWeaponLevel) return;
    lastWeaponLevel = level;
    const tier = WEAPON_TIERS[Math.max(0, Math.min(WEAPON_TIERS.length - 1, level - 1))];
    el.wpnName.textContent = `LV.${tier.level} ${tier.name}`;
    el.wpnName.classList.toggle('max', level >= WEAPON_TIERS.length);
    let html = '';
    for (let i = 1; i <= WEAPON_TIERS.length; i += 1) {
      html += `<span class="wpn-pip ${i <= level ? 'active' : ''} ${level >= WEAPON_TIERS.length ? 'max' : ''}"></span>`;
    }
    el.wpnPips.innerHTML = html;
  }

  function renderLockPips(count, maxLocks) {
    if (count === lastLockCount && maxLocks === lastMaxLocks) return;
    lastLockCount = count;
    lastMaxLocks = maxLocks;
    let html = '';
    for (let i = 0; i < maxLocks; i += 1) {
      html += `<span class="lock-pip ${i < count ? 'locked' : ''}"></span>`;
    }
    el.lockPips.innerHTML = html;
  }

  function bindActions({ onStart, onRestart, onResume, onToggleMute }) {
    el.btnStart.addEventListener('click', onStart);
    el.btnRetry.addEventListener('click', onRestart);
    el.btnRestart.addEventListener('click', onRestart);
    el.btnPauseRestart.addEventListener('click', onRestart);
    el.btnResume.addEventListener('click', onResume);
    el.btnMute.addEventListener('click', onToggleMute);
  }

  function update(simState, scoreState, muted) {
    const tier = WEAPON_TIERS[Math.max(0, Math.min(WEAPON_TIERS.length - 1, (simState.weaponLevel ?? 1) - 1))];
    renderLives(scoreState.lives);
    renderWeaponTier(simState.weaponLevel ?? 1);
    renderLockPips(simState.lockedTargets.length, tier.maxLocks);
    el.credits.textContent = `CREDITS ${String(scoreState.credits).padStart(2, '0')}`;
    el.mach.textContent = simState.forwardSpeed > 220 ? `MACH ${simState.mach.toFixed(1)} BOOST` : `MACH ${simState.mach.toFixed(1)}`;
    el.mach.classList.toggle('boosting', simState.forwardSpeed > 220);

    el.score.textContent = String(scoreState.score).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    el.hiscore.textContent = String(scoreState.highScore).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    el.wave.textContent = String(simState.wave).padStart(2, '0');
    el.chain.textContent = `×${scoreState.multiplier} CHAIN`;
    el.chain.classList.toggle('hot', scoreState.multiplier >= 6);
    el.kills.textContent = `KILLS ${String(scoreState.kills).padStart(2, '0')}`;

    const pct = Math.round(scoreState.afterburner);
    el.boostPct.textContent = `${pct}%`;
    el.boostFill.style.width = `${pct}%`;
    el.boostFill.classList.toggle('ready', simState.forwardSpeed > 220);
    el.salvoHint.textContent = simState.lockedTargets.length > 0 ? `[E] LOCK ×${simState.lockedTargets.length} FIRE!` : '[E / R-CLICK] SALVO';
    el.salvoHint.classList.toggle('ready', simState.lockedTargets.length > 0);
    el.btnMute.textContent = muted ? '[M] MUTED' : '[M] AUDIO';

    // Boss HP bar
    if (simState.boss) {
      el.bossBar.classList.remove('hidden');
      el.bossName.textContent = simState.boss.name;
      el.bossFill.style.width = `${Math.max(0, Math.min(100, (simState.boss.hp / simState.boss.maxHp) * 100))}%`;
    } else {
      el.bossBar.classList.add('hidden');
    }

    // Wave banner
    if (simState.mode === 'playing' && simState.waveBannerTimer > 0 && !simState.boss) {
      el.waveBanner.classList.remove('hidden');
      el.bannerNum.textContent = `WAVE ${String(simState.wave).padStart(2, '0')}`;
      el.bannerTitle.textContent = simState.waveTitle;
      el.bannerSub.textContent = simState.waveSubtitle;
    } else {
      el.waveBanner.classList.add('hidden');
    }

    el.missileWarn.classList.toggle('hidden', simState.mode !== 'playing' || !simState.missileWarning);

    // Overlays
    el.overlayTitle.classList.toggle('hidden', simState.mode !== 'title');
    el.overlayPause.classList.toggle('hidden', simState.mode !== 'paused');
    el.overlayGameOver.classList.toggle('hidden', simState.mode !== 'gameover');

    if (simState.mode === 'title') {
      const key = scoreState.topScores.join(',');
      if (key !== lastTitleScoresKey) {
        lastTitleScoresKey = key;
        el.titleScores.innerHTML = scoreState.topScores
          .map((s, idx) => `<span>#${idx + 1} ${s.toLocaleString('en-US')}</span>`)
          .join('');
      }
      el.titleCredits.textContent = `CREDITS ${String(scoreState.credits).padStart(2, '0')} · ${scoreState.lives} LIVES`;
    }

    if (simState.mode === 'gameover') {
      el.goDeathReason.textContent = simState.deathReason || `SHOT DOWN — WAVE ${String(simState.wave).padStart(2, '0')}`;
      el.goFinalScore.textContent = scoreState.score.toLocaleString('en-US');
      el.goHiScore.textContent = scoreState.highScore.toLocaleString('en-US');
      el.goWave.textContent = String(simState.wave).padStart(2, '0');
      el.goChain.textContent = `×${scoreState.maxChain}`;
      el.goKills.textContent = String(scoreState.kills);
      el.goNewHi.classList.toggle('hidden', !scoreState.isNewHigh);
    }

    // Reticle & Lock-On Diamonds (world-projected)
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (simState.mode === 'playing') {
      el.reticle.classList.remove('hidden');
      const rx = (simState.aimNdcX * 0.5 + 0.5) * w;
      const ry = (-simState.aimNdcY * 0.5 + 0.5) * h;
      el.reticle.style.left = `${Math.round(rx)}px`;
      el.reticle.style.top = `${Math.round(ry)}px`;
      el.reticle.classList.toggle('locked', simState.lockedTargets.length > 0);
    } else {
      el.reticle.classList.add('hidden');
    }

    let lockHtml = '';
    if (simState.mode === 'playing') {
      for (let i = 0; i < simState.lockedTargets.length; i += 1) {
        const lt = simState.lockedTargets[i];
        projVec.set(lt.x, lt.y, lt.z).project(camera);
        if (projVec.z > 1) continue;
        const sx = Math.round((projVec.x * 0.5 + 0.5) * w);
        const sy = Math.round((-projVec.y * 0.5 + 0.5) * h);
        lockHtml += `<div class="lock-diamond" style="left:${sx}px;top:${sy}px"><span>LOCK 0${i + 1}</span></div>`;
      }
    }
    if (lockHtml !== lastLockHtml) {
      lastLockHtml = lockHtml;
      el.locksLayer.innerHTML = lockHtml;
    }

    let calloutHtml = '';
    for (const c of scoreState.callouts) {
      projVec.set(c.x, c.y, c.z).project(camera);
      if (projVec.z > 1) continue;
      const sx = Math.round((projVec.x * 0.5 + 0.5) * w);
      const sy = Math.round((-projVec.y * 0.5 + 0.5) * h - (1 - c.life / c.maxLife) * 26);
      const opacity = Math.min(1, (c.life / c.maxLife) * 1.4).toFixed(2);
      calloutHtml += `<div class="callout" style="left:${sx}px;top:${sy}px;color:${c.color};opacity:${opacity}">${c.text}</div>`;
    }
    if (calloutHtml !== lastCalloutHtml) {
      lastCalloutHtml = calloutHtml;
      el.callouts.innerHTML = calloutHtml;
    }
  }

  return { bindActions, update };
}
