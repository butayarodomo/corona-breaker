// Realistic military aviation PBR skin textures, matte camos, titanium/canopy materials, and damage hit-flash.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function buildAviationTexture(maxAniso) {
  const s = 512;
  const { canvas, ctx } = makeCanvas(s);
  ctx.fillStyle = '#d4dae2';
  ctx.fillRect(0, 0, s, s);

  // Subtle metallic sheet shading variation per panel
  const panels = [[0, 0, 256, 170, '#cfd6df'], [256, 0, 256, 170, '#d8dee6'], [0, 170, 170, 170, '#d6dce4'], [170, 170, 172, 170, '#cbd2dc'], [342, 170, 170, 170, '#d5dbe3'], [0, 340, 256, 172, '#cdd4dd'], [256, 340, 256, 172, '#d9dfe7']];
  for (const [x, y, w, h, c] of panels) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }

  // Crisp recessed aircraft skin panel seams
  ctx.strokeStyle = 'rgba(54, 62, 74, 0.42)';
  ctx.lineWidth = 2;
  for (const y of [0, 86, 170, 256, 340, 426, 511]) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke();
  }
  for (const x of [0, 128, 170, 256, 342, 384, 511]) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke();
  }

  // Subtle inspection hatches & operational weathering along seams
  ctx.strokeStyle = 'rgba(42, 48, 58, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(196, 196, 56, 38);
  ctx.strokeRect(64, 372, 48, 32);

  // Flush rivets along primary structural frames
  ctx.fillStyle = 'rgba(46, 54, 66, 0.34)';
  for (let x = 16; x < s; x += 28) {
    for (const y of [10, 162, 178, 332, 348, 502]) {
      ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Low-visibility tactical squadron stencil band & intake warning line
  ctx.fillStyle = 'rgba(44, 52, 64, 0.22)';
  ctx.fillRect(0, 444, s, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildMesaTexture(maxAniso) {
  const s = 256;
  const { canvas, ctx } = makeCanvas(s);
  const g = ctx.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, '#c87e48');
  g.addColorStop(0.5, '#924b2e');
  g.addColorStop(1, '#52291e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 14) {
    ctx.fillStyle = y % 28 === 0 ? 'rgba(255,198,130,0.14)' : 'rgba(24,12,10,0.2)';
    ctx.fillRect(0, y, s, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createStudioEnvironment(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x284e82);
  const panels = [
    { pos: [0, 18, -6], rot: [Math.PI / 2, 0, 0], scale: [28, 28, 1], color: 0xfff0dc, intensity: 3.4 },
    { pos: [-18, 4, 4], rot: [0, Math.PI / 2.2, 0], scale: [18, 12, 1], color: 0x8cc6ff, intensity: 2.4 },
    { pos: [18, 4, -4], rot: [0, -Math.PI / 2.2, 0], scale: [18, 12, 1], color: 0xffc896, intensity: 2.2 },
    { pos: [0, -14, 0], rot: [-Math.PI / 2, 0, 0], scale: [26, 26, 1], color: 0x2a527a, intensity: 1.6 },
  ];
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const tmpMats = [];
  for (const p of panels) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.intensity), side: THREE.DoubleSide });
    tmpMats.push(m);
    const mesh = new THREE.Mesh(planeGeo, m);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    env.add(mesh);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(env, 0.04);
  pmrem.dispose();
  planeGeo.dispose();
  for (const m of tmpMats) m.dispose();
  return rt.texture;
}

export function injectHitFlash(material, key = 'std') {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHitFlash = { value: 0 };
    material.userData.shader = shader;
    shader.fragmentShader =
      'uniform float uHitFlash;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         totalEmissiveRadiance += vec3(1.0, 0.94, 0.85) * clamp(uHitFlash, 0.0, 1.0) * 1.9;`
      );
  };
  material.customProgramCacheKey = () => `aviation-hit-${key}`;
  return material;
}

export function createMaterialLibrary(renderer) {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const airTex = buildAviationTexture(maxAniso);
  const mesaTex = buildMesaTexture(maxAniso);

  const matte = (color, roughness = 0.66, metalness = 0.16, map = airTex, envInt = 0.85) =>
    new THREE.MeshStandardMaterial({ color, map, roughness, metalness, envMapIntensity: envInt });

  const heroUpper = injectHitFlash(matte(0x6b7785, 0.64, 0.18), 'hero');
  const heroLower = matte(0x98a3b0, 0.68, 0.14);
  const heroTrim = matte(0x2d4a6e, 0.58, 0.18, null, 0.9);
  const radomeDark = matte(0x343a44, 0.72, 0.1, null, 0.65);
  const intakeDark = matte(0x141820, 0.92, 0.08, null, 0.3);
  const titaniumNozzle = matte(0x4a4f5a, 0.34, 0.86, null, 1.25);
  const missileWhite = matte(0xdbe1e8, 0.5, 0.14, null, 0.85);
  const ordnanceDark = matte(0x2c323b, 0.56, 0.52, null, 0.9);
  const canopyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x3b4e5e, metalness: 0.18, roughness: 0.08, clearcoat: 0.9, transparent: true, opacity: 0.68, envMapIntensity: 1.5,
  });

  const bossAirframe = injectHitFlash(matte(0x5b6673, 0.66, 0.2), 'boss');
  const bossTrim = matte(0xb57b32, 0.6, 0.18, null, 0.85);
  const bossRadome = matte(0xc8cfd8, 0.58, 0.12, airTex, 0.8);

  const mats = {
    mesaRock: new THREE.MeshStandardMaterial({ map: mesaTex, roughness: 0.84, metalness: 0.06, envMapIntensity: 0.55 }),
    gantrySteel: matte(0x465568, 0.62, 0.34, airTex, 0.9),
    gildedBronze: matte(0x9e7d45, 0.45, 0.62, null, 1.0),
    obsidianMetal: ordnanceDark,
    cloudMat: new THREE.MeshStandardMaterial({ color: 0xffe8d6, emissive: 0x5c3e45, emissiveIntensity: 0.2, roughness: 0.96, metalness: 0, transparent: true, opacity: 0.68 }),

    // Player Modern Multirole Fighter
    heroUpper,
    heroLower,
    heroTrim,
    radomeDark,
    intakeDark,
    canopyGlass,
    titaniumNozzle,
    missileWhite,
    ordnanceDark,
    heroCeramic: heroUpper,
    heroCobalt: heroTrim,
    heroCanopy: canopyGlass,
    heroThruster: new THREE.MeshBasicMaterial({ color: 0xffaa44 }),

    // Realistic Military Enemy Livery Pairs
    enemyAggressor: injectHitFlash(matte(0x6d7782, 0.66, 0.18), 'aggr'),
    enemyAggressorTrim: matte(0x9c3b3b, 0.62, 0.14, null, 0.8),
    enemyDesert: injectHitFlash(matte(0xa68e66, 0.72, 0.12), 'des'),
    enemyDesertTrim: matte(0x5e543e, 0.7, 0.14, null, 0.75),
    enemyOlive: injectHitFlash(matte(0x586852, 0.7, 0.14), 'oliv'),
    enemyOliveTrim: matte(0x3a4a36, 0.68, 0.14, null, 0.75),
    enemyCharcoal: injectHitFlash(matte(0x46505c, 0.66, 0.2), 'char'),
    enemyCharcoalTrim: matte(0x7d3640, 0.62, 0.16, null, 0.8),

    // Boss Atlas-IX
    bossAirframe,
    bossTrim,
    bossRadome,
    bossHull: bossAirframe,
    bossGoldPlate: bossTrim,

    // Weapon / exhaust indicators
    coreCoral: new THREE.MeshBasicMaterial({ color: 0xff8a30 }),
    coreAmber: new THREE.MeshBasicMaterial({ color: 0xff9a38 }),
    coreLime: new THREE.MeshBasicMaterial({ color: 0xffaa44 }),
    coreViolet: new THREE.MeshBasicMaterial({ color: 0xff7b29 }),
    coreGold: new THREE.MeshBasicMaterial({ color: 0xffaa3b }),
  };

  function dispose() {
    airTex.dispose();
    mesaTex.dispose();
    for (const m of Object.values(mats)) m.dispose();
  }

  return { mats, dispose };
}
