// Main Game Loop & Integration
console.log('game.js loaded, THREE:', typeof THREE);
let scene, camera, renderer, hudCtx, minimapCtx;
let car, worldCurve;
let speed = 0, maxSpeed = 320;
let gear = 1;
let nitro = 100;
let cameraMode = 0;
let lastTime = 0;
let frameCount = 0;
let initialized = false;

const physics = {
  acceleration: 0,
  velocity: new THREE.Vector3(0, 0, 0),
  angularVelocity: 0,
  driftAngle: 0,
  onGround: true
};

function init() {
  if (initialized) return;
  
  if (typeof THREE === 'undefined') {
    console.error('THREE not loaded, retrying...');
    setTimeout(init, 100);
    return;
  }
  
  try {
    initialized = true;
    console.log('init() starting');

    document.body.addEventListener('pointerdown', () => {
      if (Audio && Audio.init) Audio.init();
      if (Audio && Audio.resume) Audio.resume();
    }, { once: true });

    scene = new THREE.Scene();
    console.log('Scene created');

    renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    document.getElementById('app').appendChild(renderer.domElement);

    camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 3, 10);

    const hudCanvas = document.getElementById('hud-canvas');
    hudCanvas.width = window.innerWidth;
    hudCanvas.height = window.innerHeight;
    hudCtx = hudCanvas.getContext('2d');

    const minimapCanvas = document.querySelector('.minimap-canvas');
    if (minimapCanvas) {
      minimapCanvas.width = 110;
      minimapCanvas.height = 110;
      minimapCtx = minimapCanvas.getContext('2d');
    }

    console.log('1 Creating visuals...');
    try { Visuals.createSkyDome(scene); console.log('2 SkyDome done'); } catch(e) { console.error('SkyDome error:', e); throw e; }
    try { Visuals.createSun(scene); console.log('3 Sun done'); } catch(e) { console.error('Sun error:', e); throw e; }
    try { Visuals.createClouds(scene); console.log('4 Clouds done'); } catch(e) { console.error('Clouds error:', e); throw e; }
    try { Visuals.createFog(scene, renderer); console.log('5 Visuals created'); } catch(e) { console.error('Fog error:', e); throw e; }
    
    console.log('6 Creating world...');
    let world;
    try { world = World.createRoad(scene); console.log('7 World created:', !!world); } catch(e) { console.error('World error:', e); throw e; }
    try { worldCurve = world && world.curve; console.log('8 World curve:', !!worldCurve); } catch(e) { console.error('Curve error:', e); throw e; }
    
    console.log('9 Creating car...');
    try { car = Car.createCar(scene); console.log('10 Car created:', !!car); } catch(e) { console.error('Car error:', e); throw e; }
    
    console.log('11 Initializing controls...');
    try { Controls.init(); console.log('12 Controls initialized'); } catch(e) { console.error('Controls error:', e); throw e; }

    if (worldCurve) {
      console.log('13 Getting start pos...');
      try { 
        const startPos = worldCurve.getPointAt(0.01);
        console.log('14 Start pos:', startPos);
        if (startPos && car) {
          car.position.set(startPos.x, 0.5, startPos.z);
          console.log('15 Car positioned');
        }
      } catch(e) { console.error('Position error:', e); throw e; }
    }

    window.addEventListener('resize', onResize);

    lastTime = performance.now();
    requestAnimationFrame(animate);
    console.log('Animation loop started');
  } catch (e) {
    console.error('Init error:', e);
    initialized = false;
  }
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  if (renderer) renderer.setSize(w, h);
  if (camera) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const hudCanvas = document.getElementById('hud-canvas');
  if (hudCanvas) {
    hudCanvas.width = w;
    hudCanvas.height = h;
  }
}

function animate(time) {
  requestAnimationFrame(animate);
  
  try {
    if (!initialized) return;
    
    const delta = Math.min((time - lastTime) / 1000, 0.1);
    lastTime = time;
    frameCount++;

    const input = Controls && Controls.getState ? Controls.getState() : {left:false,right:false,gas:false,brake:false,nitro:false,drift:false};
    const camToggled = Controls && Controls.consumeCamToggle ? Controls.consumeCamToggle() : false;
    if (camToggled) {
      cameraMode = (cameraMode + 1) % 3;
    }

    updatePhysics(delta, input);

    if (car && Car && Car.update) Car.update(delta, speed, input, Audio);

    updateCamera(delta);

    if (Visuals && Visuals.update) Visuals.update(delta, camera);

    if (car && World && World.updateCheckpoints) World.updateCheckpoints(car.position, car);

    if (input.nitro && speed > 20 && nitro > 0) {
      nitro -= delta * 15;
    } else if (nitro < 100) {
      nitro += delta * 5;
    }
    nitro = THREE.MathUtils.clamp(nitro, 0, 100);

    if (Audio && Audio.updateEngine) Audio.updateEngine(speed, input.nitro ? 1 : 0.5, input.nitro);

    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }

    renderHUD();
    renderMinimap();
  } catch (e) {
    console.error('Animation error:', e);
  }
}

function updatePhysics(delta, input) {
  const carGroup = Car.getGroup();
  if (!carGroup) return;

  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(carGroup.quaternion);
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(carGroup.quaternion);

  let accel = 0;
  if (input.nitro && nitro > 0) {
    accel = 80;
  } else if (input.gas) {
    accel = 35;
  }

  if (input.brake) {
    accel = -60;
  }

  const drag = speed * speed * 0.00015;
  accel -= drag;

  speed += accel * delta;
  speed = THREE.MathUtils.clamp(speed, -50, maxSpeed);

  gear = Math.max(1, Math.min(6, Math.floor(speed / 55) + 1));

  let steerInput = 0;
  if (input.left) steerInput -= 1;
  if (input.right) steerInput += 1;

  const driftFactor = input.drift && speed > 40 ? 2.5 : 1.0;
  const steerSpeed = (speed / maxSpeed) * 1.8 * driftFactor;
  physics.angularVelocity = THREE.MathUtils.lerp(physics.angularVelocity, steerInput * steerSpeed, 0.15);

  carGroup.rotation.y += physics.angularVelocity * delta;

  if (input.drift && speed > 40 && Math.abs(steerInput) > 0.5) {
    physics.driftAngle = THREE.MathUtils.lerp(physics.driftAngle, steerInput * 0.3, 0.1);
  } else {
    physics.driftAngle = THREE.MathUtils.lerp(physics.driftAngle, 0, 0.15);
  }

  const moveDir = forward.clone();
  if (Math.abs(physics.driftAngle) > 0.05) {
    const slideDir = right.clone().multiplyScalar(physics.driftAngle * speed * 0.02);
    moveDir.add(slideDir).normalize();
  }
  
  carGroup.position.addScaledVector(moveDir, speed * delta * 0.03);

  const roadHalfWidth = 18;
  const pos = carGroup.position;
  pos.x = THREE.MathUtils.clamp(pos.x, -roadHalfWidth, roadHalfWidth);

  if (input.nitro && nitro > 0 && speed > 20) {
    speed += 25 * delta;
  }
}

function updateCamera(delta) {
  const carGroup = Car.getGroup();
  if (!carGroup) return;

  const carPos = carGroup.position;
  const carQuat = carGroup.quaternion;

  let targetPos, targetLookAt;

  switch (cameraMode) {
    case 0:
      const chaseOffset = new THREE.Vector3(0, 3.5, 8.5);
      chaseOffset.applyQuaternion(carQuat);
      targetPos = carPos.clone().add(chaseOffset);
      targetLookAt = carPos.clone().add(new THREE.Vector3(0, 1, -5).applyQuaternion(carQuat));
      break;
    case 1:
      const hoodOffset = new THREE.Vector3(0, 1.8, 2.5);
      hoodOffset.applyQuaternion(carQuat);
      targetPos = carPos.clone().add(hoodOffset);
      targetLookAt = carPos.clone().add(new THREE.Vector3(0, 1.2, -10).applyQuaternion(carQuat));
      break;
    case 2:
      const cineOffset = new THREE.Vector3(0, 1.2, 6);
      cineOffset.applyQuaternion(carQuat);
      targetPos = carPos.clone().add(cineOffset);
      targetLookAt = carPos.clone().add(new THREE.Vector3(0, 0.5, -3).applyQuaternion(carQuat));
      break;
  }

  camera.position.lerp(targetPos, 0.08);
  const lookAtTarget = new THREE.Vector3();
  lookAtTarget.lerpVectors(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10).add(camera.position), targetLookAt, 0.1);
  camera.lookAt(lookAtTarget);

  const baseFov = cameraMode === 1 ? 75 : 65;
  const speedFov = Math.min(15, speed / 20);
  camera.fov = THREE.MathUtils.lerp(camera.fov, baseFov + speedFov, 0.1);
  camera.updateProjectionMatrix();
}

function renderHUD() {
  if (!hudCtx) return;
  const ctx = hudCtx;
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  const gaugeX = 80, gaugeY = 70, gaugeR = 60;
  
  ctx.beginPath();
  ctx.arc(gaugeX, gaugeY, gaugeR, Math.PI * 1.2, Math.PI * 2.8);
  ctx.strokeStyle = 'rgba(255,215,0,0.15)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.stroke();

  const speedRatio = Math.min(1, speed / maxSpeed);
  const startAngle = Math.PI * 1.2;
  const endAngle = startAngle + (Math.PI * 1.6) * speedRatio;
  
  ctx.beginPath();
  ctx.arc(gaugeX, gaugeY, gaugeR, startAngle, endAngle);
  const grad = ctx.createLinearGradient(gaugeX - gaugeR, gaugeY, gaugeX + gaugeR, gaugeY);
  grad.addColorStop(0, '#ff4400');
  grad.addColorStop(0.5, '#ffcc00');
  grad.addColorStop(1, '#ffd700');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.stroke();

  for (let i = 0; i <= 10; i++) {
    const angle = startAngle + (Math.PI * 1.6) * (i / 10);
    const isMajor = i % 2 === 0;
    const len = isMajor ? 18 : 10;
    ctx.beginPath();
    ctx.moveTo(gaugeX + Math.cos(angle) * (gaugeR - 5), gaugeY + Math.sin(angle) * (gaugeR - 5));
    ctx.lineTo(gaugeX + Math.cos(angle) * (gaugeR - 5 - len), gaugeY + Math.sin(angle) * (gaugeR - 5 - len));
    ctx.strokeStyle = isMajor ? 'rgba(255,215,0,0.7)' : 'rgba(255,215,0,0.3)';
    ctx.lineWidth = isMajor ? 2 : 1;
    ctx.stroke();
  }

  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#ffd700';
  ctx.textAlign = 'center';
  ctx.fillText(`G${gear}`, gaugeX, gaugeY + 35);

  const barX = gaugeX - 50, barY = gaugeY + 45, barW = 100, barH = 6;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = nitro > 50 ? '#00ff88' : nitro > 20 ? '#ffcc00' : '#ff4400';
  ctx.fillRect(barX, barY, barW * (nitro / 100), barH);
}

function renderMinimap() {
  if (!minimapCtx || !worldCurve) return;
  const ctx = minimapCtx;
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,215,0,0.3)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  const segments = 50;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = worldCurve.getPointAt(t);
    const x = w/2 + pt.x * 0.15;
    const y = h/2 - pt.z * 0.15;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  if (World.checkpoints) {
    World.checkpoints.forEach(cp => {
      const pt = cp.position;
      const x = w/2 + pt.x * 0.15;
      const y = h/2 - pt.z * 0.15;
      ctx.beginPath();
      ctx.arc(x, y, cp.userData.passed ? 3 : 5, 0, Math.PI * 2);
      ctx.fillStyle = cp.userData.passed ? '#00ff88' : '#ffd700';
      ctx.globalAlpha = 0.8;
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  const carPos = Car.getPosition();
  const carGroup = Car.getGroup();
  if (carPos && carGroup) {
    const cx = w/2 + carPos.x * 0.15;
    const cy = h/2 - carPos.z * 0.15;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(carGroup.rotation.y + Math.PI/2);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(2, 2);
    ctx.lineTo(-2, 2);
    ctx.closePath();
    ctx.fillStyle = '#ff4400';
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function startGame() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));
  } else {
    setTimeout(init, 0);
  }
}
startGame();