// Input: desktop keyboard + dual-analog mobile touch controls with pointerId tracking.
const Controls = (function () {
  const keys = {};
  const touch = {
    left: { id: null, base: { x: 0, y: 0 }, radius: 55, ox: 0, oy: 0, active: false },
    throttle: { id: null, active: false },
    brake: { id: null, active: false },
    handbrake: { id: null, active: false },
    camera: { id: null, active: false }
  };
  let cameraJustToggled = false;

  function onKeyDown(e) {
    keys[e.code] = true;
    if (e.code === 'KeyC') cameraJustToggled = true;
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function getEl(id) { return document.getElementById(id); }

  function leftBaseRect() {
    const el = getEl('base-left');
    const r = el.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }

  function updateLeftStick(cx, cy) {
    const b = leftBaseRect();
    let dx = cx - b.cx;
    let dy = cy - b.cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const r = touch.left.radius;
    if (dist > r) { dx *= r / dist; dy *= r / dist; }
    touch.left.ox = dx / r;
    touch.left.oy = dy / r;
    const knob = getEl('knob-left');
    knob.style.transform = `translate(${dx}px, ${dy}px) translate(-50%, -50%)`;
  }

  function resetLeftStick() {
    touch.left.id = null;
    touch.left.active = false;
    touch.left.ox = 0;
    touch.left.oy = 0;
    const knob = getEl('knob-left');
    knob.style.transform = 'translate(0,0) translate(-50%, -50%)';
  }

  function onTouchStart(e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const id = t.identifier;
      const ex = t.clientX;
      const ey = t.clientY;
      // Left half -> steering stick
      if (ex < window.innerWidth / 2 && ey > window.innerHeight * 0.55) {
        if (touch.left.id === null) {
          touch.left.id = id;
          touch.left.active = true;
          updateLeftStick(ex, ey);
        }
        continue;
      }
      // Right side pedals / buttons
      const hit = elFromPoint(ex, ey);
      if (!hit) continue;
      const idAttr = hit.id;
      if (idAttr === 'pedal-throttle' && touch.throttle.id === null) {
        touch.throttle.id = id; touch.throttle.active = true; setPressed(hit, true);
      } else if (idAttr === 'pedal-brake' && touch.brake.id === null) {
        touch.brake.id = id; touch.brake.active = true; setPressed(hit, true);
      } else if (idAttr === 'btn-handbrake' && touch.handbrake.id === null) {
        touch.handbrake.id = id; touch.handbrake.active = true; setPressed(hit, true);
      } else if (idAttr === 'btn-camera' && touch.camera.id === null) {
        touch.camera.id = id; touch.camera.active = true; setPressed(hit, true);
        cameraJustToggled = true;
      }
    }
  }

  function onTouchMove(e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touch.left.id && touch.left.active) {
        updateLeftStick(t.clientX, t.clientY);
      }
    }
  }

  function endTouch(id) {
    if (touch.left.id === id) resetLeftStick();
    if (touch.throttle.id === id) { touch.throttle.id = null; touch.throttle.active = false; setPressed(getEl('pedal-throttle'), false); }
    if (touch.brake.id === id) { touch.brake.id = null; touch.brake.active = false; setPressed(getEl('pedal-brake'), false); }
    if (touch.handbrake.id === id) { touch.handbrake.id = null; touch.handbrake.active = false; setPressed(getEl('btn-handbrake'), false); }
    if (touch.camera.id === id) { touch.camera.id = null; touch.camera.active = false; setPressed(getEl('btn-camera'), false); }
  }

  function onTouchEnd(e) {
    for (let i = 0; i < e.changedTouches.length; i++) endTouch(e.changedTouches[i].identifier);
  }
  function onTouchCancel(e) {
    for (let i = 0; i < e.changedTouches.length; i++) endTouch(e.changedTouches[i].identifier);
  }

  function elFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    return el;
  }

  function setPressed(el, pressed) {
    if (!el) return;
    el.style.opacity = pressed ? '0.75' : '1';
    el.style.transform = pressed ? 'scale(0.94)' : 'scale(1)';
  }

  function init() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchCancel);
    // prevent context menu on long press
    window.addEventListener('contextmenu', e => e.preventDefault());
  }

  function getInput() {
    let steer = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) steer -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) steer += 1;
    // left stick x
    steer += touch.left.ox;
    steer = Math.max(-1, Math.min(1, steer));
    const deadzone = 0.14;
    if (Math.abs(steer) < deadzone) steer = 0;

    let throttle = 0;
    let brake = 0;
    if (keys['KeyW'] || keys['ArrowUp']) throttle = 1;
    if (keys['KeyS'] || keys['ArrowDown']) brake = 1;
    if (touch.throttle.active) throttle = 1;
    if (touch.brake.active) brake = 1;
    if (throttle > 0 && brake > 0) { throttle = 0; brake = 1; } // brake wins

    const handbrake = keys['Space'] || touch.handbrake.active;

    return { steer, throttle, brake, handbrake };
  }

  function pollCameraToggle() {
    const t = cameraJustToggled;
    cameraJustToggled = false;
    return t;
  }

  return { init, getInput, pollCameraToggle };
})();
