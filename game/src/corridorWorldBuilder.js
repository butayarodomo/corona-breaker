import * as THREE from 'three';

const WEATHER_PRESETS = {
  clear: { skyKey: 'skyDay', zenith: 0x2f6cb2, horizon: 0xbcd6ec, sun: 0xfff4e0, sunInt: 2.75, hemiSky: 0xb2d8ff, hemiGnd: 0x4c5e44, fog: 0.0018, overcast: 0.08, sunPos: [14, 28, -32], cloudHi: 0xffffff, cloudLo: 0xd4e0ec, cloudOp: 0.86, skyExp: 1.04 },
  partly: { skyKey: 'skyDay', zenith: 0x3b71ad, horizon: 0xcadceb, sun: 0xffeacc, sunInt: 2.50, hemiSky: 0xa2cae8, hemiGnd: 0x485843, fog: 0.0022, overcast: 0.22, sunPos: [10, 24, -34], cloudHi: 0xf7fafe, cloudLo: 0xc2d0de, cloudOp: 0.90, skyExp: 0.98 },
  sunset: { skyKey: 'skySunset', zenith: 0x2c4876, horizon: 0xdc8b5e, sun: 0xffb56b, sunInt: 2.70, hemiSky: 0xa8bfe4, hemiGnd: 0x5c3e2c, fog: 0.0025, overcast: 0.16, sunPos: [-16, 14, -38], cloudHi: 0xffdfc2, cloudLo: 0xb58d8a, cloudOp: 0.88, skyExp: 1.06 },
  overcast: { skyKey: 'skyStorm', zenith: 0x566c82, horizon: 0x96a6b5, sun: 0xd6dfe8, sunInt: 1.85, hemiSky: 0xa2b2c2, hemiGnd: 0x3f4844, fog: 0.0033, overcast: 0.60, sunPos: [6, 26, -28], cloudHi: 0xd4dce4, cloudLo: 0x8f9dad, cloudOp: 0.92, skyExp: 0.95 },
  storm: { skyKey: 'skyStorm', zenith: 0x2d3c4d, horizon: 0x5f7182, sun: 0xb0c0d2, sunInt: 1.50, hemiSky: 0x7b8c9d, hemiGnd: 0x2b3338, fog: 0.0040, overcast: 0.84, sunPos: [-6, 22, -26], cloudHi: 0x9aa8b6, cloudLo: 0x5c6876, cloudOp: 0.94, skyExp: 0.82 }
};

function createSkyDomeMaterial(skyTex) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uSkyMap: { value: skyTex },
      uHorizon: { value: new THREE.Color(WEATHER_PRESETS.clear.horizon) },
      uSunColor: { value: new THREE.Color(WEATHER_PRESETS.clear.sun) },
      uSunDir: { value: new THREE.Vector3(14, 28, -32).normalize() },
      uOvercast: { value: 0.08 },
      uExposure: { value: 1.04 }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uSkyMap; uniform vec3 uHorizon; uniform vec3 uSunColor;
      uniform vec3 uSunDir; uniform float uOvercast; uniform float uExposure;
      varying vec3 vDir;
      const float PI = 3.14159265;
      void main() {
        vec3 d = normalize(vDir);
        vec2 uv = vec2(atan(d.z, d.x) / (2.0 * PI) + 0.5, asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5);
        vec3 col = texture2D(uSkyMap, uv).rgb * uExposure;
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, 48.0) * 0.22 * (1.0 - uOvercast * 0.8);
        float haze = exp(-abs(d.y) * 11.0);
        col = mix(col, uHorizon, haze * 0.68);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

function createOceanShaderMaterial(waterNormals, skyTex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWaterNormals: { value: waterNormals },
      uSkyMap: { value: skyTex },
      uDeep: { value: new THREE.Color(0x092a42) },
      uShallow: { value: new THREE.Color(0x165a78) },
      uHorizon: { value: new THREE.Color(WEATHER_PRESETS.clear.horizon) },
      uSunColor: { value: new THREE.Color(WEATHER_PRESETS.clear.sun) },
      uSunDir: { value: new THREE.Vector3(14, 28, -32).normalize() },
      uOvercast: { value: 0.08 }
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.21 + uTime * 1.3) * cos(wp.z * 0.18 + uTime * 1.0) * 0.14
              + sin((wp.x + wp.z) * 0.42 - uTime * 1.9) * 0.06;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime; uniform sampler2D uWaterNormals; uniform sampler2D uSkyMap;
      uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uHorizon;
      uniform vec3 uSunColor; uniform vec3 uSunDir; uniform float uOvercast;
      varying vec3 vWorldPos;
      const float PI = 3.14159265;
      void main() {
        vec2 wp = vWorldPos.xz;
        vec3 n1 = texture2D(uWaterNormals, wp * 0.042 + vec2(0.012, 0.028) * uTime).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(uWaterNormals, wp * 0.095 - vec2(0.022, 0.014) * uTime).xyz * 2.0 - 1.0;
        vec3 N = normalize(vec3((n1.x + n2.x) * 0.34, 1.0, (n1.y + n2.y) * 0.34));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = normalize(reflect(-V, N));
        R.y = max(R.y, 0.02);
        vec2 suv = vec2(atan(R.z, R.x) / (2.0 * PI) + 0.5, asin(clamp(R.y, -1.0, 1.0)) / PI + 0.5);
        vec3 skyRefl = mix(texture2D(uSkyMap, suv).rgb, uHorizon, 0.25);
        float swell = clamp((n1.z + n2.z) * 0.25 + 0.5, 0.0, 1.0);
        vec3 waterCol = mix(uDeep, uShallow, swell * (1.0 - uOvercast * 0.45));
        float fresnel = clamp(0.04 + 0.92 * pow(1.0 - max(dot(N, V), 0.0), 4.0), 0.0, 1.0);
        vec3 col = mix(waterCol, skyRefl, fresnel * 0.78);
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 140.0) * (1.0 - uOvercast * 0.78);
        col += uSunColor * spec * 1.45;
        float crest = smoothstep(0.68, 0.95, n1.x * n2.y + 0.5) * (0.14 + uOvercast * 0.14);
        col = mix(col, vec3(0.84, 0.92, 0.96), crest);
        float dist = clamp(length(vWorldPos.xz) / 290.0, 0.0, 1.0);
        col = mix(col, uHorizon, pow(dist, 1.55) * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

function hash2(ix, iz, seed) {
  const n = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise2(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function ridgedFbm(x, z, seed) {
  let v = 0, amp = 0.56, freq = 1;
  for (let i = 0; i < 3; i += 1) {
    const r = 1 - Math.abs(noise2(x * freq, z * freq, seed + i * 7.3) * 2 - 1);
    v += r * r * amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return v;
}

function createLagoonReefMaterial(shared, hw, hd, seed, isPeninsula = false) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: {
      uOvercast: shared.overcast, uSunTint: shared.sunTint,
      uHalf: { value: new THREE.Vector2(hw, hd) },
      uSeed: { value: seed }, uPen: { value: isPeninsula ? 1.0 : 0.0 }
    },
    vertexShader: `varying vec2 vXz; void main(){ vXz = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uOvercast; uniform vec3 uSunTint; uniform vec2 uHalf; uniform float uSeed; uniform float uPen;
      varying vec2 vXz;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x),u.y); }
      void main(){
        vec2 q = vXz / uHalf;
        float r;
        if (uPen > 0.5) {
          vec2 d = max(abs(vXz) - vec2(14.0, 35.0), 0.0) / vec2(6.5, 9.0);
          r = 0.65 + length(d) * 0.34;
        } else {
          float ang = atan(q.y, q.x);
          float warp = 0.16 * sin(ang * 3.0 + uSeed) + 0.10 * cos(ang * 5.0 - uSeed * 1.4);
          r = length(q) + warp;
        }
        if (r < 0.64 || r > 1.14) discard;
        float mottle = n2(vXz * 0.22 + uSeed) * 0.6 + n2(vXz * 0.55 - uSeed) * 0.4;
        vec3 shallow = mix(vec3(0.09, 0.58, 0.64), vec3(0.21, 0.82, 0.78), mottle);
        float surf = smoothstep(0.68, 0.72, r) * (1.0 - smoothstep(0.73, 0.79, r));
        vec3 col = mix(shallow * uSunTint, vec3(0.92, 0.97, 0.99), surf * 0.72);
        float a = smoothstep(0.66, 0.74, r) * (1.0 - smoothstep(0.84, 1.12, r));
        a *= (0.72 - uOvercast * 0.42) * (0.65 + 0.35 * mottle + surf * 0.35);
        gl_FragColor = vec4(col, clamp(a, 0.0, 0.85));
      }
    `
  });
}

function sampleIslandHeight(lx, lz, halfW, halfD, maxH, seed) {
  const nx = lx / halfW, nz = lz / halfD;
  const ang = Math.atan2(nz, nx);
  const warp = 0.20 * Math.sin(ang * 3 + seed) + 0.13 * Math.cos(ang * 5 - seed * 1.4);
  const r = Math.hypot(nx, nz) + warp;
  const mask = Math.max(0, 1 - r);
  if (mask <= 0) return -2.2;
  const smooth = mask * mask * (3 - 2 * mask);
  const ridge = Math.pow(ridgedFbm(nx * 2.15, nz * 2.15, seed), 1.32);
  const terrace = smooth * 0.36 + Math.pow(smooth, 1.28) * ridge * 0.98;
  return -2.2 + (2.2 + maxH) * terrace;
}

function buildCoastalIsland(mats, sharedReef, width, height, depth, seed) {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, depth, 28, 28);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const hw = width * 0.48, hd = depth * 0.48;
  for (let i = 0; i < pos.count; i += 1) {
    pos.setY(i, sampleIslandHeight(pos.getX(i), pos.getZ(i), hw, hd, height, seed));
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const cWet = new THREE.Color(0x8a7b5d), cSand = new THREE.Color(0xe6d8b4);
  const cGrass = new THREE.Color(0x4e8534), cLime = new THREE.Color(0x74a43c), cPine = new THREE.Color(0x2f6328);
  const cRock = new THREE.Color(0x66706a), cPeak = new THREE.Color(0x89928d);
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i), ny = norm.getY(i);
    if (y < 0.35) c.copy(cWet).lerp(cSand, Math.max(0, (y + 0.6) / 0.95));
    else if (y < 1.2) c.copy(cSand).lerp(cLime, (y - 0.35) / 0.85);
    else if (ny <= 0.62) c.copy(cRock).lerp(cPeak, Math.min(1, y / height));
    else if (y > height * 0.62) c.copy(cPine).lerp(cRock, Math.min(1, (y - height * 0.62) / (height * 0.25)));
    else c.copy(cGrass).lerp(y > 3.5 ? cPine : cLime, Math.min(1, Math.abs(y - 2.5) / 4.5));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.add(new THREE.Mesh(geo, mats.terrainIsland));

  const reefGeo = new THREE.PlaneGeometry(width * 1.48, depth * 1.48);
  reefGeo.rotateX(-Math.PI * 0.5);
  const reef = new THREE.Mesh(reefGeo, createLagoonReefMaterial(sharedReef, hw, hd, seed));
  reef.position.y = 0.08;
  reef.renderOrder = 1;
  g.add(reef);

  const treeSpots = [];
  for (let k = 0; k < 64 && treeSpots.length < 18; k += 1) {
    const a = (k * 2.399) + seed;
    const rad = 0.26 + ((k * 17) % 15) * 0.032;
    const tx = Math.cos(a) * hw * rad, tz = Math.sin(a) * hd * rad;
    const ty = sampleIslandHeight(tx, tz, hw, hd, height, seed);
    if (ty > 1.15 && ty < 6.4) treeSpots.push([tx, ty, tz, 0.85 + (k % 5) * 0.14, a]);
  }
  if (treeSpots.length) {
    const n = treeSpots.length;
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.13, 0.7, 5), mats.gantrySteel, n);
    const l1 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.68, 1.3, 6), mats.coastalForest, n);
    const l2 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.52, 1.1, 6), mats.coastalForest, n);
    const l3 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 0.9, 6), mats.coastalForest, n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i += 1) {
      const [tx, ty, tz, sc, yaw] = treeSpots[i];
      const lean = Math.sin(seed + i * 2.1) * 0.06;
      d.rotation.set(lean, yaw, lean * 0.7); d.scale.setScalar(sc);
      d.position.set(tx, ty + 0.3 * sc, tz); d.updateMatrix(); trunks.setMatrixAt(i, d.matrix);
      d.position.set(tx, ty + 0.95 * sc, tz); d.updateMatrix(); l1.setMatrixAt(i, d.matrix);
      d.position.set(tx, ty + 1.55 * sc, tz); d.updateMatrix(); l2.setMatrixAt(i, d.matrix);
      d.position.set(tx, ty + 2.08 * sc, tz); d.updateMatrix(); l3.setMatrixAt(i, d.matrix);
    }
    trunks.instanceMatrix.needsUpdate = l1.instanceMatrix.needsUpdate = l2.instanceMatrix.needsUpdate = l3.instanceMatrix.needsUpdate = true;
    g.add(trunks, l1, l2, l3);
  }

  // Coastal cliff boulders seated on rocky shore ledges
  const rockGeo = new THREE.DodecahedronGeometry(0.85, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, mats.coastalCliff, 6);
  const rd = new THREE.Object3D();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + seed * 0.7;
    const rx = Math.cos(a) * hw * 0.64, rz = Math.sin(a) * hd * 0.64;
    const ry = sampleIslandHeight(rx, rz, hw, hd, height, seed);
    rd.position.set(rx, Math.max(0.15, ry - 0.15), rz);
    rd.rotation.set(i * 0.7, a, i * 0.4);
    rd.scale.set(1.2 + (i % 3) * 0.4, 0.75 + (i % 2) * 0.35, 1.1);
    rd.updateMatrix();
    rocks.setMatrixAt(i, rd.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  g.add(rocks);
  return g;
}

function buildAirbaseComplex(mats, sharedReef) {
  const base = new THREE.Group();
  const penGeo = new THREE.PlaneGeometry(40, 88, 18, 28);
  penGeo.rotateX(-Math.PI * 0.5);
  const pp = penGeo.attributes.position;
  for (let i = 0; i < pp.count; i += 1) {
    const x = pp.getX(i), z = pp.getZ(i);
    const dx = Math.max(0, (Math.abs(x) - 13.5) / 6.5);
    const dz = Math.max(0, (Math.abs(z) - 35.0) / 9.0);
    const edge = Math.hypot(dx, dz);
    if (edge <= 0.01) pp.setY(i, 0.25);
    else {
      const n = noise2(x * 0.22, z * 0.18, 9.4) * 0.42;
      const t = Math.min(1, edge);
      pp.setY(i, 0.25 - (2.25 * t * t) + (1 - t) * n);
    }
  }
  penGeo.computeVertexNormals();
  const pn = penGeo.attributes.normal;
  const pCols = new Float32Array(pp.count * 3);
  const tc = new THREE.Color(), cGrass = new THREE.Color(0x567f36), cShore = new THREE.Color(0xdccba2), cCliff = new THREE.Color(0x6d747a);
  for (let i = 0; i < pp.count; i += 1) {
    const y = pp.getY(i), ny = pn.getY(i);
    if (y > 0.22) tc.copy(cGrass);
    else if (ny > 0.78) tc.copy(cShore);
    else tc.copy(cCliff);
    pCols[i * 3] = tc.r; pCols[i * 3 + 1] = tc.g; pCols[i * 3 + 2] = tc.b;
  }
  penGeo.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
  base.add(new THREE.Mesh(penGeo, mats.terrainIsland));

  const reefGeo = new THREE.PlaneGeometry(54, 106);
  reefGeo.rotateX(-Math.PI * 0.5);
  const penReef = new THREE.Mesh(reefGeo, createLagoonReefMaterial(sharedReef, 20, 44, 9.4, true));
  penReef.position.y = -0.17;
  penReef.renderOrder = 1;
  base.add(penReef);

  const concreteBase = new THREE.Mesh(new THREE.BoxGeometry(26.5, 0.04, 69), mats.concreteMat);
  concreteBase.position.set(-0.2, 0.258, 0);
  base.add(concreteBase);

  const seawall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 68), mats.coastalCliff);
  seawall.position.set(-13.6, -0.32, 0);
  base.add(seawall);

  // Main Runway + Taxiway + Connector Taxiways + Sunlit Apron
  const runway = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.06, 66), mats.runwayMat);
  runway.position.set(-5.2, 0.275, 0);
  base.add(runway);
  const taxi = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 58), mats.tarmacMat);
  taxi.position.set(4.8, 0.27, 0);
  base.add(taxi);
  for (const cz of [-22, 22]) {
    const link = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 3.2), mats.tarmacMat);
    link.position.set(0.4, 0.27, cz);
    link.rotation.y = cz < 0 ? 0.24 : -0.24;
    base.add(link);
  }
  const apron = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.05, 34), mats.concreteMat);
  apron.position.set(8.6, 0.275, -3);
  base.add(apron);

  // 3 Hardened Corrugated Steel Hangars with concrete buttresses & dark recessed bays
  const bayMat = new THREE.MeshStandardMaterial({ color: 0x0e1217, roughness: 0.92, metalness: 0.1 });
  for (let i = 0; i < 3; i += 1) {
    const hg = new THREE.Group();
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 6.2, 12, 1, false, 0, Math.PI), mats.hangarSteel);
    arch.rotation.z = Math.PI * 0.5;
    arch.rotation.y = Math.PI * 0.5;
    hg.add(arch);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.35, 4.3), bayMat);
    door.position.set(-3.08, 1.18, 0);
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.9, 0.45), mats.concreteMat);
    wallL.position.set(0, 0.45, -2.95);
    const wallR = wallL.clone();
    wallR.position.z = 2.95;
    hg.add(door, wallL, wallR);
    hg.position.set(9.8, 0.29, -15 + i * 9.5);
    base.add(hg);
  }

  // Octagonal Military ATC Control Tower + catwalk + cab + rotating radar
  const tower = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.38, 7.6, 8), mats.concreteMat);
  shaft.position.y = 3.8;
  const catwalk = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.9, 0.35, 8), mats.gantrySteel);
  catwalk.position.y = 7.6;
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.35, 1.55, 8), mats.canopyGlass);
  cab.position.y = 8.45;
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.3, 8), mats.hangarSteel);
  roof.position.y = 9.35;
  const radarPivot = new THREE.Group();
  radarPivot.position.y = 9.85;
  radarPivot.add(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.4, 0.24), mats.serviceYellow));
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.4, 5), mats.gantrySteel);
  ant.position.set(0.9, 10.1, 0.6);
  tower.add(shaft, catwalk, cab, roof, radarPivot, ant);
  tower.position.set(10.0, 0.29, 12.5);
  base.add(tower);

  // Bermed Fuel Farm (3 horizontal/vertical tanks inside concrete containment berm)
  const berm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 11.2), mats.concreteMat);
  berm.position.set(10.2, 0.54, 23);
  base.add(berm);
  for (let i = 0; i < 3; i += 1) {
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.7, 12), mats.hangarSteel);
    tk.position.set(10.2, 1.85, 19.2 + i * 3.8);
    base.add(tk);
  }

  // Windsock
  const wsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6), mats.concreteMat);
  wsPole.position.set(2.0, 1.95, -26);
  const windsockPivot = new THREE.Group();
  windsockPivot.position.set(2.0, 3.5, -26);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.4, 8), mats.serviceYellow);
  sock.rotation.z = -Math.PI * 0.5;
  sock.position.x = 0.7;
  windsockPivot.add(sock);
  base.add(wsPole, windsockPivot);

  // Geodesic white radar dome on concrete plinth
  const radomeBase = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 1.2, 10), mats.concreteMat);
  radomeBase.position.set(11.4, 0.85, 5.5);
  const radome = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 10), mats.radomeWhite);
  radome.position.set(11.4, 2.25, 5.5);
  base.add(radomeBase, radome);

  // 14 Perimeter coastal trees along east/north grass verges
  const pTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 0.6, 5), mats.gantrySteel, 14);
  const pCrowns = new THREE.InstancedMesh(new THREE.ConeGeometry(0.65, 1.75, 6), mats.coastalForest, 14);
  const pd = new THREE.Object3D();
  for (let i = 0; i < 14; i += 1) {
    const px = i < 10 ? 13.4 : -8 + (i - 10) * 5.2;
    const pz = i < 10 ? -28 + i * 6.2 : -34.2;
    pd.scale.setScalar(0.95 + (i % 3) * 0.14);
    pd.position.set(px, 0.55, pz); pd.updateMatrix(); pTrunks.setMatrixAt(i, pd.matrix);
    pd.position.set(px, 1.45, pz); pd.updateMatrix(); pCrowns.setMatrixAt(i, pd.matrix);
  }
  pTrunks.instanceMatrix.needsUpdate = pCrowns.instanceMatrix.needsUpdate = true;
  base.add(pTrunks, pCrowns);

  // Parked twin-engine military transport + 2 fighters on flightline apron
  const trp = new THREE.Group();
  trp.add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.65, 0.85), mats.heroLower));
  const tWing = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 4.6), mats.heroUpper);
  tWing.position.set(0.2, 0.25, 0);
  const tFin = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.12), mats.heroTrim);
  tFin.position.set(-1.7, 0.6, 0);
  trp.add(tWing, tFin);
  trp.position.set(5.4, 0.65, -20);
  trp.rotation.y = Math.PI * 0.85;
  base.add(trp);

  for (let i = 0; i < 2; i += 1) {
    const pk = new THREE.Group();
    const fus = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.38, 0.55), mats.heroUpper);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 2.2), mats.heroUpper);
    wing.position.x = -0.2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.08), mats.heroTrim);
    fin.position.set(-1.0, 0.35, 0);
    pk.add(fus, wing, fin);
    pk.position.set(5.6, 0.52, -10 + i * 11);
    pk.rotation.y = Math.PI * 0.92;
    base.add(pk);
  }

  // Instanced Runway Edge + Approach Beacons
  const beacons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 6, 6), mats.beaconAmber, 20);
  const bd = new THREE.Object3D();
  for (let i = 0; i < 8; i += 1) {
    const bz = -28 + i * 8;
    bd.position.set(-10.8, 0.43, bz); bd.updateMatrix(); beacons.setMatrixAt(i * 2, bd.matrix);
    bd.position.set(0.4, 0.43, bz); bd.updateMatrix(); beacons.setMatrixAt(i * 2 + 1, bd.matrix);
  }
  for (let i = 0; i < 4; i += 1) {
    bd.position.set(-8.2 + i * 2.0, 0.43, 33.4); bd.updateMatrix(); beacons.setMatrixAt(16 + i, bd.matrix);
  }
  beacons.instanceMatrix.needsUpdate = true;
  base.add(beacons);

  // Moving Fuel/Service Trucks
  const trucks = [];
  for (let i = 0; i < 2; i += 1) {
    const tr = new THREE.Group();
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 2.2), mats.serviceYellow);
    ch.position.y = 0.35;
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.5, 0.72), mats.concreteMat);
    cb.position.set(0, 0.72, 0.55);
    tr.add(ch, cb);
    tr.position.set(4.8, 0.29, -16 + i * 24);
    base.add(tr);
    trucks.push({ mesh: tr, dir: i === 0 ? 1 : -1, z: -16 + i * 24 });
  }
  return { group: base, radarPivot, windsockPivot, trucks };
}

function createShipWakeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uTime: { value: 0 }, uOvercast: { value: 0.08 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform float uOvercast; varying vec2 vUv;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        float dx = abs(vUv.x - 0.5);
        float y = vUv.y;
        float arm = exp(-pow((dx - (0.06 + y * 0.30)) * 26.0, 2.0));
        float wash = exp(-pow(dx * 13.0, 2.0)) * (1.0 - y * 0.55);
        float ripple = 0.72 + 0.28 * sin(y * 38.0 - uTime * 6.5 + h2(floor(vUv * 24.0)) * 3.1);
        float edge = smoothstep(0.0, 0.08, y) * pow(1.0 - y, 1.7) * smoothstep(0.48, 0.34, dx);
        float a = (arm * 0.62 + wash * 0.74) * ripple * edge * (0.78 - uOvercast * 0.34);
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.90, 0.96, 0.99, clamp(a, 0.0, 0.72));
      }
    `
  });
}

function buildExtrudedShape(pts, depth, bevel = 0.06) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
  g.translate(0, 0, -depth * 0.5);
  g.rotateX(Math.PI * 0.5);
  return g;
}

function buildNavalShip(mats, wakeMat, bootMat, isCarrier = false) {
  const g = new THREE.Group();
  let radar = null;
  if (isCarrier) {
    const hullPts = [[0, 15.5], [2.4, 9.5], [3.1, 1.0], [2.9, -11.5], [2.2, -13.5], [-2.2, -13.5], [-2.9, -11.5], [-3.1, 1.0], [-2.4, 9.5]];
    const hull = new THREE.Mesh(buildExtrudedShape(hullPts, 1.15, 0.06), mats.gantrySteel);
    hull.position.y = 0.55;
    const boot = new THREE.Mesh(buildExtrudedShape(hullPts.map(([x, z]) => [x * 1.02, z * 1.01]), 0.26, 0.02), bootMat);
    boot.position.y = -0.23;

    const deckPts = [[2.2, 16.0], [3.8, 11.0], [4.1, -13.2], [-2.8, -13.2], [-4.9, 2.5], [-4.4, 9.2], [-1.5, 16.0]];
    const flightDeck = new THREE.Mesh(buildExtrudedShape(deckPts, 0.22, 0.04), mats.tarmacMat);
    flightDeck.position.y = 1.335;

    const deckRunwayMat = mats.runwayMat.clone();
    deckRunwayMat.polygonOffset = true;
    deckRunwayMat.polygonOffsetFactor = -2;
    deckRunwayMat.polygonOffsetUnits = -2;
    const angleGeo = new THREE.PlaneGeometry(2.7, 19.5);
    angleGeo.rotateX(-Math.PI * 0.5);
    const angleStrip = new THREE.Mesh(angleGeo, deckRunwayMat);
    angleStrip.position.set(-1.45, 1.505, -1.8);
    angleStrip.rotation.y = -0.12;
    angleStrip.renderOrder = 2;

    const bowGeo = new THREE.PlaneGeometry(1.1, 9.6);
    bowGeo.rotateX(-Math.PI * 0.5);
    const bowStrip = new THREE.Mesh(bowGeo, deckRunwayMat);
    bowStrip.position.set(0.45, 1.502, 10.2);
    bowStrip.renderOrder = 2;

    // Starboard Island Superstructure seated flush at y = 1.485
    const isl = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.5, 5.2), mats.hangarSteel);
    tower.position.y = 1.25;
    const brWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 2.3), mats.canopyGlass);
    brWin.position.set(0, 2.1, 0.85);
    const priFly = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 1.4), mats.canopyGlass);
    priFly.position.set(-0.12, 2.75, 0.55);
    const funnel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.5), mats.ordnanceDark);
    funnel.position.set(0, 2.75, -1.4);
    const arrayP = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.55, 0.7), mats.concreteMat);
    arrayP.position.set(0, 1.65, 1.7);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 2.2, 6), mats.gantrySteel);
    mast.position.set(0, 3.6, -0.2);
    radar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 0.22), mats.serviceYellow);
    radar.position.set(0, 4.7, -0.2);
    isl.add(tower, brWin, priFly, funnel, arrayP, mast, radar);
    isl.position.set(3.15, 1.485, -3.2);

    // 3 miniature parked carrier jets seated cleanly at y = 1.62 inside deck bounds
    for (const [jx, jz] of [[2.55, 9.8], [2.65, 6.2], [2.55, -10.8]]) {
      const jet = new THREE.Group();
      jet.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 1.6), mats.heroUpper));
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.55), mats.heroTrim);
      w.position.z = -0.15;
      jet.add(w);
      jet.position.set(jx, 1.62, jz);
      jet.rotation.y = jz > 0 ? 0.2 : -0.35;
      g.add(jet);
    }

    const wake = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), wakeMat);
    wake.rotation.x = -Math.PI * 0.5;
    wake.position.set(0, -0.52, -30.5);
    wake.renderOrder = 1;
    g.add(hull, boot, flightDeck, angleStrip, bowStrip, isl, wake);
  } else {
    const hullPts = [[0, 10.2], [1.05, 5.4], [1.35, 0.2], [1.15, -7.2], [0.85, -8.8], [-0.85, -8.8], [-1.15, -7.2], [-1.35, 0.2], [-1.05, 5.4]];
    const hull = new THREE.Mesh(buildExtrudedShape(hullPts, 0.95, 0.06), mats.gantrySteel);
    hull.position.y = 0.28;
    const boot = new THREE.Mesh(buildExtrudedShape(hullPts.map(([x, z]) => [x * 1.03, z * 1.01]), 0.26, 0.02), bootMat);
    boot.position.y = -0.18;

    const vls = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.8), mats.concreteMat);
    vls.position.set(0, 0.88, 3.8);
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.36, 8), mats.hangarSteel);
    gun.position.set(0, 0.96, 6.2);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.25, 6), mats.ordnanceDark);
    barrel.rotation.x = Math.PI * 0.42;
    barrel.position.set(0, 1.08, 6.9);

    const deckhouse = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.35, 4.6), mats.hangarSteel);
    deckhouse.position.set(0, 1.44, -0.6);
    const brWin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.34, 1.5), mats.canopyGlass);
    brWin.position.set(0, 1.86, 0.8);
    const aegis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 0.65), mats.concreteMat);
    aegis.position.set(0, 1.54, 1.55);
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 0.95), mats.ordnanceDark);
    f1.position.set(0, 2.4, -0.2);
    const f2 = f1.clone();
    f2.position.z = -2.2;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.9, 6), mats.gantrySteel);
    mast.position.set(0, 3.0, 0.8);
    radar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 0.16), mats.serviceYellow);
    radar.position.set(0, 3.95, 0.8);

    const hangar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 1.8), mats.hangarSteel);
    hangar.position.set(0, 1.24, -3.6);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.1), mats.ordnanceDark);
    door.position.set(0, 1.19, -4.52);
    const padGeo = new THREE.CircleGeometry(0.92, 14);
    padGeo.rotateX(-Math.PI * 0.5);
    const pad = new THREE.Mesh(padGeo, mats.concreteMat);
    pad.position.set(0, 0.84, -6.6);

    const wake = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 22), wakeMat);
    wake.rotation.x = -Math.PI * 0.5;
    wake.position.set(0, -0.44, -19.8);
    wake.renderOrder = 1;
    g.add(hull, boot, vls, gun, barrel, deckhouse, brWin, aegis, f1, f2, mast, radar, hangar, door, pad, wake);
  }
  return { group: g, radar };
}

export function buildCorridorWorld(library) {
  const { mats, textures } = library;
  const group = new THREE.Group();

  const skyMat = createSkyDomeMaterial(textures.skyDay);
  group.add(new THREE.Mesh(new THREE.SphereGeometry(460, 32, 20), skyMat));

  const seaMat = createOceanShaderMaterial(textures.waterNormals, textures.skyDay);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(760, 760, 56, 56), seaMat);
  sea.rotation.x = -Math.PI * 0.5;
  sea.position.set(0, -8.0, -140);
  group.add(sea);

  const sharedReef = { overcast: { value: 0.08 }, sunTint: { value: new THREE.Color(1, 1, 1) } };

  // 5 Volcanic Archipelago Islands + Airbase in strictly disjoint slots (LOOP_LEN = 440)
  const islandSpecs = [
    [-56, -95, 40, 17, 44, 1.2], [-62, -235, 46, 22, 48, 3.7], [-58, -375, 42, 19, 46, 6.1],
    [56, -248, 44, 20, 48, 2.4], [58, -382, 46, 22, 48, 4.9]
  ];
  const islands = islandSpecs.map(([x, z, w, h, d, seed]) => {
    const isl = buildCoastalIsland(mats, sharedReef, w, h, d, seed);
    isl.position.set(x, -8.0, z);
    group.add(isl);
    return { mesh: isl };
  });

  // Airbase Peninsula in dedicated right-side slot (x = 42, z = -118, zero overlap with right islands)
  const airbase = buildAirbaseComplex(mats, sharedReef);
  airbase.group.position.set(42, -7.75, -118);
  group.add(airbase.group);

  // Naval Strike Group inside open central sea lane x in [-24, +14]
  const wakeMat = createShipWakeMaterial();
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x6c2824, roughness: 0.78, metalness: 0.1 });
  const vessels = [];
  const carrier = buildNavalShip(mats, wakeMat, bootMat, true);
  carrier.group.position.set(-13.5, -7.25, -170);
  group.add(carrier.group);
  vessels.push({ ...carrier, speed: 3.4 });
  [[-22.5, -98], [12.5, -245]].forEach(([vx, vz]) => {
    const ship = buildNavalShip(mats, wakeMat, bootMat, false);
    ship.group.position.set(vx, -7.35, vz);
    group.add(ship.group);
    vessels.push({ ...ship, speed: 3.4 });
  });

  // Volumetric Cloud Sprite Deck (18 banks x 3 sprites = 54 sculpted 512px cumulus sprites)
  const hiMat = new THREE.SpriteMaterial({ map: textures.cloudPuffTex, color: 0xffffff, transparent: true, opacity: 0.90, depthWrite: false, fog: true });
  const loMat = new THREE.SpriteMaterial({ map: textures.cloudPuffTex, color: 0xd8e2ee, transparent: true, opacity: 0.86, depthWrite: false, fog: true });
  const cloudBanks = [];
  for (let i = 0; i < 18; i += 1) {
    const cx = (i % 2 === 0 ? -1 : 1) * (28 + ((i * 23) % 58));
    const cy = (i % 3 === 0 ? 11.5 : 18.5) + (i % 4) * 3.8;
    const cz = -26 - i * 21;
    const sc = 1.05 + (i % 3) * 0.3;
    const offsets = [[0, 1.0, 0, 24, 12, true], [8.0, -0.4, 2.0, 18, 9.5, false], [-7.6, -0.3, -1.5, 19, 10, false]];
    const bankSprites = offsets.map(([ox, oy, oz, sx, sy, top]) => {
      const sp = new THREE.Sprite(top ? hiMat : loMat);
      sp.position.set(cx + ox * sc, cy + oy * sc, cz + oz * sc);
      sp.scale.set(sx * sc, sy * sc, 1);
      group.add(sp);
      return { sp, ox: ox * sc, oy: oy * sc, oz: oz * sc };
    });
    cloudBanks.push({ cx, cy, cz, sprites: bankSprites });
  }

  let currentWeather = 'clear';
  function setWeather(presetName) {
    const p = WEATHER_PRESETS[presetName] || WEATHER_PRESETS.clear;
    currentWeather = presetName;
    const skyTex = textures[p.skyKey] || textures.skyDay;
    skyMat.uniforms.uSkyMap.value = skyTex;
    skyMat.uniforms.uHorizon.value.setHex(p.horizon);
    skyMat.uniforms.uSunColor.value.setHex(p.sun);
    skyMat.uniforms.uSunDir.value.set(...p.sunPos).normalize();
    skyMat.uniforms.uOvercast.value = p.overcast;
    skyMat.uniforms.uExposure.value = p.skyExp;
    seaMat.uniforms.uSkyMap.value = skyTex;
    seaMat.uniforms.uHorizon.value.setHex(p.horizon);
    seaMat.uniforms.uSunColor.value.setHex(p.sun);
    seaMat.uniforms.uSunDir.value.set(...p.sunPos).normalize();
    seaMat.uniforms.uOvercast.value = p.overcast;
    sharedReef.overcast.value = p.overcast;
    sharedReef.sunTint.value.setHex(p.sun);
    wakeMat.uniforms.uOvercast.value = p.overcast;
    hiMat.color.setHex(p.cloudHi); hiMat.opacity = p.cloudOp;
    loMat.color.setHex(p.cloudLo); loMat.opacity = p.cloudOp * 0.94;
    return p;
  }

  function update(dt, elapsed, forwardSpeed) {
    const speed = Math.max(6, forwardSpeed || 34);
    seaMat.uniforms.uTime.value = elapsed;
    wakeMat.uniforms.uTime.value = elapsed;
    const terrainDz = dt * speed * 0.28;
    for (let i = 0; i < islands.length; i += 1) {
      islands[i].mesh.position.z += terrainDz;
      if (islands[i].mesh.position.z > 85) islands[i].mesh.position.z -= 440;
    }
    airbase.group.position.z += terrainDz;
    if (airbase.group.position.z > 85) airbase.group.position.z -= 440;
    airbase.radarPivot.rotation.y += dt * 1.45;
    airbase.windsockPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.22;
    for (let i = 0; i < airbase.trucks.length; i += 1) {
      const tr = airbase.trucks[i];
      tr.z += dt * 3.8 * tr.dir;
      if (tr.z > 22) tr.dir = -1;
      if (tr.z < -22) tr.dir = 1;
      tr.mesh.position.z = tr.z;
    }
    for (let i = 0; i < vessels.length; i += 1) {
      const v = vessels[i];
      v.group.position.z += dt * (speed * 0.22 - v.speed);
      if (v.group.position.z > 65) v.group.position.z -= 360;
      v.group.rotation.z = Math.sin(elapsed * 1.1 + i) * 0.018;
      v.group.rotation.x = Math.cos(elapsed * 0.85 + i) * 0.012;
      if (v.radar) v.radar.rotation.y += dt * 1.6;
    }
    for (let i = 0; i < cloudBanks.length; i += 1) {
      const b = cloudBanks[i];
      b.cz += dt * speed * 0.24;
      if (b.cz > 65) b.cz -= 390;
      for (const item of b.sprites) item.sp.position.z = b.cz + item.oz;
    }
  }

  return { group, update, setWeather, getWeather: () => currentWeather };
}
