// Deterministic staged showcase scenes & multi-angle studio aircraft inspector.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

export function applyInspectMode(sim, scene, corridor, vfx, hudRoot, camera, craft, view = 'iso', anim = 'neutral') {
  hudRoot.style.display = 'none';
  corridor.group.visible = false;
  vfx.root.visible = false;
  sim.worldGroup.visible = false;
  sim.playerMesh.root.visible = false;
  sim.bossVisual.root.visible = false;
  scene.background = new THREE.Color(0xc5d6ea);

  let targetRoot = sim.playerMesh.root;
  let dist = 7.2;
  if (craft === 'player') {
    sim.playerMesh.root.visible = true;
    sim.playerMesh.root.position.set(0, 0, 0);
    sim.playerMesh.update(0.016, 1.2, {
      bankTilt: anim === 'bank' ? 0.52 : 0,
      pitchTilt: anim === 'pitch' ? 0.28 : 0,
      rollAngle: 0,
      boosting: anim === 'boost',
      invulnTimer: 0,
    });
  } else if (craft === 'boss') {
    targetRoot = sim.bossVisual.root;
    sim.spawnBoss({ name: 'ATLAS-IX AIRBORNE COMMAND FORTRESS', hp: 1550, turretHp: 220 });
    sim.bossVisual.root.position.set(0, 0, 0);
    sim.bossVisual.update(0.016, anim === 'bank' ? 1.8 : 0.4, sim.state.boss);
    dist = 20.5;
  } else {
    sim.worldGroup.visible = true;
    for (const e of sim.state.enemies) sim.worldGroup.remove(e.visual.root);
    sim.state.enemies.length = 0;
    sim.spawnEnemy(craft, 0, 0, 0);
    const e = sim.state.enemies[0];
    targetRoot = e.visual.root;
    targetRoot.rotation.set(0, 0, 0);
    e.vx = anim === 'bank' ? -8 : 0;
    e.vy = anim === 'pitch' ? 6 : 0;
    for (let i = 0; i < 6; i += 1) e.visual.animate(1.0 + i * 0.05, e);
    dist = craft === 'bomber' ? 7.8 : 6.4;
  }

  const sc = view === 'closeup' ? 0.52 : 1.0;
  const views = {
    front: [0, 0.35 * dist * 0.14, -dist],
    rear: [0, 0.35 * dist * 0.14, dist],
    left: [-dist, 0.2 * dist * 0.1, 0],
    right: [dist, 0.2 * dist * 0.1, 0],
    top: [0, dist * 1.05, 0.01],
    bottom: [0, -dist * 1.05, 0.01],
    iso: [dist * 0.68, dist * 0.42, -dist * 0.72],
    closeup: [dist * 0.38 * sc, dist * 0.22 * sc, -dist * 0.56 * sc],
  };
  const vp = views[view] ?? views.iso;
  camera.position.set(vp[0], vp[1], vp[2]);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);

  window.__inspectGeometry = () => {
    targetRoot.updateMatrixWorld(true);
    const overall = new THREE.Box3().setFromObject(targetRoot);
    const parts = [];
    let nanCount = 0;
    targetRoot.traverse((obj) => {
      if (!obj.isMesh) return;
      const pos = obj.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) || !Number.isFinite(pos.getZ(i))) nanCount += 1;
      }
      const b = new THREE.Box3().setFromObject(obj);
      parts.push({ min: b.min.toArray().map((n) => +n.toFixed(3)), max: b.max.toArray().map((n) => +n.toFixed(3)) });
    });
    const size = new THREE.Vector3();
    overall.getSize(size);
    return { craft, view, anim, partCount: parts.length, nanCount, size: size.toArray().map((n) => +n.toFixed(3)), min: overall.min.toArray().map((n) => +n.toFixed(3)), max: overall.max.toArray().map((n) => +n.toFixed(3)) };
  };
}

export function applyDeterministicShot(sim, scoring, vfx, shotName) {
  if (!shotName) return false;

  if (shotName === 'title') {
    sim.resetRun(false);
    sim.state.elapsed = 0.1;
    sim.update(0.016);
    sim.player.x = 0;
    sim.player.y = 9.8;
    sim.player.bankTilt = -0.22;
    sim.playerMesh.root.position.set(0, 9.8, sim.player.z);
    sim.playerMesh.update(0.016, 0.1, {
      bankTilt: -0.22,
      pitchTilt: 0.06,
      rollAngle: 0,
      rolling: false,
      boosting: true,
      invulnTimer: 0,
    });
    return true;
  }

  if (shotName === 'cover') {
    sim.resetRun(true);
    sim.state.wave = 3;
    sim.state.waveBannerTimer = 0;
    sim.state.spawnedGroups.add(0);
    sim.state.spawnedGroups.add(1);
    sim.state.spawnedGroups.add(2);
    sim.state.spawnedGroups.add(3);
    sim.state.elapsed = 12.4;

    for (const e of sim.state.enemies) sim.worldGroup.remove(e.visual.root);
    sim.state.enemies.length = 0;

    sim.player.x = -2.2;
    sim.player.y = 5.4;
    sim.player.bankTilt = 0.28;
    sim.player.pitchTilt = 0.08;
    sim.player.boosting = true;
    sim.player.invulnTimer = 0;
    sim.state.weaponLevel = 3;
    sim.state.forwardSpeed = 295;
    sim.state.mach = 2.8;
    sim.state.aimNdcX = 0.04;
    sim.state.aimNdcY = 0.14;
    sim.spawnWeaponPickup(-5.4, 6.8, -19);

    scoring.state.score = 62850;
    scoring.state.highScore = 74200;
    scoring.state.multiplier = 8;
    scoring.state.maxChain = 8;
    scoring.state.kills = 24;
    scoring.state.afterburner = 82;
    scoring.state.lives = 3;
    scoring.state.credits = 3;
    scoring.addCallout('MULTI-LOCK ×4 +4,800', 5.2, 11.4, -42, '#3dff9c');
    scoring.addCallout('MISSILE KILL +2,900', -8.8, 9.2, -36, '#ffd24c');

    sim.spawnEnemy('viper', -8.5, 8.8, -36);
    sim.spawnEnemy('gunship', -2.0, 9.6, -42);
    sim.spawnEnemy('bomber', 4.8, 11.4, -52);
    sim.spawnEnemy('sniper', 10.8, 7.6, -56);
    sim.spawnEnemy('viper', 2.4, 6.4, -28);

    // Player curved homing missiles + silky vapor smoke ribbons
    const missilePaths = [
      { x: -3.8, y: 6.2, z: -12, vx: -18, vy: 12, vz: -90 },
      { x: 0.4, y: 6.8, z: -15, vx: 16, vy: 14, vz: -92 },
      { x: 2.8, y: 7.9, z: -22, vx: 12, vy: 8, vz: -96 },
    ];
    for (const mp of missilePaths) {
      sim.state.playerMissiles.push({ isEnemy: false, ...mp, life: 2.0, smokeTimer: 0 });
      for (let k = 1; k <= 16; k += 1) {
        const arc = Math.sin(k * 0.25) * 0.4;
        vfx.spawnSmoke(mp.x - mp.vx * 0.012 * k + arc, mp.y - mp.vy * 0.012 * k, mp.z + k * 1.15, 0xf6fbff, 0.92 - k * 0.025, 0.85);
      }
    }

    // Upgraded LV.3 Twin AP Incendiary tracer stream (2 streams)
    for (let k = 0; k < 5; k += 1) {
      for (const s of [-0.86, 0.86]) {
        sim.state.playerBolts.push({
          x: sim.player.x + s + k * 0.45,
          y: sim.player.y + k * 0.35,
          z: sim.player.z - 4 - k * 5.2,
          vx: 14,
          vy: 10,
          vz: -280,
          color: 0xffb444,
          scale: 1.35,
          life: 0.7,
        });
      }
    }

    // Enemy 20mm autocannon tracer burst & mid-air explosion
    sim.state.enemyBullets.push(
      { x: 3.4, y: 7.4, z: -26, vx: -10, vy: -4, vz: 62, radius: 0.48, color: 0xff9438, sourceLabel: 'GUNSHIP 20MM AUTOCANNON', life: 2 },
      { x: 2.7, y: 7.1, z: -20, vx: -10, vy: -4, vz: 62, radius: 0.48, color: 0xff9438, sourceLabel: 'GUNSHIP 20MM AUTOCANNON', life: 2 },
      { x: -4.2, y: 7.2, z: -24, vx: 8, vy: -3, vz: 64, radius: 0.48, color: 0xff6b24, sourceLabel: 'VIPER 20MM AUTOCANNON', life: 2 },
      { x: -3.5, y: 6.9, z: -18, vx: 8, vy: -3, vz: 64, radius: 0.48, color: 0xff6b24, sourceLabel: 'VIPER 20MM AUTOCANNON', life: 2 },
    );
    vfx.spawnExplosion(-8.4, 8.6, -40, 26, PALETTE.shardGold, 6, 18, 1.6, 0.7);
    vfx.spawnExplosion(-8.4, 8.6, -40, 18, PALETTE.enemyCoral, 5, 15, 1.4, 0.6);

    // Seed continuous wingtip ribbons by running 10 micro-frames and restoring boost state
    for (let s = 0; s < 10; s += 1) {
      sim.player.boosting = true;
      sim.state.forwardSpeed = 295;
      sim.update(0.012);
    }
    sim.player.boosting = true;
    sim.state.forwardSpeed = 295;
    sim.state.mach = 2.8;
    return true;
  }

  if (shotName === 'boss') {
    sim.resetRun(true);
    sim.state.wave = 5;
    sim.state.waveBannerTimer = 0;
    for (const e of sim.state.enemies) sim.worldGroup.remove(e.visual.root);
    sim.state.enemies.length = 0;
    sim.state.elapsed = 28.0;

    sim.spawnBoss({ name: 'ATLAS-IX AIRBORNE COMMAND FORTRESS', hp: 1550, turretHp: 220 });
    sim.state.boss.hp = 640;
    sim.state.boss.turrets[0].alive = false;
    sim.state.boss.lanceTimer = 0.18;
    sim.state.boss.lanceTx = -6.5;
    sim.state.boss.lanceTy = 6.2;

    sim.player.x = 3.2;
    sim.player.y = 5.4;
    sim.player.bankTilt = -0.32;
    sim.player.boosting = true;
    sim.player.invulnTimer = 0;
    sim.state.weaponLevel = 4;
    sim.state.forwardSpeed = 285;
    sim.state.mach = 2.7;
    sim.state.aimNdcX = 0;
    sim.state.aimNdcY = 0.12;

    scoring.state.score = 136400;
    scoring.state.highScore = 136400;
    scoring.state.isNewHigh = true;
    scoring.state.multiplier = 12;
    scoring.state.maxChain = 12;
    scoring.state.kills = 48;
    scoring.state.afterburner = 92;
    scoring.state.lives = 2;
    scoring.state.credits = 3;
    scoring.addCallout('TURRET SEVERED +4,800', -6.8, 12.2, -44, '#ffd24c');

    for (const mp of [
      { x: 0.8, y: 6.8, z: -18, vx: -12, vy: 10, vz: -95 },
      { x: 3.8, y: 7.4, z: -22, vx: -2, vy: 12, vz: -95 },
    ]) {
      sim.state.playerMissiles.push({ isEnemy: false, ...mp, life: 2.0, smokeTimer: 0 });
      for (let k = 1; k <= 6; k += 1) {
        vfx.spawnSmoke(mp.x - mp.vx * 0.025 * k, mp.y - mp.vy * 0.025 * k, mp.z + k * 2.5, 0xf2f7ff, 1.0, 0.8);
      }
    }

    sim.state.enemyMissiles.push({
      isEnemy: true,
      x: -4.2,
      y: 8.2,
      z: -34,
      vx: 8,
      vy: -4,
      vz: 46,
      life: 2.5,
      smokeTimer: 0,
      sourceLabel: 'ATLAS-IX HOMING MISSILE',
    });
    sim.state.missileWarning = true;
    for (let k = 0; k < 4; k += 1) {
      const t = 0.18 + k * 0.2;
      sim.state.enemyBullets.push({
        x: THREE.MathUtils.lerp(0, -6.5, t), y: THREE.MathUtils.lerp(9.9, 6.2, t), z: THREE.MathUtils.lerp(-82, 0, t),
        vx: -8, vy: -4, vz: 68, radius: 0.54, color: 0xff7a22, sourceLabel: 'ATLAS-IX ROTARY CIWS', life: 2.0,
      });
    }
    vfx.spawnSmoke(0, 9.9, -80, 0xd8dde4, 0.9, 0.5);
    vfx.spawnExplosion(-6.2, 10.2, -62, 32, PALETTE.enemyCoral, 6, 20, 1.7, 0.75);

    sim.update(0.016);
    return true;
  }

  if (shotName === 'gameover') {
    sim.resetRun(true);
    sim.state.wave = 5;
    sim.state.waveBannerTimer = 0;
    for (const e of sim.state.enemies) sim.worldGroup.remove(e.visual.root);
    sim.state.enemies.length = 0;

    sim.spawnBoss({ name: 'ATLAS-IX AIRBORNE COMMAND FORTRESS', hp: 1550, turretHp: 220 });
    sim.state.boss.hp = 420;
    sim.state.boss.turrets[0].alive = false;
    sim.state.boss.turrets[1].alive = false;

    scoring.state.score = 148950;
    scoring.state.highScore = 148950;
    scoring.state.isNewHigh = true;
    scoring.state.maxChain = 14;
    scoring.state.kills = 56;
    scoring.state.lives = 0;
    scoring.state.credits = 2;
    sim.state.deathReason = 'SHOT DOWN BY ATLAS-IX COMMAND FORTRESS — WAVE 05';
    sim.state.mode = 'gameover';
    vfx.spawnExplosion(sim.player.x, sim.player.y, sim.player.z - 2, 34, PALETTE.enemyCoral, 5, 18, 1.6, 0.75);
    sim.update(0.016);
    return true;
  }

  return false;
}
