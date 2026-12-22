// Input: keyboard + touch controls for 2D platformer
window.Input = (() => {
  const state = {
    left: false, right: false, jump: false, dash: false,
    moveX: 0, // -1 to 1 from stick
    pointerLocked: false
  };

  const touch = {
    leftId: null, leftStart: new THREE ? {x:0,y:0} : {x:0,y:0},
    leftPos: {x:0,y:0}
  };

  function init(canvas) {
    // Keyboard
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') state.left = true;
      if (k === 'arrowright' || k === 'd') state.right = true;
      if (k === 'arrowup' || k === 'w' || k === ' ' || k === 'z') state.jump = true;
      if (k === 'x' || k === 'shift') state.dash = true;
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') state.left = false;
      if (k === 'arrowright' || k === 'd') state.right = false;
      if (k === 'arrowup' || k === 'w' || k === ' ' || k === 'z') state.jump = false;
      if (k === 'x' || k === 'shift') state.dash = false;
    });

    // Pointer lock for desktop
    canvas.addEventListener('mousedown', () => {
      if (document.pointerLockElement !== canvas) canvas.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
      state.pointerLocked = document.pointerLockElement === canvas;
    });
    document.addEventListener('mousemove', (e) => {
      if (!state.pointerLocked) return;
      // mouse look not needed for platformer, but keep for future
    });

    // Touch: left half = move stick, right half = jump/dash buttons
    const midX = window.innerWidth / 2;
    function onStart(e) {
      for (const t of e.changedTouches) {
        if (t.clientX < midX) {
          touch.leftId = t.identifier;
          touch.leftStart = { x: t.clientX, y: t.clientY };
          touch.leftPos = { x: t.clientX, y: t.clientY };
        }
      }
    }
    function onMove(e) {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === touch.leftId) {
          touch.leftPos = { x: t.clientX, y: t.clientY };
        }
      }
    }
    function onEnd(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === touch.leftId) {
          touch.leftId = null;
          state.moveX = 0;
          updateStickVisual(0, 0);
        }
      }
    }
    canvas.addEventListener('touchstart', onStart, { passive: false });
    canvas.addEventListener('touchmove', onMove, { passive: false });
    canvas.addEventListener('touchend', onEnd, { passive: false });
    canvas.addEventListener('touchcancel', onEnd, { passive: false });

    // Touch buttons
    const btnJump = document.getElementById('btn-jump');
    const btnDash = document.getElementById('btn-dash');
    function wire(btn, key) {
      btn.addEventListener('touchstart', (e) => { e.preventDefault(); state[key] = true; });
      btn.addEventListener('touchend', (e) => { e.preventDefault(); state[key] = false; });
      btn.addEventListener('mousedown', () => { state[key] = true; });
      btn.addEventListener('mouseup', () => { state[key] = false; });
    }
    wire(btnJump, 'jump');
    wire(btnDash, 'dash');
  }

  function update(dt) {
    // Compute moveX from keyboard
    let mx = 0;
    if (state.left) mx -= 1;
    if (state.right) mx += 1;

    // Compute moveX from touch stick
    if (touch.leftId !== null) {
      const dx = touch.leftPos.x - touch.leftStart.x;
      const maxDist = 50;
      const clamped = Math.max(-maxDist, Math.min(maxDist, dx));
      state.moveX = clamped / maxDist;
      mx = state.moveX;
      updateStickVisual(clamped, touch.leftPos.y - touch.leftStart.y);
    } else {
      state.moveX = 0;
      updateStickVisual(0, 0);
    }

    state.left = mx < 0;
    state.right = mx > 0;
  }

  function updateStickVisual(x, y) {
    const stick = document.getElementById('left-stick');
    if (stick) stick.style.transform = `translate(${x}px, ${y}px)`;
  }

  function getMoveX() { return state.moveX; }
  function getJump() { return state.jump; }
  function getDash() { return state.dash; }
  function consumeJump() { const j = state.jump; state.jump = false; return j; }
  function consumeDash() { const d = state.dash; state.dash = false; return d; }

  return { init, update, getMoveX, getJump, getDash, consumeJump, consumeDash };
})();