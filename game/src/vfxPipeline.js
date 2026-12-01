// Zero-allocation InstancedMesh pools for projectiles, shards, sparks, ribbon trail, and floor telegraphs.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

const MAX_PLAYER_BOLTS = 120;
const MAX_ENEMY_BULLETS = 320;
const MAX_SHARDS = 220;
const MAX_PARTICLES = 420;
const TRAIL_SEGMENTS = 22;
const MAX_BEAMS = 12;

export function createVfxPipeline(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();

  // 1. Player cyan plasma bolts (elongated octahedron capsules)
  const playerBoltGeo = new THREE.OctahedronGeometry(0.24, 0);
  playerBoltGeo.scale(0.65, 0.65, 2.35);
  const playerBoltMat = new THREE.MeshBasicMaterial({ color: 0x7df9ff });
  const playerBoltMesh = new THREE.InstancedMesh(playerBoltGeo, playerBoltMat, MAX_PLAYER_BOLTS);
  playerBoltMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  playerBoltMesh.frustumCulled = false;
  playerBoltMesh.count = 0;
  root.add(playerBoltMesh);

  // 2. High-contrast enemy projectiles: glowing inner core + dark contrast halo ring
  const bulletCoreGeo = new THREE.OctahedronGeometry(0.36, 1);
  const bulletCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bulletCoreMesh = new THREE.InstancedMesh(bulletCoreGeo, bulletCoreMat, MAX_ENEMY_BULLETS);
  bulletCoreMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bulletCoreMesh.frustumCulled = false;
  bulletCoreMesh.count = 0;

  const bulletRimGeo = new THREE.RingGeometry(0.38, 0.56, 20);
  bulletRimGeo.rotateX(-Math.PI / 2);
  const bulletRimMat = new THREE.MeshBasicMaterial({
    color: 0x0b0712,
    side: THREE.DoubleSide,
  });
  const bulletRimMesh = new THREE.InstancedMesh(bulletRimGeo, bulletRimMat, MAX_ENEMY_BULLETS);
  bulletRimMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bulletRimMesh.frustumCulled = false;
  bulletRimMesh.count = 0;
  root.add(bulletRimMesh, bulletCoreMesh);

  // 3. Golden score shards (spinning octahedra)
  const shardGeo = new THREE.OctahedronGeometry(0.34, 0);
  shardGeo.scale(0.8, 1.35, 0.8);
  const shardMat = new THREE.MeshBasicMaterial({ color: PALETTE.shardGold });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
  shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shardMesh.frustumCulled = false;
  shardMesh.count = 0;
  root.add(shardMesh);

  // 4. Pooled sparks & debris shards
  const particleGeo = new THREE.TetrahedronGeometry(0.24, 0);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  particleMesh.frustumCulled = false;
  particleMesh.count = 0;
  root.add(particleMesh);

  // 5. Dynamic swept player ribbon trail
  const trailPositions = new Float32Array(TRAIL_SEGMENTS * 2 * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3).setUsage(THREE.DynamicDrawUsage));
  const indices = [];
  for (let i = 0; i < TRAIL_SEGMENTS - 1; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  trailGeo.setIndex(indices);
  const trailMat = new THREE.MeshBasicMaterial({
    color: PALETTE.heroCyan,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const trailMesh = new THREE.Mesh(trailGeo, trailMat);
  trailMesh.frustumCulled = false;
  root.add(trailMesh);
  const trailHistory = [];

  // 6. Corona Burst expanding 3D shockwave ring + solar dome
  const waveRingGeo = new THREE.RingGeometry(0.91, 1.0, 64);
  waveRingGeo.rotateX(-Math.PI / 2);
  const waveRingMat = new THREE.MeshBasicMaterial({
    color: 0xffc63b,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const waveRing = new THREE.Mesh(waveRingGeo, waveRingMat);
  waveRing.position.y = 0.75;
  waveRing.visible = false;
  root.add(waveRing);

  const waveOuterGeo = new THREE.TorusGeometry(1.0, 0.08, 12, 64);
  waveOuterGeo.rotateX(Math.PI / 2);
  const waveOuterMat = new THREE.MeshBasicMaterial({
    color: PALETTE.heroCyan,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const waveOuter = new THREE.Mesh(waveOuterGeo, waveOuterMat);
  waveOuter.position.y = 0.85;
  waveOuter.visible = false;
  root.add(waveOuter);

  // 7. Floor telegraph lanes & active 3D laser cores
  const beamPlaneGeo = new THREE.PlaneGeometry(1, 1);
  beamPlaneGeo.rotateX(-Math.PI / 2);
  beamPlaneGeo.translate(0, 0, -0.5);
  const beamCoreGeo = new THREE.CylinderGeometry(0.24, 0.24, 1, 12);
  beamCoreGeo.rotateX(Math.PI / 2);
  beamCoreGeo.translate(0, 0.45, -0.5);

  const beamMeshes = [];
  for (let i = 0; i < MAX_BEAMS; i += 1) {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff3355,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const lane = new THREE.Mesh(beamPlaneGeo, mat);
    lane.position.y = 0.16;

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const core = new THREE.Mesh(beamCoreGeo, coreMat);

    group.add(lane, core);
    group.visible = false;
    root.add(group);
    beamMeshes.push({ group, lane, core, mat, coreMat });
  }

  // 8. Aim reticle ring on deck
  const reticleGeo = new THREE.RingGeometry(0.65, 0.82, 28);
  reticleGeo.rotateX(-Math.PI / 2);
  const reticleMat = new THREE.MeshBasicMaterial({
    color: PALETTE.heroCyan,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const aimReticle = new THREE.Mesh(reticleGeo, reticleMat);
  aimReticle.position.y = 0.1;
  root.add(aimReticle);

  // 9. Pooled dynamic PointLight for impact / Corona bursts (intensity 0 at rest)
  const burstLight = new THREE.PointLight(PALETTE.shardGold, 0, 26, 1.4);
  burstLight.position.set(0, 3.5, 0);
  root.add(burstLight);

  // Active particle state buffer
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    particles.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 1, color: 0xffffff });
  }
  let particleCursor = 0;

  let shockwaveTimer = 0;
  let shockwaveDuration = 0.72;
  let shockwaveMaxR = 24;
  let shockwaveOriginX = 0;
  let shockwaveOriginZ = 0;

  function spawnParticles(x, y, z, count, colorHex, speedMin, speedMax, size = 1, life = 0.45, rng = null) {
    const rand = rng ? () => rng.next() : Math.random;
    for (let i = 0; i < count; i += 1) {
      const p = particles[particleCursor];
      particleCursor = (particleCursor + 1) % MAX_PARTICLES;
      const angle = rand() * Math.PI * 2;
      const spd = speedMin + rand() * (speedMax - speedMin);
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(angle) * spd;
      p.vy = (rand() - 0.15) * spd * 0.55;
      p.vz = Math.sin(angle) * spd;
      p.life = life * (0.7 + rand() * 0.5);
      p.maxLife = p.life;
      p.size = size * (0.7 + rand() * 0.6);
      p.color = colorHex;
    }
  }

  function triggerCoronaShockwave(x, z, maxRadius = 24, initialElapsed = 0) {
    shockwaveOriginX = x;
    shockwaveOriginZ = z;
    shockwaveMaxR = maxRadius;
    shockwaveTimer = Math.max(0.05, shockwaveDuration - initialElapsed);
    burstLight.position.set(x, 4.0, z);
    burstLight.intensity = 18;
  }

  function reset() {
    for (const p of particles) p.active = false;
    trailHistory.length = 0;
    shockwaveTimer = 0;
    waveRing.visible = false;
    waveOuter.visible = false;
    burstLight.intensity = 0;
    for (const b of beamMeshes) b.group.visible = false;
  }

  function update(dt, elapsed, state) {
    // Player bolts
    const bolts = state.playerBolts;
    const boltCount = Math.min(bolts.length, MAX_PLAYER_BOLTS);
    playerBoltMesh.count = boltCount;
    for (let i = 0; i < boltCount; i += 1) {
      const b = bolts[i];
      dummy.position.set(b.x, 0.85, b.z);
      dummy.rotation.set(0, b.angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      playerBoltMesh.setMatrixAt(i, dummy.matrix);
    }
    playerBoltMesh.instanceMatrix.needsUpdate = true;

    // Enemy bullets (with dark ring backing for unmistakable high-contrast figure-ground)
    const bullets = state.enemyBullets;
    const bulletCount = Math.min(bullets.length, MAX_ENEMY_BULLETS);
    bulletCoreMesh.count = bulletCount;
    bulletRimMesh.count = bulletCount;
    for (let i = 0; i < bulletCount; i += 1) {
      const b = bullets[i];
      const pulse = 1 + Math.sin(elapsed * 14 + i) * 0.08;
      dummy.position.set(b.x, 0.85, b.z);
      dummy.rotation.set(elapsed * 3 + i, elapsed * 4, 0);
      dummy.scale.setScalar((b.radius / 0.44) * pulse);
      dummy.updateMatrix();
      bulletCoreMesh.setMatrixAt(i, dummy.matrix);
      tempColor.setHex(b.color);
      bulletCoreMesh.setColorAt(i, tempColor);

      dummy.position.set(b.x, 0.84, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar((b.radius / 0.42) * 1.15);
      dummy.updateMatrix();
      bulletRimMesh.setMatrixAt(i, dummy.matrix);
    }
    bulletCoreMesh.instanceMatrix.needsUpdate = true;
    if (bulletCoreMesh.instanceColor) bulletCoreMesh.instanceColor.needsUpdate = true;
    bulletRimMesh.instanceMatrix.needsUpdate = true;

    // Golden Score Shards
    const shards = state.shards;
    const shardCount = Math.min(shards.length, MAX_SHARDS);
    shardMesh.count = shardCount;
    for (let i = 0; i < shardCount; i += 1) {
      const s = shards[i];
      dummy.position.set(s.x, 0.8 + Math.sin(elapsed * 6 + i) * 0.14, s.z);
      dummy.rotation.set(0, elapsed * 4.2 + i, 0.35);
      dummy.scale.setScalar(s.scale ?? 1);
      dummy.updateMatrix();
      shardMesh.setMatrixAt(i, dummy.matrix);
    }
    shardMesh.instanceMatrix.needsUpdate = true;

    // Particles
    let activeParticleCount = 0;
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y = Math.max(0.15, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.vx *= 0.94;
      p.vz *= 0.94;
      const ratio = p.life / p.maxLife;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(elapsed * 8 + i, elapsed * 6, 0);
      dummy.scale.setScalar(p.size * ratio);
      dummy.updateMatrix();
      particleMesh.setMatrixAt(activeParticleCount, dummy.matrix);
      tempColor.setHex(p.color);
      particleMesh.setColorAt(activeParticleCount, tempColor);
      activeParticleCount += 1;
    }
    particleMesh.count = activeParticleCount;
    particleMesh.instanceMatrix.needsUpdate = true;
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

    // Dynamic player ribbon trail
    if (state.trailPoint) {
      trailHistory.unshift({ x: state.trailPoint.x, z: state.trailPoint.z, angle: state.trailPoint.angle });
      if (trailHistory.length > TRAIL_SEGMENTS) trailHistory.pop();
    }
    for (let i = 0; i < TRAIL_SEGMENTS; i += 1) {
      const pt = trailHistory[Math.min(i, Math.max(0, trailHistory.length - 1))] ?? { x: 0, z: 0, angle: 0 };
      const width = (1 - i / TRAIL_SEGMENTS) * (state.dashing ? 0.85 : 0.44);
      const nx = Math.cos(pt.angle) * width;
      const nz = -Math.sin(pt.angle) * width;
      const idx = i * 6;
      trailPositions[idx] = pt.x - nx;
      trailPositions[idx + 1] = 0.62;
      trailPositions[idx + 2] = pt.z - nz;
      trailPositions[idx + 3] = pt.x + nx;
      trailPositions[idx + 4] = 0.62;
      trailPositions[idx + 5] = pt.z + nz;
    }
    trailGeo.attributes.position.needsUpdate = true;

    // Corona Burst shockwave
    if (shockwaveTimer > 0) {
      shockwaveTimer = Math.max(0, shockwaveTimer - dt);
      const progress = 1 - shockwaveTimer / shockwaveDuration;
      const r = 1.5 + progress * shockwaveMaxR;
      waveRing.visible = true;
      waveOuter.visible = true;
      waveRing.position.set(shockwaveOriginX, 0.72, shockwaveOriginZ);
      waveOuter.position.set(shockwaveOriginX, 0.86, shockwaveOriginZ);
      waveRing.scale.setScalar(r);
      waveOuter.scale.setScalar(r * 0.92);
      waveRingMat.opacity = (1 - progress) * 0.85;
      waveOuterMat.opacity = (1 - progress) * 0.95;
      burstLight.intensity = (1 - progress) * 16;
    } else {
      waveRing.visible = false;
      waveOuter.visible = false;
      burstLight.intensity = Math.max(0, burstLight.intensity - dt * 28);
    }

    // Floor telegraph lanes & active 3D beams
    const beams = state.beams || [];
    for (let i = 0; i < MAX_BEAMS; i += 1) {
      const bm = beamMeshes[i];
      if (i < beams.length) {
        const b = beams[i];
        bm.group.visible = true;
        bm.group.position.set(b.x, 0, b.z);
        bm.group.rotation.set(0, b.angle, 0);
        bm.lane.scale.set(b.firing ? b.width * 1.9 : b.width * 1.3, 1, b.length);
        bm.mat.color.setHex(b.color);
        bm.mat.opacity = b.firing
          ? 0.9
          : 0.72 + Math.abs(Math.sin(elapsed * 22)) * 0.25;
        bm.core.visible = b.firing;
        bm.core.scale.set(b.width * 0.52, b.width * 0.52, b.length);
        bm.coreMat.color.setHex(b.color === PALETTE.enemyLime ? 0xd8ffc2 : 0xffccd6);
        bm.coreMat.opacity = b.firing ? 0.95 : 0;
      } else {
        bm.group.visible = false;
      }
    }

    // Aim reticle
    if (state.aimPos) {
      aimReticle.visible = state.showReticle;
      aimReticle.position.set(state.aimPos.x, 0.12, state.aimPos.z);
      aimReticle.rotation.z = elapsed * 2.5;
    }
  }

  function dispose() {
    playerBoltGeo.dispose();
    playerBoltMat.dispose();
    bulletCoreGeo.dispose();
    bulletCoreMat.dispose();
    bulletRimGeo.dispose();
    bulletRimMat.dispose();
    shardGeo.dispose();
    shardMat.dispose();
    particleGeo.dispose();
    particleMat.dispose();
    trailGeo.dispose();
    trailMat.dispose();
    waveRingGeo.dispose();
    waveRingMat.dispose();
    waveOuterGeo.dispose();
    waveOuterMat.dispose();
    beamPlaneGeo.dispose();
    beamCoreGeo.dispose();
    for (const bm of beamMeshes) {
      bm.mat.dispose();
      bm.coreMat.dispose();
    }
    reticleGeo.dispose();
    reticleMat.dispose();
  }

  return { root, spawnParticles, triggerCoronaShockwave, reset, update, dispose };
}
