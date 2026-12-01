// Procedural PBR aircraft & canyon textures, studio IBL environment, and NaN-safe Fresnel/hit shaders.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

function createCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function buildFuselageTexture(maxAniso) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);
  ctx.fillStyle = '#dfe6f2';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const v = 216 + ((y * 19) % 14);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
    ctx.fillRect(0, y, size, 1);
  }
  ctx.strokeStyle = '#73829c';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, size - 32, size - 32);
  ctx.strokeRect(54, 54, size - 108, size - 108);

  // Rivets & hazard chevron band
  ctx.fillStyle = '#4e5a70';
  for (let i = 34; i < size - 30; i += 44) {
    for (const y of [28, size - 28]) {
      ctx.beginPath();
      ctx.arc(i, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, size - 88, size, 24);
  ctx.clip();
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(0, size - 88, size, 24);
  ctx.fillStyle = '#e5a328';
  for (let x = -48; x < size + 48; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, size - 88);
    ctx.lineTo(x + 22, size - 88);
    ctx.lineTo(x + 6, size - 64);
    ctx.lineTo(x - 16, size - 64);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildMesaTexture(maxAniso) {
  const size = 256;
  const { canvas, ctx } = createCanvas(size);
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#d68345');
  grad.addColorStop(0.45, '#9d4c2c');
  grad.addColorStop(1, '#58281c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Stratified canyon rock bands
  for (let y = 0; y < size; y += 14) {
    ctx.fillStyle = (y % 28 === 0) ? 'rgba(255, 198, 130, 0.16)' : 'rgba(28, 12, 10, 0.22)';
    ctx.fillRect(0, y, size, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x163466);
  const panels = [
    { pos: [0, 16, -8], rot: [Math.PI / 2, 0, 0], scale: [24, 24, 1], color: 0xffecd0, intensity: 4.4 },
    { pos: [-18, 4, 4], rot: [0, Math.PI / 2.2, 0], scale: [16, 10, 1], color: 0x5cb8ff, intensity: 3.6 },
    { pos: [18, 4, -4], rot: [0, -Math.PI / 2.2, 0], scale: [16, 10, 1], color: 0xffa454, intensity: 3.4 },
    { pos: [0, -12, 0], rot: [-Math.PI / 2, 0, 0], scale: [22, 22, 1], color: 0x164270, intensity: 2.0 },
  ];
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const tempMats = [];
  for (const p of panels) {
    const m = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
    });
    tempMats.push(m);
    const mesh = new THREE.Mesh(planeGeo, m);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    envScene.add(mesh);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  planeGeo.dispose();
  for (const m of tempMats) m.dispose();
  return rt.texture;
}

export function injectFresnelHitRim(material, rimColorHex, rimStrength = 0.95) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: new THREE.Color(rimColorHex) };
    shader.uniforms.uRimPower = { value: 2.5 };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.uniforms.uHitFlash = { value: 0 };
    material.userData.shader = shader;

    shader.fragmentShader =
      'uniform vec3 uRimColor;\nuniform float uRimPower;\nuniform float uRimStrength;\nuniform float uHitFlash;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         vec3 nView = normalize(vNormal + vec3(1e-5));
         vec3 vDir = normalize(vViewPosition + vec3(1e-5));
         float fres = pow(max(0.0001, 1.0 - clamp(dot(nView, vDir), 0.0, 1.0)), uRimPower);
         totalEmissiveRadiance += uRimColor * fres * uRimStrength;
         totalEmissiveRadiance += vec3(1.0, 0.96, 0.9) * clamp(uHitFlash, 0.0, 1.0) * 2.2;`
      );
  };
  material.customProgramCacheKey = () => `flight-rim-${rimColorHex.toString(16)}`;
  return material;
}

export function createMaterialLibrary(renderer) {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const armorTex = buildFuselageTexture(maxAniso);
  const mesaTex = buildMesaTexture(maxAniso);

  const mats = {
    mesaRock: new THREE.MeshStandardMaterial({
      map: mesaTex,
      roughness: 0.84,
      metalness: 0.06,
      envMapIntensity: 0.55,
    }),
    gantrySteel: new THREE.MeshStandardMaterial({
      map: armorTex,
      color: 0x364b6e,
      metalness: 0.72,
      roughness: 0.36,
      envMapIntensity: 1.1,
    }),
    gildedBronze: new THREE.MeshStandardMaterial({
      color: PALETTE.gildedBronze,
      metalness: 0.88,
      roughness: 0.22,
      envMapIntensity: 1.35,
    }),
    obsidianMetal: new THREE.MeshStandardMaterial({
      color: PALETTE.obsidianMetal,
      metalness: 0.78,
      roughness: 0.34,
      envMapIntensity: 1.15,
    }),
    cloudMat: new THREE.MeshStandardMaterial({
      color: 0xffe6d0,
      emissive: 0x5c3e45,
      emissiveIntensity: 0.25,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.72,
    }),

    // Player Valkyrie-7 materials
    heroCeramic: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: PALETTE.heroCeramic,
        metalness: 0.1,
        roughness: 0.22,
        clearcoat: 0.95,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.15,
      }),
      PALETTE.heroCyan,
      0.85,
    ),
    heroCobalt: new THREE.MeshPhysicalMaterial({
      color: PALETTE.heroCobalt,
      metalness: 0.26,
      roughness: 0.28,
      clearcoat: 0.88,
      envMapIntensity: 1.2,
    }),
    heroCanopy: new THREE.MeshPhysicalMaterial({
      color: 0x8ae8ff,
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.65,
      envMapIntensity: 1.6,
    }),
    heroThruster: new THREE.MeshBasicMaterial({
      color: 0x7efbff,
    }),

    // Enemy & Boss materials
    enemyShellCoral: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: 0xd92548,
        metalness: 0.24,
        roughness: 0.3,
        clearcoat: 0.78,
        envMapIntensity: 1.15,
      }),
      0xff7a93,
      0.9,
    ),
    enemyShellAmber: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: 0xe6951e,
        metalness: 0.35,
        roughness: 0.28,
        clearcoat: 0.7,
        envMapIntensity: 1.2,
      }),
      0xffd666,
      0.9,
    ),
    enemyShellLime: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: 0x3aa330,
        metalness: 0.32,
        roughness: 0.28,
        clearcoat: 0.75,
        envMapIntensity: 1.15,
      }),
      PALETTE.enemyLime,
      0.95,
    ),
    enemyShellViolet: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: 0x8a32c9,
        metalness: 0.35,
        roughness: 0.26,
        clearcoat: 0.85,
        envMapIntensity: 1.25,
      }),
      PALETTE.enemyViolet,
      1.05,
    ),
    bossHull: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: 0x262e40,
        metalness: 0.7,
        roughness: 0.28,
        clearcoat: 0.55,
        envMapIntensity: 1.25,
      }),
      PALETTE.bossGold,
      0.85,
    ),
    bossGoldPlate: new THREE.MeshPhysicalMaterial({
      color: PALETTE.bossGold,
      metalness: 0.86,
      roughness: 0.2,
      clearcoat: 0.6,
      envMapIntensity: 1.4,
    }),

    // Emissive engine & reactor cores
    coreCoral: new THREE.MeshBasicMaterial({ color: PALETTE.enemyCoral }),
    coreAmber: new THREE.MeshBasicMaterial({ color: PALETTE.enemyAmber }),
    coreLime: new THREE.MeshBasicMaterial({ color: PALETTE.enemyLime }),
    coreViolet: new THREE.MeshBasicMaterial({ color: PALETTE.enemyViolet }),
    coreGold: new THREE.MeshBasicMaterial({ color: PALETTE.shardGold }),
  };

  function dispose() {
    armorTex.dispose();
    mesaTex.dispose();
    for (const m of Object.values(mats)) m.dispose();
  }

  return { mats, dispose };
}
