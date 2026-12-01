// Corona Breaker entrypoint: WebGL renderer, lighting rig, simulation loop, and debug/shot hooks.

import * as THREE from 'three';
import { ARENA_CONFIG, PALETTE } from './gameConfig.js';
import { createSeededRandom } from './seededRandom.js';
import { createMaterialLibrary, createStudioEnvironment } from './materialLibrary.js';
import { buildSolarForgeArena } from './arenaBuilder.js';
import { createVfxPipeline } from './vfxPipeline.js';
import { createInputController } from './inputController.js';
import { createWaveDirector } from './waveDirector.js';
import { createGrazeScoring } from './grazeScoring.js';
import { createAudioSynthesizer } from './audioSynthesizer.js';
import { createCombatSimulation } from './combatSimulation.js';
import { createArcadeHud } from './arcadeHud.js';
import { applyDeterministicShot } from './deterministicShots.js';
import { createFallbackRenderer2d } from './fallbackRenderer2d.js';

let activeCanvas = document.getElementById('game-canvas');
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
      r.toneMappingExposure = 1.18;
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
      return r;
    } catch {
      // Try next WebGL profile or fall back to Canvas 2D
    }
  }
  return null;
}

const renderer = initWebGLRenderer(activeCanvas);
let fallback2d = null;

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTE.bgAbyss);
scene.fog = new THREE.FogExp2(PALETTE.bgAbyss, 0.0082);
if (renderer) {
  scene.environment = createStudioEnvironment(renderer);
  scene.environmentIntensity = 1.05;
}

const camera = new THREE.PerspectiveCamera(
  ARENA_CONFIG.cameraFov,
  window.innerWidth / window.innerHeight,
  0.5,
  240,
);
camera.position.set(0, ARENA_CONFIG.cameraHeight, ARENA_CONFIG.cameraBackZ);
camera.lookAt(0, 0.4, -2);

if (!renderer) {
  const freshCanvas = document.createElement('canvas');
  freshCanvas.id = 'game-canvas';
  activeCanvas.replaceWith(freshCanvas);
  activeCanvas = freshCanvas;
  fallback2d = createFallbackRenderer2d(activeCanvas, camera);
}

// Balanced 3-point arcade lighting rig (key + cool fill + warm rim)
const hemiLight = new THREE.HemisphereLight(0x88bbff, 0x3b2410, 0.95);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.55);
keyLight.position.set(16, 32, 18);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 6;
keyLight.shadow.camera.far = 88;
keyLight.shadow.camera.left = -28;
keyLight.shadow.camera.right = 28;
keyLight.shadow.camera.top = 28;
keyLight.shadow.camera.bottom = -28;
keyLight.shadow.bias = -0.0006;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x3cb8ff, 1.45);
rimLight.position.set(-20, 14, -22);
scene.add(rimLight);

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed')) || 4207;
const shotParam = params.get('shot');

const rng = createSeededRandom(seedParam);
const library = createMaterialLibrary(renderer);
const arena = buildSolarForgeArena(library);
scene.add(arena.group);

const vfx = createVfxPipeline(scene, library);
const input = createInputController(activeCanvas, camera);
const scoring = createGrazeScoring();
const waveDirector = createWaveDirector(rng);
const audio = createAudioSynthesizer();

const sim = createCombatSimulation({
  scene,
  camera,
  library,
  arena,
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
  const w = window.innerWidth;
  const h = window.innerHeight;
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
  corona: Math.round(scoring.state.coronaCharge),
  enemies: sim.state.enemies.length,
  bullets: sim.state.enemyBullets.length,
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

if (shotParam) {
  applyDeterministicShot(sim, scoring, vfx, shotParam);
  hud.update(sim.state, scoring.state, audio.isMuted());
  for (let i = 0; i < 3; i += 1) {
    renderCurrentFrame();
  }
  window.__shotReady = true;
} else {
  let lastTime = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now;
    if (dt > 0 && dt < 0.5) {
      fpsEstimate = fpsEstimate * 0.9 + (1 / dt) * 0.1;
    }
    sim.update(dt);
    hud.update(sim.state, scoring.state, audio.isMuted());
    renderCurrentFrame();
  }
  requestAnimationFrame(frame);
}
