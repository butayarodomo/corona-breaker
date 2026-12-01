// Same-frame flight steering, mouse/keyboard reticle aiming, missile salvo, boost, and barrel roll input.

export function createInputController(canvas) {
  const keys = new Set();
  const justPressed = new Set();

  let aimNdcX = 0;
  let aimNdcY = 0.08;
  let hasPointerMoved = false;
  let mouseLeft = false;
  let mouseRightJust = false;
  let pointerJustLeft = false;

  function updateAimFromClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    aimNdcX = Math.max(-0.92, Math.min(0.92, ((clientX - rect.left) / rect.width) * 2 - 1));
    aimNdcY = Math.max(-0.85, Math.min(0.85, -((clientY - rect.top) / rect.height) * 2 + 1));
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
      mouseRightJust = true;
    }
  }

  function onPointerUp(e) {
    if (e.button === 0) mouseLeft = false;
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  function onBlur() {
    keys.clear();
    justPressed.clear();
    mouseLeft = false;
    mouseRightJust = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  function sample() {
    let steerX = 0;
    let steerY = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) steerX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) steerX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) steerY += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) steerY -= 1;

    if (steerX !== 0 && steerY !== 0) {
      const inv = 1 / Math.SQRT2;
      steerX *= inv;
      steerY *= inv;
    }

    const firing = mouseLeft || keys.has('Space');
    const missile = justPressed.has('KeyE') || mouseRightJust;
    const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const barrelRoll = justPressed.has('KeyQ');
    const pauseToggle = justPressed.has('KeyP') || justPressed.has('Escape');
    const restart = justPressed.has('KeyR');
    const muteToggle = justPressed.has('KeyM');
    const confirm = justPressed.has('Enter') || justPressed.has('Space') || pointerJustLeft;

    return {
      steerX,
      steerY,
      aimNdcX,
      aimNdcY,
      hasPointerMoved,
      firing,
      missile,
      boost,
      barrelRoll,
      pauseToggle,
      restart,
      muteToggle,
      confirm,
    };
  }

  function endFrame() {
    justPressed.clear();
    mouseRightJust = false;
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
