// Organic sunlit archipelago & dynamic FBM ocean corridor with coastal islands, rock arches, and cloud banks.

import * as THREE from 'three';

function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.0, 0.14, -0.99).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vWorldDir;
      void main() {
        vec3 dir = normalize(vWorldDir + vec3(1e-5));
        float h = clamp(dir.y, -0.2, 1.0);
        vec3 zenith = vec3(0.05, 0.17, 0.42);
        vec3 midSky = vec3(0.18, 0.46, 0.76);
        vec3 horizon = vec3(0.98, 0.62, 0.34);

        vec3 col = mix(horizon, midSky, smoothstep(-0.02, 0.26, h));
        col = mix(col, zenith, smoothstep(0.22, 0.85, h));

        float sunDot = max(0.0, dot(dir, uSunDir));
        float sunGlow = pow(max(0.0001, sunDot), 9.0) * 0.62;
        float sunDisc = smoothstep(0.9968, 0.9992, sunDot);
        col += vec3(1.0, 0.78, 0.44) * sunGlow + vec3(1.0, 0.97, 0.88) * sunDisc * 1.35;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

function createOceanShaderMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uScrollZ: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vWorldXZ;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldXZ = wp.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uScrollZ;
      uniform float uTime;
      varying vec2 vWorldXZ;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 p = vec2(vWorldXZ.x, vWorldXZ.y - uScrollZ);
        float w1 = noise(p * 0.11 + vec2(uTime * 0.35, 0.0));
        float w2 = noise(p * 0.27 - vec2(uTime * 0.18, uTime * 0.45));
        float w3 = noise(p * 0.62 + vec2(0.0, uTime * 0.7));
        float wave = w1 * 0.52 + w2 * 0.32 + w3 * 0.16;

        // Rippling coastal turquoise shallow bands & glistening sunset reflection path
        float distZ = clamp(-vWorldXZ.y / 250.0, 0.0, 1.0);
        float sunCorridor = exp(-abs(vWorldXZ.x + sin(p.y * 0.03) * 3.5) * 0.055);
        float crest = smoothstep(0.68, 0.88, wave);

        vec3 seaDeep = vec3(0.04, 0.22, 0.44);
        vec3 seaShallow = vec3(0.09, 0.46, 0.68);
        vec3 sunShimmer = vec3(1.0, 0.72, 0.38) * pow(max(0.0001, wave), 2.8) * sunCorridor * 1.15;

        vec3 col = mix(seaDeep, seaShallow, wave * 0.85) + vec3(0.24, 0.62, 0.82) * crest * 0.22 + sunShimmer;
        vec3 horizonMist = vec3(0.95, 0.63, 0.38);
        col = mix(col, horizonMist, smoothstep(0.38, 0.98, distZ));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthWrite: true,
  });
}

function displaceRock(geo, freq, amp) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + amp * Math.sin(x * freq + y * 0.8) * Math.cos(z * freq - y * 0.6);
    pos.setXYZ(i, x * n, y, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildOrganicIsland(mats, seedOffset) {
  const island = new THREE.Group();

  const mainGeo = displaceRock(new THREE.CylinderGeometry(3.8, 10.5, 13, 20, 5), 0.35 + seedOffset * 0.04, 0.22);
  const subGeo = displaceRock(new THREE.CylinderGeometry(1.6, 5.4, 11, 16, 4), 0.45, 0.2);

  const mainPeak = new THREE.Mesh(mainGeo, mats.mesaRock);
  mainPeak.position.y = 5.5;
  mainPeak.receiveShadow = true;
  island.add(mainPeak);

  const sidePeak = new THREE.Mesh(subGeo, mats.mesaRock);
  sidePeak.position.set((seedOffset % 2 === 0 ? 1 : -1) * 4.2, 4.2, 2.4);
  sidePeak.rotation.z = (seedOffset % 2 === 0 ? -0.14 : 0.14);
  island.add(sidePeak);

  // Subtle translucent turquoise-white surf ring around waterline
  const surfGeo = new THREE.RingGeometry(9.6, 12.2, 28);
  surfGeo.rotateX(-Math.PI / 2);
  const surfMat = new THREE.MeshBasicMaterial({
    color: 0xbcecff,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const surf = new THREE.Mesh(surfGeo, surfMat);
  surf.position.y = 0.35;
  island.add(surf);

  return island;
}

function buildNaturalSeaArch(mats) {
  const arch = new THREE.Group();
  const stoneArchGeo = displaceRock(new THREE.TorusGeometry(13.5, 2.6, 12, 26, Math.PI), 0.22, 0.18);
  const rockBridge = new THREE.Mesh(stoneArchGeo, mats.mesaRock);
  rockBridge.position.set(0, 2.0, 0);
  arch.add(rockBridge);

  const surfGeo = new THREE.RingGeometry(2.4, 4.2, 20);
  surfGeo.rotateX(-Math.PI / 2);
  const surfMat = new THREE.MeshBasicMaterial({ color: 0xbcecff, transparent: true, opacity: 0.32, depthWrite: false });
  for (const s of [-13.5, 13.5]) {
    const f = new THREE.Mesh(surfGeo, surfMat);
    f.position.set(s, 0.35, 0);
    arch.add(f);
  }
  return arch;
}

export function buildCorridorWorld(library) {
  const { mats } = library;
  const group = new THREE.Group();

  // 1. Sky dome
  const skyGeo = new THREE.SphereGeometry(440, 32, 20);
  const skyMat = createSkyDomeMaterial();
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // 2. Organic rolling sunlit ocean (y = -8)
  const seaGeo = new THREE.PlaneGeometry(520, 520);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = createOceanShaderMaterial();
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.position.set(0, -8, -180);
  group.add(seaMesh);

  // 3. Asymmetric coastal islands & natural rock sea-arches flanking corridor
  const islands = [];
  const spanZ = 300;
  const islandCount = 20;
  for (let i = 0; i < islandCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const isArch = i % 7 === 0;
    const obj = isArch ? buildNaturalSeaArch(mats) : buildOrganicIsland(mats, i);
    const z = -270 + (i / islandCount) * spanZ;
    const x = side * (32 + ((i * 11) % 24));
    obj.position.set(x, -8.3, z);
    const sc = 0.85 + (i % 4) * 0.28;
    obj.scale.set(sc, sc * (0.9 + (i % 3) * 0.25), sc);
    obj.rotation.y = (i * 0.85) + (isArch ? (side * 0.45) : 0);
    group.add(obj);
    islands.push(obj);
  }

  // 4. Sculpted stealth naval cruisers cruising below with wakes
  const cruisers = [];
  const shipShape = new THREE.Shape();
  shipShape.moveTo(0, -10.5);
  shipShape.quadraticCurveTo(1.4, -5.5, 2.2, 0.5);
  shipShape.quadraticCurveTo(2.1, 6.2, 1.35, 9.2);
  shipShape.lineTo(-1.35, 9.2);
  shipShape.quadraticCurveTo(-2.1, 6.2, -2.2, 0.5);
  shipShape.quadraticCurveTo(-1.4, -5.5, 0, -10.5);
  const shipHullGeo = new THREE.ExtrudeGeometry(shipShape, { depth: 1.05, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.22, bevelSegments: 3, curveSegments: 10 });
  shipHullGeo.rotateX(Math.PI / 2);

  const deckShape = new THREE.Shape();
  deckShape.moveTo(0, -3.4);
  deckShape.quadraticCurveTo(0.85, -1.5, 1.05, 1.8);
  deckShape.lineTo(0.75, 3.6);
  deckShape.lineTo(-0.75, 3.6);
  deckShape.lineTo(-1.05, 1.8);
  deckShape.quadraticCurveTo(-0.85, -1.5, 0, -3.4);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 1.15, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.16, bevelSegments: 2 });
  deckGeo.rotateX(Math.PI / 2);

  const mastGeo = new THREE.ConeGeometry(0.48, 2.5, 8);
  const turretDomeGeo = new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const wakeGeo = new THREE.PlaneGeometry(5.6, 13);
  wakeGeo.rotateX(-Math.PI / 2);
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xbcecff, transparent: true, opacity: 0.26, depthWrite: false });

  for (let i = 0; i < 3; i += 1) {
    const cruiser = new THREE.Group();
    const hull = new THREE.Mesh(shipHullGeo, mats.gantrySteel);
    const deck = new THREE.Mesh(deckGeo, mats.gantrySteel);
    deck.position.set(0, 1.15, 0.6);
    const bridgeVisor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.2), mats.gildedBronze);
    bridgeVisor.position.set(0, 1.25, -0.5);
    const mast = new THREE.Mesh(mastGeo, mats.gildedBronze);
    mast.position.set(0, 2.35, 1.3);
    const turret = new THREE.Mesh(turretDomeGeo, mats.obsidianMetal);
    turret.position.set(0, 0.35, -5.2);
    const wake = new THREE.Mesh(wakeGeo, wakeMat);
    wake.position.set(0, -0.45, 12.2);
    cruiser.add(hull, deck, bridgeVisor, mast, turret, wake);
    cruiser.position.set((i - 1) * 26, -7.25, -90 - i * 85);
    group.add(cruiser);
    cruisers.push(cruiser);
  }

  // 5. Soft multi-lobe volumetric cloud clusters (3 overlapping smooth puffs per cloud)
  const cloudPuffGeo = new THREE.SphereGeometry(3.2, 16, 12);
  cloudPuffGeo.scale(2.1, 0.58, 1.35);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfff0e4,
    emissive: 0x6b4b52,
    emissiveIntensity: 0.26,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const clusterCount = 16;
  const puffsPerCluster = 3;
  const cloudMesh = new THREE.InstancedMesh(cloudPuffGeo, cloudMat, clusterCount * puffsPerCluster);
  cloudMesh.frustumCulled = false;
  const clouds = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < clusterCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    clouds.push({
      x: side * (16 + ((i * 17) % 44)),
      y: 12.5 + ((i * 5) % 15),
      z: -270 + (i / clusterCount) * 290,
      scale: 0.85 + (i % 4) * 0.35,
    });
  }
  group.add(cloudMesh);

  let scrollDistance = 0;

  function update(dt, elapsed, forwardSpeed) {
    const dz = forwardSpeed * dt;
    scrollDistance += dz;
    skyMat.uniforms.uTime.value = elapsed;
    seaMat.uniforms.uScrollZ.value = scrollDistance;
    seaMat.uniforms.uTime.value = elapsed;

    for (const isl of islands) {
      isl.position.z += dz;
      if (isl.position.z > 30) isl.position.z -= spanZ;
    }

    for (let i = 0; i < cruisers.length; i += 1) {
      const cr = cruisers[i];
      cr.position.z += dz * 0.88;
      if (cr.position.z > 24) cr.position.z -= 260;
      cr.rotation.z = Math.sin(elapsed * 1.4 + i) * 0.045;
      cr.rotation.x = Math.cos(elapsed * 1.1 + i) * 0.022;
    }

    let idx = 0;
    for (let i = 0; i < clusterCount; i += 1) {
      const c = clouds[i];
      c.z += dz * 0.78;
      if (c.z > 28) c.z -= 290;
      for (let k = 0; k < puffsPerCluster; k += 1) {
        const offX = (k - 1) * 3.4 * c.scale;
        const offY = (k === 1 ? 0.9 : -0.3) * c.scale;
        const offZ = (k % 2 === 0 ? 1.5 : -1.2) * c.scale;
        dummy.position.set(c.x + offX, c.y + offY, c.z + offZ);
        dummy.rotation.set(0, (i + k) * 0.5, 0);
        dummy.scale.setScalar(c.scale * (k === 1 ? 1.15 : 0.82));
        dummy.updateMatrix();
        cloudMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
  }

  return { group, update };
}
