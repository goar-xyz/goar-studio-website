const Entities = (() => {
  let scene, camera, audio, colliders, spawns;
  const viewmodel = new THREE.Group();
  const pistol = new THREE.Group();
  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffaa00 })
  );
  muzzleFlash.visible = false;
  pistol.add(muzzleFlash);

  // Pistol geometry (iron-sight tactical pistol)
  const buildPistol = () => {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.3, metalness: 0.5 });
    const slideMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.2, metalness: 0.7 });
    const sightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0 });

    // grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.09), frameMat);
    grip.position.set(0, -0.13, 0.06);
    pistol.add(grip);
    // frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.22), frameMat);
    frame.position.set(0, 0, 0.12);
    pistol.add(frame);
    // slide
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.16), slideMat);
    slide.position.set(0, 0.055, 0.20);
    pistol.add(slide);
    // barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12), slideMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.055, 0.30);
    pistol.add(barrel);
    // front sight
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.02), sightMat);
    frontSight.position.set(0, 0.085, 0.375);
    pistol.add(frontSight);
    // rear sight
    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.02), sightMat);
    rearSight.position.set(0, 0.085, 0.22);
    pistol.add(rearSight);
  };
  buildPistol();

  // Position pistol in lower-right of camera view
  pistol.position.set(0.28, -0.22, -0.55);
  pistol.rotation.set(0.15, 0.1, 0);
  viewmodel.add(pistol);
  viewmodel.visible = false;

  let ads = false;
  const adsFov = 25;
  const hipFov = 75;
  let ammo = 12;
  let ammoReserve = 48;
  let firing = false;
  let fireCooldown = 0;
  let reloadCooldown = 0;
  let shake = 0;

  const init = (s, c, a, col, sp) => {
    scene = s; camera = c; audio = a; colliders = col; spawns = sp;
    scene.add(viewmodel);
  };

  const setAds = (val) => { ads = val; };

  const updateViewmodel = (delta) => {
    // breathing sway
    const time = performance.now() * 0.001;
    const swayX = Math.sin(time * 1.8) * 0.012;
    const swayY = Math.cos(time * 2.2) * 0.01;

    // recoil shake decay
    if (shake > 0) shake = Math.max(0, shake - delta * 6);

    const targetX = ads ? 0.16 : 0.28;
    const targetY = ads ? -0.10 : -0.22;
    const targetZ = ads ? -0.42 : -0.55;

    pistol.position.x = THREE.MathUtils.lerp(pistol.position.x, targetX + (Math.random() - 0.5) * shake * 0.02 + swayX, delta * 8);
    pistol.position.y = THREE.MathUtils.lerp(pistol.position.y, targetY + (Math.random() - 0.5) * shake * 0.02 + swayY, delta * 8);
    pistol.position.z = THREE.MathUtils.lerp(pistol.position.z, targetZ + shake * 0.03, delta * 8);

    // ADS zoom
    if (ads) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, adsFov, delta * 10);
    } else {
      camera.fov = THREE.MathUtils.lerp(camera.fov, hipFov, delta * 10);
    }
    camera.updateProjectionMatrix();

    document.getElementById('ammo').textContent = ammo + ' / ' + ammoReserve;
  };

  const fire = (raycaster, forward) => {
    if (fireCooldown > 0 || ammo <= 0 || reloadCooldown > 0) return;
    ammo--;
    fireCooldown = ads ? 0.14 : 0.10;
    shake = 0.18;
    audio.playGunshot();

    // muzzle flash
    muzzleFlash.visible = true;
    setTimeout(() => { muzzleFlash.visible = false; }, 60);

    // kick camera
    camera.rotation.x -= (ads ? 0.04 : 0.09);

    // raycaster hit scan
    raycaster.set(new THREE.Vector3(0, 0, 0), forward);
    raycaster.ray.origin.copy(camera.getWorldPosition(new THREE.Vector3()));
    const hits = raycaster.intersectObjects(colliders.map(c => c.mesh).filter(Boolean));
    if (hits.length > 0) {
      audio.playHit();
      showHitmarker();
    }

    // check enemies
    // handled in app via enemy list
  };

  const canFire = () => fireCooldown <= 0 && ammo > 0 && reloadCooldown <= 0;
  const tickCooldowns = (delta) => {
    if (fireCooldown > 0) fireCooldown = Math.max(0, fireCooldown - delta);
    if (reloadCooldown > 0) reloadCooldown = Math.max(0, reloadCooldown - delta);
  };

  const startReload = () => {
    if (ammo >= 12 || ammoReserve <= 0 || reloadCooldown > 0) return;
    reloadCooldown = 1.6;
    audio.playReload();
    setTimeout(() => {
      const needed = 12 - ammo;
      const take = Math.min(needed, ammoReserve);
      ammo += take;
      ammoReserve -= take;
      reloadCooldown = 0;
    }, 1200);
  };

  const isReloading = () => reloadCooldown > 0;

  // Hitmarker
  const hitEl = document.getElementById('hitmarker');
  const showHitmarker = () => {
    hitEl.classList.add('active');
    setTimeout(() => hitEl.classList.remove('active'), 140);
  };

  // Enemies with smart flanking
  const enemies = [];
  const enemyGeo = new THREE.CapsuleGeometry(0.4, 1.0, 4, 8);
  const enemyMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1a, roughness: 0.8, metalness: 0.1 });

  const spawnEnemies = (count) => {
    for (let i = 0; i < count; i++) {
      const spawn = spawns[Math.floor(Math.random() * spawns.length)];
      const e = new THREE.Mesh(enemyGeo, enemyMat);
      e.position.copy(spawn);
      e.position.y = 0.6;
      e.castShadow = true;
      e.receiveShadow = true;
      scene.add(e);

      const flank = Math.random() > 0.5;
      const flankDir = flank ? 1 : -1;
      enemies.push({
        mesh: e,
        hp: 2,
        state: flank ? 'flank' : 'advance',
        speed: 0.04 + Math.random() * 0.03,
        flankDir,
        flankTimer: 0,
        lastShot: 0,
        alive: true
      });
    }
  };

  const updateEnemies = (delta, playerPos) => {
    for (const e of enemies) {
      if (!e.alive) continue;
      const m = e.mesh;
      const dir = new THREE.Vector3().subVectors(playerPos, m.position).normalize();
      dir.y = 0;

      // state machine
      if (e.state === 'flank') {
        e.flankTimer += delta;
        if (e.flankTimer > 4) { e.state = 'advance'; e.flankTimer = 0; }
        // strafe perpendicular
        const strafe = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(e.flankDir);
        m.position.addScaledVector(strafe, e.speed * delta);
        m.position.addScaledVector(dir, e.speed * 0.4 * delta);
      } else {
        m.position.addScaledVector(dir, e.speed * delta);
      }

      // look at player
      m.lookAt(new THREE.Vector3(playerPos.x, m.position.y, playerPos.z));

      // simple shoot back
      e.lastShot += delta;
      if (e.lastShot > 2.0 && m.position.distanceTo(playerPos) < 25) {
        e.lastShot = 0;
        // enemy muzzle flash visual
        const flash = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffaa00 }));
        flash.position.copy(m.position).add(new THREE.Vector3(0, 1, 0));
        scene.add(flash);
        setTimeout(() => scene.remove(flash), 80);
      }

      // rotate capsule upright visual
      m.rotation.x = 0;
    }
  };

  const checkEnemyHit = (raycaster) => {
    const enemyMeshes = enemies.filter(e => e.alive).map(e => e.mesh);
    const hits = raycaster.intersectObjects(enemyMeshes);
    if (hits.length > 0) {
      const hitMesh = hits[0].object;
      const e = enemies.find(en => en.mesh === hitMesh);
      if (e) {
        e.hp--;
        if (e.hp <= 0) {
          e.alive = false;
          scene.remove(e.mesh);
          audio.playHit();
        } else {
          audio.playHit();
        }
        showHitmarker();
        return true;
      }
    }
    return false;
  };

  const getEnemies = () => enemies;
  const getViewmodel = () => viewmodel;
  const getPistol = () => pistol;
  const getAmmo = () => ammo;
  const getAds = () => ads;

  return {
    init, setAds, updateViewmodel, fire, canFire, tickCooldowns,
    startReload, isReloading, spawnEnemies, updateEnemies, checkEnemyHit,
    getEnemies, getViewmodel, getPistol, getAmmo, getAds
  };
})();
