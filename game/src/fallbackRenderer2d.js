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

    // Military laser sightlines & CIWS tracer streams
    for (const b of sim.state.beams) {
      projectToScreen(b.x, b.y, b.z, ptA);
      projectToScreen(b.tx, b.ty, b.tz, ptB);
      if (ptA.z > 1 && ptB.z > 1) continue;
      ctx.strokeStyle = b.firing ? 'rgba(255,122,34,0.72)' : 'rgba(255,59,47,0.55)';
      ctx.lineWidth = b.firing ? 5 : 1.5;
      ctx.beginPath(); ctx.moveTo(ptA.x, ptA.y); ctx.lineTo(ptB.x, ptB.y); ctx.stroke();
      if (b.firing) {
        ctx.strokeStyle = 'rgba(255,244,210,0.92)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ptA.x, ptA.y); ctx.lineTo(ptB.x, ptB.y); ctx.stroke();
      }
    }

    // Realistic ATLAS-IX Heavy Transport Boss Silhouette & CIWS Turrets
    if (sim.state.boss) {
      const boss = sim.state.boss;
      projectToScreen(boss.x, boss.y, boss.z, ptA);
      if (ptA.z <= 1) {
        const s = ptA.scale;
        ctx.save();
        ctx.translate(ptA.x, ptA.y);
        ctx.rotate(Math.sin(elapsed * 0.45) * -0.11);
        ctx.fillStyle = '#5b6673';
        ctx.strokeStyle = '#b57b32';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -22 * s);
        ctx.lineTo(120 * s, -4 * s);
        ctx.lineTo(116 * s, 14 * s);
        ctx.lineTo(14 * s, 8 * s);
        ctx.lineTo(44 * s, 26 * s);
        ctx.lineTo(-44 * s, 26 * s);
        ctx.lineTo(-14 * s, 8 * s);
        ctx.lineTo(-116 * s, 14 * s);
        ctx.lineTo(-120 * s, -4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // AWACS rotodome
        ctx.fillStyle = '#c8cfd8';
        ctx.beginPath();
        ctx.ellipse(0, -14 * s, 26 * s, 7 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (const td of boss.turrets) {
          if (!td.alive) continue;
          sim.getTurretWorldPos(td.index, turretVec);
          projectToScreen(turretVec.x, turretVec.y, turretVec.z, ptB);
          if (ptB.z > 1) continue;
          ctx.fillStyle = '#b57b32';
          ctx.beginPath();
          ctx.arc(ptB.x, ptB.y, Math.max(4, 10 * ptB.scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff8a30';
          ctx.beginPath();
          ctx.arc(ptB.x, ptB.y, Math.max(2.5, 5.5 * ptB.scale), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Military enemy aircraft liveries per class (F-16, A-10, Rafale, Tu-160)
    for (const e of sim.state.enemies) {
      projectToScreen(e.x, e.y, e.z, ptA);
      if (ptA.z > 1) continue;
      const s = Math.max(0.25, ptA.scale * 1.45);
      const col = e.type === 'gunship' ? 0xa68e66 : e.type === 'sniper' ? 0x586852 : e.type === 'bomber' ? 0x46505c : 0x6d7782;
      const trim = e.type === 'gunship' ? 0x5e543e : e.type === 'sniper' ? 0x3a4a36 : e.type === 'bomber' ? 0x7d3640 : 0x9c3b3b;
      ctx.save();
      ctx.translate(ptA.x, ptA.y);
      ctx.rotate(Math.max(-0.55, Math.min(0.55, -(e.vx ?? 0) * 0.04)));
      ctx.fillStyle = hexCss(col);
      ctx.strokeStyle = hexCss(trim);
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (e.type === 'gunship') {
        ctx.moveTo(0, -14 * s); ctx.lineTo(30 * s, -4 * s); ctx.lineTo(28 * s, 8 * s);
        ctx.lineTo(14 * s, 12 * s); ctx.lineTo(-14 * s, 12 * s); ctx.lineTo(-28 * s, 8 * s); ctx.lineTo(-30 * s, -4 * s);
      } else if (e.type === 'sniper') {
        ctx.moveTo(0, -18 * s); ctx.lineTo(12 * s, -8 * s); ctx.lineTo(26 * s, 8 * s);
        ctx.lineTo(0, 4 * s); ctx.lineTo(-26 * s, 8 * s); ctx.lineTo(-12 * s, -8 * s);
      } else if (e.type === 'bomber') {
        ctx.moveTo(0, -20 * s); ctx.lineTo(36 * s, 4 * s); ctx.lineTo(24 * s, 12 * s);
        ctx.lineTo(0, 7 * s); ctx.lineTo(-24 * s, 12 * s); ctx.lineTo(-36 * s, 4 * s);
      } else {
        ctx.moveTo(0, -17 * s); ctx.lineTo(23 * s, 6 * s); ctx.lineTo(17 * s, 10 * s);
        ctx.lineTo(0, 4 * s); ctx.lineTo(-17 * s, 10 * s); ctx.lineTo(-23 * s, 6 * s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3b4e5e';
      ctx.beginPath();
      ctx.ellipse(0, -5 * s, 3 * s, 5.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Airborne Parachute Ordnance Drop Pods
    for (const pk of sim.state.pickups) {
      projectToScreen(pk.x, pk.y, pk.z, ptA);
      if (ptA.z > 1) continue;
      const r = Math.max(8, 15 * ptA.scale);
      ctx.save();
      ctx.translate(ptA.x, ptA.y);
      ctx.rotate(Math.sin(elapsed * 2.6 + pk.phase) * 0.16);
      ctx.strokeStyle = '#3b4248';
      ctx.lineWidth = 1.4;
      for (const lx of [-r * 0.85, 0, r * 0.85]) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lx, -r * 1.15); ctx.stroke();
      }
      ctx.fillStyle = '#dbe2d6';
      ctx.beginPath(); ctx.arc(0, -r * 1.15, r * 0.95, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4b5c43';
      ctx.fillRect(-r * 0.72, -r * 0.2, r * 1.44, r * 0.44);
      ctx.fillStyle = '#5eff9a';
      ctx.beginPath(); ctx.arc(0, -r * 0.28, Math.max(2, r * 0.14), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Two-Part Missiles (fuselage + exhaust flame)
    for (const m of sim.state.playerMissiles) {
      projectToScreen(m.x, m.y, m.z, ptA);
      if (ptA.z > 1) continue;
      ctx.fillStyle = '#dde3ea';
      ctx.beginPath(); ctx.arc(ptA.x, ptA.y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffa638';
      ctx.beginPath(); ctx.arc(ptA.x, ptA.y + 3, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    for (const m of sim.state.enemyMissiles) {
      projectToScreen(m.x, m.y, m.z, ptA);
      if (ptA.z > 1) continue;
      ctx.fillStyle = '#535c66';
      ctx.beginPath(); ctx.arc(ptA.x, ptA.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8830';
      ctx.beginPath(); ctx.arc(ptA.x, ptA.y - 3, 3.2, 0, Math.PI * 2); ctx.fill();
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

    // Velocity-Aligned Enemy Autocannon Tracers
    for (const b of sim.state.enemyBullets) {
      projectToScreen(b.x, b.y, b.z, ptA);
      if (ptA.z > 1) continue;
      projectToScreen(b.x - b.vx * 0.04, b.y - b.vy * 0.04, b.z - b.vz * 0.04, ptB);
      ctx.strokeStyle = 'rgba(255,107,34,0.68)';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(ptA.x, ptA.y); ctx.lineTo(ptB.x, ptB.y); ctx.stroke();
      ctx.strokeStyle = '#fff3cc';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ptA.x, ptA.y); ctx.lineTo(ptB.x, ptB.y); ctx.stroke();
    }

    // Tactical Ghost Grey twin-tail Chase Silhouette (from behind!)
    const p = sim.player;
    projectToScreen(p.x, p.y, p.z, ptA);
    ctx.save();
    ctx.translate(ptA.x, ptA.y);
    ctx.rotate(p.rollAngle + p.bankTilt);
    ctx.fillStyle = '#6b7785';
    ctx.strokeStyle = '#2d4a6e';
    ctx.lineWidth = 2.5;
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

    ctx.fillStyle = '#2d4a6e';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 14, 6);
      ctx.lineTo(s * 24, -20);
      ctx.lineTo(s * 18, 16);
      ctx.closePath();
      ctx.fill();
    }
    const flameR = p.boosting ? 13 : 8 + Math.sin(elapsed * 30) * 1.5;
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#ff8822';
      ctx.beginPath();
      ctx.arc(s * 12, 14, flameR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(s * 12, 14, flameR * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  return { resize, render };
}
