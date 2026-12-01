// Fluid aerodynamic Valkyrie-7 Interceptor: curved LERX body, variable-sweep wings, flaps, and GLSL afterburners.

import * as THREE from 'three';
import { PALETTE } from './gameConfig.js';

function createAfterburnerShader() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal + vec3(1e-5));
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        float axial = clamp(vUv.y, 0.0, 1.0);
        float diamonds = 0.55 + 0.45 * sin(axial * 24.0 + uTime * 38.0);
        float rim = clamp(abs(dot(normalize(vNormalV + vec3(1e-5)), normalize(vViewPos + vec3(1e-5)))), 0.0, 1.0);
        float core = pow(max(0.0001, rim), 1.4);
        vec3 baseCol = mix(vec3(0.12, 0.72, 1.0), vec3(0.95, 0.98, 1.0), core * diamonds);
        baseCol = mix(baseCol, vec3(1.0, 0.85, 0.42), uBoost * (1.0 - axial) * 0.4);
        float alpha = smoothstep(0.0, 0.2, axial) * pow(max(0.0001, axial), 0.75) * (0.45 + 0.55 * core);
        gl_FragColor = vec4(baseCol, alpha * 0.92);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export function buildValkyrieJet(library) {
  const { mats } = library;
  const root = new THREE.Group();
  const hull = new THREE.Group();
  root.add(hull);

  // 1. Curved LERX blended fuselage body (nose at -Z, nozzles at +Z)
  const fuseShape = new THREE.Shape();
  fuseShape.moveTo(0, -2.75);
  fuseShape.quadraticCurveTo(0.45, -1.65, 0.62, -0.65);
  fuseShape.quadraticCurveTo(0.92, -0.05, 0.88, 0.82);
  fuseShape.quadraticCurveTo(0.76, 1.48, 0.48, 1.78);
  fuseShape.lineTo(0, 1.9);
  fuseShape.lineTo(-0.48, 1.78);
  fuseShape.quadraticCurveTo(-0.76, 1.48, -0.88, 0.82);
  fuseShape.quadraticCurveTo(-0.92, -0.05, -0.62, -0.65);
  fuseShape.quadraticCurveTo(-0.45, -1.65, 0, -2.75);

  const fuseGeo = new THREE.ExtrudeGeometry(fuseShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.12,
    bevelSegments: 5,
    curveSegments: 16,
  });
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.translate(0, 0.18, 0);
  const fuselage = new THREE.Mesh(fuseGeo, mats.heroCeramic);
  fuselage.castShadow = true;
  hull.add(fuselage);

  // Tapered Lathe radome nosecone
  const nosePts = [
    new THREE.Vector2(0.005, 1.2),
    new THREE.Vector2(0.18, 0.65),
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.44, -0.35),
  ];
  const noseGeo = new THREE.LatheGeometry(nosePts, 24);
  noseGeo.rotateX(-Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, mats.heroCobalt);
  nose.position.set(0, 0.06, -2.15);
  hull.add(nose);

  // 2. True swept-back variable-sweep curved delta wings + articulated ailerons + wingtip anchors
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.0, -0.42);
  wingShape.quadraticCurveTo(1.25, 0.25, 2.45, 1.15);
  wingShape.lineTo(2.22, 1.48);
  wingShape.quadraticCurveTo(1.15, 0.92, 0.0, 0.62);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 4,
    curveSegments: 14,
  });
  wingGeo.rotateX(Math.PI / 2);

  const wingPivots = [];
  const ailerons = [];
  const wingtipLeft = new THREE.Object3D();
  const wingtipRight = new THREE.Object3D();

  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.56, 0.06, 0.18);

    const wing = new THREE.Mesh(wingGeo, mats.heroCeramic);
    if (side < 0) wing.scale.x = -1;
    wing.castShadow = true;

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.16), mats.heroCobalt);
    stripe.position.set(side * 1.18, 0.03, 0.56);
    stripe.rotation.y = -side * 0.52;

    const aileron = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.22), mats.gildedBronze);
    aileron.position.set(side * 1.35, 0.01, 0.92);
    aileron.rotation.y = -side * 0.48;

    const tipBeacon = new THREE.Object3D();
    tipBeacon.position.set(side * 2.38, 0.02, 1.34);

    pivot.add(wing, stripe, aileron, tipBeacon);
    hull.add(pivot);
    wingPivots.push(pivot);
    ailerons.push(aileron);
    if (side < 0) wingtipLeft.parentAnchor = tipBeacon;
    else wingtipRight.parentAnchor = tipBeacon;
  }

  // 3. Swept trapezoidal canted twin tail fins + dynamic horizontal stabilators
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(0.32, 0.12, 0.65, 0.0);
  finShape.lineTo(1.12, 1.05);
  finShape.quadraticCurveTo(0.72, 1.12, 0.52, 1.02);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 10,
  });
  finGeo.rotateY(Math.PI / 2);

  const stabilators = [];
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(finGeo, mats.heroCobalt);
    fin.position.set(side * 0.5, 0.2, 0.92);
    fin.rotation.z = -side * 0.42;
    fin.castShadow = true;
    hull.add(fin);

    const stab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 0.55), mats.heroCeramic);
    stab.position.set(side * 0.96, 0.04, 1.48);
    stab.rotation.y = -side * 0.45;
    hull.add(stab);
    stabilators.push(stab);
  }

  // 4. Sculpted teardrop canopy
  const canopyGeo = new THREE.SphereGeometry(0.34, 24, 16);
  canopyGeo.scale(0.84, 0.68, 2.3);
  const canopy = new THREE.Mesh(canopyGeo, mats.heroCanopy);
  canopy.position.set(0, 0.44, -0.72);
  hull.add(canopy);

  // 5. Twin Lathe exhaust nozzles + fluid GLSL plasma afterburner plumes
  const nozzleProfile = [
    new THREE.Vector2(0.01, -0.75),
    new THREE.Vector2(0.26, -0.7),
    new THREE.Vector2(0.29, 0.35),
    new THREE.Vector2(0.22, 0.78),
    new THREE.Vector2(0.27, 0.88),
    new THREE.Vector2(0.18, 0.88),
  ];
  const nozzleGeo = new THREE.LatheGeometry(nozzleProfile, 32);
  nozzleGeo.rotateX(Math.PI / 2);
  const nozzleRingGeo = new THREE.TorusGeometry(0.22, 0.04, 12, 28);

  const afterburnerMat = createAfterburnerShader();
  const plumeGeo = new THREE.CylinderGeometry(0.02, 0.28, 2.2, 20, 1, true);
  plumeGeo.rotateX(Math.PI / 2);
  plumeGeo.translate(0, 0, 1.1);

  const plumes = [];
  for (const side of [-1, 1]) {
    const nozzle = new THREE.Mesh(nozzleGeo, mats.obsidianMetal);
    nozzle.position.set(side * 0.4, 0.08, 1.15);
    hull.add(nozzle);

    const ring = new THREE.Mesh(nozzleRingGeo, mats.gildedBronze);
    ring.position.set(side * 0.4, 0.08, 2.02);
    hull.add(ring);

    const plume = new THREE.Mesh(plumeGeo, afterburnerMat);
    plume.position.set(side * 0.4, 0.08, 1.98);
    hull.add(plume);
    plumes.push(plume);
  }

  // 6. Mach Vapor Shock Cone & Barrel Roll Energy Halo
  const machConeGeo = new THREE.ConeGeometry(2.1, 2.8, 36, 1, true);
  machConeGeo.rotateX(-Math.PI / 2);
  const machConeMat = new THREE.MeshBasicMaterial({
    color: 0xb8f8ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const machCone = new THREE.Mesh(machConeGeo, machConeMat);
  machCone.position.set(0, 0.1, 0.4);
  hull.add(machCone);

  const rollRingGeo = new THREE.TorusGeometry(2.05, 0.055, 10, 40);
  const rollRingMat = new THREE.MeshBasicMaterial({
    color: PALETTE.heroCyan,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rollRing = new THREE.Mesh(rollRingGeo, rollRingMat);
  hull.add(rollRing);

  let hitFlash = 0;

  function triggerHitFlash() {
    hitFlash = 1.0;
  }

  function update(dt, elapsed, state) {
    hitFlash = Math.max(0, hitFlash - dt * 4.5);
    if (mats.heroCeramic.userData.shader) {
      mats.heroCeramic.userData.shader.uniforms.uHitFlash.value = hitFlash;
    }

    // Dynamic wing sweep + responsive aileron & stabilator deflection
    const targetSweep = state.boosting ? 0.34 : 0.08;
    const sweep = THREE.MathUtils.lerp(wingPivots[1].rotation.y, targetSweep, Math.min(1, dt * 8));
    wingPivots[0].rotation.y = -sweep;
    wingPivots[1].rotation.y = sweep;

    ailerons[0].rotation.x = state.bankTilt * 0.45;
    ailerons[1].rotation.x = -state.bankTilt * 0.45;
    stabilators[0].rotation.x = state.pitchTilt * 0.65;
    stabilators[1].rotation.x = state.pitchTilt * 0.65;

    hull.rotation.z = state.rollAngle + state.bankTilt;
    hull.rotation.x = state.pitchTilt;
    hull.rotation.y = (state.yawLead ?? 0);

    // Fluid GLSL afterburner plumes
    afterburnerMat.uniforms.uTime.value = elapsed;
    afterburnerMat.uniforms.uBoost.value = THREE.MathUtils.lerp(
      afterburnerMat.uniforms.uBoost.value,
      state.boosting ? 1.0 : 0.0,
      Math.min(1, dt * 10),
    );
    const baseLen = state.boosting ? 1.75 : 0.92;
    const flicker = 0.92 + Math.sin(elapsed * 45) * 0.1;
    for (const p of plumes) {
      p.scale.set(state.boosting ? 1.25 : 0.95, state.boosting ? 1.25 : 0.95, baseLen * flicker);
    }

    const targetConeOp = state.boosting ? 0.22 + Math.sin(elapsed * 22) * 0.05 : 0;
    machConeMat.opacity = THREE.MathUtils.lerp(machConeMat.opacity, targetConeOp, Math.min(1, dt * 10));
    machCone.visible = machConeMat.opacity > 0.01;

    rollRing.visible = state.invulnTimer > 0 || state.rolling;
    if (rollRing.visible) {
      rollRing.rotation.z = elapsed * 6;
      rollRingMat.opacity = state.rolling ? 0.68 : 0.24 + Math.abs(Math.sin(elapsed * 18)) * 0.24;
    }
  }

  function getWingtipWorldPositions(leftOut, rightOut) {
    root.updateMatrixWorld(true);
    wingtipLeft.parentAnchor.getWorldPosition(leftOut);
    wingtipRight.parentAnchor.getWorldPosition(rightOut);
  }

  return { root, update, triggerHitFlash, getWingtipWorldPositions };
}
