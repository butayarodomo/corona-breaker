// Pure Web Audio API supersonic jet synthesizer: Vulcan, radar lock tone, missile whoosh, and alarms.

export function createAudioSynthesizer() {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let lastLockMs = 0;

  function ensureUnlocked() {
    if (muted) return false;
    try {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.24;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.24, ctx.currentTime, 0.02);
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function playTone(freqStart, freqEnd, duration, type = 'triangle', vol = 0.22, delay = 0) {
    if (!ensureUnlocked() || !ctx || !masterGain) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), start + duration);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(start + duration + 0.01);
    } catch {
      // Ignore transient Web Audio timing errors
    }
  }

  function playVulcan() {
    playTone(540, 140, 0.048, 'sawtooth', 0.08);
  }

  function playLockBeep(lockCount) {
    const nowMs = performance.now();
    if (nowMs - lastLockMs < 65) return;
    lastLockMs = nowMs;
    const freq = 880 + Math.min(6, lockCount) * 140;
    playTone(freq, freq * 1.04, 0.075, 'square', 0.12);
  }

  function playMissileSalvo() {
    playTone(260, 1180, 0.22, 'sawtooth', 0.22);
    playTone(620, 180, 0.28, 'triangle', 0.18);
  }

  function playBarrelRoll() {
    playTone(280, 840, 0.16, 'triangle', 0.18);
  }

  function playJetDestroy(heavy = false) {
    playTone(heavy ? 160 : 240, 42, heavy ? 0.42 : 0.24, 'sawtooth', heavy ? 0.34 : 0.22);
  }

  function playPlayerHit() {
    playTone(190, 46, 0.42, 'square', 0.36);
  }

  function playWaveClear() {
    playTone(523, 784, 0.16, 'triangle', 0.2);
    playTone(784, 1046, 0.24, 'triangle', 0.22, 0.09);
  }

  function playWeaponUpgrade() {
    playTone(523, 560, 0.11, 'triangle', 0.22, 0);
    playTone(659, 700, 0.12, 'triangle', 0.22, 0.075);
    playTone(1046, 1180, 0.22, 'triangle', 0.26, 0.15);
  }

  function isMuted() {
    return muted;
  }

  return {
    ensureUnlocked,
    setMuted,
    toggleMute,
    isMuted,
    playVulcan,
    playLockBeep,
    playMissileSalvo,
    playBarrelRoll,
    playJetDestroy,
    playPlayerHit,
    playWaveClear,
    playWeaponUpgrade,
  };
}
