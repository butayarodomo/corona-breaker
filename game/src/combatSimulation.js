// Core combat loop, hitstop, trauma camera shake, enemy/boss AI, and graze-to-overdrive simulation.

import * as THREE from 'three';
import { ARENA_CONFIG, PALETTE, PLAYER_CONFIG, SCORING_CONFIG } from './gameConfig.js';
import { buildPlayerCraft } from './craftMeshBuilder.js';
import { createEnemyMeshFactory } from './enemyMeshBuilder.js';
import { buildDreadnoughtBoss } from './bossMeshBuilder.js';

export function createCombatSimulation({
  scene,
  camera,
  library,
  arena,
  vfx,
  input,
  scoring,
  waveDirector,
  audio,
  rng,
}) {
  const playerMesh = buildPlayerCraft(library);
  scene.add(playerMesh.root);

  const enemyFactory = createEnemyMeshFactory(library);
  const bossVisual = buildDreadnoughtBoss(library);
  bossVisual.root.visible = false;
  scene.add(bossVisual.root);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const player = {
    x: 0,
    z: 10,
    vx: 0,
    vz: 0,
    angle: 0,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirZ: -1,
    invulnTimer: 0,
    grazeFlash: 0,
    bankTilt: 0,
    pitchTilt: 0,
  };

  const state = {
    mode: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
    wave: 1,
    waveTitle: 'SOLAR IGNITION',
    waveSubtitle: 'GRAZE ENEMY FIRE TO CHARGE CORONA BURST',
    waveTimer: 0,
    waveBannerTimer: 0,
    spawnedGroups: new Set(),
    enemies: [],
    playerBolts: [],
    enemyBullets: [],
    shards: [],
    beams: [],
    boss: null,
    deathReason: 'HULL BREACHED — WAVE 01',
    elapsed: 0,
    hitstopTimer: 0,
    timeScale: 1,
    trauma: 0,
    fovPunch: 0,
    aimPos: new THREE.Vector3(0, 0.85, -6),
  };

  const camTarget = new THREE.Vector3();
  let nextId = 1;

  function addTrauma(amount) {
    state.trauma = Math.min(1, state.trauma + amount);
  }

  function triggerHitstop(ms) {
    state.hitstopTimer = Math.max(state.hitstopTimer, ms / 1000);
    state.timeScale = 0.05;
  }

  function clearEntities() {
    for (const e of state.enemies) worldGroup.remove(e.visual.root);
    state.enemies.length = 0;
    state.playerBolts.length = 0;
    state.enemyBullets.length = 0;
    state.shards.length = 0;
    state.beams.length = 0;
    state.boss = null;
    bossVisual.root.visible = false;
    vfx.reset();
  }

  function spawnEnemy(type, x, z) {
    const visual = enemyFactory.create(type);
    visual.root.position.set(x, 0, z);
    worldGroup.add(visual.root);

    const waveScale = 1 + (state.wave - 1) * 0.16;
    const specs = {
      dart: { hp: 28 * waveScale, radius: 1.05, speed: 9.2, fireCd: 1.4, score: 350 },
      bastion: { hp: 95 * waveScale, radius: 1.5, speed: 3.4, fireCd: 1.65, score: 900 },
      lancer: { hp: 62 * waveScale, radius: 1.15, speed: 4.5, fireCd: 3.1, score: 750 },
      weaver: { hp: 80 * waveScale, radius: 1.35, speed: 5.0, fireCd: 1.3, score: 1100 },
    };
    const spec = specs[type] ?? specs.dart;
    state.enemies.push({
      id: nextId++,
      type,
      x,
      z,
      vx: 0,
      vz: 0,
      angle: Math.atan2(player.x - x, player.z - z),
      hp: spec.hp,
      maxHp: spec.hp,
      radius: spec.radius,
      speed: spec.speed,
      fireTimer: 0.6 + rng.range(0.2, spec.fireCd),
      fireInterval: spec.fireCd,
      chargeTimer: 0,
      chargeProgress: 0,
      phase: rng.range(0, Math.PI * 2),
      scoreValue: spec.score,
      visual,
    });
  }

  function spawnBoss(bossCfg) {
    bossVisual.root.visible = true;
    bossVisual.root.position.set(0, 0, -9.5);
    state.boss = {
      name: bossCfg.name,
      x: 0,
      z: -9.5,
      vx: 3.2,
      vz: 0,
      hp: bossCfg.hp,
      maxHp: bossCfg.hp,
      radius: 4.1,
      hitFlash: 0,
      spiralTimer: 0.4,
      lanceTimer: 3.6,
      lanceState: 'idle', // 'idle' | 'telegraph' | 'firing'
      lanceAngle: 0,
      exposed: false,
      turrets: bossVisual.turrets.map((t, i) => ({
        index: i,
        alive: true,
        hp: bossCfg.turretHp,
        maxHp: bossCfg.turretHp,
        fireTimer: 0.8 + i * 0.35,
        aimAngle: 0,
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
    player.z = 10.5;
    player.vx = 0;
    player.vz = 0;
    player.angle = 0;
    player.fireTimer = 0;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.invulnTimer = 1.0;
    player.grazeFlash = 0;
    player.bankTilt = 0;
    player.pitchTilt = 0;
    state.deathReason = '';
    state.hitstopTimer = 0;
    state.timeScale = 1;
    state.trauma = 0;
    state.fovPunch = 0;
    state.mode = startPlaying ? 'playing' : 'title';
    startWave(1);
    if (!startPlaying) {
      // Attract mode patrol formation
      spawnEnemy('bastion', -8, -8);
      spawnEnemy('bastion', 8, -8);
      spawnEnemy('dart', 0, -13);
      spawnEnemy('weaver', -12, -2);
    }
  }

  function spawnEnemyBullet(x, z, vx, vz, radius, color, sourceLabel) {
    if (state.enemyBullets.length >= 300) return;
    state.enemyBullets.push({
      x,
      z,
      vx,
      vz,
      radius,
      color,
      grazed: false,
      sourceLabel,
      life: 7.5,
    });
  }

  function spawnShards(x, z, count) {
    for (let i = 0; i < count; i += 1) {
      if (state.shards.length >= 210) break;
      const a = rng.range(0, Math.PI * 2);
      const spd = rng.range(3.5, 9.5);
      state.shards.push({
        x,
        z,
        vx: Math.cos(a) * spd,
        vz: Math.sin(a) * spd,
        life: 9.0,
        scale: 1.0,
      });
    }
  }

  function triggerCoronaBurst() {
    if (scoring.state.coronaCharge < 100) return false;
    scoring.state.coronaCharge = 0;
    player.invulnTimer = Math.max(player.invulnTimer, 1.35);
    triggerHitstop(75);
    addTrauma(0.68);
    state.fovPunch = 5.5;
    audio.playCoronaBurst();
    vfx.triggerCoronaShockwave(player.x, player.z, 25);

    // Convert every enemy bullet in arena into golden score shards!
    const converted = state.enemyBullets.length;
    for (const b of state.enemyBullets) {
      state.shards.push({
        x: b.x,
        z: b.z,
        vx: (player.x - b.x) * 0.4,
        vz: (player.z - b.z) * 0.4,
        life: 9.0,
        scale: 1.15,
      });
      vfx.spawnParticles(b.x, 0.85, b.z, 3, PALETTE.shardGold, 3, 9, 0.9, 0.32, rng);
    }
    state.enemyBullets.length = 0;

    if (converted > 0) {
      const bonus = scoring.awardPoints(converted * 180);
      scoring.addCallout(`CORONA CONVERT ×${converted} +${bonus.toLocaleString('en-US')}`, player.x, player.z - 2.2, '#ffd24c');
    } else {
      scoring.addCallout('CORONA OVERDRIVE!', player.x, player.z - 2.2, '#ffd24c');
    }

    // Heavy shockwave damage to enemies and boss
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      e.hp -= 140;
      vfx.spawnParticles(e.x, 0.9, e.z, 8, PALETTE.heroCyan, 5, 14, 1.1, 0.4, rng);
      if (e.hp <= 0) destroyEnemy(i);
    }
    if (state.boss) {
      damageBoss(220);
    }
    return true;
  }

  function destroyEnemy(idx) {
    const e = state.enemies[idx];
    worldGroup.remove(e.visual.root);
    state.enemies.splice(idx, 1);
    const colorMap = {
      dart: PALETTE.enemyCoral,
      bastion: PALETTE.enemyAmber,
      lancer: PALETTE.enemyLime,
      weaver: PALETTE.enemyViolet,
    };
    vfx.spawnParticles(e.x, 0.95, e.z, 22, colorMap[e.type] ?? PALETTE.enemyCoral, 5, 16, 1.35, 0.55, rng);
    vfx.spawnParticles(e.x, 0.95, e.z, 10, PALETTE.shardGold, 3, 10, 1.0, 0.45, rng);
    spawnShards(e.x, e.z, e.type === 'dart' ? 3 : 6);
    scoring.registerKill(e.scoreValue, e.x, e.z);
    addTrauma(0.24);
    audio.playEnemyDestroy(e.type !== 'dart');
  }

  function damageBoss(amount) {
    const boss = state.boss;
    if (!boss) return;
    boss.hp -= amount;
    boss.hitFlash = 1.0;
    if (boss.hp <= 0) {
      vfx.spawnParticles(boss.x, 1.8, boss.z, 65, PALETTE.bossGold, 6, 22, 1.8, 0.9, rng);
      vfx.spawnParticles(boss.x, 1.8, boss.z, 40, PALETTE.enemyCoral, 4, 18, 1.5, 0.75, rng);
      spawnShards(boss.x, boss.z, 28);
      scoring.registerKill(12000, boss.x, boss.z, 'DREADNOUGHT DESTROYED');
      triggerHitstop(110);
      addTrauma(0.95);
      audio.playCoronaBurst();
      state.boss = null;
      bossVisual.root.visible = false;
    }
  }

  function damagePlayer(reason) {
    if (player.invulnTimer > 0 || player.dashTimer > 0 || state.mode !== 'playing') return;
    playerMesh.triggerHitFlash();
    triggerHitstop(85);
    addTrauma(0.75);
    audio.playPlayerHit();
    vfx.spawnParticles(player.x, 0.9, player.z, 28, PALETTE.enemyCoral, 5, 18, 1.4, 0.6, rng);

    scoring.state.lives -= 1;
    scoring.state.multiplier = Math.max(1, Math.floor(scoring.state.multiplier / 2));
    player.invulnTimer = PLAYER_CONFIG.invulnDuration;

    // Clear close-range bullets on hit so deaths are always fair & readable
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      const dx = b.x - player.x;
      const dz = b.z - player.z;
      if (dx * dx + dz * dz < 49) state.enemyBullets.splice(i, 1);
    }

    if (scoring.state.lives <= 0) {
      state.deathReason = `${reason} — WAVE ${String(state.wave).padStart(2, '0')}`;
      state.mode = 'gameover';
      scoring.recordFinalScore();
    } else {
      scoring.addCallout('HULL BREACH!', player.x, player.z - 1.5, '#ff3358');
    }
  }

  function computeFallbackAimAngle() {
    let bestDistSq = Infinity;
    let tx = player.x;
    let tz = player.z - 10;
    for (const e of state.enemies) {
      const d = (e.x - player.x) ** 2 + (e.z - player.z) ** 2;
      if (d < bestDistSq) {
        bestDistSq = d;
        tx = e.x;
        tz = e.z;
      }
    }
    if (state.boss && ((state.boss.x - player.x) ** 2 + (state.boss.z - player.z) ** 2) < bestDistSq) {
      tx = state.boss.x;
      tz = state.boss.z;
    }
    return Math.atan2(player.x - tx, player.z - tz);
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
        const pts = waveDirector.spawnPositions(g.formation, g.count);
        for (const p of pts) spawnEnemy(g.type, p.x, p.z);
      }
    }

    // 2. Player movement, dash, aim, fire
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.grazeFlash = Math.max(0, player.grazeFlash - dt);

    if (sampled.dash && player.dashCooldown <= 0 && player.dashTimer <= 0) {
      const dx = sampled.moveX !== 0 || sampled.moveZ !== 0 ? sampled.moveX : -Math.sin(player.angle);
      const dz = sampled.moveX !== 0 || sampled.moveZ !== 0 ? sampled.moveZ : -Math.cos(player.angle);
      const len = Math.hypot(dx, dz) || 1;
      player.dashDirX = dx / len;
      player.dashDirZ = dz / len;
      player.dashTimer = PLAYER_CONFIG.dashDuration;
      player.dashCooldown = PLAYER_CONFIG.dashCooldown;
      state.fovPunch = Math.max(state.fovPunch, 3.2);
      audio.playDash();
      vfx.spawnParticles(player.x, 0.8, player.z, 12, PALETTE.heroCyan, 4, 11, 1.1, 0.35, rng);
    }

    if (player.dashTimer > 0) {
      player.dashTimer = Math.max(0, player.dashTimer - dt);
      player.vx = player.dashDirX * PLAYER_CONFIG.dashSpeed;
      player.vz = player.dashDirZ * PLAYER_CONFIG.dashSpeed;
    } else {
      player.vx += sampled.moveX * PLAYER_CONFIG.accel * dt;
      player.vz += sampled.moveZ * PLAYER_CONFIG.accel * dt;
      const damping = Math.exp(-PLAYER_CONFIG.drag * dt);
      player.vx *= damping;
      player.vz *= damping;
      const spd = Math.hypot(player.vx, player.vz);
      if (spd > PLAYER_CONFIG.moveSpeed) {
        player.vx = (player.vx / spd) * PLAYER_CONFIG.moveSpeed;
        player.vz = (player.vz / spd) * PLAYER_CONFIG.moveSpeed;
      }
    }

    player.x += player.vx * dt;
    player.z += player.vz * dt;
    const distFromCenter = Math.hypot(player.x, player.z);
    if (distFromCenter > ARENA_CONFIG.playRadius - 1.2) {
      const clampScale = (ARENA_CONFIG.playRadius - 1.2) / distFromCenter;
      player.x *= clampScale;
      player.z *= clampScale;
    }

    // Aiming: pointer raycast if mouse moved, else lock nearest threat
    if (sampled.hasPointerMoved) {
      state.aimPos.copy(sampled.aimPoint);
      player.angle = Math.atan2(player.x - state.aimPos.x, player.z - state.aimPos.z);
    } else {
      player.angle = computeFallbackAimAngle();
      state.aimPos.set(
        player.x - Math.sin(player.angle) * 10,
        0.85,
        player.z - Math.cos(player.angle) * 10,
      );
    }

    const forwardX = -Math.sin(player.angle);
    const forwardZ = -Math.cos(player.angle);
    const rightX = Math.cos(player.angle);
    const rightZ = -Math.sin(player.angle);
    player.bankTilt = (player.vx * rightX + player.vz * rightZ) / PLAYER_CONFIG.moveSpeed;
    player.pitchTilt = (player.vx * forwardX + player.vz * forwardZ) / PLAYER_CONFIG.moveSpeed;

    // Firing dual plasma bolts
    player.fireTimer = Math.max(0, player.fireTimer - dt);
    if (sampled.firing && player.fireTimer <= 0) {
      player.fireTimer = PLAYER_CONFIG.fireInterval;
      playerMesh.triggerRecoil();
      audio.playLaser();
      for (const offset of [-0.42, 0.42]) {
        if (state.playerBolts.length >= 118) break;
        state.playerBolts.push({
          x: player.x + rightX * offset + forwardX * 1.1,
          z: player.z + rightZ * offset + forwardZ * 1.1,
          vx: forwardX * PLAYER_CONFIG.boltSpeed,
          vz: forwardZ * PLAYER_CONFIG.boltSpeed,
          angle: player.angle,
          life: 1.1,
        });
      }
    }

    if (sampled.corona) {
      triggerCoronaBurst();
    }

    // 3. Update player bolts vs enemies & boss
    for (let i = state.playerBolts.length - 1; i >= 0; i -= 1) {
      const b = state.playerBolts[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      let hit = false;

      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        const dx = b.x - e.x;
        const dz = b.z - e.z;
        if (dx * dx + dz * dz <= (e.radius + 0.45) ** 2) {
          e.hp -= PLAYER_CONFIG.boltDamage;
          vfx.spawnParticles(b.x, 0.9, b.z, 4, PALETTE.heroCyan, 3, 9, 0.7, 0.22, rng);
          if (e.hp <= 0) destroyEnemy(j);
          hit = true;
          break;
        }
      }

      if (!hit && state.boss) {
        const boss = state.boss;
        for (let tIdx = 0; tIdx < boss.turrets.length; tIdx += 1) {
          const td = boss.turrets[tIdx];
          if (!td.alive) continue;
          const off = bossVisual.turrets[tIdx].localOffset;
          const tx = boss.x + off.x;
          const tz = boss.z + off.z;
          if ((b.x - tx) ** 2 + (b.z - tz) ** 2 <= 1.35 ** 2) {
            td.hp -= PLAYER_CONFIG.boltDamage;
            vfx.spawnParticles(b.x, 1.4, b.z, 5, PALETTE.shardGold, 4, 10, 0.85, 0.25, rng);
            if (td.hp <= 0) {
              td.alive = false;
              vfx.spawnParticles(tx, 1.6, tz, 24, PALETTE.enemyCoral, 5, 16, 1.4, 0.55, rng);
              spawnShards(tx, tz, 7);
              scoring.registerKill(2800, tx, tz, 'TURRET SEVERED');
              addTrauma(0.38);
              audio.playEnemyDestroy(true);
            }
            hit = true;
            break;
          }
        }
        if (!hit && (b.x - boss.x) ** 2 + (b.z - boss.z) ** 2 <= boss.radius ** 2) {
          const aliveTurrets = boss.turrets.filter((t) => t.alive).length;
          const mult = aliveTurrets === 0 ? 1.0 : 0.45;
          damageBoss(PLAYER_CONFIG.boltDamage * mult);
          vfx.spawnParticles(b.x, 1.6, b.z, 4, PALETTE.bossGold, 3, 9, 0.8, 0.22, rng);
          hit = true;
        }
      }

      if (hit || b.life <= 0 || Math.hypot(b.x, b.z) > ARENA_CONFIG.radius + 2) {
        state.playerBolts.splice(i, 1);
      }
    }

    // 4. Update enemies & AI firing
    state.beams.length = 0;
    for (let i = 0; i < state.enemies.length; i += 1) {
      const e = state.enemies[i];
      const toPlayerX = player.x - e.x;
      const toPlayerZ = player.z - e.z;
      const dist = Math.hypot(toPlayerX, toPlayerZ) || 1;
      const dirX = toPlayerX / dist;
      const dirZ = toPlayerZ / dist;

      if (e.type === 'dart') {
        const perpX = -dirZ;
        const perpZ = dirX;
        const swirl = Math.sin(state.elapsed * 2.2 + e.phase) * 0.55;
        e.vx = (dirX * 0.72 + perpX * swirl) * e.speed;
        e.vz = (dirZ * 0.72 + perpZ * swirl) * e.speed;
      } else if (e.type === 'bastion') {
        const desiredDist = 11.5;
        const radial = dist > desiredDist ? 1 : -0.45;
        e.vx = dirX * radial * e.speed;
        e.vz = dirZ * radial * e.speed;
      } else if (e.type === 'lancer') {
        const desiredDist = 17.5;
        const radial = dist > desiredDist ? 0.8 : -0.6;
        e.vx = dirX * radial * e.speed;
        e.vz = dirZ * radial * e.speed;
      } else {
        // Weaver orbits at mid range
        e.vx = (-dirZ * 0.85 + dirX * (dist > 13 ? 0.45 : -0.35)) * e.speed;
        e.vz = (dirX * 0.85 + dirZ * (dist > 13 ? 0.45 : -0.35)) * e.speed;
      }

      e.x += e.vx * dt;
      e.z += e.vz * dt;
      const rLen = Math.hypot(e.x, e.z);
      if (rLen > ARENA_CONFIG.playRadius - 1.5) {
        e.x *= (ARENA_CONFIG.playRadius - 1.5) / rLen;
        e.z *= (ARENA_CONFIG.playRadius - 1.5) / rLen;
      }
      e.angle = Math.atan2(-toPlayerX, -toPlayerZ);
      e.visual.root.position.set(e.x, 0, e.z);
      e.visual.root.rotation.y = e.angle;
      e.visual.animate(state.elapsed, e);

      // Enemy contact collision
      if (dist < e.radius + PLAYER_CONFIG.hitRadius) {
        damagePlayer(`COLLIDED WITH ${e.type.toUpperCase()}`);
      }

      // Enemy patterns
      e.fireTimer -= dt;
      if (e.type === 'lancer') {
        if (e.fireTimer <= 1.0 && e.fireTimer > 0) {
          e.chargeProgress = 1 - e.fireTimer;
          state.beams.push({
            x: e.x,
            z: e.z,
            angle: e.angle,
            length: 34,
            width: 0.72,
            color: PALETTE.enemyLime,
            firing: e.fireTimer < 0.16,
          });
          if (e.fireTimer < 0.16) {
            // Line segment check to player
            const lx = -Math.sin(e.angle);
            const lz = -Math.cos(e.angle);
            const proj = (player.x - e.x) * lx + (player.z - e.z) * lz;
            if (proj > 0 && proj < 34) {
              const perp = Math.abs((player.x - e.x) * lz - (player.z - e.z) * lx);
              if (perp < 0.75 + PLAYER_CONFIG.hitRadius) {
                damagePlayer('STRUCK BY LANCER RAILBEAM');
              }
            }
          }
        } else if (e.fireTimer <= 0) {
          e.fireTimer = e.fireInterval;
          e.chargeProgress = 0;
        }
      } else if (e.fireTimer <= 0) {
        e.fireTimer = e.fireInterval;
        const aim = Math.atan2(toPlayerX, toPlayerZ);
        if (e.type === 'dart') {
          spawnEnemyBullet(e.x, e.z, Math.sin(aim) * 14, Math.cos(aim) * 14, 0.42, PALETTE.enemyCoral, 'DART PLASMA');
        } else if (e.type === 'bastion') {
          for (let k = -2; k <= 2; k += 1) {
            const a = aim + k * 0.24;
            spawnEnemyBullet(e.x, e.z, Math.sin(a) * 10.5, Math.cos(a) * 10.5, 0.48, PALETTE.enemyAmber, 'BASTION SALVO');
          }
        } else if (e.type === 'weaver') {
          for (let k = 0; k < 6; k += 1) {
            const a = state.elapsed * 1.8 + (k / 6) * Math.PI * 2;
            spawnEnemyBullet(e.x, e.z, Math.sin(a) * 9.5, Math.cos(a) * 9.5, 0.44, PALETTE.enemyViolet, 'WEAVER VORTEX');
          }
        }
      }
    }

    // 5. Update Boss if active
    if (state.boss) {
      const boss = state.boss;
      boss.hitFlash = Math.max(0, boss.hitFlash - dt * 5);
      boss.x = Math.sin(state.elapsed * 0.45) * 9.5;
      boss.z = -8.2 + Math.cos(state.elapsed * 0.35) * 2.8;
      bossVisual.root.position.set(boss.x, 0, boss.z);

      const aliveTurrets = boss.turrets.filter((t) => t.alive);
      boss.exposed = aliveTurrets.length === 0;

      for (const td of boss.turrets) {
        if (!td.alive) continue;
        const off = bossVisual.turrets[td.index].localOffset;
        const tx = boss.x + off.x;
        const tz = boss.z + off.z;
        const aim = Math.atan2(player.x - tx, player.z - tz);
        td.aimAngle = Math.atan2(tx - player.x, tz - player.z);
        td.fireTimer -= dt;
        if (td.fireTimer <= 0) {
          td.fireTimer = boss.exposed ? 1.0 : 1.45;
          for (const spread of [-0.18, 0, 0.18]) {
            const a = aim + spread;
            spawnEnemyBullet(tx, tz, Math.sin(a) * 11.5, Math.cos(a) * 11.5, 0.46, PALETTE.enemyCoral, 'DREADNOUGHT TURRET');
          }
        }
      }

      // Boss radial spiral + twin thermal lances
      boss.spiralTimer -= dt;
      if (boss.spiralTimer <= 0) {
        boss.spiralTimer = boss.exposed ? 0.55 : 0.9;
        const arms = boss.exposed ? 10 : 6;
        for (let k = 0; k < arms; k += 1) {
          const a = state.elapsed * 1.4 + (k / arms) * Math.PI * 2;
          spawnEnemyBullet(boss.x, boss.z, Math.sin(a) * 9.2, Math.cos(a) * 9.2, 0.48, PALETTE.bossGold, 'SOLAR DREADNOUGHT');
        }
      }

      boss.lanceTimer -= dt;
      if (boss.lanceTimer <= 1.4 && boss.lanceTimer > 0) {
        const isFiring = boss.lanceTimer < 0.35;
        if (boss.lanceState === 'idle') {
          boss.lanceAngle = Math.atan2(boss.x - player.x, boss.z - player.z);
          boss.lanceState = 'telegraph';
        }
        for (const offsetAngle of [-0.26, 0.26]) {
          const ang = boss.lanceAngle + offsetAngle;
          state.beams.push({
            x: boss.x,
            z: boss.z,
            angle: ang,
            length: 42,
            width: 1.35,
            color: PALETTE.bossCrimson,
            firing: isFiring,
          });
          if (isFiring) {
            const lx = -Math.sin(ang);
            const lz = -Math.cos(ang);
            const proj = (player.x - boss.x) * lx + (player.z - boss.z) * lz;
            if (proj > 0 && proj < 42) {
              const perp = Math.abs((player.x - boss.x) * lz - (player.z - boss.z) * lx);
              if (perp < 1.15 + PLAYER_CONFIG.hitRadius) {
                damagePlayer('DESTROYED BY HYPERION THERMAL LANCE');
              }
            }
          }
        }
      } else if (boss.lanceTimer <= 0) {
        boss.lanceTimer = boss.exposed ? 3.2 : 4.6;
        boss.lanceState = 'idle';
      }

      bossVisual.update(dt, state.elapsed, boss);
    }

    // 6. Enemy bullets: move, GRAZE detection, and hit check
    const grazeDistSq = PLAYER_CONFIG.grazeRadius ** 2;
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      if (!b) continue;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;

      const dx = b.x - player.x;
      const dz = b.z - player.z;
      const d2 = dx * dx + dz * dz;

      if (!b.grazed && d2 <= grazeDistSq) {
        b.grazed = true;
        player.grazeFlash = 0.16;
        scoring.registerGraze(player.x, player.z);
        audio.playGraze(scoring.state.multiplier);
        vfx.spawnParticles((b.x + player.x) * 0.5, 0.85, (b.z + player.z) * 0.5, 4, PALETTE.heroCyan, 4, 10, 0.85, 0.24, rng);
      }

      if (d2 <= (b.radius + PLAYER_CONFIG.hitRadius) ** 2) {
        state.enemyBullets.splice(i, 1);
        damagePlayer(`HIT BY ${b.sourceLabel}`);
        if (state.mode !== 'playing') break;
        i = Math.min(i, state.enemyBullets.length);
        continue;
      }

      if (b.life <= 0 || Math.hypot(b.x, b.z) > ARENA_CONFIG.radius + 2.5) {
        state.enemyBullets.splice(i, 1);
      }
    }

    // 7. Golden Score Shards magnetic collection
    for (let i = state.shards.length - 1; i >= 0; i -= 1) {
      const s = state.shards[i];
      s.life -= dt;
      const dx = player.x - s.x;
      const dz = player.z - s.z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist < 10.5 || scoring.state.coronaCharge >= 100) {
        const pull = 28 / Math.max(2.0, dist);
        s.vx += (dx / dist) * pull * dt * 10;
        s.vz += (dz / dist) * pull * dt * 10;
      }
      s.vx *= 0.94;
      s.vz *= 0.94;
      s.x += s.vx * dt;
      s.z += s.vz * dt;

      if (dist < 1.75) {
        scoring.registerShard(s.x, s.z);
        state.shards.splice(i, 1);
        continue;
      }
      if (s.life <= 0) state.shards.splice(i, 1);
    }

    // 8. Wave completion check
    if (state.spawnedGroups.size >= plan.groups.length && state.enemies.length === 0 && !state.boss) {
      scoring.awardPoints(SCORING_CONFIG.waveClearBonus + state.wave * 400);
      scoring.addCallout(`WAVE ${String(state.wave).padStart(2, '0')} CLEARED!`, 0, -2, '#7eff3b');
      audio.playWaveClear();
      startWave(state.wave + 1);
    }
  }

  function stepAttractMode(dt) {
    // Graceful orbital flight in title screen
    player.x = Math.sin(state.elapsed * 0.7) * 7.5;
    player.z = 5.5 + Math.cos(state.elapsed * 0.7) * 3.5;
    player.angle = Math.atan2(-Math.cos(state.elapsed * 0.7) * 7.5, Math.sin(state.elapsed * 0.7) * 3.5);
    player.bankTilt = Math.cos(state.elapsed * 0.7) * 0.5;
    for (let i = 0; i < state.enemies.length; i += 1) {
      const e = state.enemies[i];
      const a = state.elapsed * 0.4 + i * 1.5;
      e.x = Math.cos(a) * (10 + i * 1.5);
      e.z = -5 + Math.sin(a) * 5;
      e.visual.root.position.set(e.x, 0, e.z);
      e.visual.root.rotation.y = -a;
      e.visual.animate(state.elapsed, e);
    }
  }

  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05);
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
      if (sampled.confirm) {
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

    // Visual sync (always runs on real dt so animations & camera stay responsive)
    arena.update(dt, state.elapsed, scoring.state.coronaCharge, Boolean(state.boss));
    playerMesh.root.position.set(player.x, 0, player.z);
    playerMesh.root.rotation.y = player.angle;
    playerMesh.update(dt, state.elapsed, {
      bankTilt: player.bankTilt,
      pitchTilt: player.pitchTilt,
      dashing: player.dashTimer > 0,
      invulnTimer: player.invulnTimer,
      coronaCharge: scoring.state.coronaCharge,
      grazeFlash: player.grazeFlash,
    });

    vfx.update(dt, state.elapsed, {
      playerBolts: state.playerBolts,
      enemyBullets: state.enemyBullets,
      shards: state.shards,
      beams: state.beams,
      dashing: player.dashTimer > 0,
      trailPoint: { x: player.x, z: player.z, angle: player.angle },
      aimPos: state.aimPos,
      showReticle: state.mode === 'playing',
    });

    // Camera follow + trauma shake + FOV punch
    state.trauma = Math.max(0, state.trauma - 1.6 * dt);
    state.fovPunch = Math.max(0, state.fovPunch - 18 * dt);
    const shake = state.trauma * state.trauma;
    const targetCamX = player.x * ARENA_CONFIG.cameraLeadFactor;
    const targetCamZ = ARENA_CONFIG.cameraBackZ + player.z * ARENA_CONFIG.cameraLeadFactor;
    const shakeX = Math.sin(state.elapsed * 43) * 0.75 * shake;
    const shakeY = Math.cos(state.elapsed * 37) * 0.55 * shake;

    camTarget.set(targetCamX + shakeX, ARENA_CONFIG.cameraHeight + shakeY, targetCamZ);
    camera.position.lerp(camTarget, Math.min(1, dt * 8));
    camera.lookAt(player.x * 0.35, 0.4, player.z * 0.25 - 2.0);
    const desiredFov = ARENA_CONFIG.cameraFov + state.fovPunch;
    if (Math.abs(camera.fov - desiredFov) > 0.05) {
      camera.fov = desiredFov;
      camera.updateProjectionMatrix();
    }

    input.endFrame();
  }

  // Start in title mode on load
  resetRun(false);

  return {
    state,
    player,
    playerMesh,
    bossVisual,
    worldGroup,
    spawnEnemy,
    spawnBoss,
    spawnEnemyBullet,
    spawnShards,
    resetRun,
    update,
    dispose() {
      enemyFactory.dispose();
    },
  };
}
