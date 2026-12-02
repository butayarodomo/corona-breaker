import * as THREE from 'three';

const WEATHER_PRESETS = {
  clear: { zenith: 0x2d6cb5, horizon: 0xc2daf2, sun: 0xfff3dc, sunInt: 2.75, hemiSky: 0xaad4ff, hemiGnd: 0x4f6348, fog: 0.0021, overcast: 0.08, sunPos: [14, 28, -32], cloudTint: 0xffffff, cloudOp: 0.90 },
  partly: { zenith: 0x3a70ac, horizon: 0xd4e2ee, sun: 0xffe8c8, sunInt: 2.50, hemiSky: 0x9ec8f0, hemiGnd: 0x4b5c46, fog: 0.0025, overcast: 0.24, sunPos: [10, 24, -34], cloudTint: 0xf4f7fb, cloudOp: 0.93 },
  sunset: { zenith: 0x264b80, horizon: 0xeb9e6d, sun: 0xffbf7a, sunInt: 2.65, hemiSky: 0x9ec4ef, hemiGnd: 0x5c4230, fog: 0.0028, overcast: 0.16, sunPos: [-12, 16, -38], cloudTint: 0xffd7ba, cloudOp: 0.91 },
  overcast: { zenith: 0x536b84, horizon: 0xaab7c4, sun: 0xdce4ec, sunInt: 1.85, hemiSky: 0x9fb0c0, hemiGnd: 0x404a44, fog: 0.0036, overcast: 0.62, sunPos: [6, 26, -28], cloudTint: 0xc8d2dc, cloudOp: 0.95 },
  storm: { zenith: 0x2d3c4d, horizon: 0x6b7c8e, sun: 0xb6c4d4, sunInt: 1.45, hemiSky: 0x778899, hemiGnd: 0x2c3438, fog: 0.0044, overcast: 0.85, sunPos: [-6, 22, -26], cloudTint: 0x8493a3, cloudOp: 0.96 }
};

function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color(WEATHER_PRESETS.clear.zenith) },
      uHorizon: { value: new THREE.Color(WEATHER_PRESETS.clear.horizon) },
      uSunColor: { value: new THREE.Color(WEATHER_PRESETS.clear.sun) },
      uSunDir: { value: new THREE.Vector3(0.32, 0.42, -0.85).normalize() },
      uOvercast: { value: 0.08 }
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunColor;
      uniform vec3 uSunDir; uniform float uOvercast;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uZenith, pow(h, 0.56));
        float sunDot = max(dot(normalize(vWorldDir), normalize(uSunDir)), 0.0);
        float glowVis = 1.0 - uOvercast * 0.72;
        col += uSunColor * pow(sunDot, 12.0) * 0.34 * glowVis;
        col += vec3(1.0, 0.97, 0.9) * pow(sunDot, 240.0) * 1.15 * glowVis;
        float haze = exp(-abs(vWorldDir.y) * 9.5);
        col = mix(col, uHorizon, haze * 0.62);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

function createOceanShaderMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x0b3552) },
      uShallow: { value: new THREE.Color(0x1b6d8c) },
      uSkyReflect: { value: new THREE.Color(0xa6cde8) },
      uSunDir: { value: new THREE.Vector3(0.32, 0.42, -0.85).normalize() },
      uOvercast: { value: 0.08 }
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float w1 = sin(wp.x * 0.24 + uTime * 1.4) * cos(wp.z * 0.20 + uTime * 1.1) * 0.16;
        float w2 = sin((wp.x + wp.z) * 0.46 - uTime * 2.1) * 0.07;
        wp.y += w1 + w2;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow;
      uniform vec3 uSkyReflect; uniform vec3 uSunDir; uniform float uOvercast;
      varying vec3 vWorldPos; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
        return v;
      }
      void main() {
        vec2 wp = vWorldPos.xz * 0.14;
        float n1 = fbm(wp + vec2(0.0, uTime * 0.36));
        float n2 = fbm(wp * 2.1 - vec2(uTime * 0.15, uTime * 0.45));
        float wave = n1 * 0.65 + n2 * 0.35;
        vec3 base = mix(uDeep, uShallow, smoothstep(0.28, 0.78, wave));
        vec3 N = normalize(vec3((n1 - 0.5) * 0.38, 1.0, (n2 - 0.5) * 0.38));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 col = mix(base, uSkyReflect, fresnel * 0.68);
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 86.0) * (1.0 - uOvercast * 0.72);
        col += vec3(1.0, 0.94, 0.82) * spec * 1.1;
        float foam = smoothstep(0.75, 0.91, wave) * (0.14 + uOvercast * 0.12);
        col = mix(col, vec3(0.86, 0.94, 0.98), foam);
        float dist = clamp(length(vWorldPos.xz) / 280.0, 0.0, 1.0);
        col = mix(col, uSkyReflect, pow(dist, 1.65) * 0.78);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

function displaceRidge(geo, sx, sy, sz, seed, peakBias = 1.0) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n1 = Math.sin(x * 0.34 + seed) * Math.cos(z * 0.31 - seed * 0.6);
    const n2 = Math.sin((x + z) * 0.72 + seed * 1.7) * 0.42;
    const hFactor = Math.max(0, y + 0.5);
    const scale = 1.0 + (n1 * 0.24 + n2 * 0.16) * (0.45 + hFactor * 0.55);
    const ridgeY = y > 0 ? y * peakBias * (1.0 + n1 * 0.22) : y;
    pos.setXYZ(i, x * sx * scale, ridgeY * sy, z * sz * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCoastalIsland(mats, sx, sy, sz, seed) {
  const g = new THREE.Group();
  const beachGeo = displaceRidge(new THREE.CylinderGeometry(0.98, 1.42, 0.36, 16, 2), sx * 1.2, 1.6, sz * 1.2, seed + 0.5, 1.0);
  const beach = new THREE.Mesh(beachGeo, mats.sandBeach);
  beach.position.y = 0.22;
  g.add(beach);

  const mtnGeo = displaceRidge(new THREE.IcosahedronGeometry(1.0, 2), sx * 0.96, sy * 0.52, sz * 0.96, seed, 1.05);
  const mtn = new THREE.Mesh(mtnGeo, mats.terrainCliff);
  mtn.position.y = sy * 0.26;
  g.add(mtn);

  // Secondary lower shoulder ridge for natural terrain silhouette
  const shGeo = displaceRidge(new THREE.IcosahedronGeometry(0.75, 2), sx * 0.72, sy * 0.38, sz * 0.72, seed + 2.3, 1.0);
  const sh = new THREE.Mesh(shGeo, mats.terrainCliff);
  sh.position.set(sx * 0.42, sy * 0.16, sz * 0.24);
  g.add(sh);

  // Coastal pine/scrub trees seated cleanly on lower terrace (no floating)
  const treeCount = 10;
  const trunkGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.45, 5);
  const crownGeo = new THREE.ConeGeometry(0.42, 1.1, 6);
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.concreteMat, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, mats.coastalForest, treeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i += 1) {
    const ang = (i / treeCount) * Math.PI * 2 + seed;
    const radX = sx * (0.64 + ((i * 37) % 10) * 0.025);
    const radZ = sz * (0.64 + ((i * 53) % 10) * 0.025);
    const tx = Math.cos(ang) * radX;
    const tz = Math.sin(ang) * radZ;
    const sc = 0.85 + ((i * 19) % 7) * 0.08;
    dummy.position.set(tx, 0.52, tz);
    dummy.scale.setScalar(sc);
    dummy.rotation.set(0, ang, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 0.52 + 0.52 * sc, tz);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
  }
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  g.add(trunks, crowns);
  return g;
}

function buildAirbaseComplex(mats) {
  const base = new THREE.Group();
  // Grounded coastal peninsula foundation (top surface at y = 0.25)
  const pad = new THREE.Mesh(new THREE.BoxGeometry(28, 1.6, 72), mats.concreteMat);
  pad.position.set(0, -0.55, 0);
  base.add(pad);

  const sandEdge = new THREE.Mesh(new THREE.BoxGeometry(31, 1.1, 75), mats.sandBeach);
  sandEdge.position.set(0, -0.82, 0);
  base.add(sandEdge);

  // Main Runway (flush on top of pad at y = 0.265)
  const runway = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.05, 66), mats.runwayMat);
  runway.position.set(-5.2, 0.265, 0);
  base.add(runway);

  // Parallel Taxiway + Apron
  const taxi = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 56), mats.tarmacMat);
  taxi.position.set(5.4, 0.26, 0);
  base.add(taxi);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.04, 24), mats.tarmacMat);
  apron.position.set(8.2, 0.26, -6);
  base.add(apron);

  // Two arched steel aircraft hangars seated flush on apron (y = 0.28)
  const hangarBayMat = new THREE.MeshStandardMaterial({ color: 0x101419, roughness: 0.9, metalness: 0.1 });
  for (let i = 0; i < 2; i += 1) {
    const hg = new THREE.Group();
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 6.8, 12, 1, false, 0, Math.PI), mats.hangarSteel);
    arch.rotation.z = Math.PI * 0.5;
    arch.rotation.y = Math.PI * 0.5;
    arch.position.y = 0.0;
    hg.add(arch);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 4.6), hangarBayMat);
    door.position.set(-3.38, 1.25, 0);
    hg.add(door);
    hg.position.set(9.2, 0.28, -12 + i * 11);
    base.add(hg);
  }

  // Control Tower + rotating radar dish
  const tower = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 7.2, 8), mats.concreteMat);
  shaft.position.y = 3.6;
  tower.add(shaft);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.25, 1.45, 8), mats.canopyGlass);
  cab.position.y = 7.75;
  tower.add(cab);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.28, 8), mats.hangarSteel);
  roof.position.y = 8.6;
  tower.add(roof);
  const radarPivot = new THREE.Group();
  radarPivot.position.y = 9.05;
  const dish = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.36, 0.22), mats.serviceYellow);
  radarPivot.add(dish);
  tower.add(radarPivot);
  tower.position.set(9.6, 0.28, 10.5);
  base.add(tower);

  // Twin Fuel Storage Tanks
  for (let i = 0; i < 2; i += 1) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.8, 12), mats.hangarSteel);
    tank.position.set(10.6, 1.68, 18 + i * 3.8);
    base.add(tank);
  }

  // Windsock pole + animated cone
  const wsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), mats.concreteMat);
  wsPole.position.set(2.2, 1.88, -18);
  base.add(wsPole);
  const windsockPivot = new THREE.Group();
  windsockPivot.position.set(2.2, 3.35, -18);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 8), mats.serviceYellow);
  sock.rotation.z = -Math.PI * 0.5;
  sock.position.x = 0.68;
  windsockPivot.add(sock);
  base.add(windsockPivot);

  // Runway Edge Beacons (Instanced)
  const beaconCount = 16;
  const bGeo = new THREE.SphereGeometry(0.18, 6, 6);
  const beacons = new THREE.InstancedMesh(bGeo, mats.beaconAmber, beaconCount);
  const bd = new THREE.Object3D();
  for (let i = 0; i < 8; i += 1) {
    const bz = -28 + i * 8;
    bd.position.set(-10.8, 0.42, bz);
    bd.updateMatrix();
    beacons.setMatrixAt(i * 2, bd.matrix);
    bd.position.set(0.4, 0.42, bz);
    bd.updateMatrix();
    beacons.setMatrixAt(i * 2 + 1, bd.matrix);
  }
  beacons.instanceMatrix.needsUpdate = true;
  base.add(beacons);

  // Moving Service Fuel/Tow Trucks along taxiway
  const trucks = [];
  for (let i = 0; i < 2; i += 1) {
    const tr = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 2.2), mats.serviceYellow);
    chassis.position.y = 0.35;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.5, 0.72), mats.concreteMat);
    cabin.position.set(0, 0.72, 0.55);
    tr.add(chassis, cabin);
    tr.position.set(5.4, 0.28, -16 + i * 24);
    base.add(tr);
    trucks.push({ mesh: tr, dir: i === 0 ? 1 : -1, z: -16 + i * 24 });
  }

  return { group: base, radarPivot, windsockPivot, trucks };
}

function buildNavalShip(mats, wakeMat, isCarrier = false) {
  const g = new THREE.Group();
  const hullLen = isCarrier ? 26 : 16;
  const hullW = isCarrier ? 5.8 : 2.3;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(hullW, 1.35, hullLen), mats.gantrySteel);
  hull.position.y = 0.3;
  g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(hullW * 0.52, isCarrier ? 4.8 : 3.2, 4), mats.gantrySteel);
  bow.rotation.x = Math.PI * 0.5;
  bow.rotation.y = Math.PI * 0.25;
  bow.position.set(0, 0.3, hullLen * 0.5 + (isCarrier ? 1.8 : 1.2));
  g.add(bow);

  let radar = null;
  if (isCarrier) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.25, 28), mats.runwayMat);
    deck.position.set(0.35, 1.05, 0);
    g.add(deck);
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 5.2), mats.hangarSteel);
    island.position.set(2.4, 2.35, -1.5);
    g.add(island);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.1, 6), mats.gantrySteel);
    mast.position.set(2.4, 4.4, -1.2);
    g.add(mast);
    radar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 0.18), mats.serviceYellow);
    radar.position.set(2.4, 5.35, -1.2);
    g.add(radar);
  } else {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.6, 3.6), mats.hangarSteel);
    bridge.position.set(0, 1.65, -1.4);
    g.add(bridge);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.2, 6), mats.gantrySteel);
    mast.position.set(0, 3.3, -1.2);
    g.add(mast);
  }

  const wake = new THREE.Mesh(new THREE.PlaneGeometry(hullW * 2.2, hullLen * 1.45), wakeMat);
  wake.rotation.x = -Math.PI * 0.5;
  wake.position.set(0, -0.35, -hullLen * 0.72);
  g.add(wake);
  return { group: g, radar };
}

export function buildCorridorWorld(library) {
  const { mats } = library;
  const group = new THREE.Group();

  const skyMat = createSkyDomeMaterial();
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 20), skyMat);
  group.add(skyDome);

  const seaMat = createOceanShaderMaterial();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(760, 760, 72, 72), seaMat);
  sea.rotation.x = -Math.PI * 0.5;
  sea.position.set(0, -8.0, -140);
  group.add(sea);

  // Coastal Mountain Islands (strictly outside |x| < 26 flight corridor)
  const islandGroup = new THREE.Group();
  const islandSpecs = [
    [-48, -90, 18, 13, 24, 1.2], [52, -145, 22, 16, 28, 2.4],
    [-60, -210, 26, 19, 32, 3.7], [62, -260, 24, 17, 30, 4.9],
    [-46, -320, 20, 15, 26, 6.1], [54, -370, 25, 18, 30, 7.3]
  ];
  const islands = islandSpecs.map(([x, z, sx, sy, sz, seed]) => {
    const isl = buildCoastalIsland(mats, sx, sy, sz, seed);
    isl.position.set(x, -8.0, z);
    islandGroup.add(isl);
    return { mesh: isl, baseZ: z };
  });
  group.add(islandGroup);

  // Coastal Military Airbase Complex (flanking right side, z = -125, x = 38)
  const airbase = buildAirbaseComplex(mats);
  airbase.group.position.set(38, -7.75, -125);
  group.add(airbase.group);

  // Naval Task Force: 1 Aircraft Carrier + 2 Escort Cruisers
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xd4eaf7, transparent: true, opacity: 0.28, depthWrite: false });
  const vessels = [];
  const carrier = buildNavalShip(mats, wakeMat, true);
  carrier.group.position.set(-22, -7.25, -155);
  group.add(carrier.group);
  vessels.push({ ...carrier, baseZ: -155, speed: 3.2 });

  [[-32, -95], [24, -225]].forEach(([vx, vz], idx) => {
    const ship = buildNavalShip(mats, wakeMat, false);
    ship.group.position.set(vx, -7.35, vz);
    group.add(ship.group);
    vessels.push({ ...ship, baseZ: vz, speed: 4.5 + idx * 1.1 });
  });

  // Two Cloud Layers: High Cirrus + Mid Cumulus Clusters
  const cirrusMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.96, metalness: 0.0, transparent: true, opacity: 0.34, depthWrite: false
  });
  const cirrusGeo = new THREE.IcosahedronGeometry(7.5, 1);
  const cirrusMesh = new THREE.InstancedMesh(cirrusGeo, cirrusMat, 12);
  cirrusMesh.frustumCulled = false;
  const cd = new THREE.Object3D();
  const cirrusData = [];
  for (let i = 0; i < 12; i += 1) {
    const cx = (i % 2 === 0 ? -1 : 1) * (25 + (i * 11) % 65);
    const cy = 46 + (i % 3) * 4.5;
    const cz = -40 - i * 32;
    cirrusData.push({ x: cx, y: cy, z: cz, sx: 2.8 + (i % 4) * 0.6 });
    cd.position.set(cx, cy, cz);
    cd.rotation.set(0, (i % 5) * 0.25, 0);
    cd.scale.set(cirrusData[i].sx, 0.16, 1.1);
    cd.updateMatrix();
    cirrusMesh.setMatrixAt(i, cd.matrix);
  }
  cirrusMesh.instanceMatrix.needsUpdate = true;
  group.add(cirrusMesh);

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.95, metalness: 0.0, transparent: true, opacity: 0.90, depthWrite: false
  });
  const cloudPuffGeo = new THREE.IcosahedronGeometry(3.2, 1);
  const CLUSTER_COUNT = 16;
  const PUFFS_PER_CLUSTER = 3;
  const cloudMesh = new THREE.InstancedMesh(cloudPuffGeo, cloudMat, CLUSTER_COUNT * PUFFS_PER_CLUSTER);
  cloudMesh.frustumCulled = false;
  const cloudClusters = [];
  for (let i = 0; i < CLUSTER_COUNT; i += 1) {
    const cx = (i % 2 === 0 ? -1 : 1) * (32 + ((i * 23) % 52));
    const cy = 19 + (i % 4) * 5.2;
    const cz = -30 - i * 24;
    const puffs = [
      { ox: 0, oy: 0, oz: 0, sx: 2.3, sy: 0.85, sz: 1.8 },
      { ox: 2.4, oy: 0.35, oz: 0.7, sx: 1.7, sy: 0.75, sz: 1.4 },
      { ox: -2.2, oy: -0.2, oz: -0.6, sx: 1.85, sy: 0.8, sz: 1.4 }
    ];
    cloudClusters.push({ x: cx, y: cy, z: cz, puffs });
  }
  group.add(cloudMesh);

  let currentWeather = 'clear';
  function setWeather(presetName) {
    const p = WEATHER_PRESETS[presetName] || WEATHER_PRESETS.clear;
    currentWeather = presetName;
    skyMat.uniforms.uZenith.value.setHex(p.zenith);
    skyMat.uniforms.uHorizon.value.setHex(p.horizon);
    skyMat.uniforms.uSunColor.value.setHex(p.sun);
    skyMat.uniforms.uSunDir.value.set(...p.sunPos).normalize();
    skyMat.uniforms.uOvercast.value = p.overcast;
    seaMat.uniforms.uSkyReflect.value.setHex(p.horizon);
    seaMat.uniforms.uSunDir.value.set(...p.sunPos).normalize();
    seaMat.uniforms.uOvercast.value = p.overcast;
    cloudMat.color.setHex(p.cloudTint);
    cloudMat.opacity = p.cloudOp;
    cirrusMat.color.setHex(p.cloudTint);
    cirrusMat.opacity = Math.max(0.22, p.cloudOp * 0.45);
    return p;
  }

  function update(dt, elapsed, forwardSpeed) {
    const speed = Math.max(6, forwardSpeed || 34);
    seaMat.uniforms.uTime.value = elapsed;

    // Recycle islands smoothly along Z corridor
    for (let i = 0; i < islands.length; i += 1) {
      const isl = islands[i];
      isl.mesh.position.z += dt * speed * 0.28;
      if (isl.mesh.position.z > 65) isl.mesh.position.z -= 390;
    }

    // Recycle Airbase peninsula slowly so player flies over/past a believable base sector
    airbase.group.position.z += dt * speed * 0.16;
    if (airbase.group.position.z > 90) airbase.group.position.z = -310;
    airbase.radarPivot.rotation.y += dt * 1.45;
    airbase.windsockPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.22;
    for (let i = 0; i < airbase.trucks.length; i += 1) {
      const tr = airbase.trucks[i];
      tr.z += dt * 3.8 * tr.dir;
      if (tr.z > 22) tr.dir = -1;
      if (tr.z < -22) tr.dir = 1;
      tr.mesh.position.z = tr.z;
    }

    // Naval ships gentle wave pitch/roll + forward cruise
    for (let i = 0; i < vessels.length; i += 1) {
      const v = vessels[i];
      v.group.position.z += dt * (speed * 0.22 - v.speed);
      if (v.group.position.z > 65) v.group.position.z -= 320;
      v.group.rotation.z = Math.sin(elapsed * 1.1 + i) * 0.018;
      v.group.rotation.x = Math.cos(elapsed * 0.85 + i) * 0.012;
      if (v.radar) v.radar.rotation.y += dt * 1.6;
    }

    // Drift cirrus & cumulus clouds
    for (let i = 0; i < cirrusData.length; i += 1) {
      const c = cirrusData[i];
      c.z += dt * speed * 0.12;
      if (c.z > 60) c.z -= 400;
      cd.position.set(c.x, c.y, c.z);
      cd.rotation.set(0, (i % 5) * 0.25, 0);
      cd.scale.set(c.sx, 0.16, 1.1);
      cd.updateMatrix();
      cirrusMesh.setMatrixAt(i, cd.matrix);
    }
    cirrusMesh.instanceMatrix.needsUpdate = true;

    let idx = 0;
    for (let i = 0; i < cloudClusters.length; i += 1) {
      const c = cloudClusters[i];
      c.z += dt * speed * 0.24;
      if (c.z > 65) c.z -= 400;
      for (let j = 0; j < c.puffs.length; j += 1) {
        const pf = c.puffs[j];
        cd.position.set(c.x + pf.ox, c.y + pf.oy, c.z + pf.oz);
        cd.rotation.set(0, i * 0.35, 0);
        cd.scale.set(pf.sx, pf.sy, pf.sz);
        cd.updateMatrix();
        cloudMesh.setMatrixAt(idx, cd.matrix);
        idx += 1;
      }
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
  }

  return { group, update, setWeather, getWeather: () => currentWeather };
}
