const Game = (function () {
  let renderer, scene, camera, canvas;
  let world, player, traffic = [];
  let controls;
  let lastTime = 0;
  let gameActive = false;
  let camMode = 'chase';
  const camObj = new THREE.Object3D();

  function init() {
    canvas = document.getElementById('glcanvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.3, 1000);

    world = World;
    world.init(scene, Tex);

    player = new Car(0xc0392b);
    player.position.set(0, 1.5, -60);
    scene.add(player.group);

    const colors = [0x3b82f6, 0x10b981, 0xf59e0b, 0xef4444, 0x8b5cf6, 0x64748b];
    const path = world.highwayPath;
    for (let i = 0; i < 12; i++) {
      const tc = new TrafficCar(colors[i % colors.length], path, i * (path.length / 12), 1);
      scene.add(tc.mesh);
      traffic.push(tc);
    }
    for (let i = 0; i < 6; i++) {
      const tc = new TrafficCar(colors[(i + 3) % colors.length], path, (i * (path.length / 6)) + path.length / 3, -1);
      scene.add(tc.mesh);
      traffic.push(tc);
    }

    controls = Controls;
    controls.init();

    const startScreen = document.getElementById('start-screen');
    const hud = document.getElementById('hud');
    const startBtn = document.getElementById('start-btn');
    const speedEl = document.getElementById('speedo');
    const viewEl = document.getElementById('view-label');

    function startGame() {
      if (gameActive) return;
      gameActive = true;
      AudioSys.init();
      startScreen.style.display = 'none';
      hud.style.display = 'flex';
    }

    startBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); startGame(); });
    startBtn.addEventListener('touchstart', (e) => { e.preventDefault(); startGame(); });

    window.addEventListener('resize', onResize);

    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function onResize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  function updateCamera(dt) {
    const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const c = Math.cos(player.yaw), s = Math.sin(player.yaw);
    function rot(v) {
      return new THREE.Vector3(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
    }
    const target = player.position.clone();
    let camOffset, lookOffset;
    if (camMode === 'cockpit') {
      camOffset = new THREE.Vector3(0, 1.5, 1.2);
      lookOffset = new THREE.Vector3(0, 1.5, 6);
    } else {
      camOffset = new THREE.Vector3(0, 5.5, -8.5);
      lookOffset = new THREE.Vector3(0, 1.2, 4);
    }
    const camTarget = target.clone().add(rot(camOffset));
    const lookTarget = target.clone().add(rot(lookOffset));
    const lerp = camMode === 'cockpit' ? 0.18 : 0.12;
    camObj.position.lerpVectors(camObj.position, camTarget, lerp);
    camObj.lookAt(lookTarget);
    camera.position.copy(camObj.position);
    camera.lookAt(lookTarget);
  }

  function updateHUD() {
    const kmh = Math.abs(player.speed) * 3.6;
    document.getElementById('speedo').textContent = Math.round(kmh);
    document.getElementById('view-label').textContent = camMode === 'cockpit' ? 'COCKPIT' : 'CHASE';
  }

  function loop() {
    const now = performance.now();
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt > 0.05) dt = 0.05;

    if (gameActive) {
      const input = controls.getInput();
      player.update(dt, input, world.groundHeight);
      traffic.forEach(tc => tc.update(dt));
      if (controls.pollCameraToggle()) {
        camMode = camMode === 'chase' ? 'cockpit' : 'chase';
      }
      updateCamera(dt);
      updateHUD();
    } else {
      // Idle camera while waiting on start screen.
      updateCamera(0);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  return { init };
})();

function startBoot() {
  if (typeof THREE === 'undefined') {
    setTimeout(startBoot, 40);
    return;
  }
  Game.init();
}
startBoot();
