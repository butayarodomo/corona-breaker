// High-poly Hyperion-IX Solar Dreadnought Boss with 4 articulated destructible wing turrets.

import * as THREE from 'three';

export function buildDreadnoughtBoss(library) {
  const { mats } = library;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.55;
  root.add(body);

  // 1. Central octagonal fortress hull
  const octShape = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const r = i % 2 === 0 ? 3.2 : 2.65;
    if (i === 0) octShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else octShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  octShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(octShape, {
    depth: 0.9,
    bevelEnabled: true,
    bevelThickness: 0.28,
    bevelSize: 0.25,
    bevelSegments: 4,
  });
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.translate(0, 0.45, 0);
  const centralHull = new THREE.Mesh(hullGeo, mats.bossHull);
  centralHull.castShadow = true;
  body.add(centralHull);

  // 2. Stepped lathe reactor crown + exposed glowing crystal core
  const crownPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(2.05, 0),
    new THREE.Vector2(1.65, 0.55),
    new THREE.Vector2(1.85, 0.8),
    new THREE.Vector2(1.15, 1.15),
    new THREE.Vector2(0.01, 1.25),
  ];
  const crownGeo = new THREE.LatheGeometry(crownPts, 32);
  const crown = new THREE.Mesh(crownGeo, mats.bossGoldPlate);
  crown.position.y = 0.45;
  crown.castShadow = true;
  body.add(crown);

  const coreGeo = new THREE.IcosahedronGeometry(1.15, 2);
  const coreMesh = new THREE.Mesh(coreGeo, mats.coreGold);
  coreMesh.position.y = 1.65;
  body.add(coreMesh);

  // 3. Counter-rotating gilded gyroscope rings
  const ring1Geo = new THREE.TorusGeometry(3.85, 0.16, 14, 56);
  const ring1 = new THREE.Mesh(ring1Geo, mats.gildedBronze);
  ring1.rotation.x = Math.PI / 2;
  body.add(ring1);

  const ring2Geo = new THREE.TorusGeometry(2.7, 0.13, 14, 48);
  const ring2 = new THREE.Mesh(ring2Geo, mats.bossGoldPlate);
  ring2.position.y = 1.45;
  body.add(ring2);

  // 4. Four articulated wing turret pods on beveled struts
  const strutShape = new THREE.Shape();
  strutShape.moveTo(0, -0.55);
  strutShape.lineTo(2.4, -0.35);
  strutShape.lineTo(2.4, 0.35);
  strutShape.lineTo(0, 0.55);
  strutShape.closePath();
  const strutGeo = new THREE.ExtrudeGeometry(strutShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  strutGeo.rotateX(Math.PI / 2);

  const podGeo = new THREE.CylinderGeometry(0.72, 0.92, 0.85, 16);
  const barrelGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.45, 12);
  barrelGeo.rotateX(Math.PI / 2);
  const turretCapGeo = new THREE.OctahedronGeometry(0.45, 1);

  const turretOffsets = [
    { angle: Math.PI * 0.22, dist: 4.55 },
    { angle: Math.PI * 0.78, dist: 4.55 },
    { angle: Math.PI * 1.22, dist: 4.55 },
    { angle: Math.PI * 1.78, dist: 4.55 },
  ];

  const turrets = turretOffsets.map((cfg, idx) => {
    const strut = new THREE.Mesh(strutGeo, mats.obsidianMetal);
    strut.rotation.y = -cfg.angle;
    strut.position.set(Math.cos(cfg.angle) * 2.1, 0.15, Math.sin(cfg.angle) * 2.1);
    strut.castShadow = true;
    body.add(strut);

    const turretGroup = new THREE.Group();
    turretGroup.position.set(Math.cos(cfg.angle) * cfg.dist, 0.4, Math.sin(cfg.angle) * cfg.dist);
    body.add(turretGroup);

    const pod = new THREE.Mesh(podGeo, mats.bossGoldPlate);
    pod.castShadow = true;
    turretGroup.add(pod);

    const head = new THREE.Group();
    head.position.y = 0.42;
    turretGroup.add(head);

    const cap = new THREE.Mesh(turretCapGeo, mats.coreCoral);
    head.add(cap);

    for (const s of [-0.28, 0.28]) {
      const barrel = new THREE.Mesh(barrelGeo, mats.obsidianMetal);
      barrel.position.set(s, 0, -0.78);
      head.add(barrel);
    }

    return {
      index: idx,
      group: turretGroup,
      head,
      cap,
      localOffset: turretGroup.position.clone(),
      alive: true,
    };
  });

  // Contact shadow disc
  const shadowGeo = new THREE.CircleGeometry(4.9, 40);
  shadowGeo.rotateX(-Math.PI / 2);
  const contactShadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  contactShadow.position.y = 0.04;
  root.add(contactShadow);

  function update(dt, elapsed, bossState) {
    body.position.y = 1.55 + Math.sin(elapsed * 2.1) * 0.18;
    ring1.rotation.z = elapsed * 0.65;
    ring2.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 0.9) * 0.25;
    ring2.rotation.y = -elapsed * 1.1;

    const corePulse = bossState.exposed ? 1.18 + Math.sin(elapsed * 10) * 0.12 : 0.92;
    coreMesh.scale.setScalar(corePulse);
    coreMesh.rotation.y = elapsed * 1.8;

    if (mats.bossHull.userData.shader) {
      mats.bossHull.userData.shader.uniforms.uHitFlash.value = bossState.hitFlash ?? 0;
    }

    for (let i = 0; i < turrets.length; i += 1) {
      const t = turrets[i];
      const tData = bossState.turrets[i];
      t.alive = tData.alive;
      t.cap.visible = tData.alive;
      t.head.visible = tData.alive;
      if (tData.alive) {
        t.head.rotation.y = tData.aimAngle - root.rotation.y;
      }
    }
  }

  return { root, turrets, update };
}
