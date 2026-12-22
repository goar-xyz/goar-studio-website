// Main Game Loop & Integration — Sci-Fi Arena FPS
window.Game = (() => {
  let scene, camera, renderer, textures;
  let world, viewmodel, botSys;
  let controls;

  // Game state
  let health = 100;
  let ammo = 30;
  let ammoReserve = 120;
  let wave = 1;
  let botsAlive = 0;
  let maxBots = 4;
  let score = 0;
  let reloading = false;
  let reloadTime = 0;
  let fireCooldown = 0;
  let hitMarkerTimer = 0;
  let lastTime = 0;
  let initialized = false;

  // Raycaster for shooting
  const raycaster = new THREE.Raycaster();
  const shootDir = new THREE.Vector3();

  // DOM refs
  const domHealthFill = document.getElementById('health-fill');
  const domHealthNum = document.getElementById('health-num');
  const domAmmo = document.getElementById('ammo-count');
  const domWave = document.getElementById('wave-text');
  const domHitmarker = document.getElementById('hitmarker');
  const domKillfeed = document.getElementById('killfeed');

  function waitForModules() {
    if (typeof THREE === 'undefined') { setTimeout(waitForModules, 30); return; }
    if (typeof window.createTextures === 'undefined') { setTimeout(waitForModules, 30); return; }
    if (typeof window.World === 'undefined') { setTimeout(waitForModules, 30); return; }
    if (typeof window.Viewmodel === 'undefined') { setTimeout(waitForModules, 30); return; }
    if (typeof window.Bot === 'undefined') { setTimeout(waitForModules, 30); return; }
    if (typeof window.Controls === 'undefined') { setTimeout(waitForModules, 30); return; }
    if (typeof window.AudioSys === 'undefined') { setTimeout(waitForModules, 30); return; }
    startGame();
  }

  function startGame() {
    if (initialized) return;
    initialized = true;

    // ---- Renderer ----
    const canvas = document.createElement('canvas');
    document.getElementById('app').appendChild(canvas);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // ---- Scene & Camera ----
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 1.6, 0);

    // ---- Textures (synchronous) ----
    textures = window.createTextures();

    // ---- World ----
    world = window.World;
    world.init(renderer, scene, camera, textures);

    // ---- Entities ----
    viewmodel = window.Viewmodel;
    viewmodel.init(scene, camera, textures);

    botSys = window.Bot;

    // Spawn initial bots
    spawnBots(maxBots);

    // ---- Controls ----
    controls = window.Controls;
    controls.init(camera, renderer.domElement);

    // ---- Resize ----
    window.addEventListener('resize', onResize);

    // ---- Start loop ----
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function spawnBots(count) {
    const spawns = [
      new THREE.Vector3(-35, 1, -35),
      new THREE.Vector3(35, 1, -35),
      new THREE.Vector3(-35, 1, 35),
      new THREE.Vector3(35, 1, 35),
      new THREE.Vector3(-20, 1, 0),
      new THREE.Vector3(20, 1, 0)
    ];
    for (let i = 0; i < count; i++) {
      const pos = spawns[i % spawns.length].clone();
      pos.x += (Math.random() - 0.5) * 6;
      pos.z += (Math.random() - 0.5) * 6;
      const bot = botSys.create(scene, textures, pos);
      world.getBots().push(bot);
      botsAlive++;
    }
    AudioSys.play('wave');
    addKillfeed(`Wave ${wave} started`);
  }

  function addKillfeed(text) {
    const el = document.createElement('div');
    el.className = 'kill-msg';
    el.textContent = text;
    domKillfeed.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, 3500);
  }

  function showHitmarker() {
    hitMarkerTimer = 0.18;
    domHitmarker.classList.add('active');
    setTimeout(() => domHitmarker.classList.remove('active'), 180);
  }

  function shoot() {
    if (reloading || fireCooldown > 0 || ammo <= 0) return;
    ammo--;
    fireCooldown = 0.08;
    AudioSys.play('shoot');
    viewmodel.fire();
    updateAmmoHUD();

    // Raycast from camera center
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    camera.getWorldDirection(shootDir);
    raycaster.ray.origin.copy(camera.position);
    raycaster.ray.direction.copy(shootDir);

    const hits = raycaster.intersectObjects(world.getBots().map(b => b.mesh));
    if (hits.length > 0) {
      const hit = hits[0];
      const bot = world.getBots().find(b => b.mesh === hit.object || hit.object.parent === b.mesh || hit.object.parent.parent === b.mesh);
      if (bot && bot.active) {
        const killed = botSys.takeDamage(bot, 34);
        showHitmarker();
        score += 100;
        if (killed) {
          score += 500;
          botsAlive--;
          addKillfeed(`Bot eliminated (+500)`);
          checkWave();
        }
      }
    }
  }

  function checkWave() {
    if (botsAlive <= 0) {
      wave++;
      maxBots = Math.min(10, 4 + wave * 2);
      spawnBots(maxBots);
      domWave.textContent = `WAVE ${wave}`;
    }
  }

  function updateAmmoHUD() {
    domAmmo.textContent = `${ammo} / ${ammoReserve}`;
  }

  function updateHealthHUD() {
    domHealthFill.style.width = `${Math.max(0, health)}%`;
    domHealthNum.textContent = health;
    domHealthFill.style.background = health > 50 ? '#00ffff' : health > 25 ? '#ffff00' : '#ff0000';
  }

  function startReload() {
    if (reloading || ammo >= 30 || ammoReserve <= 0) return;
    reloading = true;
    reloadTime = 1.8;
    AudioSys.play('reload');
  }

  function loop(now) {
    if (!initialized) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Controls update
    controls.update(dt);

    // Fire
    if (controls.consumeFire()) shoot();
    if (controls.consumeReload()) startReload();

    // ADS FOV (72 -> 46)
    const targetFov = controls.getAds() ? 46 : 72;
    camera.fov += (targetFov - camera.fov) * dt * 8;
    camera.updateProjectionMatrix();

    // Reload logic
    if (reloading) {
      reloadTime -= dt;
      if (reloadTime <= 0) {
        reloading = false;
        const needed = 30 - ammo;
        const take = Math.min(needed, ammoReserve);
        ammo += take;
        ammoReserve -= take;
        updateAmmoHUD();
      }
    }

    // Fire cooldown
    if (fireCooldown > 0) fireCooldown = Math.max(0, fireCooldown - dt);

    // Hitmarker timer
    if (hitMarkerTimer > 0) {
      hitMarkerTimer -= dt;
      if (hitMarkerTimer <= 0) domHitmarker.classList.remove('active');
    }

    // World update
    world.update(dt);

    // Viewmodel update
    viewmodel.update(dt, controls.getFire(), reloading, controls.getAds());

    // Bot AI
    const bots = world.getBots();
    bots.forEach(b => botSys.update(b, dt, camera.position));

    // Pickup rotation & collection
    const pickups = world.getPickups();
    pickups.forEach(p => {
      if (!p.active) return;
      const d = camera.position.distanceTo(p.mesh.position);
      if (d < 2.0) {
        p.active = false;
        p.mesh.visible = false;
        AudioSys.play('pickup');
        if (p.type === 'medkit') {
          health = Math.min(100, health + 25);
          updateHealthHUD();
          addKillfeed('Medkit +25 HP');
        } else {
          ammoReserve += 30;
          updateAmmoHUD();
          addKillfeed('Ammo +30');
        }
      }
    });

    // Bot shooting at player (simple)
    bots.forEach(b => {
      if (!b.active || b.state !== 'fire') return;
      if (b.fireCooldown > 0) return;
      const d = b.mesh.position.distanceTo(camera.position);
      if (d < 15) {
        b.fireCooldown = 2.0;
        health -= 15;
        updateHealthHUD();
        addKillfeed('Bot hit you -15 HP');
        if (health <= 0) {
          health = 0;
          updateHealthHUD();
          addKillfeed('DEAD — wave reset');
          setTimeout(() => { location.reload(); }, 2000);
        }
      }
    });

    // Render
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  // Boot: wait for all modules, then start
  waitForModules();

  return { init: waitForModules };
})();