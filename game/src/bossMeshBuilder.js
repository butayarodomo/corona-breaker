// Sculpted aerodynamic Hyperion-IX Flying Sky-Carrier Boss with curved gull-wings, Lathe fuselage, and 4 turrets.

import * as THREE from 'three';

export function buildSkyCarrierBoss(library) {
  const { mats } = library;
  const root = new THREE.Group();
  root.scale.setScalar(1.32);

  // 1. Sleek tapered Lathe central command fuselage
  const fusePts = [
    new THREE.Vector2(0.02, -5.2), new THREE.Vector2(0.65, -3.4),
    new THREE.Vector2(1.45, -1.2), new THREE.Vector2(1.62, 0.8),
    new THREE.Vector2(1.15, 2.7), new THREE.Vector2(0.45, 3.8),
  ];
  const fuseGeo = new THREE.LatheGeometry(fusePts, 28);
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.scale(1.45, 0.72, 1.0);
  const centerFuse = new THREE.Mesh(fuseGeo, mats.bossHull);
  centerFuse.position.y = 0.25;
  root.add(centerFuse);

  const canopyGeo = new THREE.SphereGeometry(0.95, 20, 14);
  canopyGeo.scale(1.05, 0.48, 2.35);
  const canopy = new THREE.Mesh(canopyGeo, mats.heroCanopy);
  canopy.position.set(0, 0.92, -1.55);
  root.add(canopy);

  // 2. Curved swept gull-wings with slim airfoil profile & upturned winglets
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -2.1);
  wingShape.quadraticCurveTo(4.2, -1.2, 8.8, 0.6);
  wingShape.quadraticCurveTo(9.1, 1.5, 7.6, 2.2);
  wingShape.quadraticCurveTo(4.2, 1.1, 0, 1.8);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.36, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 4, curveSegments: 16,
  });
  wingGeo.rotateX(Math.PI / 2);

  const wingletShape = new THREE.Shape();
  wingletShape.moveTo(0, 0);
  wingletShape.quadraticCurveTo(0.45, 0.25, 1.2, 0.05);
  wingletShape.lineTo(1.75, 1.65);
  wingletShape.quadraticCurveTo(1.0, 1.85, 0.6, 1.45);
  wingletShape.closePath();
  const wingletGeo = new THREE.ExtrudeGeometry(wingletShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 });
  wingletGeo.rotateY(-Math.PI / 2);

  for (const s of [-1, 1]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(s * 0.8, 0.22, 0.1);
    wPivot.rotation.z = s * 0.08;
    const wing = new THREE.Mesh(wingGeo, mats.bossHull);
    if (s < 0) wing.scale.x = -1;
    const accent = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.1, 0.32), mats.bossGoldPlate);
    accent.position.set(s * 4.4, 0.06, -0.35);
    accent.rotation.y = -s * 0.28;
    const winglet = new THREE.Mesh(wingletGeo, mats.bossGoldPlate);
    winglet.position.set(s * 8.4, 0.05, 0.55);
    winglet.rotation.z = -s * 0.38;
    wPivot.add(wing, accent, winglet);
    root.add(wPivot);
  }

  // 3. Stepped reactor collar, crystal core, and dual counter-rotating gyro rings
  const spirePts = [new THREE.Vector2(0.01, 0), new THREE.Vector2(2.1, 0), new THREE.Vector2(1.7, 0.6), new THREE.Vector2(1.1, 1.15), new THREE.Vector2(0.01, 1.35)];
  const spire = new THREE.Mesh(new THREE.LatheGeometry(spirePts, 28), mats.bossGoldPlate);
  spire.position.set(0, 0.78, 0.35);
  const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 2), mats.coreGold);
  coreMesh.position.set(0, 1.85, 0.35);
  const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.16, 12, 48), mats.gildedBronze);
  gyroOuter.position.set(0, 1.75, 0.35);
  const gyroInner = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.12, 10, 36), mats.bossGoldPlate);
  gyroInner.position.set(0, 1.75, 0.35);
  root.add(spire, coreMesh, gyroOuter, gyroInner);

  // Swept-back canted twin dorsal tail fins
  const finGeo = new THREE.ExtrudeGeometry(wingletShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 });
  finGeo.rotateY(-Math.PI / 2);
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(finGeo, mats.bossGoldPlate);
    fin.position.set(s * 1.85, 0.45, 1.25);
    fin.scale.set(1, 1.35, 1.3);
    fin.rotation.z = -s * 0.44;
    root.add(fin);
  }

  // 4. Four sculpted Lathe jet nacelles + animated exhaust plumes
  const nacPts = [new THREE.Vector2(0.01, -1.6), new THREE.Vector2(0.48, -0.9), new THREE.Vector2(0.58, 0.2), new THREE.Vector2(0.45, 1.3), new THREE.Vector2(0.32, 1.3)];
  const nacGeo = new THREE.LatheGeometry(nacPts, 20);
  nacGeo.rotateX(Math.PI / 2);
  const plumeGeo = new THREE.ConeGeometry(0.48, 2.3, 18);
  plumeGeo.rotateX(Math.PI / 2);
  const plumes = [];
  for (const xOff of [-3.8, -1.65, 1.65, 3.8]) {
    const pod = new THREE.Mesh(nacGeo, mats.obsidianMetal);
    pod.position.set(xOff, -0.02, 1.8);
    const plume = new THREE.Mesh(plumeGeo, mats.coreAmber);
    plume.position.set(xOff, -0.02, 3.55);
    root.add(pod, plume);
    plumes.push(plume);
  }

  // 5. Four streamlined lockable wing turret domes
  const podBaseGeo = new THREE.SphereGeometry(0.92, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
  const ringGeo = new THREE.TorusGeometry(0.75, 0.09, 8, 24);
  ringGeo.rotateX(Math.PI / 2);
  const capGeo = new THREE.OctahedronGeometry(0.58, 1);
  const turretOffsets = [
    new THREE.Vector3(-6.8, 0.85, 0.7),
    new THREE.Vector3(-3.5, 1.15, -1.2),
    new THREE.Vector3(3.5, 1.15, -1.2),
    new THREE.Vector3(6.8, 0.85, 0.7),
  ];

  const turrets = turretOffsets.map((pos, index) => {
    const tGroup = new THREE.Group();
    tGroup.position.copy(pos);
    root.add(tGroup);
    const base = new THREE.Mesh(podBaseGeo, mats.bossGoldPlate);
    const ring = new THREE.Mesh(ringGeo, mats.obsidianMetal);
    ring.position.y = 0.25;
    const cap = new THREE.Mesh(capGeo, mats.coreCoral);
    cap.position.y = 0.65;
    tGroup.add(base, ring, cap);
    return { index, group: tGroup, cap, ring, localOffset: pos.clone(), alive: true };
  });

  function update(dt, elapsed, bossState) {
    gyroOuter.rotation.x = Math.PI * 0.36 + Math.sin(elapsed * 0.9) * 0.24;
    gyroOuter.rotation.y = elapsed * 1.1;
    gyroInner.rotation.x = -Math.PI * 0.28 + Math.cos(elapsed * 1.1) * 0.22;
    gyroInner.rotation.y = -elapsed * 1.5;
    coreMesh.rotation.y = -elapsed * 1.6;
    coreMesh.scale.setScalar(bossState.exposed ? 1.24 + Math.sin(elapsed * 10) * 0.12 : 0.95);
    root.rotation.z = Math.sin(elapsed * 0.45) * -0.14;
    root.rotation.x = Math.cos(elapsed * 0.6) * 0.06;

    const flicker = 0.85 + Math.sin(elapsed * 28) * 0.2;
    for (const p of plumes) p.scale.z = flicker;

    if (mats.bossHull.userData.shader) {
      mats.bossHull.userData.shader.uniforms.uHitFlash.value = bossState.hitFlash ?? 0;
    }

    for (let i = 0; i < turrets.length; i += 1) {
      const alive = bossState.turrets[i].alive;
      turrets[i].alive = alive;
      turrets[i].cap.visible = alive;
      turrets[i].ring.rotation.z = elapsed * 2.5 + i;
    }
  }

  return { root, turrets, update };
}
