// 4 distinct high-poly enemy chassis builders (Dart, Bastion, Lancer, Weaver) with shared geometries.

import * as THREE from 'three';

function createSharedGeometries() {
  // Dart: forward-swept needle blade wing
  const dartShape = new THREE.Shape();
  dartShape.moveTo(0, -1.25);
  dartShape.lineTo(0.95, 0.65);
  dartShape.lineTo(0.32, 0.35);
  dartShape.lineTo(0, 0.85);
  dartShape.lineTo(-0.32, 0.35);
  dartShape.lineTo(-0.95, 0.65);
  dartShape.closePath();
  const dartHullGeo = new THREE.ExtrudeGeometry(dartShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 4,
  });
  dartHullGeo.rotateX(Math.PI / 2);
  dartHullGeo.translate(0, 0.14, 0);

  // Bastion: heavy lathe reactor drum + 3 rotating blast shields
  const drumPts = [
    new THREE.Vector2(0.01, -0.45),
    new THREE.Vector2(0.88, -0.45),
    new THREE.Vector2(1.06, -0.15),
    new THREE.Vector2(1.06, 0.25),
    new THREE.Vector2(0.75, 0.52),
    new THREE.Vector2(0.01, 0.55),
  ];
  const bastionDrumGeo = new THREE.LatheGeometry(drumPts, 28);
  const shieldArcShape = new THREE.Shape();
  shieldArcShape.absarc(0, 0, 1.48, -0.48, 0.48, false);
  shieldArcShape.absarc(0, 0, 1.15, 0.48, -0.48, true);
  shieldArcShape.closePath();
  const bastionShieldGeo = new THREE.ExtrudeGeometry(shieldArcShape, {
    depth: 0.55,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 16,
  });
  bastionShieldGeo.rotateX(Math.PI / 2);
  bastionShieldGeo.translate(0, 0.28, 0);

  // Lancer: elongated railgun chassis
  const lancerBodyGeo = new THREE.CylinderGeometry(0.45, 0.62, 1.35, 20);
  lancerBodyGeo.rotateX(Math.PI / 2);
  const lancerProngGeo = new THREE.BoxGeometry(0.18, 0.24, 1.9);
  const lancerCoilGeo = new THREE.TorusGeometry(0.32, 0.06, 10, 24);

  // Weaver: 4-petal curved lotus ring
  const weaverRingGeo = new THREE.TorusGeometry(1.12, 0.11, 12, 36);
  weaverRingGeo.rotateX(Math.PI / 2);
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.48, 0.55, 0, 1.18);
  petalShape.quadraticCurveTo(-0.48, 0.55, 0, 0);
  const weaverPetalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  weaverPetalGeo.rotateX(Math.PI / 2);

  const coreSphereGeo = new THREE.OctahedronGeometry(0.42, 1);
  const shadowGeo = new THREE.CircleGeometry(1.15, 24);
  shadowGeo.rotateX(-Math.PI / 2);

  return {
    dartHullGeo,
    bastionDrumGeo,
    bastionShieldGeo,
    lancerBodyGeo,
    lancerProngGeo,
    lancerCoilGeo,
    weaverRingGeo,
    weaverPetalGeo,
    coreSphereGeo,
    shadowGeo,
  };
}

export function createEnemyMeshFactory(library) {
  const { mats } = library;
  const geo = createSharedGeometries();

  function buildDart() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = 0.85;
    root.add(body);

    const hull = new THREE.Mesh(geo.dartHullGeo, mats.enemyShellCoral);
    hull.castShadow = true;
    body.add(hull);

    const core = new THREE.Mesh(geo.coreSphereGeo, mats.coreCoral);
    core.scale.set(0.65, 0.55, 0.85);
    core.position.set(0, 0.18, -0.15);
    body.add(core);

    const shadow = new THREE.Mesh(geo.shadowGeo, mats.contactShadow);
    shadow.position.y = 0.03;
    shadow.scale.setScalar(0.85);
    root.add(shadow);

    return {
      root,
      animate(elapsed, enemy) {
        body.position.y = 0.85 + Math.sin(elapsed * 5 + enemy.phase) * 0.1;
        body.rotation.z = Math.sin(elapsed * 4 + enemy.phase) * 0.18;
      },
    };
  }

  function buildBastion() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = 0.95;
    root.add(body);

    const drum = new THREE.Mesh(geo.bastionDrumGeo, mats.obsidianMetal);
    drum.castShadow = true;
    body.add(drum);

    const core = new THREE.Mesh(geo.coreSphereGeo, mats.coreAmber);
    core.position.y = 0.55;
    core.scale.setScalar(1.25);
    body.add(core);

    const shieldRing = new THREE.Group();
    for (let i = 0; i < 3; i += 1) {
      const shield = new THREE.Mesh(geo.bastionShieldGeo, mats.enemyShellAmber);
      shield.rotation.y = (i / 3) * Math.PI * 2;
      shield.castShadow = true;
      shieldRing.add(shield);
    }
    body.add(shieldRing);

    const shadow = new THREE.Mesh(geo.shadowGeo, mats.contactShadow);
    shadow.position.y = 0.03;
    shadow.scale.setScalar(1.32);
    root.add(shadow);

    return {
      root,
      animate(elapsed, enemy) {
        shieldRing.rotation.y = elapsed * 1.45 + enemy.phase;
        core.rotation.y = -elapsed * 2.2;
        body.position.y = 0.95 + Math.sin(elapsed * 2.8 + enemy.phase) * 0.08;
      },
    };
  }

  function buildLancer() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = 0.92;
    root.add(body);

    const fuselage = new THREE.Mesh(geo.lancerBodyGeo, mats.enemyShellLime);
    fuselage.position.z = 0.25;
    fuselage.castShadow = true;
    body.add(fuselage);

    for (const side of [-1, 1]) {
      const prong = new THREE.Mesh(geo.lancerProngGeo, mats.obsidianMetal);
      prong.position.set(side * 0.44, 0.02, -0.55);
      prong.castShadow = true;
      body.add(prong);
    }

    const coils = [];
    for (let i = 0; i < 3; i += 1) {
      const coil = new THREE.Mesh(geo.lancerCoilGeo, mats.coreLime);
      coil.position.set(0, 0.02, -0.2 - i * 0.45);
      body.add(coil);
      coils.push(coil);
    }

    const shadow = new THREE.Mesh(geo.shadowGeo, mats.contactShadow);
    shadow.position.y = 0.03;
    shadow.scale.set(0.95, 1, 1.35);
    root.add(shadow);

    return {
      root,
      animate(elapsed, enemy) {
        const charge = enemy.chargeProgress ?? 0;
        for (let i = 0; i < coils.length; i += 1) {
          const s = 1 + charge * 0.45 + Math.sin(elapsed * 8 + i) * 0.06;
          coils[i].scale.setScalar(s);
        }
        body.position.y = 0.92 + Math.sin(elapsed * 3.4 + enemy.phase) * 0.07;
      },
    };
  }

  function buildWeaver() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = 1.05;
    root.add(body);

    const ring = new THREE.Mesh(geo.weaverRingGeo, mats.gildedBronze);
    ring.castShadow = true;
    body.add(ring);

    const petalCrown = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const petal = new THREE.Mesh(geo.weaverPetalGeo, mats.enemyShellViolet);
      petal.rotation.y = (i / 4) * Math.PI * 2;
      petal.castShadow = true;
      petalCrown.add(petal);
    }
    body.add(petalCrown);

    const core = new THREE.Mesh(geo.coreSphereGeo, mats.coreViolet);
    core.scale.setScalar(1.3);
    body.add(core);

    const shadow = new THREE.Mesh(geo.shadowGeo, mats.contactShadow);
    shadow.position.y = 0.03;
    shadow.scale.setScalar(1.2);
    root.add(shadow);

    return {
      root,
      animate(elapsed, enemy) {
        petalCrown.rotation.y = elapsed * 2.1 + enemy.phase;
        core.rotation.x = elapsed * 1.7;
        core.rotation.y = -elapsed * 2.4;
        body.position.y = 1.05 + Math.sin(elapsed * 3.8 + enemy.phase) * 0.12;
      },
    };
  }

  function create(type) {
    switch (type) {
      case 'bastion':
        return buildBastion();
      case 'lancer':
        return buildLancer();
      case 'weaver':
        return buildWeaver();
      case 'dart':
      default:
        return buildDart();
    }
  }

  function dispose() {
    for (const g of Object.values(geo)) g.dispose();
  }

  return { create, dispose };
}
