const Controls = (() => {
  const state = {
    move: new THREE.Vector2(),
    look: new THREE.Vector2(),
    fire: false,
    ads: false,
    reload: false,
    pointerLocked: false,
    leftTouch: { id: null, pos: new THREE.Vector2(), base: new THREE.Vector2() },
    rightTouch: { id: null, pos: new THREE.Vector2(), base: new THREE.Vector2() }
  };

  const leftBase = document.getElementById('left-base');
  const leftStick = document.getElementById('left-stick');
  const rightBase = document.getElementById('right-base');
  const rightStick = document.getElementById('right-stick');

  const clampStick = (stickEl, baseEl, pos) => {
    const bx = baseEl.clientWidth / 2;
    const by = baseEl.clientHeight / 2;
    const dx = pos.x - bx;
    const dy = pos.y - by;
    let dist = Math.sqrt(dx * dx + dy * dy);
    const maxR = Math.min(bx, by) * 0.55;
    if (dist > maxR) {
      const scale = maxR / dist;
      dx *= scale; dy *= scale;
    }
    stickEl.style.transform = `translate(${dx}px, ${dy}px) translate(-50%, -50%)`;
    return new THREE.Vector2(dx / maxR, dy / maxR);
  };

  const init = (onStart) => {
    // Desktop mouse look
    document.addEventListener('mousedown', () => {
      if (!state.pointerLocked) {
        document.getElementById('glcanvas').requestPointerLock();
      }
    });
    document.addEventListener('pointerlockchange', () => {
      state.pointerLocked = !!document.pointerLockElement;
      document.getElementById('start-wrap').classList.toggle('hidden', state.pointerLocked);
    });
    document.addEventListener('mousemove', (e) => {
      if (!state.pointerLocked) return;
      state.look.x += e.movementX * 0.002;
      state.look.y += e.movementY * 0.002;
    });

    // Desktop keyboard
    const keys = {};
    window.addEventListener('keydown', (e) => { keys[e.code] = true; });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    // Desktop fire / ads
    document.getElementById('glcanvas').addEventListener('mousedown', (e) => {
      if (!state.pointerLocked) return;
      if (e.button === 0) state.fire = true;
      if (e.button === 2) { e.preventDefault(); state.ads = true; }
    });
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) state.fire = false;
      if (e.button === 2) state.ads = false;
    });
    document.addEventListener('contextmenu', e => e.preventDefault());

    // Reload key
    document.addEventListener('keydown', (e) => { if (e.code === 'KeyR') state.reload = true; });

    // Start button
    document.getElementById('start-btn').addEventListener('click', () => {
      state.pointerLocked = true;
      document.getElementById('glcanvas').requestPointerLock();
      if (onStart) onStart();
    });

    // Touch: left stick move
    const touchMove = (touch, side) => {
      const el = side === 'left' ? leftBase : rightBase;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      return clampStick(side === 'left' ? leftStick : rightStick, el, new THREE.Vector2(touch.clientX - cx, touch.clientY - cy));
    };

    document.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX < window.innerWidth / 2) {
          state.leftTouch.id = t.identifier;
          state.leftTouch.base.set(t.clientX, t.clientY);
          state.leftTouch.pos = touchMove(t, 'left');
        } else {
          state.rightTouch.id = t.identifier;
          state.rightTouch.base.set(t.clientX, t.clientY);
          state.rightTouch.pos = touchMove(t, 'right');
        }
      }
    }, { passive: false });

    document.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === state.leftTouch.id) {
          state.leftTouch.pos = touchMove(t, 'left');
          state.move.copy(state.leftTouch.pos);
        } else if (t.identifier === state.rightTouch.id) {
          state.rightTouch.pos = touchMove(t, 'right');
          state.look.x += state.rightTouch.pos.x * 0.015;
          state.look.y += state.rightTouch.pos.y * 0.015;
        }
      }
    }, { passive: false });

    document.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === state.leftTouch.id) {
          state.leftTouch.id = null;
          leftStick.style.transform = 'translate(-50%, -50%)';
          state.move.set(0, 0);
        } else if (t.identifier === state.rightTouch.id) {
          state.rightTouch.id = null;
          rightStick.style.transform = 'translate(-50%, -50%)';
        }
      }
    });

    // Touch action buttons
    document.getElementById('btn-fire').addEventListener('touchstart', (e) => { e.preventDefault(); state.fire = true; });
    document.getElementById('btn-fire').addEventListener('touchend', () => { state.fire = false; });
    document.getElementById('btn-ads').addEventListener('touchstart', (e) => { e.preventDefault(); state.ads = true; });
    document.getElementById('btn-ads').addEventListener('touchend', () => { state.ads = false; });
    document.getElementById('btn-reload').addEventListener('touchstart', (e) => { e.preventDefault(); state.reload = true; });
  };

  const update = (delta) => {
    // keyboard movement
    const speed = 0.06;
    if (state.move.x === 0 && state.move.y === 0) {
      if (typeof document !== 'undefined') {
        const k = {};
        // read via closure not possible; use global
      }
    }
    return state;
  };

  const getState = () => state;
  const resetFire = () => { state.fire = false; };
  const resetAds = () => { state.ads = false; };
  const resetReload = () => { state.reload = false; };

  // expose keyboard state globally for app
  window.__keyState = {};
  window.addEventListener('keydown', e => { window.__keyState[e.code] = true; });
  window.addEventListener('keyup', e => { window.__keyState[e.code] = false; });

  return { init, getState, update, resetFire, resetAds, resetReload };
})();
