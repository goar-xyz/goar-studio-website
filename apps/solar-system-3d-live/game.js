(function () {
  const cfg = window.SOLAR_CONFIG;
  const E = window.SolarEntities;

  const stage = document.getElementById('stage');
  const hudTarget = document.getElementById('hud-target');
  const hudTime = document.getElementById('hud-time');
  const hudDate = document.getElementById('hud-date');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('start-btn');

  if (typeof THREE === 'undefined') {
    if (overlay) {
      overlay.style.display = 'flex';
      const p = overlay.querySelector('p');
      if (p) p.textContent = '3D renderer library failed to load. Tap Reload to retry.';
    }
    return;
  }

  // ---------- Scene setup ----------
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(cfg.bgColor);

  const camera = new THREE.PerspectiveCamera(cfg.camera.fov, window.innerWidth / window.innerHeight, cfg.camera.near, cfg.camera.far);
  camera.position.set(cfg.camera.startPos.x, cfg.camera.startPos.y, cfg.camera.startPos.z);
  camera.lookAt(cfg.camera.lookAt.x, cfg.camera.lookAt.y, cfg.camera.lookAt.z);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  stage.appendChild(renderer.domElement);

  // ---------- Lighting ----------
  const ambient = new THREE.AmbientLight(0x404040, 0.6);
  scene.add(ambient);

  const sunLight = new THREE.PointLight(0xffffff, 2.5, 300);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);

  // ---------- Starfield ----------
  const starfield = E.createStarfield(cfg);
  scene.add(starfield);

  // ---------- Bodies ----------
  const bodies = {};
  const planetGroup = new THREE.Group();
  scene.add(planetGroup);

  cfg.bodies.forEach((b) => {
    if (b.type === 'star') {
      const mesh = E.createStarMesh(b);
      const glow = E.createGlow(b);
      mesh.add(glow);
      bodies[b.id] = { mesh, config: b, angle: Math.random() * Math.PI * 2, moon: null, moonAngle: 0 };
      planetGroup.add(mesh);
      return;
    }

    const pivot = new THREE.Object3D();
    const mesh = E.createPlanetMesh(b);
    mesh.position.x = b.distance;
    mesh.rotation.z = THREE.MathUtils.degToRad(b.tilt);
    pivot.add(mesh);

    if (b.hasRings) {
      const rings = E.createRings(b);
      mesh.add(rings);
    }

    let moonPivot = null;
    if (b.hasMoon) {
      moonPivot = new THREE.Object3D();
      const moon = E.createMoonMesh(b);
      moon.position.x = b.moonDistance;
      moonPivot.add(moon);
      mesh.add(moonPivot);
    }

    const orbit = E.createOrbitLine(b);
    scene.add(orbit);

    bodies[b.id] = {
      mesh: pivot,
      planetMesh: mesh,
      config: b,
      angle: Math.random() * Math.PI * 2,
      moon: moonPivot,
      moonAngle: Math.random() * Math.PI * 2,
    };
    planetGroup.add(pivot);
  });

  // ---------- State ----------
  let isPaused = false;
  let targetBodyId = null;
  let autoRotate = true;
  let cameraTheta = 0.6;
  let cameraPhi = 1.1;
  let cameraRadius = 70;
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let dayCount = 0;

  // ---------- Input ----------
  function onPointerDown(e) {
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }

  function onPointerMove(e) {
    if (!isDragging) return;
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    cameraTheta += dx * 0.005;
    cameraPhi -= dy * 0.005;
    cameraPhi = Math.max(0.1, Math.min(Math.PI - 0.1, cameraPhi));
    targetBodyId = null;
    autoRotate = false;
    updateHudTarget();
  }

  function onPointerUp() {
    isDragging = false;
  }

  function onWheel(e) {
    e.preventDefault();
    cameraRadius += e.deltaY * 0.05;
    cameraRadius = Math.max(12, Math.min(160, cameraRadius));
    targetBodyId = null;
    autoRotate = false;
    updateHudTarget();
  }

  function onKeyDown(e) {
    const key = e.key;
    if (key === ' ') {
      e.preventDefault();
      isPaused = !isPaused;
    } else if (key === '+' || key === '=') {
      cfg.timeScale = Math.min(cfg.maxTimeScale, cfg.timeScale * 2);
    } else if (key === '-') {
      cfg.timeScale = Math.max(cfg.minTimeScale, cfg.timeScale / 2);
    } else if (key === '0') {
      focusBody('sun');
    } else if (key >= '1' && key <= '8') {
      const ids = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
      focusBody(ids[parseInt(key) - 1]);
    }
    updateHudTime();
  }

  function focusBody(id) {
    targetBodyId = id;
    autoRotate = false;
    updateHudTarget();
  }

  stage.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  stage.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);
  startBtn.addEventListener('click', () => {
    overlay.style.display = 'none';
  });

  // ---------- Helpers ----------
  function updateHudTarget() {
    if (!hudTarget) return;
    if (targetBodyId && bodies[targetBodyId]) {
      hudTarget.textContent = 'Target: ' + bodies[targetBodyId].config.name;
    } else {
      hudTarget.textContent = 'Target: Free';
    }
  }

  function updateHudTime() {
    if (!hudTime) return;
    hudTime.textContent = 'Time: ' + cfg.timeScale.toFixed(1) + 'x' + (isPaused ? '  [PAUSED]' : '');
  }

  function updateHudDate() {
    if (!hudDate) return;
    hudDate.textContent = 'Day ' + Math.floor(dayCount);
  }

  function updateCamera() {
    if (targetBodyId && bodies[targetBodyId]) {
      const b = bodies[targetBodyId];
      const mesh = b.mesh;
      const worldPos = new THREE.Vector3();
      mesh.getWorldPosition(worldPos);

      const offset = new THREE.Vector3(
        Math.sin(cameraTheta) * Math.sin(cameraPhi) * cameraRadius,
        Math.cos(cameraPhi) * cameraRadius,
        Math.cos(cameraTheta) * Math.sin(cameraPhi) * cameraRadius
      );

      camera.position.copy(worldPos).add(offset);
      camera.lookAt(worldPos);
    } else {
      const x = Math.sin(cameraTheta) * Math.sin(cameraPhi) * cameraRadius;
      const y = Math.cos(cameraPhi) * cameraRadius;
      const z = Math.cos(cameraTheta) * Math.sin(cameraPhi) * cameraRadius;
      camera.position.set(x, y, z);
      camera.lookAt(0, 0, 0);
    }
  }

  // ---------- Animation ----------
  function animate() {
    requestAnimationFrame(animate);

    const delta = 0.016;
    if (!isPaused && cfg.timeScale > 0) {
      const step = delta * cfg.timeScale;

      cfg.bodies.forEach((b) => {
        const body = bodies[b.id];
        if (!body) return;

        if (b.type === 'star') {
          body.mesh.rotation.y += step * 0.005;
          return;
        }

        // Orbit: rotate the pivot around Y
        body.angle += b.orbitalSpeed * step;
        body.mesh.rotation.y = body.angle;

        // Planet self-rotation
        body.planetMesh.rotation.y += step * 0.02;

        if (body.moon) {
          body.moonAngle += b.moonOrbitalSpeed * step;
          body.moon.position.x = Math.cos(body.moonAngle) * b.moonDistance;
          body.moon.position.z = Math.sin(body.moonAngle) * b.moonDistance;
        }

        dayCount += step * 0.5;
      });
    }

    if (autoRotate && !targetBodyId && !isDragging) {
      cameraTheta += 0.0015;
    }

    updateCamera();
    updateHudDate();
    renderer.render(scene, camera);
  }

  // ---------- Resize ----------
  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  // ---------- Init ----------
  updateHudTarget();
  updateHudTime();
  updateHudDate();
  animate();
})();
