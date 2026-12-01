// Forward-scrolling 3D sky-ocean-canyon corridor with sunlit shader, mesas, sky arches, and cloud banks.

import * as THREE from 'three';

function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.0, 0.16, -0.98).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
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
        vec3 zenith = vec3(0.05, 0.16, 0.38);
        vec3 midSky = vec3(0.16, 0.42, 0.72);
        vec3 horizon = vec3(0.96, 0.58, 0.30);

        vec3 col = mix(horizon, midSky, smoothstep(-0.02, 0.28, h));
        col = mix(col, zenith, smoothstep(0.24, 0.85, h));

        float sunDot = max(0.0, dot(dir, uSunDir));
        float sunGlow = pow(max(0.0001, sunDot), 10.0) * 0.65;
        float sunDisc = smoothstep(0.9965, 0.9992, sunDot);
        col += vec3(1.0, 0.78, 0.45) * sunGlow + vec3(1.0, 0.96, 0.86) * sunDisc * 1.4;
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
        float w1 = noise(p * 0.14 + vec2(uTime * 0.3, 0.0));
        float w2 = noise(p * 0.36 - vec2(0.0, uTime * 0.45));
        float wave = w1 * 0.65 + w2 * 0.35;

        // Perspective speed-grid ribs & sunlit sea shimmer
        float lane = smoothstep(0.92, 1.0, cos(p.x * 0.55));
        float distZ = clamp(-vWorldXZ.y / 240.0, 0.0, 1.0);
        float centerPath = exp(-abs(vWorldXZ.x) * 0.065);

        vec3 seaDeep = vec3(0.04, 0.21, 0.42);
        vec3 seaCrest = vec3(0.11, 0.42, 0.68);
        vec3 sunReflect = vec3(0.98, 0.66, 0.34) * pow(max(0.0001, wave), 3.0) * centerPath * 0.95;

        vec3 col = mix(seaDeep, seaCrest, wave) + sunReflect + vec3(0.08, 0.24, 0.42) * lane * 0.35;
        vec3 fogColor = vec3(0.92, 0.60, 0.36);
        col = mix(col, fogColor, smoothstep(0.45, 0.98, distZ));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthWrite: true,
  });
}

function buildMesaCluster(mats) {
  const group = new THREE.Group();
  const tier1Geo = new THREE.CylinderGeometry(4.2, 8.8, 13, 18, 4);
  const pos1 = tier1Geo.attributes.position;
  for (let i = 0; i < pos1.count; i += 1) {
    const px = pos1.getX(i);
    const py = pos1.getY(i);
    const pz = pos1.getZ(i);
    const jag = 1 + 0.16 * Math.sin(py * 0.9 + Math.atan2(pz, px) * 5.0);
    pos1.setXYZ(i, px * jag, py, pz * jag);
  }
  tier1Geo.computeVertexNormals();

  const tier2Geo = new THREE.CylinderGeometry(1.9, 4.6, 12, 16, 3);
  const pos2 = tier2Geo.attributes.position;
  for (let i = 0; i < pos2.count; i += 1) {
    const px = pos2.getX(i);
    const py = pos2.getY(i);
    const pz = pos2.getZ(i);
    const jag = 1 + 0.14 * Math.cos(py * 1.1 + Math.atan2(pz, px) * 4.0);
    pos2.setXYZ(i, px * jag, py, pz * jag);
  }
  tier2Geo.computeVertexNormals();

  const m1 = new THREE.Mesh(tier1Geo, mats.mesaRock);
  m1.position.y = 6.2;
  m1.receiveShadow = true;
  group.add(m1);

  const m2 = new THREE.Mesh(tier2Geo, mats.mesaRock);
  m2.position.set(1.3, 15.8, -0.7);
  m2.rotation.y = 0.6;
  group.add(m2);

  // Sea-foam surf collar around mesa base
  const foamGeo = new THREE.RingGeometry(8.2, 9.6, 24);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.45 });
  const foam = new THREE.Mesh(foamGeo, foamMat);
  foam.position.y = 0.6;
  group.add(foam);

  return group;
}

function buildSkyArch(mats) {
  const arch = new THREE.Group();
  const spanR = 32;
  const archGeo = new THREE.TorusGeometry(spanR, 1.15, 10, 36, Math.PI);
  const mainArch = new THREE.Mesh(archGeo, mats.gantrySteel);
  mainArch.position.set(0, 14, 0);
  arch.add(mainArch);

  const innerTrimGeo = new THREE.TorusGeometry(spanR - 1.5, 0.35, 8, 36, Math.PI);
  const innerTrim = new THREE.Mesh(innerTrimGeo, mats.gildedBronze);
  innerTrim.position.set(0, 14, 0);
  arch.add(innerTrim);

  const pillarGeo = new THREE.CylinderGeometry(1.4, 2.2, 16, 12);
  const beaconGeo = new THREE.OctahedronGeometry(1.15, 0);
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(pillarGeo, mats.gantrySteel);
    p.position.set(side * spanR, 7, 0);
    arch.add(p);

    const b = new THREE.Mesh(beaconGeo, mats.coreGold);
    b.position.set(side * (spanR - 2), 26, 0);
    arch.add(b);
  }
  const topBeacon = new THREE.Mesh(beaconGeo, mats.coreGold);
  topBeacon.position.set(0, 14 + spanR + 1.5, 0);
  arch.add(topBeacon);

  return arch;
}

export function buildCorridorWorld(library) {
  const { mats } = library;
  const group = new THREE.Group();

  // 1. Sky dome
  const skyGeo = new THREE.SphereGeometry(420, 32, 20);
  const skyMat = createSkyDomeMaterial();
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // 2. Sunlit scrolling ocean below (y = -8)
  const seaGeo = new THREE.PlaneGeometry(480, 480);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = createOceanShaderMaterial();
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.position.set(0, -8, -170);
  group.add(seaMesh);

  // 3. Flanking terraced canyon mesas recycling along corridor
  const mesas = [];
  const mesaSpan = 280;
  const mesaCount = 18;
  for (let i = 0; i < mesaCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const mesa = buildMesaCluster(mats);
    const z = -260 + (i / mesaCount) * mesaSpan;
    const x = side * (29 + (i % 3) * 11);
    const scaleY = 0.9 + (i % 4) * 0.35;
    mesa.position.set(x, -8.5, z);
    mesa.scale.set(1.15 + (i % 2) * 0.4, scaleY, 1.2 + (i % 3) * 0.3);
    mesa.rotation.y = i * 0.9;
    group.add(mesa);
    mesas.push(mesa);
  }

  // 4. Monumental Sky-Arch Gantries flying overhead for supersonic speed sensation
  const arches = [];
  const archSpacing = 70;
  const archCount = 4;
  for (let i = 0; i < archCount; i += 1) {
    const arch = buildSkyArch(mats);
    arch.position.set(0, -8, -50 - i * archSpacing);
    group.add(arch);
    arches.push(arch);
  }

  // 5. Smooth layered cloud banks
  const cloudGeo = new THREE.SphereGeometry(3.6, 16, 12);
  cloudGeo.scale(2.5, 0.58, 1.5);
  const cloudCount = 28;
  const cloudMesh = new THREE.InstancedMesh(cloudGeo, mats.cloudMat, cloudCount);
  const clouds = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < cloudCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    clouds.push({
      x: side * (16 + ((i * 19) % 44)),
      y: 12 + ((i * 7) % 18),
      z: -260 + (i / cloudCount) * 280,
      scale: 0.9 + (i % 4) * 0.45,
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

    for (const m of mesas) {
      m.position.z += dz;
      if (m.position.z > 28) {
        m.position.z -= mesaSpan;
      }
    }

    for (const a of arches) {
      a.position.z += dz;
      if (a.position.z > 24) {
        a.position.z -= archCount * archSpacing;
      }
    }

    for (let i = 0; i < cloudCount; i += 1) {
      const c = clouds[i];
      c.z += dz * 0.82;
      if (c.z > 26) c.z -= 280;
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(0, i * 0.4, 0);
      dummy.scale.setScalar(c.scale);
      dummy.updateMatrix();
      cloudMesh.setMatrixAt(i, dummy.matrix);
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
  }

  return { group, update };
}
