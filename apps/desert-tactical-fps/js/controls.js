export function setupControls(camera, canvas, viewmodel, audio, world) {
  const THREE = window.THREE;

  // State
  const state = {
    move: new THREE.Vector3(), // x right, z forward (negative = forward)
    look: new THREE.Vector2(), // yaw, pitch
    moveSpeed: 0,
    fire: false,
    ads: false,
    reload: false,
    jump: false,
    active: false,
  };

  const moveKeys = { w: false, a: false, s: false, d: false };

  // Desktop pointer lock
  const lockBtn = document.createElement('button');
  lockBtn.textContent = 'CLICK TO PLAY / LOCK MOUSE';
  lockBtn.style.position = 'absolute';
  lockBtn.style.top = '50%';
  lockBtn.style.left = '50%';
  lockBtn.style.transform = 'translate(-50%, -50%)';
  lockBtn.style.padding = '14px 24px';
  lockBtn.style.fontSize = '16px';
  lockBtn.style.zIndex = '20';
  lockBtn.style.background = '#111';
  lockBtn.style.color = '#fff';
  lockBtn.style.border = '2px solid #0f0';
  lockBtn.style.cursor = 'pointer';
  lockBtn.style.textTransform = 'uppercase';
  document.body.appendChild(lockBtn);

  function requestLock() {
    canvas.requestPointerLock();
  }
  lockBtn.addEventListener('click', requestLock);

  function onLockChange() {
    state.active = document.pointerLockElement === canvas;
    lockBtn.style.display = state.active ? 'none' : 'block';
    document.getElementById('loading').style.display = 'none';
    if (state.active) audio.ensure();
  }
  document.addEventListener('pointerlockchange', onLockChange);
  document.addEventListener('pointerlockerror', () => {
    lockBtn.textContent = 'Pointer lock unavailable - use touch controls';
  });

  // Mouse look
  function onMouseMove(e) {
    if (!state.active) return;
    state.look.x -= e.movementX * 0.0025;
    state.look.y -= e.movementY * 0.0025;
    state.look.y = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, state.look.y));
  }
  document.addEventListener('mousemove', onMouseMove);

  // Keyboard
  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if (k === 'w') moveKeys.w = true;
    if (k === 'a') moveKeys.a = true;
    if (k === 's') moveKeys.s = true;
    if (k === 'd') moveKeys.d = true;
    if (k === 'r') { state.reload = true; }
    if (k === ' ') { state.jump = true; }
    if (k === 'shift') { state.sprint = true; }
  }
  function onKeyUp(e) {
    const k = e.key.toLowerCase();
    if (k === 'w') moveKeys.w = false;
    if (k === 'a') moveKeys.a = false;
    if (k === 's') moveKeys.s = false;
    if (k === 'd') moveKeys.d = false;
    if (k === 'shift') { state.sprint = false; }
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Mouse buttons
  window.addEventListener('mousedown', (e) => {
    if (!state.active) return;
    if (e.button === 0) state.fire = true;
    if (e.button === 2) state.ads = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) state.fire = false;
    if (e.button === 2) state.ads = false;
  });
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- Touch dual-analog ----------
  const leftStick = document.getElementById('left-stick');
  const rightStick = document.getElementById('right-stick');
  const leftBase = leftStick.querySelector('.stick-base');
  const leftKnob = leftStick.querySelector('.stick-knob');
  const rightBase = rightStick.querySelector('.stick-base');
  const rightKnob = rightStick.querySelector('.stick-knob');

  const touchLeft = { id: null, pos: new THREE.Vector2(), start: new THREE.Vector2() };
  const touchRight = { id: null, pos: new THREE.Vector2(), start: new THREE.Vector2() };

  function getStickRect(el) {
    const r = el.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: r.width / 2 };
  }
  const leftRect = getStickRect(leftStick);
  const rightRect = getStickRect(rightStick);

  function clampKnob(knob, baseRect, vec) {
    const len = Math.min(vec.length(), baseRect.r);
    const ang = Math.atan2(vec.y, vec.x);
    const x = Math.cos(ang) * len;
    const y = Math.sin(ang) * len;
    knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    return { x: x / baseRect.r, y: y / baseRect.r };
  }

  function startTouch(e) {
    for (const t of e.changedTouches) {
      const cx = t.clientX;
      const cy = t.clientY;
      const isLeft = cx < window.innerWidth / 2;
      const slot = isLeft ? touchLeft : touchRight;
      if (slot.id !== null) continue;
      slot.id = t.identifier;
      const rect = isLeft ? leftRect : rightRect;
      slot.start.set(cx - rect.cx, cy - rect.cy);
      slot.pos.set(0, 0);
    }
  }
  function moveTouch(e) {
    for (const t of e.changedTouches) {
      const slot = t.identifier === touchLeft.id ? touchLeft : (t.identifier === touchRight.id ? touchRight : null);
      if (!slot) continue;
      const rect = t.identifier === touchLeft.id ? leftRect : rightRect;
      const dx = t.clientX - rect.cx;
      const dy = t.clientY - rect.cy;
      const norm = clampKnob(
        t.identifier === touchLeft.id ? leftKnob : rightKnob,
        rect,
        new THREE.Vector2(dx, dy)
      );
      slot.pos.set(norm.x, norm.y);
    }
  }
  function endTouch(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === touchLeft.id) {
        touchLeft.id = null;
        leftKnob.style.transform = 'translate(-50%, -50%)';
        touchLeft.pos.set(0, 0);
      } else if (t.identifier === touchRight.id) {
        touchRight.id = null;
        rightKnob.style.transform = 'translate(-50%, -50%)';
        touchRight.pos.set(0, 0);
      }
    }
  }
  window.addEventListener('touchstart', startTouch, { passive: false });
  window.addEventListener('touchmove', moveTouch, { passive: false });
  window.addEventListener('touchend', endTouch);
  window.addEventListener('touchcancel', endTouch);

  // Touch buttons
  const btnFire = document.getElementById('btn-fire');
  const btnAds = document.getElementById('btn-ads');
  const btnReload = document.getElementById('btn-reload');
  const btnJump = document.getElementById('btn-jump');

  function pressBtn(el, key) {
    el.addEventListener('touchstart', (e) => { e.preventDefault(); state[key] = true; if (el === btnAds) el.classList.add('active'); });
    el.addEventListener('touchend', (e) => { e.preventDefault(); state[key] = false; if (el === btnAds) el.classList.remove('active'); });
    el.addEventListener('mousedown', (e) => { e.preventDefault(); state[key] = true; if (el === btnAds) el.classList.add('active'); });
    el.addEventListener('mouseup', (e) => { e.preventDefault(); state[key] = false; if (el === btnAds) el.classList.remove('active'); });
  }
  pressBtn(btnFire, 'fire');
  pressBtn(btnAds, 'ads');
  pressBtn(btnReload, 'reload');
  pressBtn(btnJump, 'jump');

  // Shooting cooldown
  let lastShot = 0;
  const fireRate = 0.1;

  // Update camera & movement
  const velocity = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const groundY = 1.6;
  let yVel = 0;
  let grounded = true;
  let onGround = true;

  return {
    update(dt) {
      // Rotation
      if (state.active) {
        camera.rotation.y = state.look.x;
        camera.rotation.x = state.look.y;
      }
      // Touch right stick look (always active when touched)
      if (touchRight.id !== null) {
        camera.rotation.y += touchRight.pos.x * 0.015;
        camera.rotation.x += touchRight.pos.y * 0.015;
        camera.rotation.x = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, camera.rotation.x));
        state.look.x = camera.rotation.y;
        state.look.y = camera.rotation.x;
      }

      // Movement direction from camera
      const move = new THREE.Vector3();
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      right.y = 0;
      right.normalize();

      let mx = 0, mz = 0;
      if (state.active) {
        if (moveKeys.w) mz -= 1;
        if (moveKeys.s) mz += 1;
        if (moveKeys.a) mx -= 1;
        if (moveKeys.d) mx += 1;
      }
      // Left stick
      mx += touchLeft.pos.x;
      mz -= touchLeft.pos.y; // stick up = forward

      const len = Math.sqrt(mx * mx + mz * mz);
      state.moveSpeed = Math.min(len, 1);

      if (len > 0) {
        const n = 1 / len;
        move.copy(forward).multiplyScalar(mz * n).add(right.multiplyScalar(mx * n));
        const speed = state.sprint ? 7 : 5;
        move.multiplyScalar(speed * dt);
        camera.position.add(move);
        // footstep
        if (onGround && Date.now() - (window._lastFoot || 0) > 350) {
          audio.playFootstep();
          window._lastFoot = Date.now();
        }
      }

      // Keep camera at eye height
      camera.position.y = groundY;

      // Gravity / jump (simple)
      if (state.jump && onGround) {
        yVel = 6;
        onGround = false;
        audio.playFootstep();
      }
      if (!onGround) {
        yVel -= 18 * dt;
        camera.position.y += yVel * dt;
        if (camera.position.y <= groundY) {
          camera.position.y = groundY;
          yVel = 0;
          onGround = true;
        }
      }

      // Fire
      const now = performance.now() / 1000;
      if (state.fire && now - lastShot > fireRate) {
        lastShot = now;
        window.__fireShot && window.__fireShot();
      }

      // Reload
      if (state.reload) {
        state.reload = false;
        window.__reloadWeapon && window.__reloadWeapon();
        audio.playReload();
      }

      // ADS state passed to viewmodel via getter; handled in app loop
    },
  };
}
