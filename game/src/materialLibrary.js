import * as THREE from 'three';

function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function buildAviationTextures(maxAniso) {
  const s = 512;
  const { canvas, ctx } = makeCanvas(s);
  const { canvas: bc, ctx: bctx } = makeCanvas(s);
  ctx.fillStyle = '#cfd6de'; ctx.fillRect(0, 0, s, s);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, s, s);
  const panels = [[0, 0, 256, 170, '#c8d0da'], [256, 0, 256, 170, '#d5dce4'], [0, 170, 170, 170, '#d2d8e0'], [170, 170, 172, 170, '#c6cdd6'], [342, 170, 170, 170, '#cfd6de'], [0, 340, 256, 172, '#c7ced7'], [256, 340, 256, 172, '#d6dce4']];
  for (const [x, y, w, h, c] of panels) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  ctx.fillStyle = 'rgba(42,48,58,0.09)';
  for (let i = 0; i < 6; i += 1) ctx.fillRect(40 + i * 76, 18, 22, 54);
  for (const [c, col, lw] of [[ctx, 'rgba(48,56,68,0.45)', 2], [bctx, '#2a2a2a', 2.4]]) {
    c.strokeStyle = col; c.lineWidth = lw;
    for (const y of [0, 86, 170, 256, 340, 426, 511]) { c.beginPath(); c.moveTo(0, y); c.lineTo(s, y); c.stroke(); }
    for (const x of [0, 128, 170, 256, 342, 384, 511]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, s); c.stroke(); }
    c.lineWidth = 1.5;
    c.strokeRect(196, 196, 56, 38); c.strokeRect(64, 372, 48, 32);
  }
  bctx.strokeStyle = '#969696'; bctx.lineWidth = 1;
  for (const y of [2, 172, 342]) { bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(s, y); bctx.stroke(); }
  for (const [c, col] of [[ctx, 'rgba(46,54,66,0.36)'], [bctx, '#3a3a3a']]) {
    c.fillStyle = col;
    for (let x = 16; x < s; x += 28) {
      for (const y of [10, 162, 178, 332, 348, 502]) { c.beginPath(); c.arc(x, y, 1.3, 0, Math.PI * 2); c.fill(); }
    }
  }
  ctx.fillStyle = 'rgba(40,48,60,0.28)';
  ctx.fillRect(0, 444, s, 8);
  const airTex = new THREE.CanvasTexture(canvas);
  airTex.colorSpace = THREE.SRGBColorSpace;
  const airBumpTex = new THREE.CanvasTexture(bc);
  airBumpTex.colorSpace = THREE.NoColorSpace;
  for (const t of [airTex, airBumpTex]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; }
  return { airTex, airBumpTex };
}

function paintRunway(ctx, w, h, img) {
  if (img && img.width) {
    for (let ty = 0; ty < h; ty += 128) {
      for (let tx = 0; tx < w; tx += 128) ctx.drawImage(img, tx, ty, 128, 128);
    }
    ctx.fillStyle = 'rgba(20,24,30,0.38)';
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = '#2d323a';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = '#dde3eb';
  ctx.fillRect(10, 0, 6, h);
  ctx.fillRect(w - 16, 0, 6, h);
  for (let y = 16; y < h; y += 54) ctx.fillRect(w / 2 - 4, y, 8, 28);
  for (let x = 28; x < w - 28; x += 26) {
    if (Math.abs(x - w / 2) < 16) continue;
    ctx.fillRect(x, 12, 12, 34);
    ctx.fillRect(x, h - 46, 12, 34);
  }
  ctx.fillStyle = 'rgba(14,16,20,0.45)';
  ctx.fillRect(w / 2 - 28, 58, 14, 124);
  ctx.fillRect(w / 2 + 14, 58, 14, 124);
}

function buildCloudPuffTexture() {
  const s = 512;
  const { canvas, ctx } = makeCanvas(s);
  const lobes = [
    [256, 300, 152, '136,158,184', 0.72], [176, 304, 114, '142,164,188', 0.68], [336, 302, 116, '140,162,186', 0.68],
    [118, 286, 82, '156,176,198', 0.58], [394, 284, 84, '154,174,196', 0.58],
    [256, 250, 134, '226,235,244', 0.78], [166, 246, 98, '232,240,248', 0.78], [346, 248, 102, '230,238,247', 0.76],
    [118, 232, 74, '234,242,250', 0.68], [392, 230, 72, '234,242,250', 0.68],
    [256, 188, 116, '255,253,248', 0.92], [198, 198, 86, '252,250,245', 0.88], [318, 200, 88, '252,250,245', 0.88],
    [232, 152, 78, '255,254,250', 0.94], [286, 160, 72, '255,253,248', 0.92], [164, 178, 66, '250,249,246', 0.82],
    [352, 182, 64, '248,248,246', 0.80], [260, 128, 56, '255,255,252', 0.92]
  ];
  for (const [x, y, r, rgb, a] of lobes) {
    const g = ctx.createRadialGradient(x, y - r * 0.08, r * 0.08, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.56, `rgba(${rgb},${(a * 0.52).toFixed(2)})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
    shader.fragmentShader = 'uniform float uHitFlash;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0,0.94,0.85)*clamp(uHitFlash,0.0,1.0)*1.9;'
    );
  };
  material.customProgramCacheKey = () => `aviation-hit-${key}`;
  return material;
}

export function createMaterialLibrary(renderer) {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const loader = new THREE.TextureLoader();
  const pending = [];
  const allTex = [];

  function loadTex(url, srgb = true, rx = 1, ry = 1, equirect = false, onReady = null) {
    let done;
    pending.push(new Promise((r) => { done = r; }));
    const tex = loader.load(
      url,
      (t) => { if (onReady) onReady(t); done(); },
      undefined,
      () => done()
    );
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = maxAniso;
    if (equirect) {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    } else if (rx > 1 || ry > 1 || rx === 0) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx || 1, ry || 1);
    }
    allTex.push(tex);
    return tex;
  }

  const skyDay = loadTex('./assets/sky-day.jpg', true, 1, 1, true);
  const skySunset = loadTex('./assets/sky-sunset.jpg', true, 1, 1, true);
  const skyStorm = loadTex('./assets/sky-storm.jpg', true, 1, 1, true);
  const waterNormals = loadTex('./assets/waternormals.jpg', false, 0, 0);

  const terrainDiff = loadTex('./assets/terrain-diff.jpg', true, 4, 4);
  const terrainNorm = loadTex('./assets/terrain-norm.jpg', false, 4, 4);
  const cliffDiff = loadTex('./assets/cliff-diff.jpg', true, 3, 3);
  const cliffNorm = loadTex('./assets/cliff-norm.jpg', false, 3, 3);
  const beachDiff = loadTex('./assets/beach-diff.jpg', true, 6, 6);
  const beachNorm = loadTex('./assets/beach-norm.jpg', false, 6, 6);
  const asphaltNorm = loadTex('./assets/asphalt-norm.jpg', false, 2, 8);
  const hangarDiff = loadTex('./assets/hangar-diff.jpg', true, 3, 2);
  const hangarNorm = loadTex('./assets/hangar-norm.jpg', false, 3, 2);
  const concreteDiff = loadTex('./assets/concrete-diff.jpg', true, 4, 4);
  const concreteNorm = loadTex('./assets/concrete-norm.jpg', false, 4, 4);

  const { canvas: rwCanvas, ctx: rwCtx } = makeCanvas(256, 512);
  paintRunway(rwCtx, 256, 512, null);
  const runwayTex = new THREE.CanvasTexture(rwCanvas);
  runwayTex.colorSpace = THREE.SRGBColorSpace;
  runwayTex.wrapS = runwayTex.wrapT = THREE.RepeatWrapping;
  runwayTex.anisotropy = maxAniso;

  const asphaltDiff = loadTex('./assets/asphalt-diff.jpg', true, 4, 12, false, (t) => {
    paintRunway(rwCtx, 256, 512, t.image);
    runwayTex.needsUpdate = true;
  });

  const { airTex, airBumpTex } = buildAviationTextures(maxAniso);
  const cloudPuffTex = buildCloudPuffTexture();
  allTex.push(airTex, airBumpTex, runwayTex, cloudPuffTex);

  const matte = (color, roughness = 0.66, metalness = 0.16, map = airTex, envInt = 0.85, bumpScale = 0) =>
    new THREE.MeshStandardMaterial({
      color, map, roughness, metalness, envMapIntensity: envInt,
      ...(bumpScale > 0 ? { bumpMap: airBumpTex, bumpScale } : {}),
    });

  const heroUpper = injectHitFlash(matte(0x75818e, 0.56, 0.28, airTex, 1.05, 0.016), 'hero');
  const heroLower = matte(0x9ea9b5, 0.62, 0.2, airTex, 0.9, 0.012);
  const heroTrim = matte(0x3b4856, 0.54, 0.24, airTex, 0.95, 0.012);
  const radomeDark = matte(0x343a44, 0.72, 0.1, null, 0.65);
  const intakeDark = matte(0x141820, 0.92, 0.08, null, 0.3);
  const titaniumNozzle = matte(0x4a4f5a, 0.34, 0.86, null, 1.25);
  const missileWhite = matte(0xdbe1e8, 0.5, 0.14, null, 0.85);
  const ordnanceDark = matte(0x2c323b, 0.56, 0.52, null, 0.9);
  const canopyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x7b663d, metalness: 0.24, roughness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.05,
    transparent: true, opacity: 0.72, envMapIntensity: 1.9,
  });

  const bossAirframe = injectHitFlash(matte(0x5b6673, 0.66, 0.2), 'boss');
  const bossTrim = matte(0xb57b32, 0.6, 0.18, null, 0.85);
  const bossRadome = matte(0xc8cfd8, 0.58, 0.12, airTex, 0.8);

  const terrainIsland = new THREE.MeshStandardMaterial({
    map: terrainDiff, normalMap: terrainNorm, normalScale: new THREE.Vector2(1.15, 1.15),
    vertexColors: true, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.45,
  });
  const coastalCliff = new THREE.MeshStandardMaterial({
    map: cliffDiff, normalMap: cliffNorm, normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.92, metalness: 0.04, envMapIntensity: 0.4,
  });

  const mats = {
    terrainIsland,
    coastalCliff,
    terrainCliff: coastalCliff,
    mesaRock: coastalCliff,
    sandBeach: new THREE.MeshStandardMaterial({
      map: beachDiff, normalMap: beachNorm, normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.94, metalness: 0.02, envMapIntensity: 0.35,
    }),
    coastalForest: matte(0x2f6328, 0.85, 0.02, null, 0.38),
    radomeWhite: matte(0xeaeef2, 0.52, 0.12, null, 0.7),
    runwayMat: new THREE.MeshStandardMaterial({
      map: runwayTex, normalMap: asphaltNorm, normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.85, metalness: 0.06, envMapIntensity: 0.45,
    }),
    tarmacMat: new THREE.MeshStandardMaterial({
      map: asphaltDiff, normalMap: asphaltNorm, color: 0xa2aab2,
      roughness: 0.88, metalness: 0.06, envMapIntensity: 0.45,
    }),
    concreteMat: new THREE.MeshStandardMaterial({
      map: concreteDiff, normalMap: concreteNorm, color: 0xdad8d0,
      roughness: 0.84, metalness: 0.05, envMapIntensity: 0.52,
    }),
    hangarSteel: new THREE.MeshStandardMaterial({
      map: hangarDiff, normalMap: hangarNorm, color: 0xd4dae0,
      roughness: 0.48, metalness: 0.36, envMapIntensity: 0.85,
    }),
    serviceYellow: matte(0xc89a32, 0.55, 0.2, null, 0.7),
    beaconAmber: new THREE.MeshBasicMaterial({ color: 0xffb347 }),
    beaconWhite: new THREE.MeshBasicMaterial({ color: 0xf4f8ff }),
    gantrySteel: matte(0x465568, 0.62, 0.34, airTex, 0.9),
    gildedBronze: matte(0x9e7d45, 0.45, 0.62, null, 1.0),
    obsidianMetal: ordnanceDark,
    cloudMat: new THREE.MeshStandardMaterial({ color: 0xffe8d6, emissive: 0x5c3e45, emissiveIntensity: 0.2, roughness: 0.96, metalness: 0, transparent: true, opacity: 0.68 }),
    heroUpper, heroLower, heroTrim, radomeDark, intakeDark, canopyGlass, titaniumNozzle, missileWhite, ordnanceDark,
    heroCeramic: heroUpper, heroCobalt: heroTrim, heroCanopy: canopyGlass,
    heroThruster: new THREE.MeshBasicMaterial({ color: 0xffaa44 }),
    enemyAggressor: injectHitFlash(matte(0x6d7782, 0.66, 0.18), 'aggr'),
    enemyAggressorTrim: matte(0x9c3b3b, 0.62, 0.14, null, 0.8),
    enemyDesert: injectHitFlash(matte(0xa68e66, 0.72, 0.12), 'des'),
    enemyDesertTrim: matte(0x5e543e, 0.7, 0.14, null, 0.75),
    enemyOlive: injectHitFlash(matte(0x586852, 0.7, 0.14), 'oliv'),
    enemyOliveTrim: matte(0x3a4a36, 0.68, 0.14, null, 0.75),
    enemyCharcoal: injectHitFlash(matte(0x46505c, 0.66, 0.2), 'char'),
    enemyCharcoalTrim: matte(0x7d3640, 0.62, 0.16, null, 0.8),
    bossAirframe, bossTrim, bossRadome, bossHull: bossAirframe, bossGoldPlate: bossTrim,
    coreCoral: new THREE.MeshBasicMaterial({ color: 0xff8a30 }),
    coreAmber: new THREE.MeshBasicMaterial({ color: 0xff9a38 }),
    coreLime: new THREE.MeshBasicMaterial({ color: 0xffaa44 }),
    coreViolet: new THREE.MeshBasicMaterial({ color: 0xff7b29 }),
    coreGold: new THREE.MeshBasicMaterial({ color: 0xffaa3b }),
  };

  return {
    mats,
    textures: { skyDay, skySunset, skyStorm, waterNormals, cloudPuffTex },
    ready: Promise.all(pending),
    dispose() {
      for (const t of allTex) t.dispose();
      for (const m of Object.values(mats)) m.dispose();
    },
  };
}
