// 4 distinct high-poly enemy aircraft builders (Viper, Gunship, Sniper, Bomber) for aerial dogfights.

import * as THREE from 'three';

function createSharedAircraftGeometries() {
  // Viper: aggressive crimson forward-swept interceptor
  const viperShape = new THREE.Shape();
  viperShape.moveTo(0, -1.6);
  viperShape.lineTo(1.45, 0.65);
  viperShape.lineTo(0.48, 0.42);
  viperShape.lineTo(0, 1.05);
  viperShape.lineTo(-0.48, 0.42);
  viperShape.lineTo(-1.45, 0.65);
  viperShape.closePath();
  const viperGeo = new THREE.ExtrudeGeometry(viperShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 4,
  });
  viperGeo.rotateX(Math.PI / 2);

  // Gunship: heavy twin-boom amber assault craft
  const gunCoreGeo = new THREE.CylinderGeometry(0.65, 0.85, 2.2, 20);
  gunCoreGeo.rotateX(Math.PI / 2);
  const gunWingGeo = new THREE.BoxGeometry(3.8, 0.22, 1.05);
  const gunPodGeo = new THREE.CylinderGeometry(0.32, 0.36, 2.4, 16);
  gunPodGeo.rotateX(Math.PI / 2);

  // Sniper: emerald twin-prong supersonic rail-interceptor
  const sniperBodyGeo = new THREE.ConeGeometry(0.62, 2.9, 18);
  sniperBodyGeo.rotateX(-Math.PI / 2);
  const sniperProngGeo = new THREE.BoxGeometry(0.22, 0.26, 2.6);
  const sniperRingGeo = new THREE.TorusGeometry(0.46, 0.07, 10, 24);

  // Bomber: violet stealth flying wing with dorsal radar ring
  const bomberShape = new THREE.Shape();
  bomberShape.moveTo(0, -1.35);
  bomberShape.lineTo(2.55, 0.45);
  bomberShape.lineTo(2.25, 1.15);
  bomberShape.lineTo(0.85, 0.72);
  bomberShape.lineTo(0, 1.2);
  bomberShape.lineTo(-0.85, 0.72);
  bomberShape.lineTo(-2.25, 1.15);
  bomberShape.lineTo(-2.55, 0.45);
  bomberShape.closePath();
  const bomberGeo = new THREE.ExtrudeGeometry(bomberShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  bomberGeo.rotateX(Math.PI / 2);

  const thrusterGeo = new THREE.SphereGeometry(0.36, 14, 12);
  const radarGeo = new THREE.TorusGeometry(0.75, 0.09, 10, 28);
  radarGeo.rotateX(Math.PI / 2);

  return {
    viperGeo,
    gunCoreGeo,
    gunWingGeo,
    gunPodGeo,
    sniperBodyGeo,
    sniperProngGeo,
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
    const hull = new THREE.Mesh(geo.viperGeo, mats.enemyShellCoral);
    root.add(hull);
    const engine = new THREE.Mesh(geo.thrusterGeo, mats.coreCoral);
    engine.position.set(0, 0.08, 0.95);
    root.add(engine);
    root.scale.setScalar(1.22);
    return {
      root,
      animate(elapsed, e) {
        hull.rotation.z = Math.sin(elapsed * 3.5 + e.phase) * 0.35;
      },
    };
  }

  function buildGunship() {
    const root = new THREE.Group();
    const core = new THREE.Mesh(geo.gunCoreGeo, mats.obsidianMetal);
    const wing = new THREE.Mesh(geo.gunWingGeo, mats.enemyShellAmber);
    root.add(core, wing);
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(geo.gunPodGeo, mats.enemyShellAmber);
      pod.position.set(side * 1.55, 0, 0.2);
      const glow = new THREE.Mesh(geo.thrusterGeo, mats.coreAmber);
      glow.position.set(side * 1.55, 0, 1.35);
      root.add(pod, glow);
    }
    const dorsal = new THREE.Mesh(geo.thrusterGeo, mats.coreAmber);
    dorsal.position.set(0, 0.65, 0);
    root.add(dorsal);
    root.scale.setScalar(1.18);
    return {
      root,
      animate(elapsed, e) {
        root.rotation.z = Math.sin(elapsed * 2.0 + e.phase) * 0.22;
      },
    };
  }

  function buildSniper() {
    const root = new THREE.Group();
    const body = new THREE.Mesh(geo.sniperBodyGeo, mats.enemyShellLime);
    root.add(body);
    for (const side of [-1, 1]) {
      const prong = new THREE.Mesh(geo.sniperProngGeo, mats.obsidianMetal);
      prong.position.set(side * 0.56, 0, -0.55);
      root.add(prong);
    }
    const coil = new THREE.Mesh(geo.sniperRingGeo, mats.coreLime);
    coil.position.set(0, 0, -0.4);
    root.add(coil);
    root.scale.setScalar(1.25);
    return {
      root,
      animate(elapsed, e) {
        coil.scale.setScalar(1 + (e.chargeProgress ?? 0) * 0.45);
      },
    };
  }

  function buildBomber() {
    const root = new THREE.Group();
    const wing = new THREE.Mesh(geo.bomberGeo, mats.enemyShellViolet);
    const radar = new THREE.Mesh(geo.radarGeo, mats.gildedBronze);
    radar.position.set(0, 0.48, 0.1);
    const core = new THREE.Mesh(geo.thrusterGeo, mats.coreViolet);
    core.position.set(0, 0.2, 0.85);
    core.scale.setScalar(1.3);
    root.add(wing, radar, core);
    root.scale.setScalar(1.18);
    return {
      root,
      animate(elapsed, e) {
        radar.rotation.z = elapsed * 2.5 + e.phase;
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
