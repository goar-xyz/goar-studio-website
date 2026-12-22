console.log('controls.js loaded');
// Input Controls: Touch + Keyboard
const Controls = (() => {
  const state = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    nitro: false,
    drift: false,
    camToggle: false
  };

  const btnElements = {};

  function init() {
    // Keyboard
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Touch buttons
    const btnMap = {
      'btn-left': 'left',
      'btn-right': 'right',
      'btn-gas': 'gas',
      'btn-brake': 'brake',
      'btn-nitro': 'nitro',
      'btn-drift': 'drift'
    };

    Object.entries(btnMap).forEach(([id, action]) => {
      const btn = document.getElementById(id);
      if (btn) {
        btnElements[action] = btn;
        addTouchListeners(btn, action);
      }
    });

    // Camera toggle
    const camBtn = document.getElementById('cam-toggle');
    if (camBtn) {
      camBtn.addEventListener('click', () => {
        state.camToggle = true;
        setTimeout(() => state.camToggle = false, 0);
      });
    }

    // Prevent scrolling on touch
    document.body.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  }

  function addTouchListeners(btn, action) {
    const activate = () => { state[action] = true; btn.classList.add('active'); };
    const deactivate = () => { state[action] = false; btn.classList.remove('active'); };

    btn.addEventListener('touchstart', e => { e.preventDefault(); activate(); }, { passive: false });
    btn.addEventListener('touchend', e => { e.preventDefault(); deactivate(); }, { passive: false });
    btn.addEventListener('touchcancel', e => { e.preventDefault(); deactivate(); }, { passive: false });
    
    // Mouse support for testing
    btn.addEventListener('mousedown', activate);
    window.addEventListener('mouseup', deactivate);
    btn.addEventListener('mouseleave', deactivate);
  }

  function onKeyDown(e) {
    switch (e.code) {
      case 'KeyA': case 'ArrowLeft': state.left = true; break;
      case 'KeyD': case 'ArrowRight': state.right = true; break;
      case 'KeyW': case 'ArrowUp': state.gas = true; break;
      case 'KeyS': case 'ArrowDown': case 'Space': state.brake = true; break;
      case 'ShiftLeft': case 'ShiftRight': case 'KeyN': state.nitro = true; break;
      case 'ControlLeft': case 'ControlRight': case 'KeyC': state.drift = true; break;
      case 'KeyV': case 'KeyC': state.camToggle = true; setTimeout(() => state.camToggle = false, 0); break;
    }
    // Visual feedback for keyboard
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') btnElements.left?.classList.add('active');
    if (e.code === 'KeyD' || e.code === 'ArrowRight') btnElements.right?.classList.add('active');
    if (e.code === 'KeyW' || e.code === 'ArrowUp') btnElements.gas?.classList.add('active');
    if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'Space') btnElements.brake?.classList.add('active');
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') btnElements.nitro?.classList.add('active');
    if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') btnElements.drift?.classList.add('active');
  }

  function onKeyUp(e) {
    switch (e.code) {
      case 'KeyA': case 'ArrowLeft': state.left = false; break;
      case 'KeyD': case 'ArrowRight': state.right = false; break;
      case 'KeyW': case 'ArrowUp': state.gas = false; break;
      case 'KeyS': case 'ArrowDown': case 'Space': state.brake = false; break;
      case 'ShiftLeft': case 'ShiftRight': case 'KeyN': state.nitro = false; break;
      case 'ControlLeft': case 'ControlRight': case 'KeyC': state.drift = false; break;
    }
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') btnElements.left?.classList.remove('active');
    if (e.code === 'KeyD' || e.code === 'ArrowRight') btnElements.right?.classList.remove('active');
    if (e.code === 'KeyW' || e.code === 'ArrowUp') btnElements.gas?.classList.remove('active');
    if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'Space') btnElements.brake?.classList.remove('active');
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') btnElements.nitro?.classList.remove('active');
    if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') btnElements.drift?.classList.remove('active');
  }

  function getState() {
    return { ...state };
  }

  function consumeCamToggle() {
    const toggled = state.camToggle;
    state.camToggle = false;
    return toggled;
  }

  return { init, getState, consumeCamToggle };
})();