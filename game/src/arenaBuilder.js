// Sculpted high-poly Octagonal Solar-Forge Arena, pylons, instanced collector vanes, and GLSL Corona Abyss.

import * as THREE from 'three';
import { ARENA_CONFIG, PALETTE } from './gameConfig.js';

function createOctagonShape(radius) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createCoronaAbyssMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBossBoost: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uBossBoost;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float dist = length(vUv);
        float angle = atan(vUv.y, vUv.x);
        float swirl = angle + dist * 2.4 - uTime * 0.22;
        vec2 flowUv = vec2(cos(swirl), sin(swirl)) * (dist * 3.8) + vec2(uTime * 0.14, -uTime * 0.09);
        float n1 = noise(flowUv * 2.2);
        float n2 = noise(flowUv * 4.7 - uTime * 0.18);
        float veins = pow(max(0.0001, n1 * 0.65 + n2 * 0.35), 2.1);

        float ring1 = smoothstep(0.025, 0.0, abs(dist - 0.56 + sin(angle * 8.0 + uTime) * 0.01));
        float ring2 = smoothstep(0.02, 0.0, abs(dist - 0.78 - cos(angle * 4.0 - uTime * 0.7) * 0.012));

        vec3 abyss = vec3(0.03, 0.045, 0.09);
        vec3 solarAmber = mix(vec3(0.75, 0.42, 0.12), vec3(0.95, 0.28, 0.18), uBossBoost);
        vec3 coronaGlow = vec3(0.18, 0.48, 0.85) * (ring1 * 0.45 + ring2 * 0.35);

        float radialFade = smoothstep(1.0, 0.25, dist);
        vec3 col = abyss + solarAmber * veins * 0.55 * radialFade + coronaGlow * radialFade;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthWrite: true,
  });
}

function buildPylonMesh(mats) {
  const pylon = new THREE.Group();

  // Lathe pedestal with stepped cooling fins (32 segments)
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.45, 0),
    new THREE.Vector2(1.3, 0.7),
    new THREE.Vector2(0.92, 1.2),
    new THREE.Vector2(1.08, 1.55),
    new THREE.Vector2(0.76, 1.85),
    new THREE.Vector2(0.95, 2.3),
    new THREE.Vector2(0.62, 2.8),
    new THREE.Vector2(0.45, 3.65),
    new THREE.Vector2(0.01, 3.9),
  ];
  const spireGeo = new THREE.LatheGeometry(pts, 32);
  const spire = new THREE.Mesh(spireGeo, mats.arenaTrim);
  spire.castShadow = true;
  spire.receiveShadow = true;
  pylon.add(spire);

  // Rotating bronze gyro ring
  const ringGeo = new THREE.TorusGeometry(1.18, 0.14, 16, 40);
  const gyroRing = new THREE.Mesh(ringGeo, mats.gildedBronze);
  gyroRing.position.y = 2.45;
  gyroRing.castShadow = true;
  pylon.add(gyroRing);

  // Inner telemetry crystal
  const crystalGeo = new THREE.OctahedronGeometry(0.48, 1);
  const crystal = new THREE.Mesh(crystalGeo, mats.heroThruster);
  crystal.position.y = 2.45;
  pylon.add(crystal);

  return { pylon, gyroRing, crystal };
}

export function buildSolarForgeArena(library) {
  const { mats } = library;
  const group = new THREE.Group();

  // 1. Main beveled octagonal combat deck with normalized planar UVs so hex tiles render crisp
  const outerShape = createOctagonShape(ARENA_CONFIG.radius);
  const deckGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: ARENA_CONFIG.deckThickness,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.35,
    bevelSegments: 4,
    curveSegments: 16,
  });
  deckGeo.rotateX(Math.PI / 2);
  const posAttr = deckGeo.attributes.position;
  const uvAttr = deckGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i += 1) {
    uvAttr.setXY(i, posAttr.getX(i) * 0.085, posAttr.getZ(i) * 0.085);
  }
  uvAttr.needsUpdate = true;

  const deckMesh = new THREE.Mesh(deckGeo, mats.arenaDeck);
  deckMesh.position.y = -0.15;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // Sculpted radial deck ribs & tactical bronze spoke conduits
  const spokeGeo = new THREE.BoxGeometry(0.32, 0.06, ARENA_CONFIG.radius - 1.2);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const spoke = new THREE.Mesh(spokeGeo, mats.arenaTrim);
    spoke.position.set(
      Math.cos(angle) * (ARENA_CONFIG.radius * 0.5),
      0.01,
      Math.sin(angle) * (ARENA_CONFIG.radius * 0.5),
    );
    spoke.rotation.y = -angle + Math.PI / 2;
    spoke.receiveShadow = true;
    group.add(spoke);
  }

  // 2. Sculpted gilded perimeter curb rail (8 beveled segments)
  const curbGeo = new THREE.TorusGeometry(ARENA_CONFIG.radius - 0.55, 0.22, 16, 8);
  curbGeo.rotateX(Math.PI / 2);
  curbGeo.rotateY(Math.PI / 8);
  const curbMesh = new THREE.Mesh(curbGeo, mats.gildedBronze);
  curbMesh.position.y = 0.08;
  curbMesh.receiveShadow = true;
  group.add(curbMesh);

  // Inner tactical reticle rings inlaid in deck
  const innerRingGeo = new THREE.RingGeometry(11.6, 11.95, 64);
  innerRingGeo.rotateX(-Math.PI / 2);
  const innerRing = new THREE.Mesh(innerRingGeo, mats.gildedBronze);
  innerRing.position.y = 0.02;
  group.add(innerRing);

  const centerRingGeo = new THREE.RingGeometry(4.2, 4.48, 48);
  centerRingGeo.rotateX(-Math.PI / 2);
  const centerRing = new THREE.Mesh(centerRingGeo, mats.arenaTrim);
  centerRing.position.y = 0.02;
  group.add(centerRing);

  // 3. 8 Corner Capacitor Pylons
  const gyroRings = [];
  const crystals = [];
  for (let i = 0; i < ARENA_CONFIG.pylonCount; i += 1) {
    const angle = (i / ARENA_CONFIG.pylonCount) * Math.PI * 2 + Math.PI / 8;
    const { pylon, gyroRing, crystal } = buildPylonMesh(mats);
    pylon.position.set(
      Math.cos(angle) * (ARENA_CONFIG.radius + 0.35),
      -0.6,
      Math.sin(angle) * (ARENA_CONFIG.radius + 0.35),
    );
    pylon.rotation.y = -angle;
    group.add(pylon);
    gyroRings.push(gyroRing);
    crystals.push(crystal);
  }

  // 4. Instanced floating outer solar collector vanes (24 architectural midground silhouettes)
  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(-1.1, 0);
  vaneShape.lineTo(1.1, 0);
  vaneShape.lineTo(0.75, 4.4);
  vaneShape.lineTo(-0.75, 4.4);
  vaneShape.closePath();
  const vaneGeo = new THREE.ExtrudeGeometry(vaneShape, {
    depth: 0.25,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  const vaneCount = 24;
  const vanes = new THREE.InstancedMesh(vaneGeo, mats.arenaTrim, vaneCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < vaneCount; i += 1) {
    const angle = (i / vaneCount) * Math.PI * 2;
    const dist = ARENA_CONFIG.radius + 7.5 + (i % 2) * 3.8;
    dummy.position.set(Math.cos(angle) * dist, -5.2 - (i % 3) * 1.4, Math.sin(angle) * dist);
    dummy.rotation.set(0.32, -angle + Math.PI / 2, 0);
    dummy.scale.set(1, 1 + (i % 2) * 0.35, 1);
    dummy.updateMatrix();
    vanes.setMatrixAt(i, dummy.matrix);
  }
  vanes.instanceMatrix.needsUpdate = true;
  group.add(vanes);

  // 5. Lower Solar Corona Abyss plane
  const abyssGeo = new THREE.CircleGeometry(110, 64);
  abyssGeo.rotateX(-Math.PI / 2);
  const abyssMat = createCoronaAbyssMaterial();
  const abyssMesh = new THREE.Mesh(abyssGeo, abyssMat);
  abyssMesh.position.y = -11.5;
  group.add(abyssMesh);

  // Subtle ambient orbital ring around the whole arena
  const outerHaloGeo = new THREE.TorusGeometry(ARENA_CONFIG.radius + 14.5, 0.26, 12, 96);
  outerHaloGeo.rotateX(Math.PI / 2);
  const outerHalo = new THREE.Mesh(outerHaloGeo, mats.gildedBronze);
  outerHalo.position.y = -6.2;
  group.add(outerHalo);

  function update(dt, elapsed, coronaCharge, bossActive) {
    abyssMat.uniforms.uTime.value = elapsed;
    abyssMat.uniforms.uBossBoost.value = THREE.MathUtils.lerp(
      abyssMat.uniforms.uBossBoost.value,
      bossActive ? 1.0 : 0.0,
      Math.min(1, dt * 3.0),
    );
    const spinSpeed = 1.1 + (coronaCharge / 100) * 2.4;
    for (let i = 0; i < gyroRings.length; i += 1) {
      gyroRings[i].rotation.x = elapsed * spinSpeed + i * 0.7;
      gyroRings[i].rotation.y = elapsed * 0.8 + i;
      crystals[i].rotation.y = -elapsed * 1.6;
      crystals[i].position.y = 2.45 + Math.sin(elapsed * 2.5 + i) * 0.14;
    }
    outerHalo.rotation.z = elapsed * 0.06;
  }

  return { group, update, radius: ARENA_CONFIG.playRadius };
}
