// Fluid aerial VFX: wingtip vapor ribbons, soft radial smoke plumes, homing missiles, speed lines, plasma beams.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

const MAX_VULCAN = 220;
const MAX_PICKUPS = 12;
const MAX_MISSILES = 48;
const MAX_ENEMY_BULLETS = 220;
const MAX_SMOKE = 380;
const MAX_PARTICLES = 360;
const MAX_SPEED_LINES = 52;
const MAX_BEAMS = 8;
const RIBBON_LEN = 26;

function createSoftSmokeTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.42, 'rgba(240, 248, 255, 0.55)');
  grad.addColorStop(1, 'rgba(220, 236, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWingtipRibbon(scene) {
  const positions = new Float32Array(RIBBON_LEN * 2 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  const indices = [];
  for (let i = 0; i < RIBBON_LEN - 1; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  geo.setIndex(indices);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xf2f6fc,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const history = [];
  function pushPoint(x, y, z, forwardDz) {
    if (forwardDz <= 0 && history.length > 0) return;
    for (let i = 0; i < history.length; i += 1) {
      history[i].z += forwardDz * 0.48;
    }
    history.unshift({ x, y, z });
    if (history.length > RIBBON_LEN) history.pop();

    for (let i = 0; i < RIBBON_LEN; i += 1) {
      const pt = history[Math.min(i, Math.max(0, history.length - 1))] ?? { x, y, z };
      const halfW = (1 - i / RIBBON_LEN) * 0.14;
      const idx = i * 6;
      positions[idx] = pt.x - halfW;
      positions[idx + 1] = pt.y;
      positions[idx + 2] = pt.z;
      positions[idx + 3] = pt.x + halfW;
      positions[idx + 4] = pt.y;
      positions[idx + 5] = pt.z;
    }
    geo.attributes.position.needsUpdate = true;
  }

  function reset() {
    history.length = 0;
    positions.fill(0);
    geo.attributes.position.needsUpdate = true;
  }

  function dispose() {
    geo.dispose();
    mat.dispose();
  }

  return { pushPoint, reset, dispose, mat };
}

export function createVfxPipeline(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();
  const dirVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 0, -1);
  const zPlusVec = new THREE.Vector3(0, 0, 1);

  const ribbonL = createWingtipRibbon(root);
  const ribbonR = createWingtipRibbon(root);

  // 1. Player Vulcan twin tracer streaks (per-tier instance tint)
  const vulcanGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8);
  vulcanGeo.rotateX(Math.PI / 2);
  const vulcanMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const vulcanMesh = new THREE.InstancedMesh(vulcanGeo, vulcanMat, MAX_VULCAN);
  vulcanMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  vulcanMesh.frustumCulled = false;
  vulcanMesh.count = 0;
  root.add(vulcanMesh);

  // 1b. Airborne Tactical Parachute Ordnance Drop Pods
  const pickupChuteGeo = new THREE.SphereGeometry(1.18, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const pickupChuteMat = new THREE.MeshStandardMaterial({ color: 0xdbe2d6, roughness: 0.9, metalness: 0.02, side: THREE.DoubleSide });
  const pickupChuteMesh = new THREE.InstancedMesh(pickupChuteGeo, pickupChuteMat, MAX_PICKUPS);
  const pickupRigGeo = new THREE.ConeGeometry(1.06, 1.15, 6, 1, true);
  pickupRigGeo.rotateX(Math.PI);
  const pickupRigMat = new THREE.MeshBasicMaterial({ color: 0x3b4248, wireframe: true, transparent: true, opacity: 0.72 });
  const pickupRigMesh = new THREE.InstancedMesh(pickupRigGeo, pickupRigMat, MAX_PICKUPS);
  const pickupPodGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.48, 10);
  pickupPodGeo.rotateX(Math.PI / 2);
  const pickupPodMat = new THREE.MeshStandardMaterial({ color: 0x4b5c43, roughness: 0.56, metalness: 0.34 });
  const pickupPodMesh = new THREE.InstancedMesh(pickupPodGeo, pickupPodMat, MAX_PICKUPS);
  const pickupBeaconGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const pickupBeaconMat = new THREE.MeshBasicMaterial({ color: 0x5eff9a });
  const pickupBeaconMesh = new THREE.InstancedMesh(pickupBeaconGeo, pickupBeaconMat, MAX_PICKUPS);
  for (const m of [pickupChuteMesh, pickupRigMesh, pickupPodMesh, pickupBeaconMesh]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = 0;
  }
  root.add(pickupChuteMesh, pickupRigMesh, pickupPodMesh, pickupBeaconMesh);

  // 2. Two-Part Tactical Missiles + Rocket Motor Exhaust Plume
  const missileBodyGeo = new THREE.CylinderGeometry(0.1, 0.13, 1.95, 8);
  missileBodyGeo.rotateX(-Math.PI / 2);
  const missileBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.25 });
  const missileBodyMesh = new THREE.InstancedMesh(missileBodyGeo, missileBodyMat, MAX_MISSILES);
  missileBodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  missileBodyMesh.frustumCulled = false;
  missileBodyMesh.count = 0;
  const missileFlameGeo = new THREE.ConeGeometry(0.15, 0.95, 7);
  missileFlameGeo.rotateX(Math.PI / 2);
  missileFlameGeo.translate(0, 0, 1.38);
  const missileFlameMat = new THREE.MeshBasicMaterial({
    color: 0xffa638, transparent: true, opacity: 0.86, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const missileFlameMesh = new THREE.InstancedMesh(missileFlameGeo, missileFlameMat, MAX_MISSILES);
  missileFlameMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  missileFlameMesh.frustumCulled = false;
  missileFlameMesh.count = 0;
  root.add(missileBodyMesh, missileFlameMesh);

  // 3. Velocity-Aligned Enemy 20mm/30mm Autocannon Tracers
  const bulletCoreGeo = new THREE.CylinderGeometry(0.055, 0.075, 2.8, 6);
  bulletCoreGeo.rotateX(Math.PI / 2);
  const bulletCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff3cc });
  const bulletCoreMesh = new THREE.InstancedMesh(bulletCoreGeo, bulletCoreMat, MAX_ENEMY_BULLETS);
  bulletCoreMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bulletCoreMesh.frustumCulled = false;
  bulletCoreMesh.count = 0;

  const bulletGlowGeo = new THREE.CylinderGeometry(0.14, 0.17, 3.6, 6);
  bulletGlowGeo.rotateX(Math.PI / 2);
  const bulletGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff6b22, transparent: true, opacity: 0.44, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const bulletGlowMesh = new THREE.InstancedMesh(bulletGlowGeo, bulletGlowMat, MAX_ENEMY_BULLETS);
  bulletGlowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bulletGlowMesh.frustumCulled = false;
  bulletGlowMesh.count = 0;
  root.add(bulletGlowMesh, bulletCoreMesh);

  // 4. Soft Textured Smoke Trail Puffs (billboarded radial vapor planes)
  const smokeTex = createSoftSmokeTexture();
  const smokeGeo = new THREE.PlaneGeometry(2.2, 2.2);
  const smokeMat = new THREE.MeshBasicMaterial({
    map: smokeTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE);
  smokeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  smokeMesh.frustumCulled = false;
  smokeMesh.count = 0;
  root.add(smokeMesh);

  // 5. Explosion Shards & Sparks
  const sparkGeo = new THREE.TetrahedronGeometry(0.3, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_PARTICLES);
  sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sparkMesh.frustumCulled = false;
  sparkMesh.count = 0;
  root.add(sparkMesh);

  // 6. Supersonic Air-Stream Speed Lines
  const speedGeo = new THREE.BoxGeometry(0.045, 0.045, 9.5);
  const speedMat = new THREE.MeshBasicMaterial({
    color: 0xdff8ff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const speedMesh = new THREE.InstancedMesh(speedGeo, speedMat, MAX_SPEED_LINES);
  speedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  speedMesh.frustumCulled = false;
  root.add(speedMesh);

  const speedLines = [];
  for (let i = 0; i < MAX_SPEED_LINES; i += 1) {
    const angle = (i / MAX_SPEED_LINES) * Math.PI * 2;
    const radius = 12 + (i % 5) * 4.2;
    speedLines.push({
      x: Math.cos(angle) * radius,
      y: 7.5 + Math.sin(angle) * radius * 0.55,
      z: -140 + (i / MAX_SPEED_LINES) * 155,
    });
  }

  // 7. Layered Plasma Laser Beams (bright white core + translucent colored sheath)
  const beamGeo = new THREE.CylinderGeometry(0.28, 0.28, 1, 12);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 0.5);
  const beams = [];
  for (let i = 0; i < MAX_BEAMS; i += 1) {
    const group = new THREE.Group();
    const sheathMat = new THREE.MeshBasicMaterial({
      color: 0xff3358,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const sheath = new THREE.Mesh(beamGeo, sheathMat);
    const core = new THREE.Mesh(beamGeo, coreMat);
    core.scale.set(0.45, 0.45, 1);
    group.add(sheath, core);
    group.visible = false;
    root.add(group);
    beams.push({ group, sheath, core, sheathMat, coreMat });
  }

  const burstLight = new THREE.PointLight(PALETTE.shardGold, 0, 45, 1.4);
  root.add(burstLight);

  const smokePool = Array.from({ length: MAX_SMOKE }, () => ({ active: false, x: 0, y: 0, z: 0, life: 0, maxLife: 1, size: 1, color: 0xffffff }));
  let smokeCursor = 0;

  const sparkPool = Array.from({ length: MAX_PARTICLES }, () => ({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 1, color: 0xffffff }));
  let sparkCursor = 0;

  function spawnSmoke(x, y, z, colorHex = 0xf4f8ff, size = 0.85, life = 0.72) {
    const s = smokePool[smokeCursor];
    smokeCursor = (smokeCursor + 1) % MAX_SMOKE;
    s.active = true;
    s.x = x;
    s.y = y;
    s.z = z;
    s.life = life;
    s.maxLife = life;
    s.size = size;
    s.color = colorHex;
  }

  function spawnExplosion(x, y, z, count, colorHex, speedMin, speedMax, size = 1.2, life = 0.65, rng = null) {
    const rand = rng ? () => rng.next() : Math.random;
    const smokeCount = Math.min(8, Math.max(2, Math.floor(count * 0.25)));
    for (let i = 0; i < smokeCount; i += 1) {
      const ox = (rand() - 0.5) * 1.8;
      const oy = (rand() - 0.4) * 1.4;
      const oz = (rand() - 0.5) * 1.8;
      spawnSmoke(x + ox, y + oy, z + oz, size * (2.4 + rand() * 1.6), 0.75 + rand() * 0.55, i % 3 === 0 ? 0xff7b29 : 0x2c3038);
    }
    for (let i = 0; i < count; i += 1) {
      const p = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_PARTICLES;
      const theta = rand() * Math.PI * 2;
      const phi = (rand() - 0.38) * Math.PI;
      const spd = speedMin + rand() * (speedMax - speedMin);
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(theta) * Math.cos(phi) * spd;
      p.vy = Math.sin(phi) * spd + 2.5;
      p.vz = Math.sin(theta) * Math.cos(phi) * spd;
      p.life = life * (0.65 + rand() * 0.6);
      p.maxLife = p.life;
      p.size = size * (0.55 + rand() * 0.65);
      p.color = i % 4 === 0 ? 0x3b3f46 : (i % 3 === 0 ? 0xff8c24 : colorHex);
    }
    burstLight.position.set(x, y, z);
    burstLight.color.setHex(0xff9a3c);
    burstLight.intensity = 12;
  }

  function reset() {
    for (const s of smokePool) s.active = false;
    for (const p of sparkPool) p.active = false;
    for (const bm of beams) bm.group.visible = false;
    ribbonL.reset();
    ribbonR.reset();
    burstLight.intensity = 0;
  }

  function update(dt, elapsed, state) {
    const forwardDz = state.forwardSpeed * dt;
    burstLight.intensity = Math.max(0, burstLight.intensity - dt * 36);

    if (state.wingtipL && state.wingtipR) {
      ribbonL.mat.opacity = state.boosting ? 0.38 : 0.2;
      ribbonR.mat.opacity = state.boosting ? 0.38 : 0.2;
      ribbonL.pushPoint(state.wingtipL.x, state.wingtipL.y, state.wingtipL.z, forwardDz);
      ribbonR.pushPoint(state.wingtipR.x, state.wingtipR.y, state.wingtipR.z, forwardDz);
    }

    // Vulcan bolts
    const bolts = state.playerBolts;
    vulcanMesh.count = Math.min(bolts.length, MAX_VULCAN);
    for (let i = 0; i < vulcanMesh.count; i += 1) {
      const b = bolts[i];
      const sc = b.scale ?? 1;
      dummy.position.set(b.x, b.y, b.z);
      dirVec.set(b.vx, b.vy, b.vz).normalize();
      dummy.quaternion.setFromUnitVectors(upVec, dirVec);
      dummy.scale.set(sc, sc, 0.9 + sc * 0.25);
      dummy.updateMatrix();
      vulcanMesh.setMatrixAt(i, dummy.matrix);
      tempColor.setHex(b.color ?? 0x8efcff);
      vulcanMesh.setColorAt(i, tempColor);
    }
    vulcanMesh.instanceMatrix.needsUpdate = true;
    if (vulcanMesh.instanceColor) vulcanMesh.instanceColor.needsUpdate = true;

    // Parachute Ordnance Drop Pods
    const pickups = state.pickups || [];
    const pCount = Math.min(pickups.length, MAX_PICKUPS);
    pickupChuteMesh.count = pickupRigMesh.count = pickupPodMesh.count = pickupBeaconMesh.count = pCount;
    for (let i = 0; i < pCount; i += 1) {
      const pk = pickups[i];
      const sway = Math.sin(elapsed * 2.6 + pk.phase) * 0.16;
      const yaw = elapsed * 0.6 + pk.phase;
      const sx = Math.sin(sway), cy = Math.cos(sway);
      dummy.rotation.set(0, yaw, sway);
      dummy.scale.setScalar(1.0);
      dummy.position.set(pk.x, pk.y, pk.z); dummy.updateMatrix(); pickupPodMesh.setMatrixAt(i, dummy.matrix);
      dummy.position.set(pk.x - sx * 0.85, pk.y + cy * 0.85, pk.z); dummy.updateMatrix(); pickupRigMesh.setMatrixAt(i, dummy.matrix);
      dummy.position.set(pk.x - sx * 1.18, pk.y + cy * 1.18, pk.z); dummy.updateMatrix(); pickupChuteMesh.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(pk.x - sx * 0.36, pk.y + cy * 0.36, pk.z);
      dummy.scale.setScalar(0.75 + 0.55 * Math.max(0, Math.sin(elapsed * 10 + pk.phase)));
      dummy.updateMatrix(); pickupBeaconMesh.setMatrixAt(i, dummy.matrix);
    }
    pickupChuteMesh.instanceMatrix.needsUpdate = pickupRigMesh.instanceMatrix.needsUpdate = true;
    pickupPodMesh.instanceMatrix.needsUpdate = pickupBeaconMesh.instanceMatrix.needsUpdate = true;

    // Two-Part Homing Missiles
    const pm = state.playerMissiles;
    const em = state.enemyMissiles;
    let mCount = 0;
    const pushMissile = (m, tint, sc, idx) => {
      dummy.position.set(m.x, m.y, m.z);
      dirVec.set(m.vx, m.vy, m.vz);
      if (dirVec.lengthSq() > 0.001) {
        dirVec.normalize();
        dummy.quaternion.setFromUnitVectors(upVec, dirVec);
      }
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      missileBodyMesh.setMatrixAt(mCount, dummy.matrix);
      tempColor.setHex(tint);
      missileBodyMesh.setColorAt(mCount, tempColor);
      dummy.scale.set(sc, sc, sc * (0.85 + Math.sin(elapsed * 40 + idx) * 0.25));
      dummy.updateMatrix();
      missileFlameMesh.setMatrixAt(mCount, dummy.matrix);
      mCount += 1;
    };
    for (let i = 0; i < pm.length && mCount < MAX_MISSILES; i += 1) pushMissile(pm[i], 0xdde3ea, 1.0, i);
    for (let i = 0; i < em.length && mCount < MAX_MISSILES; i += 1) pushMissile(em[i], 0x535c66, 1.18, i + 20);
    missileBodyMesh.count = missileFlameMesh.count = mCount;
    missileBodyMesh.instanceMatrix.needsUpdate = missileFlameMesh.instanceMatrix.needsUpdate = true;
    if (missileBodyMesh.instanceColor) missileBodyMesh.instanceColor.needsUpdate = true;

    // Velocity-Aligned Enemy Autocannon Tracers
    const bullets = state.enemyBullets;
    bulletCoreMesh.count = bulletGlowMesh.count = Math.min(bullets.length, MAX_ENEMY_BULLETS);
    for (let i = 0; i < bulletCoreMesh.count; i += 1) {
      const b = bullets[i];
      const sc = Math.max(0.75, (b.radius || 0.56) / 0.56);
      dummy.position.set(b.x, b.y, b.z);
      dirVec.set(b.vx, b.vy, b.vz);
      if (dirVec.lengthSq() > 0.001) {
        dirVec.normalize();
        dummy.quaternion.setFromUnitVectors(upVec, dirVec);
      }
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      bulletCoreMesh.setMatrixAt(i, dummy.matrix);
      bulletGlowMesh.setMatrixAt(i, dummy.matrix);
    }
    bulletCoreMesh.instanceMatrix.needsUpdate = bulletGlowMesh.instanceMatrix.needsUpdate = true;

    // Soft textured vapor smoke puffs
    let activeSmoke = 0;
    for (let i = 0; i < MAX_SMOKE; i += 1) {
      const s = smokePool[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        continue;
      }
      s.z += forwardDz * 0.72;
      const ratio = s.life / s.maxLife;
      const grow = s.size * (0.75 + (1 - ratio) * 1.25) * Math.pow(ratio, 0.55);
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, 0, i * 0.7 + elapsed * 0.6);
      dummy.scale.setScalar(Math.max(0.05, grow));
      dummy.updateMatrix();
      smokeMesh.setMatrixAt(activeSmoke, dummy.matrix);
      tempColor.setHex(s.color);
      smokeMesh.setColorAt(activeSmoke, tempColor);
      activeSmoke += 1;
    }
    smokeMesh.count = activeSmoke;
    smokeMesh.instanceMatrix.needsUpdate = true;
    if (smokeMesh.instanceColor) smokeMesh.instanceColor.needsUpdate = true;

    // Sparks
    let activeSparks = 0;
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      const p = sparkPool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      const drag = Math.max(0.2, 1 - dt * 1.4);
      p.vx *= drag;
      p.vy = p.vy * drag - 14.0 * dt;
      p.vz *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt + forwardDz * 0.4;
      const ratio = p.life / p.maxLife;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(elapsed * 8 + i, elapsed * 6, 0);
      dummy.scale.setScalar(p.size * ratio);
      dummy.updateMatrix();
      sparkMesh.setMatrixAt(activeSparks, dummy.matrix);
      tempColor.setHex(p.color);
      sparkMesh.setColorAt(activeSparks, tempColor);
      activeSparks += 1;
    }
    sparkMesh.count = activeSparks;
    sparkMesh.instanceMatrix.needsUpdate = true;
    if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;

    // Supersonic speed streaks
    const streakScale = state.boosting ? 2.2 : 1.0;
    speedMat.opacity = state.boosting ? 0.58 : 0.28;
    for (let i = 0; i < MAX_SPEED_LINES; i += 1) {
      const sl = speedLines[i];
      sl.z += forwardDz * (state.boosting ? 1.5 : 1.1);
      if (sl.z > 18) sl.z -= 160;
      dummy.position.set(sl.x, sl.y, sl.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, streakScale);
      dummy.updateMatrix();
      speedMesh.setMatrixAt(i, dummy.matrix);
    }
    speedMesh.instanceMatrix.needsUpdate = true;

    // Military laser designator sightlines & CIWS ballistic tracer streams
    const activeBeams = state.beams || [];
    for (let i = 0; i < MAX_BEAMS; i += 1) {
      const bm = beams[i];
      if (i < activeBeams.length) {
        const b = activeBeams[i];
        bm.group.visible = true;
        bm.group.position.set(b.x, b.y, b.z);
        dirVec.set(b.tx - b.x, b.ty - b.y, b.tz - b.z);
        const len = Math.max(1, dirVec.length());
        dirVec.normalize();
        bm.group.quaternion.setFromUnitVectors(zPlusVec, dirVec);
        const r = b.firing ? Math.min(0.32, (b.width || 0.5) * 0.34) : 0.045;
        bm.sheath.scale.set(r, r, len);
        bm.core.scale.set(r * 0.44, r * 0.44, len);
        bm.sheathMat.color.setHex(b.firing ? 0xff7a22 : 0xff3b2f);
        bm.sheathMat.opacity = b.firing ? 0.56 : 0.34 + Math.abs(Math.sin(elapsed * 18)) * 0.3;
        bm.coreMat.color.setHex(0xfff4d2);
        bm.core.visible = b.firing;
      } else {
        bm.group.visible = false;
      }
    }
  }

  function dispose() {
    ribbonL.dispose(); ribbonR.dispose();
    vulcanGeo.dispose(); vulcanMat.dispose();
    pickupChuteGeo.dispose(); pickupChuteMat.dispose();
    pickupRigGeo.dispose(); pickupRigMat.dispose();
    pickupPodGeo.dispose(); pickupPodMat.dispose();
    pickupBeaconGeo.dispose(); pickupBeaconMat.dispose();
    missileBodyGeo.dispose(); missileBodyMat.dispose();
    missileFlameGeo.dispose(); missileFlameMat.dispose();
    bulletCoreGeo.dispose(); bulletCoreMat.dispose();
    bulletGlowGeo.dispose(); bulletGlowMat.dispose();
    smokeTex.dispose(); smokeGeo.dispose(); smokeMat.dispose();
    sparkGeo.dispose(); sparkMat.dispose();
    speedGeo.dispose(); speedMat.dispose();
    beamGeo.dispose();
    for (const bm of beams) { bm.sheathMat.dispose(); bm.coreMat.dispose(); }
  }

  return { root, spawnSmoke, spawnExplosion, reset, update, dispose };
}
