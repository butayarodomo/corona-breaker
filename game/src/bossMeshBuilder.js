// High-poly Hyperion-IX Flying Sky-Carrier Boss with 4 lockable wing turrets & giant rear thrusters.

import * as THREE from 'three';

export function buildSkyCarrierBoss(library) {
  const { mats } = library;
  const root = new THREE.Group();
  root.scale.setScalar(1.32);

  // 1. Massive swept super-wing hull
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -4.4);
  hullShape.lineTo(8.5, -0.8);
  hullShape.lineTo(7.4, 2.8);
  hullShape.lineTo(3.2, 1.9);
  hullShape.lineTo(2.4, 3.6);
  hullShape.lineTo(-2.4, 3.6);
  hullShape.lineTo(-3.2, 1.9);
  hullShape.lineTo(-7.4, 2.8);
  hullShape.lineTo(-8.5, -0.8);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.45,
    bevelEnabled: true,
    bevelThickness: 0.36,
    bevelSize: 0.32,
    bevelSegments: 4,
  });
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.translate(0, 0.7, 0);
  const centralHull = new THREE.Mesh(hullGeo, mats.bossHull);
  root.add(centralHull);

  // 2. Central dorsal reactor spire + exposed crystal core
  const spirePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(2.6, 0),
    new THREE.Vector2(2.1, 0.8),
    new THREE.Vector2(2.3, 1.2),
    new THREE.Vector2(1.4, 1.8),
    new THREE.Vector2(0.01, 2.0),
  ];
  const spireGeo = new THREE.LatheGeometry(spirePts, 32);
  const spire = new THREE.Mesh(spireGeo, mats.bossGoldPlate);
  spire.position.y = 0.7;
  root.add(spire);

  const coreGeo = new THREE.IcosahedronGeometry(1.45, 2);
  const coreMesh = new THREE.Mesh(coreGeo, mats.coreGold);
  coreMesh.position.set(0, 2.2, 0.4);
  root.add(coreMesh);

  // Counter-rotating gilded gyro ring
  const gyroGeo = new THREE.TorusGeometry(4.4, 0.22, 14, 56);
  const gyroRing = new THREE.Mesh(gyroGeo, mats.gildedBronze);
  gyroRing.position.set(0, 1.9, 0);
  root.add(gyroRing);

  // 3. Four colossal thrusters facing player (+Z)
  const thrGeo = new THREE.CylinderGeometry(0.65, 0.85, 1.8, 20);
  thrGeo.rotateX(Math.PI / 2);
  const glowGeo = new THREE.SphereGeometry(0.68, 16, 12);
  for (const xOff of [-3.4, -1.6, 1.6, 3.4]) {
    const pod = new THREE.Mesh(thrGeo, mats.obsidianMetal);
    pod.position.set(xOff, -0.1, 2.8);
    const glow = new THREE.Mesh(glowGeo, mats.coreAmber);
    glow.position.set(xOff, -0.1, 3.7);
    root.add(pod, glow);
  }

  // 4. Four lockable/destructible wing turret pods
  const podBaseGeo = new THREE.CylinderGeometry(0.95, 1.2, 1.0, 16);
  const capGeo = new THREE.OctahedronGeometry(0.65, 1);
  const turretOffsets = [
    new THREE.Vector3(-6.2, 0.9, 1.0),
    new THREE.Vector3(-3.3, 1.2, -1.2),
    new THREE.Vector3(3.3, 1.2, -1.2),
    new THREE.Vector3(6.2, 0.9, 1.0),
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
