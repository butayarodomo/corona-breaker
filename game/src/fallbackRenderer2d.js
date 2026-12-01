// Canvas 2D 3D-projected fallback renderer for behind-the-jet flight combat when WebGL is disabled.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

function hexCss(hex, alpha = 1) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

export function createFallbackRenderer2d(canvas, camera) {
  const ctx = canvas.getContext('2d');
  const proj = new THREE.Vector3();
  const turretVec = new THREE.Vector3();
  let width = Math.max(1, window.innerWidth);
  let height = Math.max(1, window.innerHeight);
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let lastElapsed = 0;
  let scrollDist = 0;

  function resize(w, h) {
    width = Math.max(1, w);
    height = Math.max(1, h);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
  }
  resize(width, height);

  function projectToScreen(x, y, z, out) {
    proj.set(x, y, z).project(camera);
    out.x = (proj.x * 0.5 + 0.5) * width;
    out.y = (-proj.y * 0.5 + 0.5) * height;
    out.z = proj.z;
    out.scale = Math.max(0.2, 42 / Math.max(6, Math.abs(z - camera.position.z)));
    return out;
  }

  const ptA = { x: 0, y: 0, z: 0, scale: 1 };
  const ptB = { x: 0, y: 0, z: 0, scale: 1 };

  function drawSkyAndOcean(sim, elapsed) {
    const horizonY = height * 0.48 - (sim.player.y - 6.5) * 6;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#0c234f');
    skyGrad.addColorStop(0.6, '#2363a8');
    skyGrad.addColorStop(1, '#f4974e');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonY);

    // Sun disc
    const sunGrad = ctx.createRadialGradient(width * 0.5, horizonY - 12, 6, width * 0.5, horizonY - 12, 160);
    sunGrad.addColorStop(0, 'rgba(255, 245, 210, 0.95)');
    sunGrad.addColorStop(0.3, 'rgba(255, 190, 95, 0.45)');
    sunGrad.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, horizonY + 80);

    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    seaGrad.addColorStop(0, '#c76e3e');
    seaGrad.addColorStop(0.25, '#114a84');
    seaGrad.addColorStop(1, '#072247');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // Organic shimmering ocean waves & horizon sunset glow
    if (elapsed < lastElapsed) scrollDist = 0;
    scrollDist += Math.max(0, elapsed - lastElapsed) * sim.state.forwardSpeed;
    lastElapsed = elapsed;
    const scrollOffset = scrollDist % 28;
    for (let z = -200 + scrollOffset; z < 12; z += 28) {
      projectToScreen(-68, -8, z, ptA);
      projectToScreen(68, -8, z, ptB);
      const midX = (ptA.x + ptB.x) * 0.5;
      const amp = 4 + Math.max(0, 1 - Math.abs(z) / 180) * 6;
      ctx.strokeStyle = 'rgba(130, 210, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ptA.x, ptA.y);
      ctx.quadraticCurveTo(midX, ptA.y - amp * Math.sin(elapsed * 2 + z), ptB.x, ptB.y);
      ctx.stroke();
    }
  }

  function render(sim, scoreState, elapsed) {
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    drawSkyAndOcean(sim, elapsed);

    // Beams
    for (const b of sim.state.beams) {
      projectToScreen(b.x, b.y, b.z, ptA);
      projectToScreen(b.tx, b.ty, b.tz, ptB);
      if (ptA.z > 1 && ptB.z > 1) continue;
      ctx.strokeStyle = hexCss(b.color, b.firing ? 0.9 : 0.45);
      ctx.lineWidth = b.firing ? 10 : 4;
      ctx.beginPath();
      ctx.moveTo(ptA.x, ptA.y);
      ctx.lineTo(ptB.x, ptB.y);
      ctx.stroke();
    }

    // Sculpted Boss Sky-Carrier + Winglet Silhouette & Turret Pods
    if (sim.state.boss) {
      const boss = sim.state.boss;
      projectToScreen(boss.x, boss.y, boss.z, ptA);
      if (ptA.z <= 1) {
        const s = ptA.scale;
        ctx.save();
        ctx.translate(ptA.x, ptA.y);
        ctx.rotate(Math.sin(elapsed * 0.45) * -0.14);
        ctx.fillStyle = '#252e40';
        ctx.strokeStyle = hexCss(PALETTE.bossGold);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -24 * s);
        ctx.quadraticCurveTo(54 * s, -8 * s, 118 * s, 10 * s);
        ctx.lineTo(126 * s, -12 * s);
        ctx.lineTo(106 * s, 22 * s);
        ctx.quadraticCurveTo(52 * s, 12 * s, 0, 26 * s);
        ctx.quadraticCurveTo(-52 * s, 12 * s, -106 * s, 22 * s);
        ctx.lineTo(-126 * s, -12 * s);
        ctx.lineTo(-118 * s, 10 * s);
        ctx.quadraticCurveTo(-54 * s, -8 * s, 0, -24 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#8ae8ff';
        ctx.beginPath();
        ctx.ellipse(0, -10 * s, 10 * s, 16 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hexCss(PALETTE.shardGold);
        ctx.beginPath();
        ctx.arc(0, 0, 14 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (const td of boss.turrets) {
          if (!td.alive) continue;
          sim.getTurretWorldPos(td.index, turretVec);
          projectToScreen(turretVec.x, turretVec.y, turretVec.z, ptB);
          if (ptB.z > 1) continue;
          ctx.fillStyle = hexCss(PALETTE.bossGold);
          ctx.beginPath();
          ctx.arc(ptB.x, ptB.y, Math.max(4, 11 * ptB.scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = hexCss(PALETTE.enemyCoral);
          ctx.beginPath();
          ctx.arc(ptB.x, ptB.y, Math.max(2.5, 6 * ptB.scale), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Sculpted enemy aircraft per class + banking
    for (const e of sim.state.enemies) {
      projectToScreen(e.x, e.y, e.z, ptA);
      if (ptA.z > 1) continue;
      const s = Math.max(0.25, ptA.scale * 1.45);
      const col = e.type === 'gunship' ? PALETTE.enemyAmber : e.type === 'sniper' ? PALETTE.enemyLime : e.type === 'bomber' ? PALETTE.enemyViolet : PALETTE.enemyCoral;
      ctx.save();
      ctx.translate(ptA.x, ptA.y);
      ctx.rotate(Math.max(-0.55, Math.min(0.55, -(e.vx ?? 0) * 0.04)));
      ctx.fillStyle = hexCss(col);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (e.type === 'sniper') {
        ctx.moveTo(0, -18 * s);
        ctx.lineTo(10 * s, -4 * s);
        ctx.lineTo(28 * s, -12 * s);
        ctx.lineTo(12 * s, 8 * s);
        ctx.lineTo(-12 * s, 8 * s);
        ctx.lineTo(-28 * s, -12 * s);
        ctx.lineTo(-10 * s, -4 * s);
      } else if (e.type === 'gunship') {
        ctx.moveTo(0, -14 * s);
        ctx.lineTo(28 * s, -2 * s);
        ctx.lineTo(24 * s, 12 * s);
        ctx.lineTo(12 * s, 6 * s);
        ctx.lineTo(-12 * s, 6 * s);
        ctx.lineTo(-24 * s, 12 * s);
        ctx.lineTo(-28 * s, -2 * s);
      } else if (e.type === 'bomber') {
        ctx.moveTo(0, -16 * s);
        ctx.lineTo(36 * s, 4 * s);
        ctx.lineTo(22 * s, 13 * s);
        ctx.lineTo(0, 8 * s);
        ctx.lineTo(-22 * s, 13 * s);
        ctx.lineTo(-36 * s, 4 * s);
      } else {
        ctx.moveTo(0, -17 * s);
        ctx.lineTo(24 * s, 6 * s);
        ctx.lineTo(18 * s, 11 * s);
        ctx.lineTo(0, 4 * s);
        ctx.lineTo(-18 * s, 11 * s);
        ctx.lineTo(-24 * s, 6 * s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9befff';
      ctx.beginPath();
      ctx.ellipse(0, -4 * s, 3.2 * s, 6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Weapon Upgrade Pods
    for (const pk of sim.state.pickups) {
      projectToScreen(pk.x, pk.y, pk.z, ptA);
      if (ptA.z > 1) continue;
      const r = Math.max(7, 13 * ptA.scale);
      ctx.save();
      ctx.translate(ptA.x, ptA.y);
      ctx.rotate(elapsed * 2.4 + pk.phase);
      ctx.strokeStyle = hexCss(PALETTE.lockEmerald);
      ctx.fillStyle = hexCss(PALETTE.pickupGold);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Player & Enemy Missiles (no per-frame spread allocation)
    for (const m of sim.state.playerMissiles) {
      projectToScreen(m.x, m.y, m.z, ptA);
      if (ptA.z > 1) continue;
      ctx.fillStyle = hexCss(PALETTE.shardGold);
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const m of sim.state.enemyMissiles) {
      projectToScreen(m.x, m.y, m.z, ptA);
      if (ptA.z > 1) continue;
      ctx.fillStyle = hexCss(PALETTE.enemyCoral);
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Vulcan bolts (tinted & scaled per weapon tier)
    for (const b of sim.state.playerBolts) {
      projectToScreen(b.x, b.y, b.z, ptA);
      if (ptA.z > 1) continue;
      projectToScreen(b.x - b.vx * 0.02, b.y - b.vy * 0.02, b.z - b.vz * 0.02, ptB);
      ctx.lineWidth = 3 * (b.scale ?? 1);
      ctx.strokeStyle = hexCss(b.color ?? PALETTE.heroCyan);
      ctx.beginPath();
      ctx.moveTo(ptA.x, ptA.y);
      ctx.lineTo(ptB.x, ptB.y);
      ctx.stroke();
    }

    // Enemy Flak Bullets
    for (const b of sim.state.enemyBullets) {
      projectToScreen(b.x, b.y, b.z, ptA);
      if (ptA.z > 1) continue;
      ctx.fillStyle = '#090710';
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hexCss(b.color);
      ctx.beginPath();
      ctx.arc(ptA.x, ptA.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Valkyrie-7 Chase Silhouette (from behind!)
    const p = sim.player;
    projectToScreen(p.x, p.y, p.z, ptA);
    ctx.save();
    ctx.translate(ptA.x, ptA.y);
    ctx.rotate(p.rollAngle + p.bankTilt);
    // Swept wings + twin tail fins
    ctx.fillStyle = hexCss(PALETTE.heroCeramic);
    ctx.strokeStyle = hexCss(PALETTE.heroCobalt);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(74, 14);
    ctx.lineTo(64, 24);
    ctx.lineTo(18, 12);
    ctx.lineTo(10, 24);
    ctx.lineTo(-10, 24);
    ctx.lineTo(-18, 12);
    ctx.lineTo(-64, 24);
    ctx.lineTo(-74, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin canted vertical tails
    ctx.fillStyle = hexCss(PALETTE.heroCobalt);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 14, 6);
      ctx.lineTo(s * 28, -22);
      ctx.lineTo(s * 18, 16);
      ctx.closePath();
      ctx.fill();
    }
    // Twin afterburner exhausts
    const flameR = p.boosting ? 14 : 9 + Math.sin(elapsed * 30) * 1.5;
    for (const s of [-1, 1]) {
      ctx.fillStyle = hexCss(PALETTE.heroCyan);
      ctx.beginPath();
      ctx.arc(s * 12, 14, flameR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s * 12, 14, flameR * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  return { resize, render };
}
