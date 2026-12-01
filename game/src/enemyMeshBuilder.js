// Sculpted multi-part 3D enemy fighter jets with organic flight banking, pitch, and pulsing plumes.

import * as THREE from 'three';

function makeWingGeo(pts, depth, bevel = 0.05) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    const p = pts[i];
    if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else s.lineTo(p[0], p[1]);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 12 });
  g.rotateX(Math.PI / 2);
  return g;
}

function createSharedGeometries() {
  // Tapered Lathe jet fuselage (nose toward -Z, exhaust toward +Z)
  const fusePts = [
    new THREE.Vector2(0.01, -1.75), new THREE.Vector2(0.18, -1.05),
    new THREE.Vector2(0.36, -0.25), new THREE.Vector2(0.42, 0.55),
    new THREE.Vector2(0.32, 1.35), new THREE.Vector2(0.18, 1.5),
  ];
  const fuseGeo = new THREE.LatheGeometry(fusePts, 20);
  fuseGeo.rotateX(Math.PI / 2);

  const canopyGeo = new THREE.SphereGeometry(0.24, 16, 12);
  canopyGeo.scale(0.85, 0.72, 2.35);

  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(0.26, 0.14, 0.62, 0);
  finShape.lineTo(0.95, 0.78);
  finShape.quadraticCurveTo(0.58, 0.84, 0.4, 0.74);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 8 });
  finGeo.rotateY(-Math.PI / 2);

  // Viper: half-wing mirrored per side for clean gull dihedral
  const viperHalfWing = makeWingGeo([[0, -0.75], [0.65, -0.1, 1.85, 0.65], [1.65, 1.05], [0.8, 0.65, 0, 0.52]], 0.08, 0.035);
  const canardGeo = makeWingGeo([[0, -0.35], [0.72, 0.08], [0.58, 0.3], [0, 0.18]], 0.05, 0.02);

  // Gunship: swept heavy bridge wing + twin Lathe engine nacelles + nose cannons
  const gunBridgeGeo = makeWingGeo([[0, -0.7], [0.85, -0.25, 2.15, 0.45], [1.95, 0.92], [0.95, 0.55, 0, 0.78], [-0.95, 0.55, -1.95, 0.92], [-2.15, 0.45], [-0.85, -0.25, 0, -0.7]], 0.14, 0.05);
  const nacPts = [new THREE.Vector2(0.01, -1.2), new THREE.Vector2(0.28, -0.85), new THREE.Vector2(0.34, 0.2), new THREE.Vector2(0.25, 1.1), new THREE.Vector2(0.18, 1.1)];
  const nacelleGeo = new THREE.LatheGeometry(nacPts, 18);
  nacelleGeo.rotateX(Math.PI / 2);
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.07, 1.2, 10);
  barrelGeo.rotateX(Math.PI / 2);

  // Sniper: dramatic forward-swept half-wing + twin rail prongs
  const sniperHalfWing = makeWingGeo([[0, -0.2], [0.85, -0.55, 1.65, -1.05], [1.48, -1.28], [0.68, -0.45, 0, 0.65]], 0.07, 0.03);
  const prongGeo = new THREE.CylinderGeometry(0.05, 0.09, 2.1, 10);
  prongGeo.rotateX(Math.PI / 2);
  const sniperRingGeo = new THREE.TorusGeometry(0.46, 0.065, 10, 24);

  // Bomber: sculpted stealth flying-wing + dorsal radar + underwing missile pylons
  const bomberGeo = makeWingGeo([[0, -1.55], [1.3, -0.55, 2.95, 0.65], [2.45, 1.25], [1.25, 0.68, 0.55, 1.15], [0, 1.28], [-0.55, 1.15], [-1.25, 0.68, -2.45, 1.25], [-2.95, 0.65], [-1.3, -0.55, 0, -1.55]], 0.22, 0.08);
  const pylonGeo = new THREE.CylinderGeometry(0.14, 0.18, 1.4, 12);
  pylonGeo.rotateX(Math.PI / 2);
  const radarGeo = new THREE.TorusGeometry(0.68, 0.075, 10, 26);
  radarGeo.rotateX(Math.PI / 2);

  const nozzleGeo = new THREE.CylinderGeometry(0.17, 0.22, 0.4, 14);
  nozzleGeo.rotateX(Math.PI / 2);
  const plumeGeo = new THREE.ConeGeometry(0.2, 1.25, 14);
  plumeGeo.rotateX(Math.PI / 2);

  return { fuseGeo, canopyGeo, finGeo, viperHalfWing, canardGeo, gunBridgeGeo, nacelleGeo, barrelGeo, sniperHalfWing, prongGeo, sniperRingGeo, bomberGeo, pylonGeo, radarGeo, nozzleGeo, plumeGeo };
}

export function createEnemyMeshFactory(library) {
  const { mats } = library;
  const geo = createSharedGeometries();

  function addTwinTails(body, mat, xOff, yOff, zOff, tilt) {
    for (const s of [-1, 1]) {
      const fin = new THREE.Mesh(geo.finGeo, mat);
      fin.position.set(s * xOff, yOff, zOff);
      fin.rotation.z = -s * tilt;
      body.add(fin);
    }
  }

  function addExhausts(body, coreMat, xs, y, z, scale = 1) {
    const plumes = [];
    for (const x of xs) {
      const noz = new THREE.Mesh(geo.nozzleGeo, mats.obsidianMetal);
      noz.position.set(x, y, z);
      noz.scale.setScalar(scale);
      const plume = new THREE.Mesh(geo.plumeGeo, coreMat);
      plume.position.set(x, y, z + 0.68 * scale);
      plume.scale.setScalar(scale);
      body.add(noz, plume);
      plumes.push(plume);
    }
    return plumes;
  }

  function applyFlightMotion(body, plumes, elapsed, e, mult = 0.06) {
    const bank = THREE.MathUtils.clamp(-(e.vx ?? 0) * mult + Math.sin(elapsed * 2.8 + e.phase) * 0.14, -0.75, 0.75);
    const pitch = THREE.MathUtils.clamp((e.vy ?? 0) * 0.04, -0.32, 0.32);
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bank, 0.15);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, pitch, 0.15);
    const flicker = 0.88 + Math.sin(elapsed * 32 + e.phase) * 0.18;
    for (const p of plumes) p.scale.z = flicker;
  }

  function buildViper() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const fuse = new THREE.Mesh(geo.fuseGeo, mats.enemyShellCoral);
    const canopy = new THREE.Mesh(geo.canopyGeo, mats.heroCanopy);
    canopy.position.set(0, 0.28, -0.45);
    body.add(fuse, canopy);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(geo.viperHalfWing, mats.enemyShellCoral);
      if (s < 0) w.scale.x = -1;
      w.position.set(s * 0.25, 0.04, 0.05);
      w.rotation.z = s * 0.1;
      const canard = new THREE.Mesh(geo.canardGeo, mats.obsidianMetal);
      if (s < 0) canard.scale.x = -1;
      canard.position.set(s * 0.2, 0.06, -0.82);
      body.add(w, canard);
    }
    addTwinTails(body, mats.obsidianMetal, 0.34, 0.14, 0.65, 0.42);
    const plumes = addExhausts(body, mats.coreCoral, [-0.22, 0.22], 0.02, 1.48, 0.85);
    root.add(body);
    root.scale.setScalar(1.26);
    return { root, animate(elapsed, e) { applyFlightMotion(body, plumes, elapsed, e, 0.07); } };
  }

  function buildGunship() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const fuse = new THREE.Mesh(geo.fuseGeo, mats.enemyShellAmber);
    fuse.scale.set(1.2, 1.1, 0.95);
    const wing = new THREE.Mesh(geo.gunBridgeGeo, mats.enemyShellAmber);
    wing.position.set(0, 0.04, 0.12);
    const canopy = new THREE.Mesh(geo.canopyGeo, mats.heroCanopy);
    canopy.position.set(0, 0.34, -0.4);
    body.add(fuse, wing, canopy);
    for (const s of [-1, 1]) {
      const nac = new THREE.Mesh(geo.nacelleGeo, mats.obsidianMetal);
      nac.position.set(s * 1.42, 0.02, 0.15);
      const gun = new THREE.Mesh(geo.barrelGeo, mats.gildedBronze);
      gun.position.set(s * 1.42, -0.06, -1.05);
      body.add(nac, gun);
    }
    addTwinTails(body, mats.enemyShellAmber, 1.38, 0.18, 0.55, 0.28);
    const plumes = addExhausts(body, mats.coreAmber, [-1.42, 1.42], 0.02, 1.25, 1.0);
    root.add(body);
    root.scale.setScalar(1.22);
    return { root, animate(elapsed, e) { applyFlightMotion(body, plumes, elapsed, e, 0.055); } };
  }

  function buildSniper() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const fuse = new THREE.Mesh(geo.fuseGeo, mats.enemyShellLime);
    fuse.scale.set(0.88, 0.88, 1.18);
    const canopy = new THREE.Mesh(geo.canopyGeo, mats.heroCanopy);
    canopy.position.set(0, 0.25, -0.6);
    const coil = new THREE.Mesh(geo.sniperRingGeo, mats.coreLime);
    coil.position.set(0, 0, -0.95);
    body.add(fuse, canopy, coil);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(geo.sniperHalfWing, mats.obsidianMetal);
      if (s < 0) w.scale.x = -1;
      w.position.set(s * 0.22, 0.02, 0.45);
      w.rotation.z = s * 0.08;
      const prong = new THREE.Mesh(geo.prongGeo, mats.enemyShellLime);
      prong.position.set(s * 0.42, -0.02, -0.85);
      body.add(w, prong);
    }
    addTwinTails(body, mats.enemyShellLime, 0.28, 0.12, 0.85, 0.36);
    const plumes = addExhausts(body, mats.coreLime, [0], 0.02, 1.72, 1.05);
    root.add(body);
    root.scale.setScalar(1.24);
    return {
      root,
      animate(elapsed, e) {
        coil.scale.setScalar(1 + (e.chargeProgress ?? 0) * 0.55);
        coil.rotation.z = elapsed * 4.5;
        applyFlightMotion(body, plumes, elapsed, e, 0.06);
      },
    };
  }

  function buildBomber() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const wing = new THREE.Mesh(geo.bomberGeo, mats.enemyShellViolet);
    const spine = new THREE.Mesh(geo.fuseGeo, mats.obsidianMetal);
    spine.scale.set(1.28, 1.12, 0.9);
    spine.position.y = 0.08;
    const canopy = new THREE.Mesh(geo.canopyGeo, mats.heroCanopy);
    canopy.position.set(0, 0.4, -0.45);
    const radar = new THREE.Mesh(geo.radarGeo, mats.gildedBronze);
    radar.position.set(0, 0.52, 0.18);
    body.add(wing, spine, canopy, radar);
    for (const s of [-1, 1]) {
      const pylon = new THREE.Mesh(geo.pylonGeo, mats.coreViolet);
      pylon.position.set(s * 1.45, -0.18, 0.2);
      body.add(pylon);
    }
    addTwinTails(body, mats.obsidianMetal, 0.65, 0.16, 0.72, 0.48);
    const plumes = addExhausts(body, mats.coreViolet, [-0.55, 0.55], 0.06, 1.38, 1.12);
    root.add(body);
    root.scale.setScalar(1.2);
    return {
      root,
      animate(elapsed, e) {
        radar.rotation.z = elapsed * 2.5 + e.phase;
        applyFlightMotion(body, plumes, elapsed, e, 0.045);
      },
    };
  }

  function create(type) {
    switch (type) {
      case 'gunship': return buildGunship();
      case 'sniper': return buildSniper();
      case 'bomber': return buildBomber();
      case 'viper': default: return buildViper();
    }
  }

  function dispose() {
    for (const g of Object.values(geo)) g.dispose();
  }

  return { create, dispose };
}
