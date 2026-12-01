// High-contrast arcade HUD, boss bar, world-projected callouts, Title screen, and Game Over overlay.

import * as THREE from 'three';

export function createArcadeHud(rootEl, camera) {
  const projVec = new THREE.Vector3();

  rootEl.innerHTML = `
    <div class="hud-top">
      <div class="hud-corner hud-left">
        <div class="hud-label">PILOT LIVES</div>
        <div class="lives-row" id="hud-lives"></div>
        <div class="credits-pill" id="hud-credits">CREDITS 03</div>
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
            <span class="hi-value" id="hud-hiscore">042,500</span>
          </div>
        </div>
        <div class="chain-row">
          <div class="chain-pill" id="hud-chain">×1 CHAIN</div>
          <div class="graze-pill" id="hud-graze">GRAZES 00</div>
        </div>
      </div>

      <div class="hud-corner hud-right">
        <div class="corona-header">
          <span class="hud-label">CORONA OVERDRIVE</span>
          <span class="corona-pct" id="hud-corona-pct">0%</span>
        </div>
        <div class="corona-track">
          <div class="corona-fill" id="hud-corona-fill"></div>
        </div>
        <div class="controls-mini">
          <span class="key-pill" id="hud-burst-hint">[E] BURST</span>
          <button class="hud-btn" id="btn-mute" type="button">[M] AUDIO</button>
          <button class="hud-btn" id="btn-restart" type="button">[R] RETRY</button>
        </div>
      </div>
    </div>

    <div class="boss-bar hidden" id="hud-boss-bar">
      <div class="boss-title" id="hud-boss-name">HYPERION-IX SOLAR DREADNOUGHT</div>
      <div class="boss-track"><div class="boss-fill" id="hud-boss-fill"></div></div>
    </div>

    <div class="wave-banner hidden" id="hud-wave-banner">
      <div class="banner-wave" id="banner-wave-num">WAVE 01</div>
      <div class="banner-title" id="banner-wave-title">SOLAR IGNITION</div>
      <div class="banner-sub" id="banner-wave-sub">GRAZE ENEMY FIRE TO CHARGE CORONA BURST</div>
    </div>

    <div class="callouts-layer" id="hud-callouts"></div>

    <div class="overlay hidden" id="overlay-title">
      <div class="title-card">
        <div class="eyebrow">GILDED SOLAR FOUNDRY // 3D BULLET-GRAZE ARCADE</div>
        <h1 class="game-title">CORONA BREAKER</h1>
        <p class="title-tagline">Skim enemy fire inside your halo to charge <strong>CORONA BURST [E]</strong> and shatter projectiles into gold.</p>
        <div class="title-stats">
          <div class="stat-chip"><span>WASD / ARROWS</span>MOVE</div>
          <div class="stat-chip"><span>MOUSE / SPACE</span>FIRE</div>
          <div class="stat-chip"><span>SHIFT / R-CLICK</span>PHASE DASH</div>
          <div class="stat-chip"><span>E / Q</span>CORONA BURST</div>
        </div>
        <div class="title-scores" id="title-top-scores"></div>
        <div class="title-actions">
          <button class="primary-cta" id="btn-start" type="button">PRESS ENTER OR CLICK TO LAUNCH</button>
          <div class="credits-ready" id="title-credits">CREDITS 03 · 3 LIVES</div>
        </div>
      </div>
    </div>

    <div class="overlay hidden" id="overlay-pause">
      <div class="modal-card">
        <div class="modal-tag">SYSTEM PAUSED</div>
        <h2 class="modal-heading">PAUSED</h2>
        <p class="modal-sub">Press <strong>[P]</strong> or <strong>[ESC]</strong> to resume, or <strong>[R]</strong> for instant restart.</p>
        <div class="modal-actions">
          <button class="primary-cta" id="btn-resume" type="button">RESUME MISSION</button>
          <button class="secondary-cta" id="btn-pause-restart" type="button">INSTANT RESTART [R]</button>
        </div>
      </div>
    </div>

    <div class="overlay hidden" id="overlay-gameover">
      <div class="modal-card gameover-card">
        <div class="death-badge" id="go-death-reason">DESTROYED BY HYPERION THERMAL LANCE — WAVE 05</div>
        <h2 class="gameover-title">GAME OVER</h2>
        <div class="final-score-box">
          <span class="final-label">FINAL SCORE</span>
          <span class="final-value" id="go-final-score">000,000</span>
          <span class="new-hi hidden" id="go-new-hi">NEW HIGH SCORE!</span>
        </div>
        <div class="go-grid">
          <div class="go-cell"><span>HIGH SCORE</span><strong id="go-hiscore">042,500</strong></div>
          <div class="go-cell"><span>WAVE REACHED</span><strong id="go-wave">01</strong></div>
          <div class="go-cell"><span>MAX CHAIN</span><strong id="go-chain">×1</strong></div>
          <div class="go-cell"><span>TOTAL GRAZES</span><strong id="go-grazes">0</strong></div>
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
    score: rootEl.querySelector('#hud-score'),
    wave: rootEl.querySelector('#hud-wave'),
    hiscore: rootEl.querySelector('#hud-hiscore'),
    chain: rootEl.querySelector('#hud-chain'),
    graze: rootEl.querySelector('#hud-graze'),
    coronaPct: rootEl.querySelector('#hud-corona-pct'),
    coronaFill: rootEl.querySelector('#hud-corona-fill'),
    burstHint: rootEl.querySelector('#hud-burst-hint'),
    btnMute: rootEl.querySelector('#btn-mute'),
    btnRestart: rootEl.querySelector('#btn-restart'),
    bossBar: rootEl.querySelector('#hud-boss-bar'),
    bossName: rootEl.querySelector('#hud-boss-name'),
    bossFill: rootEl.querySelector('#hud-boss-fill'),
    waveBanner: rootEl.querySelector('#hud-wave-banner'),
    bannerNum: rootEl.querySelector('#banner-wave-num'),
    bannerTitle: rootEl.querySelector('#banner-wave-title'),
    bannerSub: rootEl.querySelector('#banner-wave-sub'),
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
    goGrazes: rootEl.querySelector('#go-grazes'),
    btnRetry: rootEl.querySelector('#btn-retry'),
  };

  let lastLives = -1;

  function renderLives(count) {
    if (count === lastLives) return;
    lastLives = count;
    let html = '';
    for (let i = 0; i < 5; i += 1) {
      const active = i < count;
      html += `<span class="life-pip ${active ? 'active' : 'lost'}" aria-hidden="true">▲</span>`;
    }
    el.lives.innerHTML = html;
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
    renderLives(scoreState.lives);
    el.credits.textContent = `CREDITS ${String(scoreState.credits).padStart(2, '0')}`;
    el.score.textContent = String(scoreState.score).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    el.hiscore.textContent = String(scoreState.highScore).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    el.wave.textContent = String(simState.wave).padStart(2, '0');
    el.chain.textContent = `×${scoreState.multiplier} CHAIN`;
    el.chain.classList.toggle('hot', scoreState.multiplier >= 8);
    el.graze.textContent = `GRAZES ${String(scoreState.grazeCount).padStart(2, '0')}`;

    const pct = Math.round(scoreState.coronaCharge);
    el.coronaPct.textContent = `${pct}%`;
    el.coronaFill.style.width = `${pct}%`;
    el.coronaFill.classList.toggle('ready', pct >= 100);
    el.burstHint.classList.toggle('ready', pct >= 100);
    el.burstHint.textContent = pct >= 100 ? '[E] CORONA READY!' : '[E] BURST';
    el.btnMute.textContent = muted ? '[M] MUTED' : '[M] AUDIO';

    // Boss HP bar
    if (simState.boss) {
      el.bossBar.classList.remove('hidden');
      el.bossName.textContent = simState.boss.name;
      const ratio = Math.max(0, Math.min(100, (simState.boss.hp / simState.boss.maxHp) * 100));
      el.bossFill.style.width = `${ratio}%`;
    } else {
      el.bossBar.classList.add('hidden');
    }

    // Wave intro banner (only in playing mode when timer > 0 and no boss bar collision)
    if (simState.mode === 'playing' && simState.waveBannerTimer > 0 && !simState.boss) {
      el.waveBanner.classList.remove('hidden');
      el.bannerNum.textContent = `WAVE ${String(simState.wave).padStart(2, '0')}`;
      el.bannerTitle.textContent = simState.waveTitle;
      el.bannerSub.textContent = simState.waveSubtitle;
    } else {
      el.waveBanner.classList.add('hidden');
    }

    // Overlays
    el.overlayTitle.classList.toggle('hidden', simState.mode !== 'title');
    el.overlayPause.classList.toggle('hidden', simState.mode !== 'paused');
    el.overlayGameOver.classList.toggle('hidden', simState.mode !== 'gameover');

    if (simState.mode === 'title') {
      el.titleScores.innerHTML = scoreState.topScores
        .map((s, idx) => `<span>#${idx + 1} ${s.toLocaleString('en-US')}</span>`)
        .join('');
      el.titleCredits.textContent = `CREDITS ${String(scoreState.credits).padStart(2, '0')} · ${scoreState.lives} LIVES`;
    }

    if (simState.mode === 'gameover') {
      el.goDeathReason.textContent = simState.deathReason || `HULL BREACHED — WAVE ${String(simState.wave).padStart(2, '0')}`;
      el.goFinalScore.textContent = scoreState.score.toLocaleString('en-US');
      el.goHiScore.textContent = scoreState.highScore.toLocaleString('en-US');
      el.goWave.textContent = String(simState.wave).padStart(2, '0');
      el.goChain.textContent = `×${scoreState.maxChain}`;
      el.goGrazes.textContent = String(scoreState.grazeCount);
      el.goNewHi.classList.toggle('hidden', !scoreState.isNewHigh);
    }

    // Floating world-projected callouts
    const w = window.innerWidth;
    const h = window.innerHeight;
    let calloutHtml = '';
    for (const c of scoreState.callouts) {
      projVec.set(c.x, 1.4, c.z).project(camera);
      if (projVec.z > 1) continue;
      const sx = Math.round((projVec.x * 0.5 + 0.5) * w);
      const sy = Math.round((-projVec.y * 0.5 + 0.5) * h - (1 - c.life / c.maxLife) * 24);
      const opacity = Math.min(1, (c.life / c.maxLife) * 1.4).toFixed(2);
      calloutHtml += `<div class="callout" style="left:${sx}px;top:${sy}px;color:${c.color};opacity:${opacity}">${c.text}</div>`;
    }
    el.callouts.innerHTML = calloutHtml;
  }

  return { bindActions, update };
}
