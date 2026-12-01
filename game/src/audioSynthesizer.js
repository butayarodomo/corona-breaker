// Pure Web Audio API procedural arcade synthesizer (zero external audio files).

export function createAudioSynthesizer() {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let lastGrazeTime = 0;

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
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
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

  function playTone(freqStart, freqEnd, duration, type = 'triangle', vol = 0.25) {
    if (!ensureUnlocked() || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function playLaser() {
    playTone(760, 260, 0.055, 'sawtooth', 0.09);
  }

  function playGraze(multiplier) {
    const nowMs = performance.now();
    if (nowMs - lastGrazeTime < 45) return;
    lastGrazeTime = nowMs;
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    const base = pentatonic[Math.min(pentatonic.length - 1, Math.floor(multiplier / 2))];
    playTone(base, base * 1.25, 0.075, 'sine', 0.16);
  }

  function playDash() {
    playTone(320, 920, 0.12, 'triangle', 0.2);
  }

  function playEnemyDestroy(heavy = false) {
    playTone(heavy ? 180 : 280, 48, heavy ? 0.34 : 0.18, 'sawtooth', heavy ? 0.32 : 0.2);
  }

  function playCoronaBurst() {
    playTone(120, 42, 0.55, 'sawtooth', 0.36);
    playTone(520, 1480, 0.42, 'triangle', 0.25);
  }

  function playPlayerHit() {
    playTone(210, 52, 0.38, 'square', 0.35);
  }

  function playWaveClear() {
    playTone(440, 660, 0.16, 'triangle', 0.2);
    setTimeout(() => playTone(660, 880, 0.22, 'triangle', 0.22), 90);
  }

  function isMuted() {
    return muted;
  }

  return {
    ensureUnlocked,
    setMuted,
    toggleMute,
    isMuted,
    playLaser,
    playGraze,
    playDash,
    playEnemyDestroy,
    playCoronaBurst,
    playPlayerHit,
    playWaveClear,
  };
}
