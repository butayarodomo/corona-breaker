// 4 distinct realistic modern military aircraft classes: Viper (F-16), Gunship (A-10), Sniper (Rafale), Bomber (Tu-160).

import * as THREE from 'three';

function extrudeSymWing(pts, depth, bevel = 0.02) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
  g.translate(0, 0, -depth * 0.5);
  g.rotateX(Math.PI / 2);
  return g;
}

function extrudeFin(pts, depth, bevel = 0.018) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
  g.translate(0, 0, -depth * 0.5);
  g.rotateY(-Math.PI / 2);
  return g;
}

function createSharedGeometries() {
  const fuseGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.19, -1.45), new THREE.Vector2(0.3, -0.75),
    new THREE.Vector2(0.34, 0.2), new THREE.Vector2(0.3, 1.05), new THREE.Vector2(0.21, 1.55),
  ], 20);
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.scale(1.0, 0.82, 1.0);

  const noseGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.008, -2.45), new THREE.Vector2(0.11, -1.95), new THREE.Vector2(0.192, -1.43),
  ], 16);
  noseGeo.rotateX(Math.PI / 2);
  noseGeo.scale(1.0, 0.82, 1.0);

  const canopyGeo = new THREE.SphereGeometry(0.22, 16, 12);
  canopyGeo.scale(0.84, 0.72, 2.35);

  const nozzleGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.34, 14);
  nozzleGeo.rotateX(Math.PI / 2);
  const plumeGeo = new THREE.ConeGeometry(0.14, 0.95, 12);
  plumeGeo.rotateX(Math.PI / 2);
  plumeGeo.translate(0, 0, 0.475);

  const storeGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.95, 10);
  storeGeo.rotateX(Math.PI / 2);
  const pylonGeo = new THREE.BoxGeometry(0.05, 0.16, 0.48);

  // 1. Viper (F-16) geometries
  const viperWingGeo = extrudeSymWing([[0, -0.32], [1.46, 0.25], [1.46, 0.68], [0, 0.78]], 0.06);
  const viperStabGeo = extrudeSymWing([[0, -0.22], [0.8, 0.16], [0.8, 0.4], [0, 0.32]], 0.045);
  const viperFinGeo = extrudeFin([[-0.42, 0], [0.35, 0], [0.68, 0.88], [0.22, 0.88]], 0.05);

  // 2. Gunship (A-10) geometries
  const gunWingGeo = extrudeSymWing([[0, -0.38], [1.92, -0.18], [1.92, 0.36], [0, 0.44]], 0.085);
  const gunStabGeo = extrudeSymWing([[-1.02, -0.22], [1.02, -0.22], [0.96, 0.28], [-0.96, 0.28]], 0.055);
  const gunFinGeo = extrudeFin([[-0.26, -0.1], [0.26, -0.1], [0.42, 0.62], [0.06, 0.62]], 0.048);
  const gunNacGeo = new THREE.CylinderGeometry(0.2, 0.21, 1.38, 16);
  gunNacGeo.rotateX(Math.PI / 2);

  // 3. Sniper (Rafale) geometries
  const sniperWingGeo = extrudeSymWing([[0, -0.35], [1.5, 0.56], [1.5, 1.05], [0, 1.18]], 0.06);
  const canardGeo = extrudeSymWing([[0, -0.24], [0.64, 0.06], [0.64, 0.28], [0, 0.22]], 0.045);

  // 4. Bomber (Tu-160) geometries
  const bomberWingGeo = extrudeSymWing([[0, -0.45], [2.25, 0.48], [2.25, 0.96], [0, 1.05]], 0.08);
  const bomberNacGeo = new THREE.BoxGeometry(0.42, 0.26, 1.45);
  const bomberStabGeo = extrudeSymWing([[0, -0.22], [1.08, 0.26], [1.08, 0.54], [0, 0.4]], 0.05);

  return {
    fuseGeo, noseGeo, canopyGeo, nozzleGeo, plumeGeo, storeGeo, pylonGeo,
    viperWingGeo, viperStabGeo, viperFinGeo,
    gunWingGeo, gunStabGeo, gunFinGeo, gunNacGeo,
    sniperWingGeo, canardGeo,
    bomberWingGeo, bomberNacGeo, bomberStabGeo,
  };
}

export function createEnemyMeshFactory(library) {
  const { mats } = library;
  const geo = createSharedGeometries();

  function addPlume(body, coreMat, x, y, z, scale = 1) {
    const noz = new THREE.Mesh(geo.nozzleGeo, mats.titaniumNozzle);
    noz.position.set(x, y, z);
    noz.scale.setScalar(scale);
    const plume = new THREE.Mesh(geo.plumeGeo, coreMat);
    plume.position.set(x, y, z + 0.14 * scale);
    plume.scale.setScalar(scale);
    body.add(noz, plume);
    return plume;
  }

  function addUnderwingStore(parent, x, yPylon, z) {
    const pylon = new THREE.Mesh(geo.pylonGeo, mats.ordnanceDark);
    pylon.position.set(x, yPylon, z);
    const store = new THREE.Mesh(geo.storeGeo, mats.missileWhite);
    store.position.set(x, yPylon - 0.11, z - 0.04);
    parent.add(pylon, store);
  }

  function applyFlightMotion(body, plumes, elapsed, e, mult = 0.06) {
    const bank = THREE.MathUtils.clamp(-(e.vx ?? 0) * mult + Math.sin(elapsed * 2.8 + e.phase) * 0.14, -0.75, 0.75);
    const pitch = THREE.MathUtils.clamp((e.vy ?? 0) * 0.04, -0.3, 0.3);
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bank, 0.15);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, pitch, 0.15);
    const flicker = 0.85 + Math.sin(elapsed * 34 + e.phase) * 0.18;
    for (const p of plumes) p.scale.z = flicker;
  }

  // 1. Viper (F-16 style: single ventral intake, cropped-delta wings, single tail)
  function buildViper() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const fuse = new THREE.Mesh(geo.fuseGeo, mats.enemyAggressor);
    const nose = new THREE.Mesh(geo.noseGeo, mats.radomeDark);
    const canopy = new THREE.Mesh(geo.canopyGeo, mats.canopyGlass);
    canopy.position.set(0, 0.22, -0.78);
    const chinIntake = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.85), mats.enemyAggressor);
    chinIntake.position.set(0, -0.24, -0.52);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.13, 0.04), mats.intakeDark);
    mouth.position.set(0, -0.24, -0.96);
    const fin = new THREE.Mesh(geo.viperFinGeo, mats.enemyAggressorTrim);
    fin.position.set(0, 0.2, 1.05);
    body.add(fuse, nose, canopy, chinIntake, mouth, fin);

    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(geo.viperWingGeo, mats.enemyAggressor);
      if (s < 0) w.scale.x = -1;
      w.position.set(s * 0.3, 0.0, 0.02);
      const tipM = new THREE.Mesh(geo.storeGeo, mats.missileWhite);
      tipM.position.set(s * 1.78, 0.0, 0.44);
      const stab = new THREE.Mesh(geo.viperStabGeo, mats.enemyAggressorTrim);
      if (s < 0) stab.scale.x = -1;
      stab.position.set(s * 0.24, -0.02, 1.24);
      body.add(w, tipM, stab);
      addUnderwingStore(body, s * 0.92, -0.1, 0.25);
    }
    const plumes = [addPlume(body, mats.coreCoral, 0, 0, 1.56, 1.0)];
    root.add(body);
    root.scale.setScalar(1.24);
    return { root, animate(elapsed, e) { applyFlightMotion(body, plumes, elapsed, e, 0.07); } };
  }

  // 2. Gunship (A-10 style: straight wings, nose gatling barrel, aft twin turbofan pods, H-tail)
  function buildGunship() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const fuse = new THREE.Mesh(geo.fuseGeo, mats.enemyDesert);
    fuse.scale.set(1.06, 1.0, 1.06);
    const nose = new THREE.Mesh(geo.noseGeo, mats.enemyDesertTrim);
    nose.scale.set(1.06, 1.0, 1.0);
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.65, 10).rotateX(Math.PI / 2), mats.ordnanceDark);
    cannon.position.set(0, -0.1, -2.32);
    const canopy = new THREE.Mesh(geo.canopyGeo, mats.canopyGlass);
    canopy.position.set(0, 0.24, -0.82);
    const hTail = new THREE.Mesh(geo.gunStabGeo, mats.enemyDesert);
    hTail.position.set(0, 0.06, 1.56);
    body.add(fuse, nose, cannon, canopy, hTail);

    const plumes = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(geo.gunWingGeo, mats.enemyDesert);
      if (s < 0) w.scale.x = -1;
      w.position.set(s * 0.32, -0.02, 0.02);
      // High-mounted rear turbofan nacelle attached cleanly via pylon
      const nacPylon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.56), mats.enemyDesertTrim);
      nacPylon.position.set(s * 0.44, 0.22, 0.88);
      const nac = new THREE.Mesh(geo.gunNacGeo, mats.enemyDesert);
      nac.position.set(s * 0.68, 0.28, 0.88);
      const nacIntake = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), mats.intakeDark);
      nacIntake.rotation.y = Math.PI;
      nacIntake.position.set(s * 0.68, 0.28, 0.18);
      // Endplate H-tail vertical fin at outer tip of hTail (x = ±0.98)
      const fin = new THREE.Mesh(geo.gunFinGeo, mats.enemyDesertTrim);
      fin.position.set(s * 0.98, 0.16, 1.6);
      body.add(w, nacPylon, nac, nacIntake, fin);
      plumes.push(addPlume(body, mats.coreAmber, s * 0.68, 0.28, 1.58, 0.85));
      addUnderwingStore(body, s * 0.92, -0.12, 0.05);
      addUnderwingStore(body, s * 1.48, -0.12, 0.08);
    }
    root.add(body);
    root.scale.setScalar(1.22);
    return { root, animate(elapsed, e) { applyFlightMotion(body, plumes, elapsed, e, 0.05); } };
  }

  // 3. Sniper (Rafale style: forward canards, cropped delta wings, twin cheek intakes & twin nozzles)
  function buildSniper() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const fuse = new THREE.Mesh(geo.fuseGeo, mats.enemyOlive);
    fuse.scale.set(0.96, 0.84, 1.08);
    const nose = new THREE.Mesh(geo.noseGeo, mats.radomeDark);
    nose.scale.set(0.96, 0.84, 1.08);
    nose.position.z = -0.02;
    const canopy = new THREE.Mesh(geo.canopyGeo, mats.canopyGlass);
    canopy.position.set(0, 0.23, -0.92);
    const fin = new THREE.Mesh(geo.viperFinGeo, mats.enemyOliveTrim);
    fin.position.set(0, 0.22, 1.15);
    body.add(fuse, nose, canopy, fin);
    addUnderwingStore(body, 0, -0.32, 0.25);

    const plumes = [];
    for (const s of [-1, 1]) {
      const canard = new THREE.Mesh(geo.canardGeo, mats.enemyOliveTrim);
      if (s < 0) canard.scale.x = -1;
      canard.position.set(s * 0.26, 0.06, -0.82);
      const w = new THREE.Mesh(geo.sniperWingGeo, mats.enemyOlive);
      if (s < 0) w.scale.x = -1;
      w.position.set(s * 0.28, -0.02, 0.05);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.85), mats.enemyOliveTrim);
      intake.position.set(s * 0.34, -0.04, -0.35);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.03), mats.intakeDark);
      mouth.position.set(s * 0.34, -0.04, -0.78);
      body.add(canard, w, intake, mouth);
      plumes.push(addPlume(body, mats.coreLime, s * 0.16, -0.02, 1.68, 0.72));
    }
    root.add(body);
    root.scale.setScalar(1.24);
    return { root, animate(elapsed, e) { applyFlightMotion(body, plumes, elapsed, e, 0.06); } };
  }

  // 4. Bomber (B-1B / Tu-160 style: long fuselage, wide swept wings, twin underwing engine boxes, cruciform tail)
  function buildBomber() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const fuse = new THREE.Mesh(geo.fuseGeo, mats.enemyCharcoal);
    fuse.scale.set(1.12, 0.92, 1.35);
    const nose = new THREE.Mesh(geo.noseGeo, mats.radomeDark);
    nose.scale.set(1.12, 0.92, 1.25);
    nose.position.z = -0.18;
    const canopy = new THREE.Mesh(geo.canopyGeo, mats.canopyGlass);
    canopy.scale.set(1.05, 0.78, 0.9);
    canopy.position.set(0, 0.26, -1.45);
    const fin = new THREE.Mesh(geo.viperFinGeo, mats.enemyCharcoalTrim);
    fin.scale.set(1, 1.1, 1.15);
    fin.position.set(0, 0.22, 1.55);
    body.add(fuse, nose, canopy, fin);

    const plumes = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(geo.bomberWingGeo, mats.enemyCharcoal);
      if (s < 0) w.scale.x = -1;
      w.position.set(s * 0.34, -0.02, 0.05);
      // Twin underwing engine box cleanly mounted below inner wing root
      const nac = new THREE.Mesh(geo.bomberNacGeo, mats.ordnanceDark);
      nac.position.set(s * 0.78, -0.18, 0.65);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.04), mats.intakeDark);
      mouth.position.set(s * 0.78, -0.18, -0.09);
      const stab = new THREE.Mesh(geo.bomberStabGeo, mats.enemyCharcoalTrim);
      if (s < 0) stab.scale.x = -1;
      stab.position.set(s * 0.04, 0.65, 1.85);
      body.add(w, nac, mouth, stab);
      plumes.push(addPlume(body, mats.coreViolet, s * 0.78, -0.18, 1.38, 0.85));
      addUnderwingStore(body, s * 1.48, -0.12, 0.52);
    }
    root.add(body);
    root.scale.setScalar(1.22);
    return { root, animate(elapsed, e) { applyFlightMotion(body, plumes, elapsed, e, 0.045); } };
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
