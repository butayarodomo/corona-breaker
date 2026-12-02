// Supersonic behind-the-jet 3D combat loop: auto-sweep multi-lock, homing missiles, barrel roll, and chase cam.

import * as THREE from 'three';
import { FLIGHT_CONFIG, PALETTE, SCORING_CONFIG, WEAPON_TIERS } from './gameConfig.js';
import { buildValkyrieJet } from './jetMeshBuilder.js';
import { createEnemyMeshFactory } from './enemyMeshBuilder.js';
import { buildSkyCarrierBoss } from './bossMeshBuilder.js';

export function createCombatSimulation({
  scene,
  camera,
  library,
  corridor,
  vfx,
  input,
  scoring,
  waveDirector,
  audio,
  rng,
}) {
  const playerMesh = buildValkyrieJet(library);
  scene.add(playerMesh.root);

  const enemyFactory = createEnemyMeshFactory(library);
  const bossVisual = buildSkyCarrierBoss(library);
  bossVisual.root.visible = false;
  scene.add(bossVisual.root);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const player = {
    x: 0,
    y: 6.5,
    z: FLIGHT_CONFIG.playerZ,
    vx: 0,
    vy: 0,
    bankTilt: 0,
    pitchTilt: 0,
    rollTimer: 0,
    rollCooldown: 0,
    rollAngle: 0,
    invulnTimer: 0,
    fireTimer: 0,
    boosting: false,
  };

  const state = {
    mode: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
    wave: 1,
    waveTitle: 'SUNLIT ARCHIPELAGO',
    waveSubtitle: '',
    waveTimer: 0,
    waveBannerTimer: 0,
    forwardSpeed: FLIGHT_CONFIG.baseSpeed,
    mach: 1.6,
    spawnedGroups: new Set(),
    enemies: [],
    playerBolts: [],
    playerMissiles: [],
    enemyBullets: [],
    enemyMissiles: [],
    pickups: [],
    beams: [],
    lockedTargets: [], // [{ kind:'enemy'|'turret'|'boss', id, turretIdx, x, y, z, ndcX, ndcY }]
    boss: null,
    missileWarning: false,
    weaponLevel: 1,
    killDropCount: 0,
    aimNdcX: 0,
    aimNdcY: 0.08,
    aimWorld: new THREE.Vector3(0, 6.5, -110),
    deathReason: 'SHOT DOWN — WAVE 01',
    elapsed: 0,
    hitstopTimer: 0,
    timeScale: 1,
    trauma: 0,
    fovPunch: 0,
    gameOverLockTimer: 0,
  };

  const projVec = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  const camLookTarget = new THREE.Vector3();
  const wingtipL = new THREE.Vector3();
  const wingtipR = new THREE.Vector3();
  const turretPos = new THREE.Vector3();
  let camRoll = 0;
  let nextId = 1;

  function syncBossTransform() {
    const boss = state.boss;
    if (!boss) return;
    boss.x = Math.sin(state.elapsed * 0.45) * 7.5;
    boss.y = 9.8 + Math.cos(state.elapsed * 0.6) * 2.0;
    boss.z = -46 + Math.sin(state.elapsed * 0.35) * 4.0;
    bossVisual.root.position.set(boss.x, boss.y, boss.z);
    bossVisual.root.rotation.z = Math.sin(state.elapsed * 0.45) * -0.14;
    bossVisual.root.updateMatrixWorld(true);
  }

  function getTurretWorldPos(index, out = turretPos) {
    bossVisual.turrets[index].group.getWorldPosition(out);
    return out;
  }

  function addTrauma(amount) {
    state.trauma = Math.min(1, state.trauma + amount);
  }

  function triggerHitstop(ms) {
    state.hitstopTimer = Math.max(state.hitstopTimer, ms / 1000);
    state.timeScale = 0.06;
  }

  function getWeaponTier() {
    return WEAPON_TIERS[Math.max(0, Math.min(WEAPON_TIERS.length - 1, state.weaponLevel - 1))];
  }

  function spawnWeaponPickup(x, y, z) {
    if (state.pickups.length >= 12) state.pickups.shift();
    state.pickups.push({
      x: THREE.MathUtils.clamp(x, -FLIGHT_CONFIG.maxX * 0.9, FLIGHT_CONFIG.maxX * 0.9),
      y: THREE.MathUtils.clamp(y, FLIGHT_CONFIG.minY + 0.8, FLIGHT_CONFIG.maxY - 0.8),
      z,
      phase: rng.range(0, Math.PI * 2),
      life: 9.0,
    });
  }

  function clearEntities() {
    for (const e of state.enemies) worldGroup.remove(e.visual.root);
    state.enemies.length = 0;
    state.playerBolts.length = 0;
    state.playerMissiles.length = 0;
    state.enemyBullets.length = 0;
    state.enemyMissiles.length = 0;
    state.pickups.length = 0;
    state.beams.length = 0;
    state.lockedTargets.length = 0;
    state.boss = null;
    bossVisual.root.visible = false;
    vfx.reset();
  }

  function spawnEnemy(type, x, y, z) {
    const visual = enemyFactory.create(type);
    visual.root.position.set(x, y, z);
    visual.root.rotation.y = Math.PI;
    worldGroup.add(visual.root);

    const waveScale = 1 + (state.wave - 1) * 0.16;
    const specs = {
      viper: { hp: 28 * waveScale, radius: 1.9, speedZ: 34, fireCd: 1.5, score: 450 },
      gunship: { hp: 82 * waveScale, radius: 2.6, speedZ: 22, fireCd: 1.75, score: 900 },
      sniper: { hp: 58 * waveScale, radius: 2.1, speedZ: 26, fireCd: 3.1, score: 800 },
      bomber: { hp: 96 * waveScale, radius: 2.9, speedZ: 18, fireCd: 2.2, score: 1150 },
    };
    const spec = specs[type] ?? specs.viper;
    state.enemies.push({
      id: nextId++,
      type,
      x,
      y,
      z,
      anchorX: x,
      anchorY: y,
      hp: spec.hp,
      maxHp: spec.hp,
      radius: spec.radius,
      speedZ: spec.speedZ,
      fireTimer: 0.7 + rng.range(0.1, spec.fireCd),
      fireInterval: spec.fireCd,
      chargeProgress: 0,
      phase: rng.range(0, Math.PI * 2),
      scoreValue: spec.score,
      visual,
    });
  }

  function spawnBoss(bossCfg) {
    bossVisual.root.visible = true;
    bossVisual.root.position.set(0, 9.8, -46);
    bossVisual.root.rotation.z = 0;
    bossVisual.root.updateMatrixWorld(true);
    state.boss = {
      name: bossCfg.name,
      x: 0,
      y: 9.8,
      z: -46,
      hp: bossCfg.hp,
      maxHp: bossCfg.hp,
      radius: 9.5,
      hitFlash: 0,
      flakTimer: 0.9,
      missileTimer: 2.6,
      lanceTimer: 4.2,
      lanceTx: null,
      lanceTy: null,
      exposed: false,
      turrets: bossVisual.turrets.map((t, i) => ({
        index: i,
        alive: true,
        hp: bossCfg.turretHp,
        maxHp: bossCfg.turretHp,
        fireTimer: 0.7 + i * 0.35,
      })),
    };
  }

  function startWave(waveNumber) {
    state.wave = waveNumber;
    const plan = waveDirector.getWavePlan(waveNumber);
    state.waveTitle = plan.title;
    state.waveSubtitle = plan.subtitle;
    state.waveTimer = 0;
    state.waveBannerTimer = 2.6;
    state.spawnedGroups.clear();
    if (plan.boss) spawnBoss(plan.boss);
  }

  function resetRun(startPlaying = true) {
    clearEntities();
    rng.setSeed(4207);
    scoring.reset(false);
    player.x = 0;
    player.y = startPlaying ? 3.2 : 6.2;
    player.vx = 0;
    player.vy = 0;
    player.bankTilt = 0;
    player.pitchTilt = startPlaying ? 0.18 : 0;
    state.introTimer = startPlaying ? 0.95 : 0;
    player.rollTimer = 0;
    player.rollCooldown = 0;
    player.rollAngle = 0;
    player.invulnTimer = startPlaying ? 0.9 : 0;
    player.fireTimer = 0;
    player.boosting = false;
    state.forwardSpeed = FLIGHT_CONFIG.baseSpeed;
    state.mach = 1.6;
    state.aimNdcX = 0;
    state.aimNdcY = 0.08;
    state.missileWarning = false;
    state.weaponLevel = 1;
    state.killDropCount = 0;
    state.deathReason = '';
    state.hitstopTimer = 0;
    state.timeScale = 1;
    state.trauma = 0;
    state.fovPunch = 0;
    state.gameOverLockTimer = 0;
    camRoll = 0;
    state.mode = startPlaying ? 'playing' : 'title';
    startWave(1);
    if (!startPlaying) {
      // Iconic Title attract formation ahead of Valkyrie-7
      spawnEnemy('viper', -6.5, 9.2, -48);
      spawnEnemy('viper', 6.5, 8.8, -54);
      spawnEnemy('gunship', -1.5, 11.2, -74);
      spawnEnemy('bomber', 9.0, 10.6, -86);
    }
  }

  function destroyEnemy(idx, byMissile = false) {
    const e = state.enemies[idx];
    if (!e) return;
    worldGroup.remove(e.visual.root);
    state.enemies.splice(idx, 1);
    const colorMap = {
      viper: PALETTE.enemyCoral,
      gunship: PALETTE.enemyAmber,
      sniper: PALETTE.enemyLime,
      bomber: PALETTE.enemyViolet,
    };
    vfx.spawnExplosion(e.x, e.y, e.z, 26, colorMap[e.type] ?? PALETTE.enemyCoral, 8, 28, 1.4, 0.7, rng);
    vfx.spawnExplosion(e.x, e.y, e.z, 14, PALETTE.shardGold, 5, 18, 1.2, 0.55, rng);
    scoring.registerKill(e.scoreValue, e.x, e.y, e.z, byMissile ? 'MISSILE KILL' : null, byMissile, player.boosting);
    addTrauma(byMissile ? 0.34 : 0.22);
    audio.playJetDestroy(e.type !== 'viper');
    state.killDropCount += 1;
    if (state.killDropCount === 1 || e.type === 'bomber' || state.killDropCount % 4 === 0) {
      spawnWeaponPickup(e.x, e.y, e.z);
    }
  }

  function damageBoss(amount, byMissile = false) {
    const boss = state.boss;
    if (!boss) return;
    boss.hp -= amount;
    boss.hitFlash = 1.0;
    if (boss.hp <= 0) {
      vfx.spawnExplosion(boss.x, boss.y, boss.z, 65, PALETTE.bossGold, 10, 38, 2.1, 1.0, rng);
      vfx.spawnExplosion(boss.x, boss.y, boss.z, 40, PALETTE.enemyCoral, 8, 28, 1.7, 0.85, rng);
      scoring.registerKill(14000, boss.x, boss.y, boss.z, 'ATLAS-IX DESTROYED', byMissile, player.boosting);
      triggerHitstop(110);
      addTrauma(0.95);
      audio.playJetDestroy(true);
      state.boss = null;
      bossVisual.root.visible = false;
    }
  }

  function damagePlayer(reason) {
    if (player.invulnTimer > 0 || player.rollTimer > 0 || state.mode !== 'playing') return;
    playerMesh.triggerHitFlash();
    triggerHitstop(85);
    addTrauma(0.75);
    audio.playPlayerHit();
    vfx.spawnExplosion(player.x, player.y, player.z - 0.5, 26, PALETTE.enemyCoral, 8, 24, 1.35, 0.6, rng);

    scoring.state.lives -= 1;
    scoring.state.multiplier = Math.max(1, Math.floor(scoring.state.multiplier / 2));
    if (state.weaponLevel > 1) state.weaponLevel -= 1;
    player.invulnTimer = FLIGHT_CONFIG.invulnDuration;

    // Clear nearby flak and missiles safely so damage is readable & fair
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      if (Math.hypot(b.x - player.x, b.y - player.y, b.z - player.z) < 28) {
        state.enemyBullets.splice(i, 1);
      }
    }
    for (let i = state.enemyMissiles.length - 1; i >= 0; i -= 1) {
      const m = state.enemyMissiles[i];
      if (Math.hypot(m.x - player.x, m.y - player.y, m.z - player.z) < 34) {
        state.enemyMissiles.splice(i, 1);
      }
    }

    if (scoring.state.lives <= 0) {
      state.deathReason = `${reason} — WAVE ${String(state.wave).padStart(2, '0')}`;
      state.mode = 'gameover';
      state.gameOverLockTimer = 0.55;
      scoring.recordFinalScore();
    } else {
      scoring.addCallout(`HULL HIT! WPN LV.${state.weaponLevel}`, player.x, player.y + 1.6, player.z - 4, '#ff3358');
    }
  }

  function updateLocks() {
    const prevCount = state.lockedTargets.length;
    const candidates = [];

    for (const e of state.enemies) {
      if (e.z > -4 || e.z < -175) continue;
      projVec.set(e.x, e.y, e.z).project(camera);
      if (projVec.z > 1) continue;
      const dist = Math.hypot(projVec.x - state.aimNdcX, projVec.y - state.aimNdcY);
      if (dist <= FLIGHT_CONFIG.lockRadiusNdc) {
        candidates.push({
          kind: 'enemy',
          id: e.id,
          turretIdx: -1,
          x: e.x,
          y: e.y,
          z: e.z,
          ndcX: projVec.x,
          ndcY: projVec.y,
          dist,
        });
      }
    }

    if (state.boss) {
      const boss = state.boss;
      for (const td of boss.turrets) {
        if (!td.alive) continue;
        getTurretWorldPos(td.index, turretPos);
        const tx = turretPos.x;
        const ty = turretPos.y;
        const tz = turretPos.z;
        projVec.set(tx, ty, tz).project(camera);
        if (projVec.z > 1) continue;
        const dist = Math.hypot(projVec.x - state.aimNdcX, projVec.y - state.aimNdcY);
        if (dist <= FLIGHT_CONFIG.lockRadiusNdc * 1.15) {
          candidates.push({
            kind: 'turret',
            id: 9000 + td.index,
            turretIdx: td.index,
            x: tx,
            y: ty,
            z: tz,
            ndcX: projVec.x,
            ndcY: projVec.y,
            dist,
          });
        }
      }
      if (boss.exposed || candidates.length === 0) {
        projVec.set(boss.x, boss.y, boss.z).project(camera);
        const dist = Math.hypot(projVec.x - state.aimNdcX, projVec.y - state.aimNdcY);
        if (dist <= FLIGHT_CONFIG.lockRadiusNdc * 1.25) {
          candidates.push({
            kind: 'boss',
            id: 9999,
            turretIdx: -1,
            x: boss.x,
            y: boss.y,
            z: boss.z,
            ndcX: projVec.x,
            ndcY: projVec.y,
            dist,
          });
        }
      }
    }

    candidates.sort((a, b) => a.dist - b.dist);
    const maxLocks = getWeaponTier().maxLocks;
    state.lockedTargets = candidates.slice(0, maxLocks);
    if (state.mode === 'playing' && state.lockedTargets.length > prevCount) {
      audio.playLockBeep(state.lockedTargets.length);
    }
  }

  function launchMissileSalvo() {
    const targets = state.lockedTargets.length > 0
      ? state.lockedTargets
      : [{ kind: 'free', id: -1, turretIdx: -1, x: state.aimWorld.x, y: state.aimWorld.y, z: state.aimWorld.z }];

    audio.playMissileSalvo();
    addTrauma(0.18);
    state.fovPunch = Math.max(state.fovPunch, 2.2);

    const count = Math.min(getWeaponTier().maxLocks, targets.length);
    for (let i = 0; i < count; i += 1) {
      const t = targets[i];
      const side = i % 2 === 0 ? -1 : 1;
      const pylonX = side * (i < 2 ? 0.96 : 1.98);
      state.playerMissiles.push({
        isEnemy: false,
        x: player.x + pylonX,
        y: player.y - 0.27,
        z: player.z + 0.32,
        vx: side * (14 + i * 2.2),
        vy: -3.5 + (i % 3) * 1.8,
        vz: -95,
        targetKind: t.kind,
        targetId: t.id,
        turretIdx: t.turretIdx,
        life: 2.6,
        smokeTimer: 0,
      });
    }
    if (targets.length >= 3) {
      scoring.addCallout(`MULTI-LOCK ×${targets.length}!`, player.x, player.y + 1.5, player.z - 8, '#3dff9c');
    }
  }

  function stepGameplay(dt, sampled) {
    // 1. Wave spawns
    const plan = waveDirector.getWavePlan(state.wave);
    state.waveTimer += dt;
    state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);

    for (let i = 0; i < plan.groups.length; i += 1) {
      const g = plan.groups[i];
      if (!state.spawnedGroups.has(i) && state.waveTimer >= g.delay) {
        state.spawnedGroups.add(i);
        const pts = waveDirector.spawnFormation(g.formation, g.count);
        for (const p of pts) spawnEnemy(g.type, p.x, p.y, p.z);
      }
    }

    // 2. Jet flight steering, Afterburner, Barrel Roll
    if (state.introTimer > 0) {
      state.introTimer = Math.max(0, state.introTimer - dt);
      player.y = THREE.MathUtils.lerp(player.y, 6.2, Math.min(1, dt * 3.0));
    }
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    player.rollCooldown = Math.max(0, player.rollCooldown - dt);

    if (sampled.barrelRoll && player.rollCooldown <= 0 && player.rollTimer <= 0) {
      player.rollTimer = FLIGHT_CONFIG.rollDuration;
      player.rollCooldown = FLIGHT_CONFIG.rollCooldown;
      audio.playBarrelRoll();
      // Shred incoming enemy missiles cleanly during barrel roll!
      let evaded = 0;
      for (let i = state.enemyMissiles.length - 1; i >= 0; i -= 1) {
        const m = state.enemyMissiles[i];
        if (m.z > -55) {
          vfx.spawnExplosion(m.x, m.y, m.z, 10, PALETTE.lockEmerald, 4, 12, 0.9, 0.35, rng);
          state.enemyMissiles.splice(i, 1);
          evaded += 1;
        }
      }
      if (evaded > 0) scoring.registerEvade(player.x, player.y, player.z - 6);
    }

    if (player.rollTimer > 0) {
      player.rollTimer = Math.max(0, player.rollTimer - dt);
      const t = 1 - player.rollTimer / FLIGHT_CONFIG.rollDuration;
      player.rollAngle = t * Math.PI * 2;
    } else {
      player.rollAngle = 0;
    }

    player.boosting = sampled.boost && scoring.state.afterburner > 2;
    if (player.boosting) {
      scoring.state.afterburner = Math.max(0, scoring.state.afterburner - dt * 24);
    } else {
      scoring.state.afterburner = Math.min(100, scoring.state.afterburner + dt * 7.5);
    }

    const targetSpeed = player.boosting ? FLIGHT_CONFIG.boostSpeed : FLIGHT_CONFIG.baseSpeed;
    state.forwardSpeed = THREE.MathUtils.lerp(state.forwardSpeed, targetSpeed, Math.min(1, dt * 6));
    state.mach = Number((state.forwardSpeed / 105).toFixed(1));

    player.vx = THREE.MathUtils.lerp(player.vx, sampled.steerX * FLIGHT_CONFIG.steerSpeedX, Math.min(1, dt * 10));
    player.vy = THREE.MathUtils.lerp(player.vy, sampled.steerY * FLIGHT_CONFIG.steerSpeedY, Math.min(1, dt * 10));
    player.x = THREE.MathUtils.clamp(player.x + player.vx * dt, -FLIGHT_CONFIG.maxX, FLIGHT_CONFIG.maxX);
    player.y = THREE.MathUtils.clamp(player.y + player.vy * dt, FLIGHT_CONFIG.minY, FLIGHT_CONFIG.maxY);

    player.bankTilt = THREE.MathUtils.lerp(player.bankTilt, -(player.vx / FLIGHT_CONFIG.steerSpeedX) * FLIGHT_CONFIG.bankRollMax, Math.min(1, dt * 12));
    player.pitchTilt = THREE.MathUtils.lerp(player.pitchTilt, (player.vy / FLIGHT_CONFIG.steerSpeedY) * FLIGHT_CONFIG.pitchMax, Math.min(1, dt * 12));

    // Aim reticle NDC
    if (sampled.hasPointerMoved) {
      state.aimNdcX = sampled.aimNdcX;
      state.aimNdcY = sampled.aimNdcY;
    } else {
      state.aimNdcX = THREE.MathUtils.clamp(player.x / (FLIGHT_CONFIG.maxX * 1.4), -0.6, 0.6);
      state.aimNdcY = THREE.MathUtils.clamp((player.y - 6.5) / 14, -0.45, 0.55);
    }
    state.aimWorld.set(state.aimNdcX * 42, 7.5 + state.aimNdcY * 24, -105);

    // Sync Boss world transform & compute active locks
    syncBossTransform();
    updateLocks();

    // 3. Vulcan & Homing Missile fire (scaled by active Weapon Upgrade Tier)
    player.fireTimer = Math.max(0, player.fireTimer - dt);
    if (sampled.firing && player.fireTimer <= 0) {
      const tier = getWeaponTier();
      player.fireTimer = tier.interval;
      audio.playVulcan();
      const dx = state.aimWorld.x - player.x;
      const dy = state.aimWorld.y - player.y;
      const dz = state.aimWorld.z - player.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      const spd = FLIGHT_CONFIG.vulcanSpeed;
      for (const mz of tier.muzzles) {
        if (state.playerBolts.length >= 216) break;
        state.playerBolts.push({
          x: player.x + mz.x,
          y: player.y + mz.y,
          z: player.z - 1.5,
          vx: (dx / len) * spd,
          vy: (dy / len) * spd,
          vz: (dz / len) * spd,
          damage: tier.damage,
          color: tier.boltColor,
          scale: tier.boltScale,
          life: 0.75,
        });
      }
    }

    if (sampled.missile) {
      launchMissileSalvo();
    }

    // 4. Update Player Vulcan Bolts
    for (let i = state.playerBolts.length - 1; i >= 0; i -= 1) {
      const b = state.playerBolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      let hit = false;
      const dmg = b.damage ?? FLIGHT_CONFIG.vulcanDamage;

      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        if (Math.hypot(b.x - e.x, b.y - e.y, b.z - e.z) <= e.radius + 1.2) {
          e.hp -= dmg;
          vfx.spawnExplosion(b.x, b.y, b.z, 4, b.color ?? PALETTE.heroCyan, 3, 10, 0.75, 0.25, rng);
          if (e.hp <= 0) destroyEnemy(j, false);
          hit = true;
          break;
        }
      }

      if (!hit && state.boss) {
        const boss = state.boss;
        for (const td of boss.turrets) {
          if (!td.alive) continue;
          getTurretWorldPos(td.index, turretPos);
          const tx = turretPos.x;
          const ty = turretPos.y;
          const tz = turretPos.z;
          if (Math.hypot(b.x - tx, b.y - ty, b.z - tz) <= 2.4) {
            td.hp -= dmg;
            vfx.spawnExplosion(b.x, b.y, b.z, 5, PALETTE.shardGold, 4, 12, 0.85, 0.28, rng);
            if (td.hp <= 0) {
              td.alive = false;
              vfx.spawnExplosion(tx, ty, tz, 26, PALETTE.enemyCoral, 7, 24, 1.4, 0.65, rng);
              scoring.registerKill(3200, tx, ty, tz, 'TURRET SEVERED', false, player.boosting);
              spawnWeaponPickup(tx, ty, tz);
              addTrauma(0.4);
              audio.playJetDestroy(true);
            }
            hit = true;
            break;
          }
        }
        if (!hit && Math.hypot(b.x - boss.x, b.y - boss.y, b.z - boss.z) <= boss.radius) {
          const aliveTurrets = boss.turrets.filter((t) => t.alive).length;
          damageBoss(dmg * (aliveTurrets === 0 ? 1.0 : 0.45), false);
          vfx.spawnExplosion(b.x, b.y, b.z, 4, PALETTE.bossGold, 4, 11, 0.8, 0.24, rng);
          hit = true;
        }
      }

      if (hit || b.life <= 0 || b.z < -210) state.playerBolts.splice(i, 1);
    }

    // 5. Update Player Homing Missiles (After Burner curved smoke-trail chase!)
    for (let i = state.playerMissiles.length - 1; i >= 0; i -= 1) {
      const m = state.playerMissiles[i];
      m.life -= dt;
      m.smokeTimer -= dt;
      if (m.smokeTimer <= 0) {
        m.smokeTimer = 0.014;
        vfx.spawnSmoke(m.x, m.y, m.z, 0xf6fbff, 0.85, 0.72);
      }

      // Resolve target position
      let tx = state.aimWorld.x;
      let ty = state.aimWorld.y;
      let tz = state.aimWorld.z;
      let foundEnemyIdx = -1;
      if (m.targetKind === 'enemy') {
        foundEnemyIdx = state.enemies.findIndex((e) => e.id === m.targetId);
        if (foundEnemyIdx !== -1) {
          tx = state.enemies[foundEnemyIdx].x;
          ty = state.enemies[foundEnemyIdx].y;
          tz = state.enemies[foundEnemyIdx].z;
        }
      } else if (m.targetKind === 'turret' && state.boss) {
        const td = state.boss.turrets[m.turretIdx];
        if (td && td.alive) {
          getTurretWorldPos(m.turretIdx, turretPos);
          tx = turretPos.x;
          ty = turretPos.y;
          tz = turretPos.z;
        }
      } else if (m.targetKind === 'boss' && state.boss) {
        tx = state.boss.x;
        ty = state.boss.y;
        tz = state.boss.z;
      }

      const dx = tx - m.x;
      const dy = ty - m.y;
      const dz = tz - m.z;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const desireSpd = 165;
      m.vx = THREE.MathUtils.lerp(m.vx, (dx / dist) * desireSpd, Math.min(1, dt * 8.5));
      m.vy = THREE.MathUtils.lerp(m.vy, (dy / dist) * desireSpd, Math.min(1, dt * 8.5));
      m.vz = THREE.MathUtils.lerp(m.vz, (dz / dist) * desireSpd, Math.min(1, dt * 8.5));

      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.z += m.vz * dt;

      let detonated = false;
      const tier = getWeaponTier();
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        if (Math.hypot(m.x - e.x, m.y - e.y, m.z - e.z) <= e.radius + 2.2) {
          const hitId = e.id;
          e.hp -= tier.missileDamage;
          if (e.hp <= 0) destroyEnemy(j, true);
          else vfx.spawnExplosion(m.x, m.y, m.z, 14, PALETTE.shardGold, 5, 16, 1.1, 0.45, rng);
          if (tier.splash > 0) {
            for (let k = state.enemies.length - 1; k >= 0; k -= 1) {
              const other = state.enemies[k];
              if (!other || other.id === hitId) continue;
              if (Math.hypot(m.x - other.x, m.y - other.y, m.z - other.z) <= other.radius + tier.splash) {
                other.hp -= tier.missileDamage * 0.45;
                if (other.hp <= 0) destroyEnemy(k, true);
              }
            }
          }
          detonated = true;
          break;
        }
      }

      if (!detonated && state.boss) {
        const boss = state.boss;
        for (const td of boss.turrets) {
          if (!td.alive) continue;
          getTurretWorldPos(td.index, turretPos);
          const bx = turretPos.x;
          const by = turretPos.y;
          const bz = turretPos.z;
          if (Math.hypot(m.x - bx, m.y - by, m.z - bz) <= 3.2) {
            td.hp -= tier.missileDamage;
            vfx.spawnExplosion(m.x, m.y, m.z, 14, PALETTE.shardGold, 6, 18, 1.2, 0.48, rng);
            if (td.hp <= 0) {
              td.alive = false;
              scoring.registerKill(3200, bx, by, bz, 'TURRET SEVERED', true, player.boosting);
              spawnWeaponPickup(bx, by, bz);
              audio.playJetDestroy(true);
            }
            detonated = true;
            break;
          }
        }
        if (!detonated && Math.hypot(m.x - boss.x, m.y - boss.y, m.z - boss.z) <= boss.radius + 1.5) {
          const aliveTurrets = boss.turrets.filter((t) => t.alive).length;
          damageBoss(tier.missileDamage * (aliveTurrets === 0 ? 1.0 : 0.55), true);
          vfx.spawnExplosion(m.x, m.y, m.z, 16, PALETTE.shardGold, 6, 18, 1.3, 0.5, rng);
          detonated = true;
        }
      }

      if (detonated || m.life <= 0 || m.z < -210) state.playerMissiles.splice(i, 1);
    }

    // 6. Update Enemy Squadrons (sculpted jets banking smoothly along flight vector)
    state.beams.length = 0;
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      const targetZSpeed = e.z < -78 ? e.speedZ * 1.45 : e.z < -26 ? e.speedZ * 0.28 : e.speedZ * 1.35;
      const nextX = THREE.MathUtils.clamp(e.anchorX + Math.sin(state.elapsed * 1.6 + e.phase) * 5.2, -17, 17);
      const nextY = THREE.MathUtils.clamp(e.anchorY + Math.cos(state.elapsed * 1.3 + e.phase) * 2.4, 2.5, 14.5);
      e.vx = (nextX - e.x) / Math.max(0.001, dt);
      e.vy = (nextY - e.y) / Math.max(0.001, dt);
      e.x = nextX;
      e.y = nextY;
      e.z += targetZSpeed * dt;

      e.visual.root.position.set(e.x, e.y, e.z);
      const targetYaw = Math.PI + THREE.MathUtils.clamp(Math.atan2(e.vx * 0.45 + (player.x - e.x) * 0.25, Math.max(8, targetZSpeed)), -0.58, 0.58);
      e.visual.root.rotation.y = THREE.MathUtils.lerp(e.visual.root.rotation.y, targetYaw, Math.min(1, dt * 8));
      e.visual.animate(state.elapsed, e);

      // Firing when in visible forward corridor (-110..-14)
      if (e.z > -110 && e.z < -14) {
        if (e.burstLeft > 0) {
          e.burstCd -= dt;
          if (e.burstCd <= 0) {
            e.burstCd = 0.07;
            e.burstLeft -= 1;
            const dx = player.x - e.x, dy = player.y - e.y, dz = player.z - e.z;
            const dist = Math.hypot(dx, dy, dz) || 1;
            const spd = e.type === 'gunship' ? 62 : 66;
            const spr = (e.burstLeft % 2 === 0 ? 1 : -1) * (e.type === 'gunship' ? 2.2 : 1.1);
            vfx.spawnSmoke(e.x, e.y, e.z + 1.4, 0xd8dce2, 0.36, 0.25);
            state.enemyBullets.push({
              x: e.x, y: e.y, z: e.z + 1.4,
              vx: ((dx + spr) / dist) * spd, vy: (dy / dist) * spd, vz: (dz / dist) * spd,
              radius: 0.48, color: e.type === 'gunship' ? 0xff9438 : 0xff6b24,
              sourceLabel: `${e.type.toUpperCase()} 20MM AUTOCANNON`, life: 3.2,
            });
          }
        }
        e.fireTimer -= dt;
        if (e.type === 'sniper' && e.fireTimer <= 0.95 && e.fireTimer > 0) {
          if (e.lockX === undefined || e.lockX === null) { e.lockX = player.x; e.lockY = player.y; }
          e.chargeProgress = 1 - e.fireTimer;
          const firing = e.fireTimer < 0.16;
          state.beams.push({ x: e.x, y: e.y, z: e.z, tx: e.lockX, ty: e.lockY, tz: player.z, width: 0.45, color: 0xff4433, firing });
          if (firing) {
            vfx.spawnSmoke(e.x, e.y, e.z + 1.4, 0xdce0e6, 0.42, 0.26);
            if (Math.hypot(player.x - e.lockX, player.y - e.lockY) < 1.9) {
              damagePlayer('RAFALE 30MM CANNON');
              if (state.mode !== 'playing') return;
            }
          }
        } else if (e.fireTimer <= 0) {
          e.fireTimer = e.fireInterval;
          e.chargeProgress = 0;
          e.lockX = e.lockY = null;
          const dx = player.x - e.x, dy = player.y - e.y, dz = player.z - e.z;
          const dist = Math.hypot(dx, dy, dz) || 1;
          if (e.type === 'bomber') {
            const px = e.x + ((Math.round(state.elapsed * 2) % 2 === 0) ? -2.4 : 2.4);
            vfx.spawnSmoke(px, e.y - 0.5, e.z + 1.5, 0xe0e4ea, 0.55, 0.35);
            state.enemyMissiles.push({
              isEnemy: true, x: px, y: e.y - 0.5, z: e.z + 1.5,
              vx: (dx / dist) * 44, vy: (dy / dist) * 44, vz: (dz / dist) * 44,
              life: 3.4, smokeTimer: 0, sourceLabel: 'TU-160 ANTI-AIR MISSILE',
            });
          } else if (e.type === 'viper' || e.type === 'gunship') {
            e.burstLeft = e.type === 'gunship' ? 4 : 3;
            e.burstCd = 0;
          }
        }
      }

      if (e.z > 14) {
        worldGroup.remove(e.visual.root);
        state.enemies.splice(i, 1);
      }
    }

    // 7. Update Hyperion-IX Sky-Carrier Boss
    if (state.boss) {
      const boss = state.boss;
      boss.hitFlash = Math.max(0, boss.hitFlash - dt * 5);

      const aliveTurrets = boss.turrets.filter((t) => t.alive);
      boss.exposed = aliveTurrets.length === 0;

      for (const td of boss.turrets) {
        if (!td.alive) continue;
        td.fireTimer -= dt;
        if (td.fireTimer <= 0) {
          td.fireTimer = boss.exposed ? 1.25 : 1.75;
          getTurretWorldPos(td.index, turretPos);
          const tx = turretPos.x, ty = turretPos.y, tz = turretPos.z;
          vfx.spawnSmoke(tx, ty, tz + 1.5, 0xd8dde4, 0.45, 0.28);
          for (let k = 0; k < 2; k += 1) {
            const ox = (k === 0 ? -1.4 : 1.4);
            const dx = player.x + ox - tx, dy = player.y - ty, dz = player.z - tz;
            const dist = Math.hypot(dx, dy, dz) || 1;
            state.enemyBullets.push({
              x: tx, y: ty, z: tz + 1.5 + k * 2.2,
              vx: (dx / dist) * 66, vy: (dy / dist) * 66, vz: (dz / dist) * 66,
              radius: 0.52, color: 0xff8530, sourceLabel: 'ATLAS-IX CIWS TURRET', life: 3.2,
            });
          }
        }
      }

      boss.missileTimer -= dt;
      if (boss.missileTimer <= 0) {
        boss.missileTimer = boss.exposed ? 1.9 : 2.8;
        for (const side of [-4.5, 4.5]) {
          const dx = player.x - (boss.x + side);
          const dy = player.y - boss.y;
          const dz = player.z - boss.z;
          const dist = Math.hypot(dx, dy, dz) || 1;
          state.enemyMissiles.push({
            isEnemy: true,
            x: boss.x + side,
            y: boss.y,
            z: boss.z + 3,
            vx: (dx / dist) * 46,
            vy: (dy / dist) * 46,
            vz: (dz / dist) * 46,
            life: 3.4,
            smokeTimer: 0,
            sourceLabel: 'ATLAS-IX HOMING MISSILE',
          });
        }
      }

      boss.lanceTimer -= dt;
      if (boss.lanceTimer <= 1.25 && boss.lanceTimer > 0) {
        if (boss.lanceTx === null || boss.lanceTx === undefined) {
          boss.lanceTx = player.x;
          boss.lanceTy = player.y;
        }
        const firing = boss.lanceTimer < 0.25;
        state.beams.push({
          x: boss.x, y: boss.y + 1.4, z: boss.z + 2,
          tx: boss.lanceTx, ty: boss.lanceTy, tz: player.z,
          width: 0.9, color: 0xff7a22, firing,
        });
        if (firing) {
          vfx.spawnSmoke(boss.x, boss.y + 1.4, boss.z + 2.4, 0xd8dde4, 0.72, 0.35);
          if (Math.hypot(player.x - boss.lanceTx, player.y - boss.lanceTy) < 2.1) {
            damagePlayer('ATLAS-IX ROTARY CIWS');
            if (state.mode !== 'playing') return;
          }
        }
      } else if (boss.lanceTimer <= 0) {
        boss.lanceTimer = boss.exposed ? 3.2 : 4.6;
        boss.lanceTx = null;
        boss.lanceTy = null;
      }

      bossVisual.update(dt, state.elapsed, boss);
    }

    // 8. Enemy Bullets (safe backward loop when damagePlayer splices!)
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      if (!b) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.life -= dt;

      if (Math.hypot(b.x - player.x, b.y - player.y, b.z - player.z) <= b.radius + FLIGHT_CONFIG.hitRadius) {
        state.enemyBullets.splice(i, 1);
        damagePlayer(b.sourceLabel);
        if (state.mode !== 'playing') return;
        i = Math.min(i, state.enemyBullets.length);
        continue;
      }

      if (b.life <= 0 || b.z > 16) state.enemyBullets.splice(i, 1);
    }

    // 9. Enemy Homing Missiles + Missile Warning
    let warning = false;
    for (let i = state.enemyMissiles.length - 1; i >= 0; i -= 1) {
      const m = state.enemyMissiles[i];
      if (!m) continue;
      m.life -= dt;
      m.smokeTimer -= dt;
      if (m.smokeTimer <= 0) {
        m.smokeTimer = 0.05;
        vfx.spawnSmoke(m.x, m.y, m.z, 0xe4e9f0, 0.75, 0.48);
      }

      if (m.z < -8) {
        const dx = player.x - m.x;
        const dy = player.y - m.y;
        const dz = player.z - m.z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        m.vx = THREE.MathUtils.lerp(m.vx, (dx / dist) * 48, Math.min(1, dt * 2.2));
        m.vy = THREE.MathUtils.lerp(m.vy, (dy / dist) * 48, Math.min(1, dt * 2.2));
        m.vz = THREE.MathUtils.lerp(m.vz, (dz / dist) * 48, Math.min(1, dt * 2.2));
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.z += m.vz * dt;

      if (m.z > -65 && m.z < 2) warning = true;

      if (Math.hypot(m.x - player.x, m.y - player.y, m.z - player.z) <= 1.15 + FLIGHT_CONFIG.hitRadius) {
        state.enemyMissiles.splice(i, 1);
        damagePlayer(m.sourceLabel);
        if (state.mode !== 'playing') return;
        i = Math.min(i, state.enemyMissiles.length);
        continue;
      }
      if (m.life <= 0 || m.z > 14) state.enemyMissiles.splice(i, 1);
    }
    state.missileWarning = warning;

    // 10. Airborne Parachute Supply Drops (sway + green signal-smoke flare)
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const p = state.pickups[i];
      p.life -= dt;
      p.z += 28 * dt;
      p.x += Math.sin(state.elapsed * 2.4 + p.phase) * 0.75 * dt;
      p.y += Math.cos(state.elapsed * 2.0 + p.phase) * 0.28 * dt;
      p.smokeTimer = (p.smokeTimer || 0) - dt;
      if (p.smokeTimer <= 0) {
        p.smokeTimer = 0.2;
        vfx.spawnSmoke(p.x, p.y + 0.35, p.z, 0x7ef2a6, 0.46, 0.42);
      }
      const dist = Math.hypot(player.x - p.x, player.y - p.y, player.z - p.z);
      if (dist < 10.5) {
        const pull = Math.min(1, dt * 7.5);
        p.x = THREE.MathUtils.lerp(p.x, player.x, pull);
        p.y = THREE.MathUtils.lerp(p.y, player.y, pull);
        p.z = THREE.MathUtils.lerp(p.z, player.z, pull);
      }
      if (dist <= 3.5) {
        state.pickups.splice(i, 1);
        audio.playWeaponUpgrade();
        vfx.spawnExplosion(p.x, p.y, p.z, 18, PALETTE.lockEmerald, 5, 16, 1.1, 0.45, rng);
        if (state.weaponLevel < WEAPON_TIERS.length) {
          state.weaponLevel += 1;
          scoring.state.afterburner = Math.min(100, scoring.state.afterburner + 25);
          scoring.addCallout(`WEAPON LV.${state.weaponLevel} ${getWeaponTier().name}!`, player.x, player.y + 1.8, player.z - 6, '#7eff3b');
        } else {
          scoring.awardPoints(5000);
          scoring.state.afterburner = 100;
          scoring.addCallout('MAX OVERDRIVE +5,000!', player.x, player.y + 1.8, player.z - 6, '#ffd24c');
        }
        continue;
      }
      if (p.life <= 0 || p.z > 14) state.pickups.splice(i, 1);
    }

    // 11. Wave Clear Check
    if (state.spawnedGroups.size >= plan.groups.length && state.enemies.length === 0 && !state.boss) {
      scoring.awardPoints(SCORING_CONFIG.waveClearBonus + state.wave * 500);
      scoring.addCallout(`WAVE ${String(state.wave).padStart(2, '0')} CLEARED!`, 0, 9.5, -24, '#7eff3b');
      audio.playWaveClear();
      startWave(state.wave + 1);
    }
  }

  function stepAttractMode(dt) {
    player.x = Math.sin(state.elapsed * 0.85) * 6.5;
    player.y = 6.2 + Math.cos(state.elapsed * 1.1) * 1.6;
    player.bankTilt = -Math.cos(state.elapsed * 0.85) * 0.35;
    player.pitchTilt = -Math.sin(state.elapsed * 1.1) * 0.14;
    state.forwardSpeed = FLIGHT_CONFIG.baseSpeed;
    for (let i = 0; i < state.enemies.length; i += 1) {
      const e = state.enemies[i];
      const nx = e.anchorX + Math.sin(state.elapsed * 1.2 + i) * 3.0;
      const ny = e.anchorY + Math.cos(state.elapsed * 1.4 + i) * 1.4;
      e.vx = (nx - e.x) / Math.max(0.001, dt);
      e.vy = (ny - e.y) / Math.max(0.001, dt);
      e.x = nx;
      e.y = ny;
      e.visual.root.position.set(e.x, e.y, e.z);
      e.visual.root.rotation.y = Math.PI + THREE.MathUtils.clamp(e.vx * 0.04, -0.45, 0.45);
      e.visual.animate(state.elapsed, e);
    }
    updateLocks();
  }

  function update(rawDt) {
    const dt = Math.max(0, Math.min(rawDt, 0.05));
    const sampled = input.sample();

    if (sampled.muteToggle) audio.toggleMute();
    if (sampled.restart && (state.mode === 'playing' || state.mode === 'paused' || state.mode === 'gameover')) {
      audio.ensureUnlocked();
      resetRun(true);
      input.endFrame();
      return;
    }

    if (state.mode === 'title') {
      if (sampled.confirm) {
        audio.ensureUnlocked();
        resetRun(true);
        input.endFrame();
        return;
      }
      state.elapsed += dt;
      stepAttractMode(dt);
    } else if (state.mode === 'gameover') {
      state.gameOverLockTimer = Math.max(0, state.gameOverLockTimer - dt);
      if (sampled.confirm && state.gameOverLockTimer <= 0) {
        audio.ensureUnlocked();
        resetRun(true);
        input.endFrame();
        return;
      }
      state.elapsed += dt * 0.35;
    } else if (state.mode === 'paused') {
      if (sampled.pauseToggle) state.mode = 'playing';
    } else if (state.mode === 'playing') {
      if (sampled.pauseToggle) {
        state.mode = 'paused';
      } else {
        if (state.hitstopTimer > 0) {
          state.hitstopTimer -= dt;
          if (state.hitstopTimer <= 0) state.timeScale = 1;
        }
        const gDt = dt * state.timeScale;
        state.elapsed += gDt;
        stepGameplay(gDt, sampled);
        scoring.update(dt);
      }
    }

    // World & VFX updates
    const activeWorldSpeed = state.mode === 'paused' ? 0 : state.forwardSpeed;
    corridor.update(dt, state.elapsed, activeWorldSpeed);

    playerMesh.root.position.set(player.x, player.y, player.z);
    playerMesh.update(dt, state.elapsed, {
      bankTilt: player.bankTilt,
      pitchTilt: player.pitchTilt,
      yawLead: -state.aimNdcX * 0.18,
      rollAngle: player.rollAngle,
      rolling: player.rollTimer > 0,
      boosting: player.boosting,
      invulnTimer: player.invulnTimer,
    });
    playerMesh.getWingtipWorldPositions(wingtipL, wingtipR);

    if (state.mode !== 'paused') {
      vfx.update(dt, state.elapsed, {
        forwardSpeed: activeWorldSpeed,
        boosting: player.boosting,
        wingtipL,
        wingtipR,
        playerBolts: state.playerBolts,
        playerMissiles: state.playerMissiles,
        enemyBullets: state.enemyBullets,
        enemyMissiles: state.enemyMissiles,
        pickups: state.pickups,
        beams: state.beams,
      });
    }

    // Chase Camera behind jet + scramble climb ease + terrain/ocean clearance guard
    state.trauma = Math.max(0, state.trauma - 1.9 * dt);
    state.fovPunch = Math.max(0, state.fovPunch - 16 * dt);
    const shake = state.trauma * state.trauma;
    const shakeX = Math.sin(state.elapsed * 43) * 0.65 * shake;
    const shakeY = Math.cos(state.elapsed * 37) * 0.45 * shake;
    const introFrac = Math.max(0, (state.introTimer || 0) / 0.95);

    camTarget.set(
      player.x * FLIGHT_CONFIG.cameraFollowFactor + shakeX - 1.6 * introFrac,
      Math.max(1.2, player.y + FLIGHT_CONFIG.cameraOffsetY + shakeY - 0.9 * introFrac),
      FLIGHT_CONFIG.cameraZ + 2.2 * introFrac,
    );
    camera.position.lerp(camTarget, Math.min(1, dt * 10));
    camLookTarget.set(player.x * 0.62, player.y * 0.72 + 1.5, -52);
    camera.lookAt(camLookTarget);
    camRoll = THREE.MathUtils.lerp(camRoll, player.bankTilt * -0.22, Math.min(1, dt * 8));
    camera.rotation.z = camRoll;

    const targetFov = (player.boosting ? FLIGHT_CONFIG.boostFov : FLIGHT_CONFIG.cameraFov) + state.fovPunch;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 8));
      camera.updateProjectionMatrix();
    }

    input.endFrame();
  }

  resetRun(false);

  return {
    state,
    player,
    playerMesh,
    bossVisual,
    worldGroup,
    spawnEnemy,
    spawnBoss,
    spawnWeaponPickup,
    getTurretWorldPos,
    resetRun,
    update,
    dispose() {
      enemyFactory.dispose();
    },
  };
}
