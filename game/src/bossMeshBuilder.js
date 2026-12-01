// Realistic ATLAS-IX Airborne Command Fortress Boss (An-225 + E-3 AWACS + AC-130 inspired) with 4 CIWS turrets.

import * as THREE from 'three';

export function buildSkyCarrierBoss(library) {
  const { mats } = library;
  const root = new THREE.Group();
  root.scale.setScalar(1.22);

  // 1. Heavy pressurized transport fuselage (nose -6.8 .. tail +6.4) + radome nose + flight-deck canopy
  const fusePts = [
    new THREE.Vector2(0.45, -5.8), new THREE.Vector2(1.02, -4.6),
    new THREE.Vector2(1.36, -3.0), new THREE.Vector2(1.38, 2.2),
    new THREE.Vector2(0.96, 4.6), new THREE.Vector2(0.38, 6.2),
  ];
  const fuseGeo = new THREE.LatheGeometry(fusePts, 28);
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.scale(1.06, 0.96, 1.0);
  const fuselage = new THREE.Mesh(fuseGeo, mats.bossAirframe);
  root.add(fuselage);

  const nosePts = [new THREE.Vector2(0.02, -6.8), new THREE.Vector2(0.28, -6.35), new THREE.Vector2(0.46, -5.78)];
  const noseGeo = new THREE.LatheGeometry(nosePts, 20);
  noseGeo.rotateX(Math.PI / 2);
  noseGeo.scale(1.06, 0.96, 1.0);
  const radome = new THREE.Mesh(noseGeo, mats.radomeDark);
  root.add(radome);

  // Flight-deck multi-pane windscreen visor + lower cargo landing-gear sponsons
  const deckPod = new THREE.Mesh(new THREE.SphereGeometry(0.74, 18, 12).scale(1.15, 0.56, 2.2), mats.canopyGlass);
  deckPod.position.set(0, 0.86, -4.3);
  root.add(deckPod);

  const sponsonGeo = new THREE.CapsuleGeometry(0.28, 3.2, 6, 10);
  sponsonGeo.rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    const sp = new THREE.Mesh(sponsonGeo, mats.bossAirframe);
    sp.position.set(s * 1.26, -0.76, 0.4);
    root.add(sp);
  }

  // 2. High-mounted swept wings with realistic 3-deg anhedral droop
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -1.85);
  wingShape.lineTo(8.85, 0.65);
  wingShape.lineTo(8.85, 1.85);
  wingShape.lineTo(0, 1.75);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
  wingGeo.translate(0, 0, -0.12);
  wingGeo.rotateX(Math.PI / 2);

  for (const s of [-1, 1]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(s * 1.15, 0.72, 0.15);
    wPivot.rotation.z = -s * 0.04;
    const wing = new THREE.Mesh(wingGeo, mats.bossAirframe);
    if (s < 0) wing.scale.x = -1;
    const trimStripe = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.04, 0.34), mats.bossTrim);
    trimStripe.position.set(s * 4.5, 0.15, 0.35);
    trimStripe.rotation.y = -s * 0.24;
    wPivot.add(wing, trimStripe);
    root.add(wPivot);
  }

  // 3. Four underwing pylon-mounted high-bypass turbofan nacelles (cleanly suspended below wings)
  const podPylonGeo = new THREE.BoxGeometry(0.18, 0.68, 1.55);
  const cowlGeo = new THREE.CylinderGeometry(0.56, 0.52, 2.3, 20);
  cowlGeo.rotateX(Math.PI / 2);
  const fanGeo = new THREE.CircleGeometry(0.46, 18);
  const exhaustConeGeo = new THREE.ConeGeometry(0.38, 0.95, 16);
  exhaustConeGeo.rotateX(Math.PI / 2);

  for (const cfg of [{ x: -6.1, y: -0.04, z: 0.45 }, { x: -3.4, y: 0.08, z: -0.35 }, { x: 3.4, y: 0.08, z: -0.35 }, { x: 6.1, y: -0.04, z: 0.45 }]) {
    const strut = new THREE.Mesh(podPylonGeo, mats.ordnanceDark);
    strut.position.set(cfg.x, cfg.y + 0.42, cfg.z + 0.1);
    const cowl = new THREE.Mesh(cowlGeo, mats.bossAirframe);
    cowl.position.set(cfg.x, cfg.y, cfg.z);
    const intake = new THREE.Mesh(fanGeo, mats.intakeDark);
    intake.rotation.y = Math.PI;
    intake.position.set(cfg.x, cfg.y, cfg.z - 1.16);
    const nozzle = new THREE.Mesh(exhaustConeGeo, mats.titaniumNozzle);
    nozzle.position.set(cfg.x, cfg.y, cfg.z + 1.55);
    const throat = new THREE.Mesh(new THREE.CircleGeometry(0.24, 14), mats.coreAmber);
    throat.position.set(cfg.x, cfg.y, cfg.z + 1.16);
    root.add(strut, cowl, intake, nozzle, throat);
  }

  // 4. Dorsal AWACS rotodome mounted cleanly on twin solid structural struts
  const awacsGroup = new THREE.Group();
  awacsGroup.position.set(0, 2.38, 1.05);
  const discPts = [new THREE.Vector2(0.01, -0.2), new THREE.Vector2(1.4, -0.18), new THREE.Vector2(2.35, -0.04), new THREE.Vector2(2.35, 0.04), new THREE.Vector2(1.4, 0.18), new THREE.Vector2(0.01, 0.2)];
  const disc = new THREE.Mesh(new THREE.LatheGeometry(discPts, 32), mats.bossRadome);
  const arrayBar = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 0.55), mats.ordnanceDark);
  awacsGroup.add(disc, arrayBar);
  root.add(awacsGroup);

  const strutGeo = new THREE.BoxGeometry(0.16, 1.25, 0.68);
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(strutGeo, mats.ordnanceDark);
    st.position.set(s * 0.44, 1.78, 1.05);
    st.rotation.z = s * 0.18;
    root.add(st);
  }

  // 5. Massive An-225 style swept H-tail (horizontal stabilizer + endplate vertical fins)
  const htShape = new THREE.Shape();
  htShape.moveTo(0, -0.68);
  htShape.lineTo(4.12, 0.1);
  htShape.lineTo(4.12, 1.05);
  htShape.lineTo(0, 0.62);
  htShape.closePath();
  const hTailGeo = new THREE.ExtrudeGeometry(htShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  hTailGeo.translate(0, 0, -0.07);
  hTailGeo.rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    const ht = new THREE.Mesh(hTailGeo, mats.bossAirframe);
    if (s < 0) ht.scale.x = -1;
    ht.position.set(0, 0.56, 4.95);
    root.add(ht);
  }

  const finShape = new THREE.Shape();
  finShape.moveTo(-0.65, -0.22);
  finShape.lineTo(0.65, -0.22);
  finShape.lineTo(1.15, 2.0);
  finShape.lineTo(0.15, 2.0);
  finShape.closePath();
  const tailFinGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  tailFinGeo.translate(0, 0, -0.07);
  tailFinGeo.rotateY(-Math.PI / 2);

  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(tailFinGeo, mats.bossTrim);
    fin.position.set(s * 4.08, 0.66, 5.52);
    root.add(fin);
  }

  // 6. Four armored wing-mounted CIWS turret pods (matching wing upper surface height cleanly)
  const podBaseGeo = new THREE.SphereGeometry(0.68, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const ringGeo = new THREE.CylinderGeometry(0.46, 0.52, 0.28, 16);
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.065, 1.05, 8);
  barrelGeo.rotateX(Math.PI / 2);
  const capGeo = new THREE.SphereGeometry(0.38, 14, 10);

  const turretOffsets = [
    new THREE.Vector3(-7.5, 0.48, 0.55),
    new THREE.Vector3(-4.4, 0.6, -0.58),
    new THREE.Vector3(4.4, 0.6, -0.58),
    new THREE.Vector3(7.5, 0.48, 0.55),
  ];

  const turrets = turretOffsets.map((pos, index) => {
    const tGroup = new THREE.Group();
    tGroup.position.copy(pos);
    root.add(tGroup);
    const base = new THREE.Mesh(podBaseGeo, mats.ordnanceDark);
    const ring = new THREE.Mesh(ringGeo, mats.bossTrim);
    ring.position.y = 0.25;
    for (const bx of [-0.14, 0.14]) {
      const gun = new THREE.Mesh(barrelGeo, mats.titaniumNozzle);
      gun.position.set(bx, 0.04, -0.52);
      ring.add(gun);
    }
    const cap = new THREE.Mesh(capGeo, mats.coreCoral);
    cap.position.y = 0.52;
    tGroup.add(base, ring, cap);
    return { index, group: tGroup, cap, ring, localOffset: pos.clone(), alive: true };
  });

  function update(dt, elapsed, bossState) {
    awacsGroup.rotation.y = elapsed * 0.85;
    root.rotation.z = Math.sin(elapsed * 0.45) * -0.11;
    root.rotation.x = Math.cos(elapsed * 0.6) * 0.05;

    if (mats.bossAirframe.userData.shader) {
      mats.bossAirframe.userData.shader.uniforms.uHitFlash.value = bossState.hitFlash ?? 0;
    }

    for (let i = 0; i < turrets.length; i += 1) {
      const alive = bossState.turrets[i].alive;
      turrets[i].alive = alive;
      turrets[i].cap.visible = alive;
      turrets[i].ring.rotation.y = Math.sin(elapsed * 1.4 + i) * 0.45;
    }
  }

  return { root, turrets, update };
}
