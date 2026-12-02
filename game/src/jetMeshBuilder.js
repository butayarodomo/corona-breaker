// Realistic modern twin-tail multirole fighter jet (F/A-18E / F-15E inspired) with zero-overlap geometry.

import * as THREE from 'three';

function createRealisticAfterburnerShader() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime; uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float axial = 1.0 - clamp(vUv.y, 0.0, 1.0);
        float diamonds = pow(0.5 + 0.5 * sin(axial * 32.0 - uTime * 54.0), 2.2);
        vec3 outerFlame = mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.84, 0.42), diamonds);
        vec3 shockCol = mix(outerFlame, vec3(1.0, 0.97, 0.88), pow(axial, 1.4) * (0.45 + 0.55 * diamonds));
        vec3 col = mix(shockCol, vec3(0.62, 0.78, 1.0), smoothstep(0.75, 1.0, axial) * 0.36);
        float boostGlow = 0.65 + 0.55 * uBoost;
        float alpha = pow(max(0.0001, axial), 0.72) * (0.52 + 0.48 * diamonds) * boostGlow;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

function buildMissilesAndOrdnance(mats) {
  const mBodyGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.62), new THREE.Vector2(0.044, -0.44),
    new THREE.Vector2(0.046, 0.52), new THREE.Vector2(0.04, 0.56),
  ], 12);
  mBodyGeo.rotateX(Math.PI / 2);
  const mSeekerGeo = new THREE.ConeGeometry(0.036, 0.18, 10);
  mSeekerGeo.rotateX(-Math.PI / 2);
  const mFinGeo = new THREE.BoxGeometry(0.16, 0.012, 0.12);

  function createMissileMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(mBodyGeo, mats.missileWhite);
    const tip = new THREE.Mesh(mSeekerGeo, mats.ordnanceDark);
    tip.position.z = -0.52;
    const f1 = new THREE.Mesh(mFinGeo, mats.ordnanceDark);
    f1.position.z = 0.44;
    const f2 = new THREE.Mesh(mFinGeo, mats.ordnanceDark);
    f2.position.z = 0.44;
    f2.rotation.z = Math.PI / 2;
    g.add(body, tip, f1, f2);
    return g;
  }

  return { createMissileMesh };
}

export function buildValkyrieJet(library) {
  const { mats } = library;
  const root = new THREE.Group();
  const hull = new THREE.Group();
  root.add(hull);

  // 1. Main Lathe fuselage (nose joint at z=-1.75, aft deck at z=+2.15) + pointed composite radome
  const fusePts = [
    new THREE.Vector2(0.24, -1.75), new THREE.Vector2(0.35, -1.05),
    new THREE.Vector2(0.42, -0.15), new THREE.Vector2(0.41, 1.15),
    new THREE.Vector2(0.34, 2.15),
  ];
  const fuseGeo = new THREE.LatheGeometry(fusePts, 24);
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.scale(1.06, 0.78, 1.0);
  const fuselage = new THREE.Mesh(fuseGeo, mats.heroUpper);
  fuselage.castShadow = true;
  hull.add(fuselage);

  const nosePts = [
    new THREE.Vector2(0.008, -3.08), new THREE.Vector2(0.11, -2.55),
    new THREE.Vector2(0.19, -2.1), new THREE.Vector2(0.242, -1.73),
  ];
  const noseGeo = new THREE.LatheGeometry(nosePts, 20);
  noseGeo.rotateX(Math.PI / 2);
  noseGeo.scale(1.06, 0.78, 1.0);
  const radome = new THREE.Mesh(noseGeo, mats.radomeDark);
  radome.castShadow = true;
  hull.add(radome);

  // Pitot probe on nose tip
  const pitotGeo = new THREE.CylinderGeometry(0.008, 0.014, 0.24, 8);
  pitotGeo.rotateX(Math.PI / 2);
  const pitot = new THREE.Mesh(pitotGeo, mats.titaniumNozzle);
  pitot.position.set(0, 0, -3.18);
  hull.add(pitot);

  // 2. Twin conformal engine nacelles & cheek air intakes (flush with sides)
  const nacGeo = new THREE.CylinderGeometry(0.22, 0.23, 2.85, 16);
  nacGeo.rotateX(Math.PI / 2);
  const intakeOuterGeo = new THREE.BoxGeometry(0.26, 0.34, 1.15);
  const intakeMouthGeo = new THREE.BoxGeometry(0.2, 0.24, 0.04);
  for (const s of [-1, 1]) {
    const nac = new THREE.Mesh(nacGeo, mats.heroLower);
    nac.position.set(s * 0.33, -0.02, 0.72);
    const intakeBox = new THREE.Mesh(intakeOuterGeo, mats.heroUpper);
    intakeBox.position.set(s * 0.45, -0.04, -0.35);
    const mouth = new THREE.Mesh(intakeMouthGeo, mats.intakeDark);
    mouth.position.set(s * 0.45, -0.04, -0.93);
    hull.add(nac, intakeBox, mouth);
  }

  // LERX strakes blending nose sides cleanly into wing roots
  const lerxShape = new THREE.Shape();
  lerxShape.moveTo(0.24, -1.45);
  lerxShape.quadraticCurveTo(0.55, -0.95, 0.64, -0.32);
  lerxShape.lineTo(0.26, -0.22);
  lerxShape.closePath();
  const lerxGeo = new THREE.ExtrudeGeometry(lerxShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  lerxGeo.translate(0, 0, -0.035);
  lerxGeo.rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    const lx = new THREE.Mesh(lerxGeo, mats.heroUpper);
    if (s < 0) lx.scale.x = -1;
    lx.position.y = 0.04;
    hull.add(lx);
  }

  // 3. Framed bubble canopy + cockpit headrest
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.22), mats.ordnanceDark);
  seat.position.set(0, 0.26, -1.0);
  const canopyGeo = new THREE.SphereGeometry(0.26, 20, 14);
  canopyGeo.scale(0.84, 0.72, 2.55);
  const canopy = new THREE.Mesh(canopyGeo, mats.canopyGlass);
  canopy.position.set(0, 0.28, -1.06);
  const bowGeo = new THREE.TorusGeometry(0.185, 0.022, 8, 16, Math.PI);
  const canopyBow = new THREE.Mesh(bowGeo, mats.ordnanceDark);
  canopyBow.position.set(0, 0.25, -1.32);
  hull.add(seat, canopy, canopyBow);

  // 4. Swept trapezoidal main wings + articulated ailerons + underwing & tip ordnance
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -0.46);
  wingShape.lineTo(1.86, 0.26);
  wingShape.lineTo(1.86, 0.82);
  wingShape.lineTo(0, 0.78);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 });
  wingGeo.translate(0, 0, -0.035);
  wingGeo.rotateX(Math.PI / 2);

  const aileronGeo = new THREE.BoxGeometry(0.88, 0.04, 0.16);
  const railGeo = new THREE.BoxGeometry(0.06, 0.06, 0.82);
  const pylonGeo = new THREE.BoxGeometry(0.06, 0.18, 0.56);
  const { createMissileMesh } = buildMissilesAndOrdnance(mats);

  const ailerons = [];
  const wingtipLeft = new THREE.Object3D();
  const wingtipRight = new THREE.Object3D();

  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.56, 0.02, 0.08);
    const wing = new THREE.Mesh(wingGeo, mats.heroUpper);
    if (s < 0) wing.scale.x = -1;
    wing.castShadow = true;

    const sqBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.12), mats.heroTrim);
    sqBar.position.set(s * 0.95, 0.052, 0.42);
    sqBar.rotation.y = -s * 0.34;

    const aileron = new THREE.Mesh(aileronGeo, mats.heroLower);
    aileron.position.set(s * 1.15, 0.0, 0.92);
    aileron.rotation.y = -s * 0.03;

    // Wingtip launch rail + AIM-9X
    const rail = new THREE.Mesh(railGeo, mats.ordnanceDark);
    rail.position.set(s * 1.9, 0.0, 0.54);
    const tipMissile = createMissileMesh();
    tipMissile.position.set(s * 1.98, 0.0, 0.5);

    // Mid-wing pylon + AIM-120 AMRAAM cleanly mounted below wing underside
    const pylon = new THREE.Mesh(pylonGeo, mats.ordnanceDark);
    pylon.position.set(s * 0.96, -0.14, 0.36);
    const wingMissile = createMissileMesh();
    wingMissile.position.set(s * 0.96, -0.27, 0.32);

    const tipAnchor = new THREE.Object3D();
    tipAnchor.position.set(s * 1.98, 0.0, 1.05);

    pivot.add(wing, sqBar, aileron, rail, tipMissile, pylon, wingMissile, tipAnchor);
    hull.add(pivot);
    ailerons.push(aileron);
    if (s < 0) wingtipLeft.parentAnchor = tipAnchor;
    else wingtipRight.parentAnchor = tipAnchor;
  }

  // Centerline pylon + streamlined external drop tank
  const bellyPylon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.72), mats.ordnanceDark);
  bellyPylon.position.set(0, -0.35, 0.18);
  const tankPts = [
    new THREE.Vector2(0.005, -0.95), new THREE.Vector2(0.11, -0.6),
    new THREE.Vector2(0.15, 0.0), new THREE.Vector2(0.12, 0.68), new THREE.Vector2(0.005, 0.98),
  ];
  const tankGeo = new THREE.LatheGeometry(tankPts, 16);
  tankGeo.rotateX(Math.PI / 2);
  const dropTank = new THREE.Mesh(tankGeo, mats.heroLower);
  dropTank.position.set(0, -0.57, 0.18);
  hull.add(bellyPylon, dropTank);

  // 5. Twin canted swept-back vertical stabilizers + outboard horizontal stabilators
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.48, 0);
  finShape.lineTo(0.45, 0);
  finShape.lineTo(0.76, 0.96);
  finShape.lineTo(0.28, 0.96);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  finGeo.translate(0, 0, -0.0275);
  finGeo.rotateY(-Math.PI / 2);

  const stabShape = new THREE.Shape();
  stabShape.moveTo(0, -0.26);
  stabShape.lineTo(0.98, 0.18);
  stabShape.lineTo(0.98, 0.44);
  stabShape.lineTo(0, 0.36);
  stabShape.closePath();
  const stabGeo = new THREE.ExtrudeGeometry(stabShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2 });
  stabGeo.translate(0, 0, -0.025);
  stabGeo.rotateX(Math.PI / 2);

  const finStripeGeo = new THREE.BoxGeometry(0.068, 0.09, 0.52);
  const stabilators = [];
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(finGeo, mats.heroTrim);
    fin.position.set(s * 0.48, 0.2, 1.56);
    fin.rotation.z = -s * 0.28;
    fin.castShadow = true;
    const stripe = new THREE.Mesh(finStripeGeo, mats.ordnanceDark);
    stripe.position.set(0, 0.84, 0.48);
    fin.add(stripe);
    hull.add(fin);

    const stab = new THREE.Mesh(stabGeo, mats.heroUpper);
    if (s < 0) stab.scale.x = -1;
    stab.position.set(s * 0.62, -0.02, 1.88);
    hull.add(stab);
    stabilators.push(stab);
  }

  // 6. Twin titanium exhaust nozzles + concentric Mach-diamond afterburners + tail exhaust light
  const nozPts = [
    new THREE.Vector2(0.22, 0.0), new THREE.Vector2(0.23, 0.16),
    new THREE.Vector2(0.18, 0.38), new THREE.Vector2(0.14, 0.38),
  ];
  const nozGeo = new THREE.LatheGeometry(nozPts, 20);
  nozGeo.rotateX(Math.PI / 2);
  const afterburnerMat = createRealisticAfterburnerShader();
  const throatGeo = new THREE.CircleGeometry(0.145, 14);
  const throatMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e, side: THREE.DoubleSide });
  const plumeGeo = new THREE.CylinderGeometry(0.01, 0.165, 2.05, 16, 1, true);
  plumeGeo.rotateX(Math.PI / 2);
  plumeGeo.translate(0, 0, 1.025);

  const plumes = [];
  const cores = [];
  for (const s of [-1, 1]) {
    const noz = new THREE.Mesh(nozGeo, mats.titaniumNozzle);
    noz.position.set(s * 0.33, -0.02, 2.12);
    const throat = new THREE.Mesh(throatGeo, throatMat);
    throat.position.set(s * 0.33, -0.02, 2.46);
    const plume = new THREE.Mesh(plumeGeo, afterburnerMat);
    plume.position.set(s * 0.33, -0.02, 2.45);
    const core = new THREE.Mesh(plumeGeo, afterburnerMat);
    core.position.set(s * 0.33, -0.02, 2.45);
    hull.add(noz, throat, plume, core);
    plumes.push(plume);
    cores.push(core);
  }
  const exhaustLight = new THREE.PointLight(0xff8c2b, 2.2, 10, 1.6);
  exhaustLight.position.set(0, 0.18, 2.75);
  hull.add(exhaustLight);

  let hitFlash = 0;

  function triggerHitFlash() {
    hitFlash = 1.0;
  }

  function update(dt, elapsed, state) {
    hitFlash = Math.max(0, hitFlash - dt * 4.5);
    if (mats.heroUpper.userData.shader) {
      mats.heroUpper.userData.shader.uniforms.uHitFlash.value = hitFlash;
    }

    ailerons[0].rotation.x = state.bankTilt * 0.45;
    ailerons[1].rotation.x = -state.bankTilt * 0.45;
    stabilators[0].rotation.x = state.pitchTilt * 0.65;
    stabilators[1].rotation.x = state.pitchTilt * 0.65;

    hull.rotation.z = state.rollAngle + state.bankTilt;
    hull.rotation.x = state.pitchTilt;
    hull.rotation.y = state.yawLead ?? 0;

    afterburnerMat.uniforms.uTime.value = elapsed;
    afterburnerMat.uniforms.uBoost.value = THREE.MathUtils.lerp(
      afterburnerMat.uniforms.uBoost.value,
      state.boosting ? 1.0 : 0.0,
      Math.min(1, dt * 10),
    );
    const lenScale = state.boosting ? 1.55 : 0.72;
    const radScale = state.boosting ? 1.15 : 0.86;
    const flicker = 0.92 + Math.sin(elapsed * 45) * 0.09;
    for (const p of plumes) p.scale.set(radScale, radScale, lenScale * flicker);
    for (const c of cores) c.scale.set(radScale * 0.58, radScale * 0.58, lenScale * 0.72 * flicker);
    exhaustLight.intensity = THREE.MathUtils.lerp(1.6, 4.2, afterburnerMat.uniforms.uBoost.value) * flicker;
  }

  function getWingtipWorldPositions(leftOut, rightOut) {
    root.updateMatrixWorld(true);
    wingtipLeft.parentAnchor.getWorldPosition(leftOut);
    wingtipRight.parentAnchor.getWorldPosition(rightOut);
  }

  return { root, update, triggerHitFlash, getWingtipWorldPositions };
}
