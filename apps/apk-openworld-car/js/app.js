const App = (() => {
  let renderer, camera, scene, raycaster;
  let lastTime = 0;
  let started = false;

  const init = () => {
    const canvas = document.getElementById('glcanvas');
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 1.6, 0);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    raycaster = new THREE.Raycaster();

    // World
    World.init(scene);
    const colliders = World.getColliders();
    const spawns = World.getSpawns();

    // Audio
    const audio = AudioEngine;

    // Entities
    Entities.init(scene, camera, audio, colliders, spawns);
    Entities.spawnEnemies(8);

    // Controls
    Controls.init(() => {
      started = true;
      document.getElementById('msg').style.display = 'none';
    });

    window.addEventListener('resize', onResize);
    onResize();

    // pointer lock unlock fallback
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement) started = false;
    });

    animate(0);
  };

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  const movePlayer = (delta, forward, right, colliders) => {
    const pos = camera.position;
    const move = Controls.getState().move;
    const speed = 0.07;
    let dx = 0, dz = 0;
    if (move.x !== 0 || move.y !== 0) {
      // move.y is stick vertical (down negative). In screen coords, up is negative y.
      const fwd = new THREE.Vector3(forward.x, 0, forward.z).normalize();
      const rgt = new THREE.Vector3(right.x, 0, right.z).normalize();
      // stick: x = right/left, y = up/down (negative = forward)
      dx = rgt.x * move.x * speed * delta + fwd.x * (-move.y) * speed * delta;
      dz = rgt.z * move.x * speed * delta + fwd.z * (-move.y) * speed * delta;
    }
    // keyboard
    const k = window.__keyState || {};
    if (k['KeyW'] || k['ArrowUp']) { dx += fwdDir(forward).x * speed * delta; dz += fwdDir(forward).z * speed * delta; }
    if (k['KeyS'] || k['ArrowDown']) { dx -= fwdDir(forward).x * speed * delta; dz -= fwdDir(forward).z * speed * delta; }
    if (k['KeyD'] || k['ArrowRight']) { dx += rightDir(right).x * speed * delta; dz += rightDir(right).z * speed * delta; }
    if (k['KeyA'] || k['ArrowLeft']) { dx -= rightDir(right).x * speed * delta; dz -= rightDir(right).z * speed * delta; }

    const radius = 0.35;
    const tryMove = (nx, nz) => {
      for (const c of colliders) {
        const cpos = c.pos || c.mesh.position;
        const half = c.half;
        if (c.type === 'cylinder') {
          const d = Math.sqrt((nx - cpos.x) ** 2 + (nz - cpos.z) ** 2);
          if (d < radius + c.radius) return false;
        } else {
          if (Math.abs(nx - cpos.x) < half.x + radius && Math.abs(nz - cpos.z) < half.z + radius) {
            // also check height overlap roughly
            return false;
          }
        }
      }
      return true;
    };

    let nx = pos.x + dx, nz = pos.z + dz;
    if (tryMove(nx, pos.z)) pos.x = nx;
    if (tryMove(pos.x, nz)) pos.z = nz;
    // keep camera height
    pos.y = 1.6;
  };

  const fwdDir = (forward) => new THREE.Vector3(forward.x, 0, forward.z).normalize();
  const rightDir = (right) => new THREE.Vector3(right.x, 0, right.z).normalize();

  const animate = (time) => {
    requestAnimationFrame(animate);
    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    if (!started) return;

    const state = Controls.getState();

    // Look rotation from mouse + touch
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    euler.setFromQuaternion(camera.quaternion);
    euler.y += state.look.x;
    euler.x += state.look.y;
    euler.x = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, euler.x));
    camera.quaternion.setFromEuler(euler);
    state.look.set(0, 0);

    // camera vectors
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);

    // movement
    movePlayer(delta, forward, right, World.getColliders());

    // ADS
    Entities.setAds(state.ads);

    // fire
    if (state.fire) {
      Entities.fire(raycaster, forward);
      Entities.checkEnemyHit(raycaster);
      state.fire = false;
    }
    if (state.ads === false) {
      // already handled by setAds each frame
    }

    // reload
    if (state.reload) {
      Entities.startReload();
      state.reload = false;
    }

    // cooldowns
    Entities.tickCooldowns(delta);

    // viewmodel
    Entities.updateViewmodel(delta);

    // enemies
    Entities.updateEnemies(delta, camera.position);

    // enemy hit check when firing handled inside Entities.fire via raycaster vs colliders only.
    // Do a separate enemy raycast on fire:
    if (state.fire) { /* handled */ }

    renderer.render(scene, camera);
  };

  // expose fire hook for enemy check
  window.__appFireCheck = () => {
    // called externally not needed
  };

  const boot = () => { init(); };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
