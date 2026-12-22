// Controls: dual input — left stick + right-half touch drag aim (no PointerLock on touch)
// Desktop: WASD + Mouse + R + Space
window.Controls = (() => {
  let camera, domElement;
  const state = {
    move: new THREE.Vector2(0, 0),
    look: new THREE.Vector2(0, 0),
    fire: false,
    ads: false,
    reload: false,
    jump: false,
    pointerLocked: false
  };

  // Touch state
  const touch = {
    leftId: null, leftStart: new THREE.Vector2(), leftPos: new THREE.Vector2(),
    rightId: null, rightStart: new THREE.Vector2(), rightDelta: new THREE.Vector2()
  };

  const KEYS = { w: false, a: false, s: false, d: false };

  function init(cameraRef, element) {
    camera = cameraRef;
    domElement = element;

    // Desktop keyboard
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w') KEYS.w = true;
      if (k === 'a') KEYS.a = true;
      if (k === 's') KEYS.s = true;
      if (k === 'd') KEYS.d = true;
      if (k === 'r') state.reload = true;
      if (k === ' ') state.jump = true;
      if (e.key === 'Mouse' || e.code === 'MouseRight') state.ads = true;
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w') KEYS.w = false;
      if (k === 'a') KEYS.a = false;
      if (k === 's') KEYS.s = false;
      if (k === 'd') KEYS.d = false;
      if (e.key === 'r') state.reload = false;
      if (e.key === ' ') state.jump = false;
      if (e.code === 'MouseRight') state.ads = false;
    });

    // Desktop mouse aim
    let mouseLocked = false;
    domElement.addEventListener('mousedown', () => {
      if (!mouseLocked && document.pointerLockElement !== domElement) {
        domElement.requestPointerLock();
      }
    });
    document.addEventListener('pointerlockchange', () => {
      mouseLocked = document.pointerLockElement === domElement;
      state.pointerLocked = mouseLocked;
    });
    document.addEventListener('mousemove', (e) => {
      if (!mouseLocked) return;
      state.look.x += e.movementX * 0.002;
      state.look.y += e.movementY * 0.002;
    });
    domElement.addEventListener('mousedown', (e) => {
      if (e.button === 0) state.fire = true;
      if (e.button === 1) state.ads = true;
    });
    domElement.addEventListener('mouseup', (e) => {
      if (e.button === 0) state.fire = false;
      if (e.button === 1) state.ads = false;
    });
    domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    // Touch: left half = move stick, right half = look drag
    const midX = window.innerWidth / 2;

    function onStart(e) {
      for (const t of e.changedTouches) {
        const id = t.identifier;
        if (t.clientX < midX) {
          touch.leftId = id;
          touch.leftStart.set(t.clientX, t.clientY);
          touch.leftPos.set(t.clientX, t.clientY);
        } else {
          touch.rightId = id;
          touch.rightStart.set(t.clientX, t.clientY);
          touch.rightDelta.set(0, 0);
        }
      }
    }
    function onMove(e) {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const id = t.identifier;
        if (id === touch.leftId) {
          touch.leftPos.set(t.clientX, t.clientY);
        } else if (id === touch.rightId) {
          touch.rightDelta.set(t.clientX - touch.rightStart.x, t.clientY - touch.rightStart.y);
          touch.rightStart.set(t.clientX, t.clientY);
        }
      }
    }
    function onEnd(e) {
      for (const t of e.changedTouches) {
        const id = t.identifier;
        if (id === touch.leftId) {
          touch.leftId = null;
          state.move.set(0, 0);
        } else if (id === touch.rightId) {
          touch.rightId = null;
        }
      }
    }
    domElement.addEventListener('touchstart', onStart, { passive: false });
    domElement.addEventListener('touchmove', onMove, { passive: false });
    domElement.addEventListener('touchend', onEnd, { passive: false });
    domElement.addEventListener('touchcancel', onEnd, { passive: false });

    // Touch buttons
    const btnFire = document.getElementById('btn-fire');
    const btnAds = document.getElementById('btn-ads');
    const btnReload = document.getElementById('btn-reload');
    const btnJump = document.getElementById('btn-jump');

    function press(btn, key) {
      btn.addEventListener('touchstart', (e) => { e.preventDefault(); state[key] = true; });
      btn.addEventListener('touchend', (e) => { e.preventDefault(); state[key] = false; });
      btn.addEventListener('mousedown', () => { state[key] = true; });
      btn.addEventListener('mouseup', () => { state[key] = false; });
    }
    press(btnFire, 'fire');
    press(btnAds, 'ads');
    press(btnReload, 'reload');
    press(btnJump, 'jump');
  }

  function update(dt) {
    // Movement from keyboard
    state.move.set(0, 0);
    if (KEYS.w) state.move.y -= 1;
    if (KEYS.s) state.move.y += 1;
    if (KEYS.a) state.move.x -= 1;
    if (KEYS.d) state.move.x += 1;

    // Movement from left touch stick
    if (touch.leftId !== null) {
      const dx = touch.leftPos.x - touch.leftStart.x;
      const dy = touch.leftPos.y - touch.leftStart.y;
      const maxDist = 60;
      const clampedX = Math.max(-maxDist, Math.min(maxDist, dx));
      const clampedY = Math.max(-maxDist, Math.min(maxDist, dy));
      state.move.x = clampedX / maxDist;
      state.move.y = clampedY / maxDist;
      // Visual stick
      const stick = document.getElementById('left-stick');
      if (stick) {
        stick.style.transform = `translate(${clampedX}px, ${clampedY}px)`;
      }
    } else {
      const stick = document.getElementById('left-stick');
      if (stick) stick.style.transform = 'translate(0, 0)';
    }

    // Look from right touch drag
    if (touch.rightId !== null) {
      state.look.x += touch.rightDelta.x * 0.004;
      state.look.y += touch.rightDelta.y * 0.004;
      touch.rightDelta.set(0, 0);
    }

    // Clamp look vertical
    state.look.y = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, state.look.y));

    // Apply camera rotation
    camera.rotation.y = -state.look.x;
    camera.rotation.x = state.look.y;

    // Fire/ADS are one-shot per frame in game.js via state flags
  }

  function getMove() { return state.move; }
  function getFire() { return state.fire; }
  function getAds() { return state.ads; }
  function getReload() { return state.reload; }
  function getJump() { return state.jump; }
  function consumeFire() { const f = state.fire; state.fire = false; return f; }
  function consumeReload() { const r = state.reload; state.reload = false; return r; }
  function consumeJump() { const j = state.jump; state.jump = false; return j; }

  return { init, update, getMove, getFire, getAds, getReload, getJump, consumeFire, consumeReload, consumeJump };
})();