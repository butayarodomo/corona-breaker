// Canvas 2D 3D-projected fallback renderer when WebGL is disabled in the browser.

import * as THREE from 'three';
import { ARENA_CONFIG, PALETTE } from './gameConfig.js';

function hexCss(hex, alpha = 1) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

export function createFallbackRenderer2d(canvas, camera) {
  const ctx = canvas.getContext('2d');
  const proj = new THREE.Vector3();
  const arenaVerts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    arenaVerts.push({ x: Math.cos(a) * ARENA_CONFIG.radius, z: Math.sin(a) * ARENA_CONFIG.radius });
  }

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize(w, h) {
    width = w;
    height = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
  }
  resize(width, height);

  function projectToScreen(x, y, z, out) {
    proj.set(x, y, z).project(camera);
    out.x = (proj.x * 0.5 + 0.5) * width;
    out.y = (-proj.y * 0.5 + 0.5) * height;
    out.z = proj.z;
    out.scale = Math.max(4, (1 - proj.z) * 420);
    return out;
  }

  const ptA = { x: 0, y: 0, z: 0, scale: 1 };
  const ptB = { x: 0, y: 0, z: 0, scale: 1 };
  const ptC = { x: 0, y: 0, z: 0, scale: 1 };

  function drawArena(elapsed) {
    const grad = ctx.createRadialGradient(width * 0.5, height * 0.42, 40, width * 0.5, height * 0.5, width * 0.72);
    grad.addColorStop(0, '#18243b');
    grad.addColorStop(0.65, '#0c1324');
    grad.addColorStop(1, '#060a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Octagonal deck polygon
    ctx.beginPath();
    for (let i = 0; i < arenaVerts.length; i += 1) {
      projectToScreen(arenaVerts[i].x, 0, arenaVerts[i].z, ptA);
      if (i === 0) ctx.moveTo(ptA.x, ptA.y);
      else ctx.lineTo(ptA.x, ptA.y);
    }
    ctx.closePath();
    const deckGrad = ctx.createLinearGradient(0, height * 0.1, 0, height * 0.95);
    deckGrad.addColorStop(0, '#1d2b44');
    deckGrad.addColorStop(1, '#121b2d');
    ctx.fillStyle = deckGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = hexCss(PALETTE.gildedBronze, 0.95);
    ctx.stroke();

    // Radial deck ribs & tactical rings
    ctx.strokeStyle = 'rgba(130, 165, 215, 0.16)';
    ctx.lineWidth = 1.5;
    projectToScreen(0, 0, 0, ptB);
    for (let i = 0; i < 8; i += 1) {
      projectToScreen(arenaVerts[i].x * 0.96, 0, arenaVerts[i].z * 0.96, ptA);
      ctx.beginPath();
      ctx.moveTo(ptB.x, ptB.y);
      ctx.lineTo(ptA.x, ptA.y);
      ctx.stroke();
    }

    for (const ringR of [4.3, 11.8]) {
      ctx.beginPath();
      for (let i = 0; i <= 36; i += 1) {
        const a = (i / 36) * Math.PI * 2;
        projectToScreen(Math.cos(a) * ringR, 0.02, Math.sin(a) * ringR, ptA);
        if (i === 0) ctx.moveTo(ptA.x, ptA.y);
        else ctx.lineTo(ptA.x, ptA.y);
      }
      ctx.strokeStyle = ringR > 10 ? hexCss(PALETTE.gildedBronze, 0.45) : 'rgba(90, 130, 185, 0.35)';
      ctx.stroke();
    }

    // 8 corner capacitor pylons
    for (let i = 0; i < 8; i += 1) {
      const v = arenaVerts[i];
      projectToScreen(v.x * 1.02, 0, v.z * 1.02, ptA);
      projectToScreen(v.x * 1.02, 3.2, v.z * 1.02, ptB);
      ctx.strokeStyle = '#2c3d5e';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ptA.x, ptA.y);
      ctx.lineTo(ptB.x, ptB.y);
      ctx.stroke();

      ctx.strokeStyle = hexCss(PALETTE.gildedBronze, 0.9);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(ptB.x, ptB.y + 4, 13, 6, Math.sin(elapsed + i) * 0.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = hexCss(PALETTE.heroCyan, 0.9);
      ctx.beginPath();
      ctx.arc(ptB.x, ptB.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRotatedPoly(cx, cy, angle, scale, points, fill, stroke = null, lineWidth = 2) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) {
      if (i === 0) ctx.moveTo(points[i], points[i + 1]);
      else ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth / scale;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayer(sim, scoreState, elapsed) {
    const p = sim.player;
    projectToScreen(p.x, 0.08, p.z, ptA);
    projectToScreen(p.x + 2.35, 0.08, p.z, ptB);
    const grazePx = Math.max(24, Math.hypot(ptB.x - ptA.x, ptB.y - ptA.y));

    // Graze halo ring
    ctx.strokeStyle = hexCss(p.grazeFlash > 0 ? PALETTE.shardGold : PALETTE.heroCyan, p.grazeFlash > 0 ? 0.8 : 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ptA.x, ptA.y, grazePx, grazePx * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Charge ring
    const ready = scoreState.coronaCharge >= 100;
    ctx.strokeStyle = hexCss(ready ? PALETTE.shardGold : PALETTE.heroCyan, 0.85);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ptA.x, ptA.y - 4, grazePx * 0.58, grazePx * 0.42, 0, -Math.PI / 2, -Math.PI / 2 + (scoreState.coronaCharge / 100) * Math.PI * 2);
    ctx.stroke();

    if (p.invulnTimer > 0 || p.dashTimer > 0) {
      ctx.strokeStyle = hexCss(PALETTE.heroCyan, 0.65);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(ptA.x, ptA.y - 10, grazePx * 0.8, grazePx * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Contact shadow + Valkyrie-7 sculpted silhouette
    projectToScreen(p.x, 0.85, p.z, ptC);
    ctx.fillStyle = 'rgba(3, 6, 13, 0.5)';
    ctx.beginPath();
    ctx.ellipse(ptA.x, ptA.y, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    const s = 1.05;
    const screenRot = -p.angle;
    drawRotatedPoly(ptC.x, ptC.y, screenRot, s, [0, -28, 30, 14, 24, 22, 10, 14, 0, 22, -10, 14, -24, 22, -30, 14], hexCss(PALETTE.heroCeramic), hexCss(PALETTE.heroCobalt), 2.5);
    drawRotatedPoly(ptC.x, ptC.y, screenRot, s, [0, -22, 8, -2, 6, 12, -6, 12, -8, -2], '#1f2c42', hexCss(PALETTE.gildedBronze), 1.8);
    drawRotatedPoly(ptC.x, ptC.y, screenRot, s, [0, -14, 4, -2, 0, 5, -4, -2], '#7be6ff');

    // Thruster glow
    const thrust = p.dashTimer > 0 ? 1.5 : 0.9 + Math.sin(elapsed * 24) * 0.15;
    drawRotatedPoly(ptC.x, ptC.y, screenRot, s * thrust, [-10, 16, -6, 28, -14, 28], hexCss(PALETTE.heroCyan, 0.9));
    drawRotatedPoly(ptC.x, ptC.y, screenRot, s * thrust, [10, 16, 14, 28, 6, 28], hexCss(PALETTE.heroCyan, 0.9));
  }

  function render(sim, scoreState, elapsed) {
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);

    drawArena(elapsed);

    // Floor telegraph lanes & beams
    for (const b of sim.state.beams) {
      const fx = -Math.sin(b.angle) * b.length;
      const fz = -Math.cos(b.angle) * b.length;
      projectToScreen(b.x, 0.15, b.z, ptA);
      projectToScreen(b.x + fx, 0.15, b.z + fz, ptB);
      ctx.strokeStyle = hexCss(b.color, b.firing ? 0.85 : 0.55);
      ctx.lineWidth = b.firing ? 18 : 10;
      ctx.beginPath();
      ctx.moveTo(ptA.x, ptA.y);
      ctx.lineTo(ptB.x, ptB.y);
      ctx.stroke();
      if (b.firing) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(ptA.x, ptA.y);
        ctx.lineTo(ptB.x, ptB.y);
        ctx.stroke();
      }
    }

    // Aim reticle
    if (sim.state.mode === 'playing') {
      projectToScreen(sim.state.aimPos.x, 0.1, sim.state.aimPos.z, ptA);
      ctx.strokeStyle = hexCss(PALETTE.heroCyan, 0.78);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 11, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Golden Score Shards
    for (const sh of sim.state.shards) {
      projectToScreen(sh.x, 0.8, sh.z, ptA);
      drawRotatedPoly(ptA.x, ptA.y, elapsed * 4, 1, [0, -8, 6, 0, 0, 8, -6, 0], hexCss(PALETTE.shardGold), '#ffffff', 1.2);
    }

    // Enemies
    for (const e of sim.state.enemies) {
      projectToScreen(e.x, 0.9, e.z, ptA);
      ctx.fillStyle = 'rgba(3, 6, 13, 0.45)';
      ctx.beginPath();
      ctx.ellipse(ptA.x, ptA.y + 10, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      if (e.type === 'dart') {
        drawRotatedPoly(ptA.x, ptA.y, -e.angle, 1, [0, -20, 17, 12, 0, 4, -17, 12], hexCss(PALETTE.enemyCoral), '#ffd0d9', 1.6);
      } else if (e.type === 'bastion') {
        ctx.fillStyle = '#1c2230';
        ctx.beginPath();
        ctx.arc(ptA.x, ptA.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hexCss(PALETTE.enemyAmber);
        ctx.lineWidth = 5;
        for (let k = 0; k < 3; k += 1) {
          const a = elapsed * 1.5 + e.phase + (k / 3) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(ptA.x, ptA.y, 22, a - 0.42, a + 0.42);
          ctx.stroke();
        }
        ctx.fillStyle = hexCss(PALETTE.enemyAmber);
        ctx.beginPath();
        ctx.arc(ptA.x, ptA.y, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'lancer') {
        drawRotatedPoly(ptA.x, ptA.y, -e.angle, 1, [-9, -24, 9, -24, 11, 16, -11, 16], '#26382b', hexCss(PALETTE.enemyLime), 2);
        drawRotatedPoly(ptA.x, ptA.y, -e.angle, 1, [-4, -22, 4, -22, 4, 8, -4, 8], hexCss(PALETTE.enemyLime));
      } else {
        ctx.strokeStyle = hexCss(PALETTE.gildedBronze);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ptA.x, ptA.y, 19, 0, Math.PI * 2);
        ctx.stroke();
        drawRotatedPoly(ptA.x, ptA.y, elapsed * 2, 1, [0, -22, 6, -6, 22, 0, 6, 6, 0, 22, -6, 6, -22, 0, -6, -6], hexCss(PALETTE.enemyViolet), '#f0c4ff', 1.4);
      }
    }

    // Dreadnought Boss
    if (sim.state.boss) {
      const boss = sim.state.boss;
      projectToScreen(boss.x, 1.5, boss.z, ptA);
      ctx.strokeStyle = hexCss(PALETTE.bossGold, 0.9);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 58, 0, Math.PI * 2);
      ctx.stroke();
      drawRotatedPoly(ptA.x, ptA.y, 0, 1, [-46, -22, -22, -46, 22, -46, 46, -22, 46, 22, 22, 46, -22, 46, -46, 22], '#242b3b', hexCss(PALETTE.bossGold), 3);
      for (const td of boss.turrets) {
        const off = sim.bossVisual.turrets[td.index].localOffset;
        projectToScreen(boss.x + off.x, 1.6, boss.z + off.z, ptB);
        ctx.fillStyle = td.alive ? hexCss(PALETTE.enemyCoral) : '#382a2e';
        ctx.beginPath();
        ctx.arc(ptB.x, ptB.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hexCss(PALETTE.bossGold);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = hexCss(PALETTE.shardGold);
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Craft
    drawPlayer(sim, scoreState, elapsed);

    // Player plasma bolts
    ctx.strokeStyle = hexCss(PALETTE.heroCyan);
    ctx.lineWidth = 4;
    for (const b of sim.state.playerBolts) {
      projectToScreen(b.x, 0.85, b.z, ptA);
      projectToScreen(b.x - b.vx * 0.025, 0.85, b.z - b.vz * 0.025, ptB);
      ctx.beginPath();
      ctx.moveTo(ptA.x, ptA.y);
      ctx.lineTo(ptB.x, ptB.y);
      ctx.stroke();
    }

    // Enemy high-contrast bullets
    for (const b of sim.state.enemyBullets) {
      projectToScreen(b.x, 0.85, b.z, ptA);
      ctx.fillStyle = '#090710';
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hexCss(b.color);
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  return { resize, render };
}
