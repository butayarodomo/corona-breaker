// Procedural PBR textures, studio IBL environment, and shared material kit.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

function createCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function buildHexDeckTextures(maxAniso) {
  const size = 512;
  const albedo = createCanvas(size);
  const bump = createCanvas(size);
  const emissive = createCanvas(size);

  albedo.ctx.fillStyle = '#151e30';
  albedo.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#707070';
  bump.ctx.fillRect(0, 0, size, size);
  emissive.ctx.fillStyle = '#000000';
  emissive.ctx.fillRect(0, 0, size, size);

  const r = 36;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);

  for (let col = -1; col < 12; col += 1) {
    for (let row = -1; row < 12; row += 1) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
      const shade = 20 + ((Math.abs(col * 7 + row * 13) % 5) * 3);

      for (const target of [albedo.ctx, bump.ctx, emissive.ctx]) {
        target.beginPath();
        for (let i = 0; i < 6; i += 1) {
          const ang = (Math.PI / 3) * i;
          const px = cx + (r - 2) * Math.cos(ang);
          const py = cy + (r - 2) * Math.sin(ang);
          if (i === 0) target.moveTo(px, py);
          else target.lineTo(px, py);
        }
        target.closePath();
      }

      albedo.ctx.fillStyle = `rgb(${shade}, ${shade + 10}, ${shade + 26})`;
      albedo.ctx.fill();
      albedo.ctx.strokeStyle = '#0a101b';
      albedo.ctx.lineWidth = 3;
      albedo.ctx.stroke();

      bump.ctx.fillStyle = '#9a9a9a';
      bump.ctx.fill();
      bump.ctx.strokeStyle = '#252525';
      bump.ctx.lineWidth = 4;
      bump.ctx.stroke();

      if ((col + row) % 4 === 0) {
        emissive.ctx.strokeStyle = 'rgba(217, 155, 56, 0.32)';
        emissive.ctx.lineWidth = 2;
        emissive.ctx.stroke();
      }
    }
  }

  // Fine technical grid & micro rivets
  albedo.ctx.strokeStyle = 'rgba(78, 128, 198, 0.14)';
  albedo.ctx.lineWidth = 1;
  for (let i = 0; i <= size; i += 64) {
    albedo.ctx.beginPath();
    albedo.ctx.moveTo(i, 0);
    albedo.ctx.lineTo(i, size);
    albedo.ctx.moveTo(0, i);
    albedo.ctx.lineTo(size, i);
    albedo.ctx.stroke();
  }

  const map = new THREE.CanvasTexture(albedo.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 1);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bump.canvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 1);
  bumpMap.anisotropy = maxAniso;

  const emissiveMap = new THREE.CanvasTexture(emissive.canvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(1, 1);

  return { map, bumpMap, emissiveMap };
}

function buildArmorTrimTexture(maxAniso) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);
  ctx.fillStyle = '#d8dee9';
  ctx.fillRect(0, 0, size, size);

  // Panel seams and brushed grain
  for (let y = 0; y < size; y += 2) {
    const v = 212 + ((y * 17) % 16);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
    ctx.fillRect(0, y, size, 1);
  }
  ctx.strokeStyle = '#6c778c';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, size - 36, size - 36);
  ctx.strokeRect(48, 48, size - 96, size - 96);

  // Rivet dots
  ctx.fillStyle = '#4e596e';
  for (let i = 34; i < size - 30; i += 44) {
    for (const y of [30, size - 30]) {
      ctx.beginPath();
      ctx.arc(i, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Caution chevrons strip
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, size - 92, size, 28);
  ctx.clip();
  ctx.fillStyle = '#202632';
  ctx.fillRect(0, size - 92, size, 28);
  ctx.fillStyle = '#e5a328';
  for (let x = -64; x < size + 64; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, size - 92);
    ctx.lineTo(x + 24, size - 92);
    ctx.lineTo(x + 6, size - 64);
    ctx.lineTo(x - 18, size - 64);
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

export function createStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b1222);

  // Warm solar overhead softbox + cool azure side fills + bronze rim panels
  const panels = [
    { pos: [0, 14, 0], rot: [Math.PI / 2, 0, 0], scale: [18, 18, 1], color: 0xfff0d4, intensity: 4.5 },
    { pos: [-16, 5, 6], rot: [0, Math.PI / 2.2, 0], scale: [14, 9, 1], color: 0x4ca6ff, intensity: 3.4 },
    { pos: [16, 5, -6], rot: [0, -Math.PI / 2.2, 0], scale: [14, 9, 1], color: 0xff9f40, intensity: 3.2 },
    { pos: [0, -10, 0], rot: [-Math.PI / 2, 0, 0], scale: [20, 20, 1], color: 0x2a1b10, intensity: 1.6 },
  ];

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const envMaterials = [];
  for (const p of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
    });
    envMaterials.push(mat);
    const mesh = new THREE.Mesh(planeGeo, mat);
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
  for (const m of envMaterials) m.dispose();

  return rt.texture;
}

export function injectFresnelHitRim(material, rimColorHex, rimStrength = 1.15) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: new THREE.Color(rimColorHex) };
    shader.uniforms.uRimPower = { value: 2.6 };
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
  material.customProgramCacheKey = () => `fresnel-hit-${rimColorHex.toString(16)}`;
  return material;
}

export function createMaterialLibrary(renderer) {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const deckTex = buildHexDeckTextures(maxAniso);
  const armorTex = buildArmorTrimTexture(maxAniso);

  const mats = {
    arenaDeck: new THREE.MeshStandardMaterial({
      map: deckTex.map,
      bumpMap: deckTex.bumpMap,
      bumpScale: 0.08,
      emissive: 0xffffff,
      emissiveMap: deckTex.emissiveMap,
      emissiveIntensity: 0.85,
      metalness: 0.45,
      roughness: 0.48,
      envMapIntensity: 0.9,
    }),
    arenaTrim: new THREE.MeshStandardMaterial({
      map: armorTex,
      color: 0x3b4d6e,
      metalness: 0.72,
      roughness: 0.34,
      envMapIntensity: 1.15,
    }),
    gildedBronze: new THREE.MeshStandardMaterial({
      color: PALETTE.gildedBronze,
      metalness: 0.88,
      roughness: 0.24,
      envMapIntensity: 1.35,
    }),
    obsidianMetal: new THREE.MeshStandardMaterial({
      color: PALETTE.obsidianArmor,
      metalness: 0.78,
      roughness: 0.38,
      envMapIntensity: 1.1,
    }),

    // Hero materials
    heroCeramic: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: PALETTE.heroCeramic,
        metalness: 0.08,
        roughness: 0.22,
        clearcoat: 0.95,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.1,
      }),
      PALETTE.heroCyan,
      0.85,
    ),
    heroCobalt: new THREE.MeshPhysicalMaterial({
      color: PALETTE.heroCobalt,
      metalness: 0.25,
      roughness: 0.3,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.15,
    }),
    heroCanopy: new THREE.MeshPhysicalMaterial({
      color: 0x8ae8ff,
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
      envMapIntensity: 1.6,
    }),
    heroThruster: new THREE.MeshStandardMaterial({
      color: 0x0f1a28,
      emissive: PALETTE.heroCyan,
      emissiveIntensity: 2.8,
      roughness: 0.2,
    }),

    // Enemy & Boss shared materials
    enemyShellCoral: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: 0xd92548,
        metalness: 0.22,
        roughness: 0.32,
        clearcoat: 0.75,
        envMapIntensity: 1.1,
      }),
      0xff758f,
      0.95,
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
        color: 0x389c2e,
        metalness: 0.3,
        roughness: 0.3,
        clearcoat: 0.7,
        envMapIntensity: 1.1,
      }),
      PALETTE.enemyLime,
      1.0,
    ),
    enemyShellViolet: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: 0x8b2fc9,
        metalness: 0.35,
        roughness: 0.26,
        clearcoat: 0.85,
        envMapIntensity: 1.25,
      }),
      PALETTE.enemyViolet,
      1.1,
    ),
    bossHull: injectFresnelHitRim(
      new THREE.MeshPhysicalMaterial({
        map: armorTex,
        color: 0x262d3d,
        metalness: 0.68,
        roughness: 0.3,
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

    // Emissive cores
    coreCoral: new THREE.MeshStandardMaterial({ color: 0x1a080c, emissive: PALETTE.enemyCoral, emissiveIntensity: 2.6, roughness: 0.25 }),
    coreAmber: new THREE.MeshStandardMaterial({ color: 0x1a1204, emissive: PALETTE.enemyAmber, emissiveIntensity: 2.5, roughness: 0.25 }),
    coreLime: new THREE.MeshStandardMaterial({ color: 0x081a06, emissive: PALETTE.enemyLime, emissiveIntensity: 2.7, roughness: 0.2 }),
    coreViolet: new THREE.MeshStandardMaterial({ color: 0x15081e, emissive: PALETTE.enemyViolet, emissiveIntensity: 2.7, roughness: 0.2 }),
    coreGold: new THREE.MeshStandardMaterial({ color: 0x1c1202, emissive: 0xffc644, emissiveIntensity: 2.8, roughness: 0.15 }),
    contactShadow: new THREE.MeshBasicMaterial({
      color: 0x03060d,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  };

  function dispose() {
    deckTex.map.dispose();
    deckTex.bumpMap.dispose();
    deckTex.emissiveMap.dispose();
    armorTex.dispose();
    for (const m of Object.values(mats)) m.dispose();
  }

  return { mats, dispose };
}
