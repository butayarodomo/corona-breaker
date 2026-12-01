// Same-frame keyboard and mouse raycast input controller on the y=0 combat plane.

import * as THREE from 'three';

export function createInputController(canvas, camera) {
  const keys = new Set();
  const justPressed = new Set();
  const ndc = new THREE.Vector2(0, 0.2);
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.85);
  const aimPoint = new THREE.Vector3(0, 0.85, -8);

  let mouseLeft = false;
  let mouseRight = false;
  let hasPointerMoved = false;
  let pointerJustLeft = false;

  function updateAimFromClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    hasPointerMoved = true;
  }

  function onKeyDown(e) {
    if (!keys.has(e.code)) justPressed.add(e.code);
    keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerMove(e) {
    updateAimFromClient(e.clientX, e.clientY);
  }

  function onPointerDown(e) {
    updateAimFromClient(e.clientX, e.clientY);
    if (e.button === 0) {
      mouseLeft = true;
      pointerJustLeft = true;
    } else if (e.button === 2) {
      mouseRight = true;
    }
  }

  function onPointerUp(e) {
    if (e.button === 0) mouseLeft = false;
    else if (e.button === 2) mouseRight = false;
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  function onBlur() {
    keys.clear();
    justPressed.clear();
    mouseLeft = false;
    mouseRight = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  function sample() {
    let moveX = 0;
    let moveZ = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ += 1;

    if (moveX !== 0 && moveZ !== 0) {
      const inv = 1 / Math.SQRT2;
      moveX *= inv;
      moveZ *= inv;
    }

    if (hasPointerMoved) {
      raycaster.setFromCamera(ndc, camera);
      raycaster.ray.intersectPlane(groundPlane, aimPoint);
    }

    const firing = mouseLeft || keys.has('Space');
    const dash = justPressed.has('ShiftLeft') || justPressed.has('ShiftRight') || mouseRight;
    const corona = justPressed.has('KeyE') || justPressed.has('KeyQ');
    const pauseToggle = justPressed.has('KeyP') || justPressed.has('Escape');
    const restart = justPressed.has('KeyR');
    const muteToggle = justPressed.has('KeyM');
    const confirm = justPressed.has('Enter') || justPressed.has('Space') || pointerJustLeft;

    return {
      moveX,
      moveZ,
      aimPoint,
      hasPointerMoved,
      firing,
      dash,
      corona,
      pauseToggle,
      restart,
      muteToggle,
      confirm,
    };
  }

  function endFrame() {
    justPressed.clear();
    pointerJustLeft = false;
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('contextmenu', onContextMenu);
  }

  return { sample, endFrame, dispose };
}
