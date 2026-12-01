// Deterministic staged showcase scenes using the real engine, meshes, VFX, and HUD.

import { PALETTE } from './gameConfig.js';

export function applyDeterministicShot(sim, scoring, vfx, shotName) {
  if (!shotName) return false;

  if (shotName === 'title') {
    sim.resetRun(false);
    sim.state.elapsed = 1.65;
    sim.player.invulnTimer = 0;
    sim.update(0.016);
    sim.player.x = 0.0;
    sim.player.z = -3.6;
    sim.player.angle = -0.35;
    sim.playerMesh.root.position.set(sim.player.x, 0, sim.player.z);
    sim.playerMesh.root.rotation.y = sim.player.angle;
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
    sim.state.elapsed = 14.2;

    // Clear default wave-1 spawns and stage dramatic Wave 03 mid-combat
    for (const e of sim.state.enemies) sim.worldGroup.remove(e.visual.root);
    sim.state.enemies.length = 0;

    sim.player.x = -3.8;
    sim.player.z = 7.4;
    sim.player.angle = -0.38;
    sim.player.bankTilt = 0.72;
    sim.player.invulnTimer = 0;
    sim.player.grazeFlash = 0.14;
    sim.state.aimPos.set(3.5, 0.85, -8.5);

    scoring.state.score = 48650;
    scoring.state.highScore = 64200;
    scoring.state.multiplier = 8;
    scoring.state.maxChain = 8;
    scoring.state.grazeCount = 47;
    scoring.state.coronaCharge = 88;
    scoring.state.lives = 3;
    scoring.state.credits = 3;
    scoring.addCallout('GRAZE ×8 +960', -2.0, 5.2, '#2cf6ff');
    scoring.addCallout('SHARD +2,000', 5.2, -3.5, '#ffd24c');

    sim.spawnEnemy('bastion', 5.5, -5.0);
    sim.spawnEnemy('bastion', -8.8, -6.5);
    sim.spawnEnemy('lancer', 11.2, -10.0);
    sim.spawnEnemy('weaver', -1.8, -11.5);
    sim.spawnEnemy('dart', 1.4, -1.6);
    sim.spawnEnemy('dart', -6.8, 1.8);

    // Trigger genuine Lancer railbeam telegraph lane (aimed threateningly beside player)
    const lancer = sim.state.enemies.find((e) => e.type === 'lancer');
    if (lancer) lancer.fireTimer = 0.45;

    // Dense high-contrast bullet arc + close graze
    for (let i = -5; i <= 5; i += 1) {
      const ang = Math.PI * 0.48 + i * 0.21;
      sim.spawnEnemyBullet(5.5 + Math.cos(ang) * 4.5, -5.0 + Math.sin(ang) * 4.5, Math.cos(ang) * 8, Math.sin(ang) * 8, 0.48, PALETTE.enemyAmber, 'BASTION SALVO');
    }
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2 + 0.3;
      sim.spawnEnemyBullet(-1.8 + Math.cos(ang) * 3.8, -11.5 + Math.sin(ang) * 3.8, Math.cos(ang) * 7, Math.sin(ang) * 7, 0.45, PALETTE.enemyViolet, 'WEAVER VORTEX');
    }
    // Bullets right along player's graze halo!
    sim.spawnEnemyBullet(-2.1, 6.4, -2, 8, 0.45, PALETTE.enemyCoral, 'DART PLASMA');
    sim.spawnEnemyBullet(-5.5, 6.6, 1, 8, 0.45, PALETTE.enemyCoral, 'DART PLASMA');

    // Player twin plasma stream
    for (let k = 0; k < 5; k += 1) {
      const dist = 2.2 + k * 2.4;
      const fx = -Math.sin(sim.player.angle);
      const fz = -Math.cos(sim.player.angle);
      const rx = Math.cos(sim.player.angle);
      const rz = -Math.sin(sim.player.angle);
      for (const s of [-0.42, 0.42]) {
        sim.state.playerBolts.push({
          x: sim.player.x + rx * s + fx * dist,
          z: sim.player.z + rz * s + fz * dist,
          vx: fx * 54,
          vz: fz * 54,
          angle: sim.player.angle,
          life: 1.0,
        });
      }
    }

    sim.spawnShards(4.2, -2.5, 9);
    vfx.spawnParticles(1.4, 0.9, -1.6, 16, PALETTE.enemyCoral, 2, 10, 1.2, 0.5);
    vfx.spawnParticles(-2.6, 0.85, 6.7, 12, PALETTE.heroCyan, 2, 7, 0.9, 0.4);
    sim.update(0.016);
    return true;
  }

  if (shotName === 'boss') {
    sim.resetRun(true);
    sim.state.wave = 5;
    sim.state.waveBannerTimer = 0;
    for (const e of sim.state.enemies) sim.worldGroup.remove(e.visual.root);
    sim.state.enemies.length = 0;
    sim.state.elapsed = 35.85; // cos(35.85*0.35) ~ +1.0, sin(35.85*0.45) ~ -0.15 => boss centered cleanly below boss bar!

    sim.spawnBoss({
      name: 'HYPERION-IX SOLAR DREADNOUGHT',
      hp: 1400,
      turretHp: 210,
    });
    sim.state.boss.hp = 680;
    sim.state.boss.turrets[1].alive = false; // Show severed smoking turret state!
    sim.state.boss.lanceTimer = 0.24; // Genuine active twin thermal lances!
    sim.state.boss.lanceState = 'telegraph';
    sim.state.boss.lanceAngle = Math.PI + 0.08;

    sim.player.x = 3.2;
    sim.player.z = 8.8;
    sim.player.angle = 0.25;
    sim.player.bankTilt = -0.6;
    sim.player.invulnTimer = 0;
    sim.state.aimPos.set(0, 1.2, -5.5);

    scoring.state.score = 124900;
    scoring.state.highScore = 124900;
    scoring.state.isNewHigh = true;
    scoring.state.multiplier = 12;
    scoring.state.maxChain = 12;
    scoring.state.grazeCount = 118;
    scoring.state.coronaCharge = 100;
    scoring.state.lives = 2;
    scoring.state.credits = 3;
    scoring.addCallout('TURRET SEVERED +3,360', -4.2, -3.0, '#ffd24c');
    scoring.addCallout('CORONA CONVERT!', 2.6, 5.2, '#2cf6ff');

    for (let k = 0; k < 14; k += 1) {
      const a = (k / 14) * Math.PI * 2 + 0.2;
      const r = 6.5 + (k % 2) * 3.2;
      sim.spawnEnemyBullet(Math.cos(a) * r, -5.5 + Math.sin(a) * r, Math.cos(a) * 8, Math.sin(a) * 8, 0.48, PALETTE.bossGold, 'SOLAR DREADNOUGHT');
    }

    sim.spawnShards(1.8, 3.4, 14);
    vfx.triggerCoronaShockwave(sim.player.x, sim.player.z, 22, 0.34);
    vfx.spawnParticles(-4.5, 1.6, -3.5, 28, PALETTE.enemyCoral, 3, 12, 1.5, 0.6);
    sim.update(0.016);
    return true;
  }

  if (shotName === 'gameover') {
    sim.resetRun(true);
    sim.state.wave = 5;
    sim.state.waveBannerTimer = 0;
    for (const e of sim.state.enemies) sim.worldGroup.remove(e.visual.root);
    sim.state.enemies.length = 0;

    sim.spawnBoss({
      name: 'HYPERION-IX SOLAR DREADNOUGHT',
      hp: 1400,
      turretHp: 210,
    });
    sim.state.boss.hp = 420;
    sim.state.boss.turrets[0].alive = false;
    sim.state.boss.turrets[1].alive = false;

    scoring.state.score = 138450;
    scoring.state.highScore = 138450;
    scoring.state.isNewHigh = true;
    scoring.state.maxChain = 14;
    scoring.state.grazeCount = 142;
    scoring.state.lives = 0;
    scoring.state.credits = 2;
    sim.state.deathReason = 'DESTROYED BY HYPERION THERMAL LANCE — WAVE 05';
    sim.state.mode = 'gameover';
    vfx.spawnParticles(sim.player.x, 1.0, sim.player.z, 40, PALETTE.enemyCoral, 2, 14, 1.5, 0.7);
    sim.update(0.016);
    return true;
  }

  return false;
}
