// High-poly Valkyrie-7 Prism Striker with beveled swept delta wings, lathe nacelles, and Graze Halo Ring.

import * as THREE from 'three';
import { PALETTE, PLAYER_CONFIG } from './gameConfig.js';

export function buildPlayerCraft(library) {
  const { mats } = library;
  const root = new THREE.Group();
  const hullPivot = new THREE.Group();
  hullPivot.position.y = 0.85;
  root.add(hullPivot);

  // 1. Sculpted beveled fuselage spine
  const fuseShape = new THREE.Shape();
  fuseShape.moveTo(0, -1.55);
  fuseShape.lineTo(0.46, -0.55);
  fuseShape.lineTo(0.56, 0.55);
  fuseShape.lineTo(0.28, 1.35);
  fuseShape.lineTo(0, 1.48);
  fuseShape.lineTo(-0.28, 1.35);
  fuseShape.lineTo(-0.56, 0.55);
  fuseShape.lineTo(-0.46, -0.55);
  fuseShape.closePath();

  const fuseGeo = new THREE.ExtrudeGeometry(fuseShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 5,
  });
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.translate(0, 0.2, 0);
  const fuselage = new THREE.Mesh(fuseGeo, mats.heroCeramic);
  fuselage.castShadow = true;
  hullPivot.add(fuselage);

  // 2. Swept split delta wings (left & right mirrored beveled plates + cobalt trim fins)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.42, -0.45);
  wingShape.lineTo(1.78, 0.65);
  wingShape.lineTo(1.62, 1.05);
  wingShape.lineTo(0.55, 0.72);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 4,
  });
  wingGeo.rotateX(Math.PI / 2);
  wingGeo.translate(0, 0.06, 0);

  const rightWing = new THREE.Mesh(wingGeo, mats.heroCeramic);
  rightWing.castShadow = true;
  hullPivot.add(rightWing);

  const leftWing = rightWing.clone();
  leftWing.scale.x = -1;
  hullPivot.add(leftWing);

  // Cobalt secondary stabilizer fins
  const finShape = new THREE.Shape();
  finShape.moveTo(0.55, 0.15);
  finShape.lineTo(1.42, 0.85);
  finShape.lineTo(1.18, 1.15);
  finShape.lineTo(0.42, 0.85);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  finGeo.rotateX(Math.PI / 2);
  finGeo.translate(0, 0.18, 0);

  const rightFin = new THREE.Mesh(finGeo, mats.heroCobalt);
  const leftFin = rightFin.clone();
  leftFin.scale.x = -1;
  hullPivot.add(rightFin, leftFin);

  // 3. Twin Lathe turbine nacelles with recessed emissive plasma throats
  const nacelleProfile = [
    new THREE.Vector2(0.01, -0.82),
    new THREE.Vector2(0.18, -0.78),
    new THREE.Vector2(0.24, -0.35),
    new THREE.Vector2(0.26, 0.35),
    new THREE.Vector2(0.2, 0.72),
    new THREE.Vector2(0.24, 0.82),
    new THREE.Vector2(0.16, 0.82),
  ];
  const nacelleGeo = new THREE.LatheGeometry(nacelleProfile, 32);
  nacelleGeo.rotateX(Math.PI / 2);

  const nozzleRingGeo = new THREE.TorusGeometry(0.19, 0.04, 12, 28);
  const thrusterConeGeo = new THREE.ConeGeometry(0.16, 0.65, 20);
  thrusterConeGeo.rotateX(Math.PI / 2);

  const thrusterPlumes = [];
  for (const side of [-1, 1]) {
    const nacelle = new THREE.Mesh(nacelleGeo, mats.obsidianMetal);
    nacelle.position.set(side * 0.64, 0.04, 0.38);
    nacelle.castShadow = true;
    hullPivot.add(nacelle);

    const ring = new THREE.Mesh(nozzleRingGeo, mats.gildedBronze);
    ring.position.set(side * 0.64, 0.04, 1.18);
    hullPivot.add(ring);

    const plume = new THREE.Mesh(thrusterConeGeo, mats.heroThruster);
    plume.position.set(side * 0.64, 0.04, 1.48);
    hullPivot.add(plume);
    thrusterPlumes.push(plume);
  }

  // 4. Faceted glass canopy & nose bronze crest
  const canopyGeo = new THREE.SphereGeometry(0.32, 24, 16);
  canopyGeo.scale(0.82, 0.68, 1.85);
  const canopy = new THREE.Mesh(canopyGeo, mats.heroCanopy);
  canopy.position.set(0, 0.34, -0.18);
  hullPivot.add(canopy);

  const dorsalFinGeo = new THREE.BoxGeometry(0.08, 0.42, 0.88);
  const dorsalFin = new THREE.Mesh(dorsalFinGeo, mats.gildedBronze);
  dorsalFin.position.set(0, 0.36, 0.72);
  dorsalFin.rotation.x = -0.35;
  hullPivot.add(dorsalFin);

  // 5. Reciprocating twin plasma autocannon barrels
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.95, 16);
  barrelGeo.rotateX(Math.PI / 2);
  const barrels = [];
  for (const side of [-1, 1]) {
    const barrel = new THREE.Mesh(barrelGeo, mats.gildedBronze);
    barrel.position.set(side * 0.36, 0.02, -1.05);
    hullPivot.add(barrel);
    barrels.push(barrel);
  }

  // 6. Diegetic 3D Graze Perimeter Halo + Corona Charge Ring
  const grazeZoneGeo = new THREE.RingGeometry(PLAYER_CONFIG.grazeRadius - 0.09, PLAYER_CONFIG.grazeRadius, 64);
  grazeZoneGeo.rotateX(-Math.PI / 2);
  const grazeZoneMat = new THREE.MeshBasicMaterial({
    color: PALETTE.heroCyan,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const grazeZoneRing = new THREE.Mesh(grazeZoneGeo, grazeZoneMat);
  grazeZoneRing.position.y = 0.06;
  root.add(grazeZoneRing);

  const chargeTorusGeo = new THREE.TorusGeometry(1.42, 0.045, 10, 48);
  chargeTorusGeo.rotateX(Math.PI / 2);
  const chargeTorusMat = new THREE.MeshStandardMaterial({
    color: 0x0e1828,
    emissive: PALETTE.heroCyan,
    emissiveIntensity: 1.8,
    transparent: true,
    opacity: 0.65,
  });
  const chargeTorus = new THREE.Mesh(chargeTorusGeo, chargeTorusMat);
  chargeTorus.position.y = 0.24;
  root.add(chargeTorus);

  // Contact shadow disc
  const shadowGeo = new THREE.CircleGeometry(1.45, 32);
  shadowGeo.rotateX(-Math.PI / 2);
  const contactShadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Scale hero silhouette slightly larger for crisp arcade readability
  hullPivot.scale.setScalar(1.18);

  // Shield / Invuln energy arc (clean sleek torus ring instead of wireframe icosahedron)
  const shieldGeo = new THREE.TorusGeometry(1.85, 0.065, 12, 48);
  shieldGeo.rotateX(Math.PI / 2);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: PALETTE.heroCyan,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.y = 0.85;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  let recoilAmount = 0;
  let hitFlash = 0;

  function triggerRecoil() {
    recoilAmount = 1.0;
  }

  function triggerHitFlash() {
    hitFlash = 1.0;
  }

  function update(dt, elapsed, state) {
    recoilAmount = Math.max(0, recoilAmount - dt * 10.5);
    hitFlash = Math.max(0, hitFlash - dt * 4.5);

    if (mats.heroCeramic.userData.shader) {
      mats.heroCeramic.userData.shader.uniforms.uHitFlash.value = hitFlash;
    }

    // Bank into velocity while facing aim angle
    const bankRoll = THREE.MathUtils.clamp(-state.bankTilt * 0.48, -0.55, 0.55);
    hullPivot.rotation.z = THREE.MathUtils.lerp(hullPivot.rotation.z, bankRoll, Math.min(1, dt * 14));
    hullPivot.rotation.x = THREE.MathUtils.lerp(hullPivot.rotation.x, state.pitchTilt * 0.25, Math.min(1, dt * 12));
    hullPivot.position.y = 0.85 + Math.sin(elapsed * 4.2) * 0.08;

    for (let i = 0; i < barrels.length; i += 1) {
      const alt = i === 0 ? recoilAmount : recoilAmount * 0.7;
      barrels[i].position.z = -1.05 + alt * 0.22;
    }

    const thrustScale = state.dashing ? 1.85 : 0.85 + Math.sin(elapsed * 28) * 0.18;
    for (const p of thrusterPlumes) {
      p.scale.set(1, 1, thrustScale);
    }

    // Charge ring shifts cyan -> gold when Corona Burst is ready
    const ready = state.coronaCharge >= 100;
    chargeTorusMat.emissive.setHex(ready ? PALETTE.shardGold : PALETTE.heroCyan);
    chargeTorusMat.emissiveIntensity = ready ? 2.8 + Math.sin(elapsed * 10) * 0.7 : 1.1 + (state.coronaCharge / 100) * 1.4;
    chargeTorus.rotation.z = elapsed * (ready ? 2.8 : 0.9);
    grazeZoneMat.opacity = state.grazeFlash > 0 ? 0.58 : 0.24;
    grazeZoneMat.color.setHex(state.grazeFlash > 0 ? PALETTE.shardGold : PALETTE.heroCyan);

    shieldMesh.visible = state.invulnTimer > 0 || state.dashing;
    if (shieldMesh.visible) {
      shieldMesh.rotation.z = elapsed * 2.4;
      shieldMat.opacity = state.dashing ? 0.72 : 0.35 + Math.abs(Math.sin(elapsed * 18)) * 0.28;
    }
  }

  return { root, update, triggerRecoil, triggerHitFlash };
}
