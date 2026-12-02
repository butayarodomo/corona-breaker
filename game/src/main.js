// Corona Breaker entrypoint: behind-the-jet 3D WebGL renderer, Canvas 2D fallback, lighting, and loop.

import * as THREE from 'three';
import { FLIGHT_CONFIG, PALETTE, WEAPON_TIERS } from './gameConfig.js';
import { createSeededRandom } from './seededRandom.js';
import { createMaterialLibrary, createStudioEnvironment } from './materialLibrary.js';
import { buildCorridorWorld } from './corridorWorldBuilder.js';
import { createVfxPipeline } from './vfxPipeline.js';
import { createInputController } from './inputController.js';
import { createWaveDirector } from './waveDirector.js';
import { createLockOnScoring } from './lockOnScoring.js';
import { createAudioSynthesizer } from './audioSynthesizer.js';
import { createCombatSimulation } from './combatSimulation.js';
import { createArcadeHud } from './arcadeHud.js';
import { applyDeterministicShot, applyInspectMode } from './deterministicShots.js';
import { createFallbackRenderer2d } from './fallbackRenderer2d.js';

const activeCanvas = document.getElementById('game-canvas');
const hudRoot = document.getElementById('hud-root');

function initWebGLRenderer(targetCanvas) {
  const probe = document.createElement('canvas');
  if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
    return null;
  }
  const attempts = [
    { antialias: true, powerPreference: 'high-performance' },
    { antialias: false, powerPreference: 'default' },
  ];
  for (const opts of attempts) {
    try {
      const r = new THREE.WebGLRenderer({ canvas: targetCanvas, ...opts });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.setSize(window.innerWidth, window.innerHeight, false);
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.15;
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
      return r;
    } catch {
      // Fall through to minimal or Canvas 2D
    }
  }
  return null;
}

const renderer = initWebGLRenderer(activeCanvas);
let fallback2d = null;

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTE.skyZenith);
scene.fog = new THREE.FogExp2(0xc2daf2, 0.0021);
if (renderer) {
  scene.environment = createStudioEnvironment(renderer);
  scene.environmentIntensity = 1.05;
}

const camera = new THREE.PerspectiveCamera(
  FLIGHT_CONFIG.cameraFov,
  Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
  0.5,
  600,
);
camera.position.set(0, 8.8, FLIGHT_CONFIG.cameraZ);
camera.lookAt(0, 6.5, -52);

if (!renderer) {
  fallback2d = createFallbackRenderer2d(activeCanvas, camera);
}

// Natural military daylight / atmospheric 3-point lighting rig
const hemiLight = new THREE.HemisphereLight(0xaad4ff, 0x4f6348, 1.08);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff3dc, 2.75);
sunLight.position.set(14, 28, -32);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x6ea8e0, 1.25);
fillLight.position.set(-18, 12, 24);
scene.add(fillLight);

const WEATHER_CYCLE = ['clear', 'partly', 'sunset', 'overcast', 'storm'];
let activeWeather = '';
function applyWeatherPreset(name) {
  if (!name || name === activeWeather) return;
  activeWeather = name;
  const p = corridor.setWeather(name);
  scene.background.setHex(p.zenith);
  scene.fog.color.setHex(p.horizon);
  scene.fog.density = p.fog;
  sunLight.color.setHex(p.sun);
  sunLight.intensity = p.sunInt;
  sunLight.position.set(...p.sunPos);
  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGnd);
}

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed')) || 4207;
const shotParam = params.get('shot');
const inspectParam = params.get('inspect');
const weatherOverride = params.get('weather');

const rng = createSeededRandom(seedParam);
const library = createMaterialLibrary(renderer);
const corridor = buildCorridorWorld(library);
scene.add(corridor.group);
applyWeatherPreset(weatherOverride || 'clear');

const vfx = createVfxPipeline(scene, library);
const input = createInputController(activeCanvas);
const scoring = createLockOnScoring();
const waveDirector = createWaveDirector(rng);
const audio = createAudioSynthesizer();

const sim = createCombatSimulation({
  scene,
  camera,
  library,
  corridor,
  vfx,
  input,
  scoring,
  waveDirector,
  audio,
  rng,
});

const hud = createArcadeHud(hudRoot, camera);
hud.bindActions({
  onStart: () => {
    audio.ensureUnlocked();
    sim.resetRun(true);
  },
  onRestart: () => {
    audio.ensureUnlocked();
    sim.resetRun(true);
  },
  onResume: () => {
    if (sim.state.mode === 'paused') sim.state.mode = 'playing';
  },
  onToggleMute: () => {
    audio.toggleMute();
  },
});

function onResize() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (renderer) renderer.setSize(w, h, false);
  if (fallback2d) fallback2d.resize(w, h);
}
window.addEventListener('resize', onResize);

let fpsEstimate = 60;
window.__gameDebug = () => ({
  rendererMode: renderer ? 'webgl' : 'canvas2d',
  mode: sim.state.mode,
  score: scoring.state.score,
  wave: sim.state.wave,
  lives: scoring.state.lives,
  credits: scoring.state.credits,
  mach: sim.state.mach,
  locks: sim.state.lockedTargets.length,
  enemies: sim.state.enemies.length,
  missiles: sim.state.playerMissiles.length,
  bolts: sim.state.playerBolts.length,
  bossHp: sim.state.boss ? Math.round(sim.state.boss.hp) : 0,
  bossTurretsAlive: sim.state.boss ? sim.state.boss.turrets.filter((t) => t.alive).length : 0,
  weaponLevel: sim.state.weaponLevel,
  weaponName: WEAPON_TIERS[Math.max(0, Math.min(WEAPON_TIERS.length - 1, sim.state.weaponLevel - 1))].name,
  pickups: sim.state.pickups.length,
  deathReason: sim.state.deathReason,
  gameOverLockTimer: sim.state.gameOverLockTimer,
  triangles: renderer ? renderer.info.render.triangles : 0,
  drawCalls: renderer ? renderer.info.render.calls : 0,
  geometries: renderer ? renderer.info.memory.geometries : 0,
  textures: renderer ? renderer.info.memory.textures : 0,
  fps: Math.round(fpsEstimate),
});

function renderCurrentFrame() {
  if (renderer) {
    renderer.render(scene, camera);
  } else if (fallback2d) {
    camera.updateMatrixWorld();
    fallback2d.render(sim, scoring.state, sim.state.elapsed);
  }
}

function updateEnvFromSky() {
  if (!renderer || !library.textures.skyDay?.image) return;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromEquirectangular(library.textures.skyDay);
    scene.environment = rt.texture;
    pmrem.dispose();
  } catch { /* keep studio fallback */ }
}

if (inspectParam) {
  library.ready.then(() => {
    updateEnvFromSky();
    applyInspectMode(sim, scene, corridor, vfx, hudRoot, camera, inspectParam, params.get('view') || 'iso', params.get('anim') || 'neutral');
    for (let i = 0; i < 2; i += 1) renderCurrentFrame();
    window.__shotReady = true;
  });
} else if (shotParam) {
  library.ready.then(() => {
    updateEnvFromSky();
    applyDeterministicShot(sim, scoring, vfx, shotParam);
    if (!weatherOverride) applyWeatherPreset(WEATHER_CYCLE[Math.max(0, (sim.state.wave - 1) % WEATHER_CYCLE.length)]);
    hud.update(sim.state, scoring.state, audio.isMuted());
    for (let i = 0; i < 3; i += 1) {
      renderCurrentFrame();
    }
    window.__shotReady = true;
  });
} else {
  library.ready.then(updateEnvFromSky);
  let lastTime = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now;
    if (dt > 0 && dt < 0.5) {
      fpsEstimate = fpsEstimate * 0.9 + (1 / dt) * 0.1;
    }
    sim.update(dt);
    if (!weatherOverride) {
      const idx = Math.max(0, (sim.state.wave - 1) % WEATHER_CYCLE.length);
      applyWeatherPreset(WEATHER_CYCLE[idx]);
    }
    hud.update(sim.state, scoring.state, audio.isMuted());
    renderCurrentFrame();
  }
  requestAnimationFrame(frame);
}
