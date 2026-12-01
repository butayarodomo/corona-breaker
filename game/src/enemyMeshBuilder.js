// Fluid aerodynamic enemy aircraft (Viper, Gunship, Sniper, Bomber) with velocity turn-banking.

import * as THREE from 'three';

function createSharedAircraftGeometries() {
  // Viper: sleek curved crimson interceptor
  const viperShape = new THREE.Shape();
  viperShape.moveTo(0, -1.75);
  viperShape.quadraticCurveTo(0.42, -0.75, 1.55, 0.72);
  viperShape.lineTo(1.25, 1.02);
  viperShape.quadraticCurveTo(0.45, 0.55, 0, 1.15);
  viperShape.quadraticCurveTo(-0.45, 0.55, -1.25, 1.02);
  viperShape.lineTo(-1.55, 0.72);
  viperShape.quadraticCurveTo(-0.42, -0.75, 0, -1.75);
  const viperGeo = new THREE.ExtrudeGeometry(viperShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 4,
    curveSegments: 12,
  });
  viperGeo.rotateX(Math.PI / 2);

  // Gunship: swept twin-nacelle assault craft
  const gunBodyShape = new THREE.Shape();
  gunBodyShape.moveTo(0, -1.5);
  gunBodyShape.quadraticCurveTo(0.85, -0.5, 2.05, 0.45);
  gunBodyShape.lineTo(1.85, 0.95);
  gunBodyShape.lineTo(0.48, 0.65);
  gunBodyShape.lineTo(0, 1.15);
  gunBodyShape.lineTo(-0.48, 0.65);
  gunBodyShape.lineTo(-1.85, 0.95);
  gunBodyShape.lineTo(-2.05, 0.45);
  gunBodyShape.quadraticCurveTo(-0.85, -0.5, 0, -1.5);
  const gunWingGeo = new THREE.ExtrudeGeometry(gunBodyShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 12,
  });
  gunWingGeo.rotateX(Math.PI / 2);
  const gunPodGeo = new THREE.CylinderGeometry(0.28, 0.36, 2.1, 18);
  gunPodGeo.rotateX(Math.PI / 2);

  // Sniper: needle-nose rail interceptor
  const sniperBodyGeo = new THREE.ConeGeometry(0.55, 3.1, 20);
  sniperBodyGeo.rotateX(-Math.PI / 2);
  const sniperWingShape = new THREE.Shape();
  sniperWingShape.moveTo(0, -0.8);
  sniperWingShape.quadraticCurveTo(0.95, 0.2, 1.4, 1.1);
  sniperWingShape.lineTo(0.35, 0.85);
  sniperWingShape.lineTo(-0.35, 0.85);
  sniperWingShape.lineTo(-1.4, 1.1);
  sniperWingShape.quadraticCurveTo(-0.95, 0.2, 0, -0.8);
  const sniperWingGeo = new THREE.ExtrudeGeometry(sniperWingShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 10,
  });
  sniperWingGeo.rotateX(Math.PI / 2);
  const sniperRingGeo = new THREE.TorusGeometry(0.46, 0.065, 10, 24);

  // Bomber: curved stealth flying-wing missile carrier
  const bomberShape = new THREE.Shape();
  bomberShape.moveTo(0, -1.45);
  bomberShape.quadraticCurveTo(1.25, -0.45, 2.75, 0.65);
  bomberShape.lineTo(2.35, 1.22);
  bomberShape.quadraticCurveTo(1.15, 0.72, 0.55, 1.1);
  bomberShape.lineTo(0, 1.25);
  bomberShape.lineTo(-0.55, 1.1);
  bomberShape.quadraticCurveTo(-1.15, 0.72, -2.35, 1.22);
  bomberShape.lineTo(-2.75, 0.65);
  bomberShape.quadraticCurveTo(-1.25, -0.45, 0, -1.45);
  const bomberGeo = new THREE.ExtrudeGeometry(bomberShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 12,
  });
  bomberGeo.rotateX(Math.PI / 2);

  const thrusterGeo = new THREE.ConeGeometry(0.28, 0.95, 14);
  thrusterGeo.rotateX(Math.PI / 2);
  const radarGeo = new THREE.TorusGeometry(0.72, 0.08, 10, 28);
  radarGeo.rotateX(Math.PI / 2);

  return {
    viperGeo,
    gunWingGeo,
    gunPodGeo,
    sniperBodyGeo,
    sniperWingGeo,
    sniperRingGeo,
    bomberGeo,
    thrusterGeo,
    radarGeo,
  };
}

export function createEnemyMeshFactory(library) {
  const { mats } = library;
  const geo = createSharedAircraftGeometries();

  function buildViper() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const hull = new THREE.Mesh(geo.viperGeo, mats.enemyShellCoral);
    const engine = new THREE.Mesh(geo.thrusterGeo, mats.coreCoral);
    engine.position.set(0, 0.08, 1.25);
    body.add(hull, engine);
    root.add(body);
    root.scale.setScalar(1.26);
    return {
      root,
      animate(elapsed, e) {
        const bank = -(e.vx ?? 0) * 0.065 + Math.sin(elapsed * 3.0 + e.phase) * 0.14;
        body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bank, 0.14);
      },
    };
  }

  function buildGunship() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const wing = new THREE.Mesh(geo.gunWingGeo, mats.enemyShellAmber);
    body.add(wing);
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(geo.gunPodGeo, mats.obsidianMetal);
      pod.position.set(side * 1.4, 0.04, 0.15);
      const glow = new THREE.Mesh(geo.thrusterGeo, mats.coreAmber);
      glow.position.set(side * 1.4, 0.04, 1.45);
      body.add(pod, glow);
    }
    root.add(body);
    root.scale.setScalar(1.22);
    return {
      root,
      animate(elapsed, e) {
        const bank = -(e.vx ?? 0) * 0.05 + Math.sin(elapsed * 2.0 + e.phase) * 0.1;
        body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bank, 0.12);
      },
    };
  }

  function buildSniper() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const hull = new THREE.Mesh(geo.sniperBodyGeo, mats.enemyShellLime);
    const wing = new THREE.Mesh(geo.sniperWingGeo, mats.obsidianMetal);
    const coil = new THREE.Mesh(geo.sniperRingGeo, mats.coreLime);
    coil.position.set(0, 0, -0.35);
    body.add(hull, wing, coil);
    root.add(body);
    root.scale.setScalar(1.25);
    return {
      root,
      animate(elapsed, e) {
        coil.scale.setScalar(1 + (e.chargeProgress ?? 0) * 0.48);
        const bank = -(e.vx ?? 0) * 0.055;
        body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bank, 0.14);
      },
    };
  }

  function buildBomber() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const wing = new THREE.Mesh(geo.bomberGeo, mats.enemyShellViolet);
    const radar = new THREE.Mesh(geo.radarGeo, mats.gildedBronze);
    radar.position.set(0, 0.48, 0.1);
    const engine = new THREE.Mesh(geo.thrusterGeo, mats.coreViolet);
    engine.position.set(0, 0.15, 1.3);
    engine.scale.setScalar(1.3);
    body.add(wing, radar, engine);
    root.add(body);
    root.scale.setScalar(1.2);
    return {
      root,
      animate(elapsed, e) {
        radar.rotation.z = elapsed * 2.5 + e.phase;
        const bank = -(e.vx ?? 0) * 0.045;
        body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bank, 0.1);
      },
    };
  }

  function create(type) {
    switch (type) {
      case 'gunship':
        return buildGunship();
      case 'sniper':
        return buildSniper();
      case 'bomber':
        return buildBomber();
      case 'viper':
      default:
        return buildViper();
    }
  }

  function dispose() {
    for (const g of Object.values(geo)) g.dispose();
  }

  return { create, dispose };
}
