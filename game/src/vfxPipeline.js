// Zero-alloc InstancedMesh aerial VFX: Vulcan bolts, homing missiles, smoke puffs, speed lines, and beams.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

const MAX_VULCAN = 140;
const MAX_MISSILES = 48;
const MAX_ENEMY_BULLETS = 220;
const MAX_SMOKE = 340;
const MAX_PARTICLES = 360;
const MAX_SPEED_LINES = 48;
const MAX_BEAMS = 8;

export function createVfxPipeline(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();
  const dirVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 0, -1);
  const zPlusVec = new THREE.Vector3(0, 0, 1);

  // 1. Player Vulcan twin tracer streaks
  const vulcanGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.4, 8);
  vulcanGeo.rotateX(Math.PI / 2);
  const vulcanMat = new THREE.MeshBasicMaterial({ color: 0x80faff });
  const vulcanMesh = new THREE.InstancedMesh(vulcanGeo, vulcanMat, MAX_VULCAN);
  vulcanMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  vulcanMesh.frustumCulled = false;
  vulcanMesh.count = 0;
  root.add(vulcanMesh);

  // 2. Sculpted Homing Missiles (used for both player cyan-gold missiles and enemy red missiles)
  const missileGeo = new THREE.ConeGeometry(0.28, 1.9, 10);
  missileGeo.rotateX(-Math.PI / 2);
  const missileMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const missileMesh = new THREE.InstancedMesh(missileGeo, missileMat, MAX_MISSILES);
  missileMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  missileMesh.frustumCulled = false;
  missileMesh.count = 0;
  root.add(missileMesh);

  // 3. High-contrast Enemy Flak Orbs (outer dark ring + bright glowing core)
  const bulletCoreGeo = new THREE.OctahedronGeometry(0.42, 1);
  const bulletCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bulletCoreMesh = new THREE.InstancedMesh(bulletCoreGeo, bulletCoreMat, MAX_ENEMY_BULLETS);
  bulletCoreMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bulletCoreMesh.frustumCulled = false;
  bulletCoreMesh.count = 0;

  const bulletRimGeo = new THREE.RingGeometry(0.46, 0.72, 18);
  const bulletRimMat = new THREE.MeshBasicMaterial({ color: 0x0a0712, side: THREE.DoubleSide });
  const bulletRimMesh = new THREE.InstancedMesh(bulletRimGeo, bulletRimMat, MAX_ENEMY_BULLETS);
  bulletRimMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bulletRimMesh.frustumCulled = false;
  bulletRimMesh.count = 0;
  root.add(bulletRimMesh, bulletCoreMesh);

  // 4. Missile Smoke Trail Puffs
  const smokeGeo = new THREE.IcosahedronGeometry(0.46, 1);
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE);
  smokeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  smokeMesh.frustumCulled = false;
  smokeMesh.count = 0;
  root.add(smokeMesh);

  // 5. Explosion Shards & Sparks
  const sparkGeo = new THREE.TetrahedronGeometry(0.32, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_PARTICLES);
  sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sparkMesh.frustumCulled = false;
  sparkMesh.count = 0;
  root.add(sparkMesh);

  // 6. Supersonic Air-Stream Speed Lines around cockpit corridor
  const speedGeo = new THREE.BoxGeometry(0.05, 0.05, 9.0);
  const speedMat = new THREE.MeshBasicMaterial({
    color: 0xdff8ff,
    transparent: true,
    opacity: 0.36,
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

  // 7. Sniper / Sky-Carrier 3D Laser Beams
  const beamGeo = new THREE.CylinderGeometry(0.28, 0.28, 1, 12);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 0.5);
  const beams = [];
  for (let i = 0; i < MAX_BEAMS; i += 1) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xff3358, transparent: true, opacity: 0.85, depthWrite: false });
    const m = new THREE.Mesh(beamGeo, mat);
    m.visible = false;
    root.add(m);
    beams.push(m);
  }

  // 8. Pooled explosion PointLight
  const burstLight = new THREE.PointLight(PALETTE.shardGold, 0, 45, 1.4);
  root.add(burstLight);

  // Ring buffers for smoke & sparks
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
    for (let i = 0; i < count; i += 1) {
      const p = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_PARTICLES;
      const theta = rand() * Math.PI * 2;
      const phi = (rand() - 0.5) * Math.PI;
      const spd = speedMin + rand() * (speedMax - speedMin);
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(theta) * Math.cos(phi) * spd;
      p.vy = Math.sin(phi) * spd;
      p.vz = Math.sin(theta) * Math.cos(phi) * spd;
      p.life = life * (0.65 + rand() * 0.6);
      p.maxLife = p.life;
      p.size = size * (0.65 + rand() * 0.75);
      p.color = colorHex;
    }
    burstLight.position.set(x, y, z);
    burstLight.color.setHex(colorHex);
    burstLight.intensity = 16;
  }

  function reset() {
    for (const s of smokePool) s.active = false;
    for (const p of sparkPool) p.active = false;
    for (const m of beams) m.visible = false;
    burstLight.intensity = 0;
  }

  function update(dt, elapsed, state) {
    const forwardDz = state.forwardSpeed * dt;
    burstLight.intensity = Math.max(0, burstLight.intensity - dt * 36);

    // Vulcan bolts
    const bolts = state.playerBolts;
    vulcanMesh.count = Math.min(bolts.length, MAX_VULCAN);
    for (let i = 0; i < vulcanMesh.count; i += 1) {
      const b = bolts[i];
      dummy.position.set(b.x, b.y, b.z);
      dirVec.set(b.vx, b.vy, b.vz).normalize();
      dummy.quaternion.setFromUnitVectors(upVec, dirVec);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      vulcanMesh.setMatrixAt(i, dummy.matrix);
    }
    vulcanMesh.instanceMatrix.needsUpdate = true;

    // Homing missiles (player + enemy) with zero allocations
    const pm = state.playerMissiles;
    const em = state.enemyMissiles;
    let mCount = 0;
    for (let i = 0; i < pm.length && mCount < MAX_MISSILES; i += 1) {
      const m = pm[i];
      dummy.position.set(m.x, m.y, m.z);
      dirVec.set(m.vx, m.vy, m.vz);
      if (dirVec.lengthSq() > 0.001) {
        dirVec.normalize();
        dummy.quaternion.setFromUnitVectors(upVec, dirVec);
      }
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      missileMesh.setMatrixAt(mCount, dummy.matrix);
      tempColor.setHex(PALETTE.shardGold);
      missileMesh.setColorAt(mCount, tempColor);
      mCount += 1;
    }
    for (let i = 0; i < em.length && mCount < MAX_MISSILES; i += 1) {
      const m = em[i];
      dummy.position.set(m.x, m.y, m.z);
      dirVec.set(m.vx, m.vy, m.vz);
      if (dirVec.lengthSq() > 0.001) {
        dirVec.normalize();
        dummy.quaternion.setFromUnitVectors(upVec, dirVec);
      }
      dummy.scale.setScalar(1.18);
      dummy.updateMatrix();
      missileMesh.setMatrixAt(mCount, dummy.matrix);
      tempColor.setHex(PALETTE.enemyCoral);
      missileMesh.setColorAt(mCount, tempColor);
      mCount += 1;
    }
    missileMesh.count = mCount;
    missileMesh.instanceMatrix.needsUpdate = true;
    if (missileMesh.instanceColor) missileMesh.instanceColor.needsUpdate = true;

    // Enemy Flak Bullets (billboarded toward chase cam +Z with dark outline)
    const bullets = state.enemyBullets;
    bulletCoreMesh.count = Math.min(bullets.length, MAX_ENEMY_BULLETS);
    bulletRimMesh.count = bulletCoreMesh.count;
    for (let i = 0; i < bulletCoreMesh.count; i += 1) {
      const b = bullets[i];
      const pulse = 1 + Math.sin(elapsed * 14 + i) * 0.1;
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(elapsed * 3 + i, elapsed * 4, 0);
      dummy.scale.setScalar((b.radius / 0.48) * pulse);
      dummy.updateMatrix();
      bulletCoreMesh.setMatrixAt(i, dummy.matrix);
      tempColor.setHex(b.color);
      bulletCoreMesh.setColorAt(i, tempColor);

      dummy.position.set(b.x, b.y, b.z + 0.08);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar((b.radius / 0.45) * 1.15);
      dummy.updateMatrix();
      bulletRimMesh.setMatrixAt(i, dummy.matrix);
    }
    bulletCoreMesh.instanceMatrix.needsUpdate = true;
    if (bulletCoreMesh.instanceColor) bulletCoreMesh.instanceColor.needsUpdate = true;
    bulletRimMesh.instanceMatrix.needsUpdate = true;

    // Smoke trail puffs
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
      const grow = s.size * (0.65 + (1 - ratio) * 1.1) * ratio;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(i, elapsed + i, 0);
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
    speedMat.opacity = state.boosting ? 0.62 : 0.3;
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

    // 3D laser beams
    const activeBeams = state.beams || [];
    for (let i = 0; i < MAX_BEAMS; i += 1) {
      const bm = beams[i];
      if (i < activeBeams.length) {
        const b = activeBeams[i];
        bm.visible = true;
        bm.position.set(b.x, b.y, b.z);
        dirVec.set(b.tx - b.x, b.ty - b.y, b.tz - b.z);
        const len = Math.max(1, dirVec.length());
        dirVec.normalize();
        bm.quaternion.setFromUnitVectors(zPlusVec, dirVec);
        const r = b.firing ? b.width * 1.45 : b.width * 0.45;
        bm.scale.set(r, r, len);
        bm.material.color.setHex(b.firing ? 0xffffff : b.color);
        bm.material.opacity = b.firing ? 0.94 : 0.35 + Math.abs(Math.sin(elapsed * 24)) * 0.4;
      } else {
        bm.visible = false;
      }
    }
  }

  function dispose() {
    vulcanGeo.dispose();
    vulcanMat.dispose();
    missileGeo.dispose();
    missileMat.dispose();
    bulletCoreGeo.dispose();
    bulletCoreMat.dispose();
    bulletRimGeo.dispose();
    bulletRimMat.dispose();
    smokeGeo.dispose();
    smokeMat.dispose();
    sparkGeo.dispose();
    sparkMat.dispose();
    speedGeo.dispose();
    speedMat.dispose();
    beamGeo.dispose();
    for (const m of beams) m.material.dispose();
  }

  return { root, spawnSmoke, spawnExplosion, reset, update, dispose };
}
