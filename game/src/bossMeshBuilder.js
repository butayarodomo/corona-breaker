// Curved aerodynamic Hyperion-IX Flying Sky-Carrier Boss with stepped hull & 4 lockable turrets.

import * as THREE from 'three';

export function buildSkyCarrierBoss(library) {
  const { mats } = library;
  const root = new THREE.Group();
  root.scale.setScalar(1.32);

  // 1. Curved swept flying-wing super-hull
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -4.6);
  hullShape.quadraticCurveTo(4.2, -2.8, 9.2, 0.4);
  hullShape.quadraticCurveTo(8.4, 2.5, 6.8, 3.1);
  hullShape.quadraticCurveTo(3.4, 1.8, 2.2, 3.7);
  hullShape.lineTo(-2.2, 3.7);
  hullShape.quadraticCurveTo(-3.4, 1.8, -6.8, 3.1);
  hullShape.quadraticCurveTo(-8.4, 2.5, -9.2, 0.4);
  hullShape.quadraticCurveTo(-4.2, -2.8, 0, -4.6);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.35,
    bevelEnabled: true,
    bevelThickness: 0.36,
    bevelSize: 0.32,
    bevelSegments: 4,
    curveSegments: 16,
  });
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.translate(0, 0.65, 0);
  const centralHull = new THREE.Mesh(hullGeo, mats.bossHull);
  root.add(centralHull);

  // 2. Stepped Lathe reactor dome + crystal core + gyro ring
  const spirePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(2.6, 0),
    new THREE.Vector2(2.1, 0.75),
    new THREE.Vector2(2.3, 1.15),
    new THREE.Vector2(1.4, 1.75),
    new THREE.Vector2(0.01, 1.95),
  ];
  const spireGeo = new THREE.LatheGeometry(spirePts, 32);
  const spire = new THREE.Mesh(spireGeo, mats.bossGoldPlate);
  spire.position.y = 0.65;
  root.add(spire);

  const coreGeo = new THREE.IcosahedronGeometry(1.4, 2);
  const coreMesh = new THREE.Mesh(coreGeo, mats.coreGold);
  coreMesh.position.set(0, 2.1, 0.4);
  root.add(coreMesh);

  const gyroGeo = new THREE.TorusGeometry(4.3, 0.2, 14, 56);
  const gyroRing = new THREE.Mesh(gyroGeo, mats.gildedBronze);
  gyroRing.position.set(0, 1.9, 0);
  root.add(gyroRing);

  // Canted swept twin dorsal tails
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(1.6, 0);
  tailShape.lineTo(2.4, 2.2);
  tailShape.lineTo(0.8, 2.2);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 });
  tailGeo.rotateY(Math.PI / 2);
  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(tailGeo, mats.bossGoldPlate);
    tail.position.set(side * 2.2, 0.7, 1.5);
    tail.rotation.z = -side * 0.38;
    root.add(tail);
  }

  // 3. Four thrusters facing player (+Z) with tapered exhaust cones
  const thrGeo = new THREE.CylinderGeometry(0.65, 0.85, 1.8, 20);
  thrGeo.rotateX(Math.PI / 2);
  const glowGeo = new THREE.ConeGeometry(0.66, 2.1, 18);
  glowGeo.rotateX(Math.PI / 2);
  for (const xOff of [-3.4, -1.6, 1.6, 3.4]) {
    const pod = new THREE.Mesh(thrGeo, mats.obsidianMetal);
    pod.position.set(xOff, -0.1, 2.8);
    const glow = new THREE.Mesh(glowGeo, mats.coreAmber);
    glow.position.set(xOff, -0.1, 4.3);
    root.add(pod, glow);
  }

  // 4. Four lockable/destructible wing turret pods
  const podBaseGeo = new THREE.CylinderGeometry(0.95, 1.2, 1.0, 16);
  const capGeo = new THREE.OctahedronGeometry(0.65, 1);
  const turretOffsets = [
    new THREE.Vector3(-6.4, 0.9, 1.1),
    new THREE.Vector3(-3.3, 1.2, -1.2),
    new THREE.Vector3(3.3, 1.2, -1.2),
    new THREE.Vector3(6.4, 0.9, 1.1),
  ];

  const turrets = turretOffsets.map((pos, index) => {
    const tGroup = new THREE.Group();
    tGroup.position.copy(pos);
    root.add(tGroup);

    const base = new THREE.Mesh(podBaseGeo, mats.bossGoldPlate);
    const cap = new THREE.Mesh(capGeo, mats.coreCoral);
    cap.position.y = 0.72;
    tGroup.add(base, cap);
    return { index, group: tGroup, cap, localOffset: pos.clone(), alive: true };
  });

  function update(dt, elapsed, bossState) {
    gyroRing.rotation.x = Math.PI * 0.38 + Math.sin(elapsed * 0.9) * 0.25;
    gyroRing.rotation.y = elapsed * 1.1;
    coreMesh.rotation.y = -elapsed * 1.6;
    coreMesh.scale.setScalar(bossState.exposed ? 1.22 + Math.sin(elapsed * 10) * 0.12 : 0.95);
    root.rotation.z = Math.sin(elapsed * 0.45) * -0.14;

    if (mats.bossHull.userData.shader) {
      mats.bossHull.userData.shader.uniforms.uHitFlash.value = bossState.hitFlash ?? 0;
    }

    for (let i = 0; i < turrets.length; i += 1) {
      const alive = bossState.turrets[i].alive;
      turrets[i].alive = alive;
      turrets[i].cap.visible = alive;
    }
  }

  return { root, turrets, update };
}
