// High-poly Valkyrie-7 Variable-Sweep Interceptor viewed from behind-the-jet chase camera.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

export function buildValkyrieJet(library) {
  const { mats } = library;
  const root = new THREE.Group();
  const hull = new THREE.Group();
  root.add(hull);

  // 1. Tapered beveled central fuselage (nose at -Z, exhaust at +Z)
  const fuseShape = new THREE.Shape();
  fuseShape.moveTo(0, -2.55);
  fuseShape.lineTo(0.42, -1.0);
  fuseShape.lineTo(0.68, 0.35);
  fuseShape.lineTo(0.55, 1.55);
  fuseShape.lineTo(0, 1.72);
  fuseShape.lineTo(-0.55, 1.55);
  fuseShape.lineTo(-0.68, 0.35);
  fuseShape.lineTo(-0.42, -1.0);
  fuseShape.closePath();

  const fuseGeo = new THREE.ExtrudeGeometry(fuseShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.12,
    bevelSegments: 5,
  });
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.translate(0, 0.2, 0);
  const fuselage = new THREE.Mesh(fuseGeo, mats.heroCeramic);
  fuselage.castShadow = true;
  hull.add(fuselage);

  // 2. Variable-sweep delta wings mounted on pivots (sweep back smoothly during Afterburner)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.0, -0.45);
  wingShape.lineTo(2.35, 0.72);
  wingShape.lineTo(2.15, 1.18);
  wingShape.lineTo(0.0, 0.65);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 4,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.58, 0.06, 0.22);
  const rightWing = new THREE.Mesh(wingGeo, mats.heroCeramic);
  rightWing.castShadow = true;
  const rightAccent = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.22), mats.heroCobalt);
  rightAccent.position.set(1.15, 0.03, 0.52);
  rightAccent.rotation.y = -0.38;
  rightWingPivot.add(rightWing, rightAccent);
  hull.add(rightWingPivot);

  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.58, 0.06, 0.22);
  const leftWing = rightWing.clone();
  leftWing.scale.x = -1;
  const leftAccent = rightAccent.clone();
  leftAccent.position.x = -1.15;
  leftAccent.rotation.y = 0.38;
  leftWingPivot.add(leftWing, leftAccent);
  hull.add(leftWingPivot);

  // 3. Twin canted vertical tail stabilizers (iconic rear jet silhouette)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(0.55, 0);
  tailShape.lineTo(0.88, 0.98);
  tailShape.lineTo(0.32, 0.98);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  tailGeo.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(tailGeo, mats.heroCobalt);
    fin.position.set(side * 0.52, 0.22, 0.95);
    fin.rotation.z = -side * 0.32;
    fin.castShadow = true;
    hull.add(fin);

    // Swept horizontal rear stabilizer (elevator)
    const elev = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.62), mats.heroCeramic);
    elev.position.set(side * 0.95, 0.04, 1.32);
    elev.rotation.y = side * 0.28;
    hull.add(elev);

    // Air intake shoulder fairing & under-wing missile pod
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 1.55), mats.obsidianMetal);
    intake.position.set(side * 0.54, 0.02, -0.35);
    hull.add(intake);

    const railMissile = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 10), mats.gildedBronze);
    railMissile.rotation.x = Math.PI / 2;
    railMissile.position.set(side * 1.45, -0.08, 0.45);
    hull.add(railMissile);
  }

  // 4. Clearcoat bubble canopy + dorsal spine
  const canopyGeo = new THREE.SphereGeometry(0.34, 24, 16);
  canopyGeo.scale(0.85, 0.72, 2.15);
  const canopy = new THREE.Mesh(canopyGeo, mats.heroCanopy);
  canopy.position.set(0, 0.44, -0.58);
  hull.add(canopy);

  // 5. Twin Lathe exhaust nozzles + pulsing cyan-gold afterburner plumes facing camera (+Z)
  const nozzleProfile = [
    new THREE.Vector2(0.01, -0.8),
    new THREE.Vector2(0.26, -0.75),
    new THREE.Vector2(0.28, 0.35),
    new THREE.Vector2(0.21, 0.8),
    new THREE.Vector2(0.26, 0.88),
    new THREE.Vector2(0.18, 0.88),
  ];
  const nozzleGeo = new THREE.LatheGeometry(nozzleProfile, 32);
  nozzleGeo.rotateX(Math.PI / 2);
  const nozzleRingGeo = new THREE.TorusGeometry(0.22, 0.045, 12, 28);
  const plumeOuterGeo = new THREE.ConeGeometry(0.22, 1.65, 20);
  plumeOuterGeo.rotateX(Math.PI / 2);
  const plumeCoreGeo = new THREE.ConeGeometry(0.11, 1.05, 16);
  plumeCoreGeo.rotateX(Math.PI / 2);

  const plumes = [];
  const cores = [];
  for (const side of [-1, 1]) {
    const nozzle = new THREE.Mesh(nozzleGeo, mats.obsidianMetal);
    nozzle.position.set(side * 0.42, 0.08, 1.15);
    hull.add(nozzle);

    const ring = new THREE.Mesh(nozzleRingGeo, mats.gildedBronze);
    ring.position.set(side * 0.42, 0.08, 2.02);
    hull.add(ring);

    const plume = new THREE.Mesh(plumeOuterGeo, mats.heroThruster);
    plume.position.set(side * 0.42, 0.08, 2.78);
    hull.add(plume);
    plumes.push(plume);

    const core = new THREE.Mesh(plumeCoreGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    core.position.set(side * 0.42, 0.08, 2.52);
    hull.add(core);
    cores.push(core);
  }

  // 6. Mach Vapor Shock Cone (visible during Afterburner Boost)
  const machConeGeo = new THREE.ConeGeometry(2.15, 2.6, 36, 1, true);
  machConeGeo.rotateX(-Math.PI / 2);
  const machConeMat = new THREE.MeshBasicMaterial({
    color: 0xb8f8ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const machCone = new THREE.Mesh(machConeGeo, machConeMat);
  machCone.position.set(0, 0.1, 0.3);
  hull.add(machCone);

  // 7. Barrel-roll shield ring
  const rollRingGeo = new THREE.TorusGeometry(2.0, 0.06, 10, 40);
  const rollRingMat = new THREE.MeshBasicMaterial({
    color: PALETTE.heroCyan,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rollRing = new THREE.Mesh(rollRingGeo, rollRingMat);
  hull.add(rollRing);

  let hitFlash = 0;

  function triggerHitFlash() {
    hitFlash = 1.0;
  }

  function update(dt, elapsed, state) {
    hitFlash = Math.max(0, hitFlash - dt * 4.5);
    if (mats.heroCeramic.userData.shader) {
      mats.heroCeramic.userData.shader.uniforms.uHitFlash.value = hitFlash;
    }

    // Smooth variable-sweep wings retract smoothly at supersonic afterburner speeds
    const targetSweep = state.boosting ? 0.36 : 0.04;
    rightWingPivot.rotation.y = THREE.MathUtils.lerp(rightWingPivot.rotation.y, targetSweep, Math.min(1, dt * 8));
    leftWingPivot.rotation.y = -rightWingPivot.rotation.y;

    // Bank roll + barrel roll spin + pitch
    const rollAngle = state.rollAngle + state.bankTilt;
    hull.rotation.z = rollAngle;
    hull.rotation.x = state.pitchTilt;

    // Pulsing shock-diamond afterburner plumes
    const baseLen = state.boosting ? 2.15 : 0.95;
    const flicker = 0.88 + Math.sin(elapsed * 42) * 0.14;
    for (let i = 0; i < plumes.length; i += 1) {
      plumes[i].scale.set(state.boosting ? 1.3 : 1.0, state.boosting ? 1.3 : 1.0, baseLen * flicker);
      plumes[i].position.z = 2.02 + 0.72 * baseLen * flicker;
      cores[i].scale.setScalar(state.boosting ? 1.35 : 0.95);
    }

    // Mach vapor ring
    const targetConeOp = state.boosting ? 0.24 + Math.sin(elapsed * 22) * 0.06 : 0;
    machConeMat.opacity = THREE.MathUtils.lerp(machConeMat.opacity, targetConeOp, Math.min(1, dt * 10));
    machCone.visible = machConeMat.opacity > 0.01;

    // Invuln / barrel-roll energy ring
    rollRing.visible = state.invulnTimer > 0 || state.rolling;
    if (rollRing.visible) {
      rollRing.rotation.z = elapsed * 6;
      rollRingMat.opacity = state.rolling ? 0.72 : 0.28 + Math.abs(Math.sin(elapsed * 18)) * 0.3;
    }
  }

  return { root, update, triggerHitFlash };
}
