console.log('car.js loaded');
// Car: Sculpted metallic red sports car with all details
const Car = (() => {
  let carGroup, bodyMesh, wheelMeshes = [], wheelGroups = [];
  let frontLights = [], rearLights = [], brakeLights = [];
  let nitroFlames = [], driftSmokeParticles = [];
  let nitroActive = false, drifting = false;
  let wheelRotation = 0;
  let steeringAngle = 0;
  let bodyRoll = 0;

  // Shared materials (module scope so createBody and createWheel both can use them)
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.05, metalness: 1.0 });

  // Car dimensions (meters)
  const DIM = {
    length: 4.5,
    width: 2.0,
    height: 1.2,
    wheelbase: 2.7,
    trackWidth: 1.7,
    wheelRadius: 0.35,
    wheelWidth: 0.28
  };

  function createCar(scene) {
    carGroup = new THREE.Group();
    carGroup.position.set(0, 0.5, 5); // Start slightly above road

    // --- BODY ---
    const body = createBody();
    carGroup.add(body);

    // --- WHEELS (4 properly spinning spoked wheels) ---
    const wheelPositions = [
      { x: -DIM.trackWidth/2, z: DIM.wheelbase/2 },  // FL
      { x: DIM.trackWidth/2, z: DIM.wheelbase/2 },   // FR
      { x: -DIM.trackWidth/2, z: -DIM.wheelbase/2 }, // RL
      { x: DIM.trackWidth/2, z: -DIM.wheelbase/2 }   // RR
    ];

    wheelPositions.forEach((pos, i) => {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(pos.x, DIM.wheelRadius, pos.z);
      
      const wheel = createWheel(i < 2); // front wheels steer
      wheelGroup.add(wheel);
      
      // Brake caliper
      const caliper = createCaliper();
      caliper.position.set(0, 0, pos.x > 0 ? 0.18 : -0.18);
      wheelGroup.add(caliper);
      
      carGroup.add(wheelGroup);
      wheelGroups.push(wheelGroup);
      wheelMeshes.push(wheel);
    });

    // --- LIGHTS ---
    createLights(carGroup);

    // --- REAR WING ---
    createRearWing(carGroup);

    // --- NITRO FLAMES ---
    createNitroFlames(carGroup);

    // --- DRIFT SMOKE ---
    createDriftSmoke(carGroup);

    scene.add(carGroup);
    return carGroup;
  }

  function createBody() {
    const group = new THREE.Group();
    const paintMat = new THREE.MeshStandardMaterial({
      map: Textures.carPaint(),
      roughness: 0.25,
      metalness: 0.85,
      color: 0xcc0000,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    });
    paintMat.map.wrapS = paintMat.map.wrapT = THREE.RepeatWrapping;

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a0a1a,
      metalness: 0.9,
      roughness: 0.05,
      transmission: 0.85,
      thickness: 0.5,
      ior: 1.5,
      transparent: true,
      opacity: 0.3,
      envMapIntensity: 1.5
    });

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.4, metalness: 0.6 });

    // Main body - sculpted shape using multiple boxes
    // Lower body
    const lowerGeo = new THREE.BoxGeometry(DIM.width * 0.95, DIM.height * 0.5, DIM.length * 0.9);
    const lower = new THREE.Mesh(lowerGeo, paintMat);
    lower.position.y = DIM.height * 0.25;
    lower.castShadow = true;
    lower.receiveShadow = true;
    group.add(lower);

    // Upper body (cabin)
    const upperGeo = new THREE.BoxGeometry(DIM.width * 0.7, DIM.height * 0.6, DIM.length * 0.45);
    const upper = new THREE.Mesh(upperGeo, paintMat);
    upper.position.y = DIM.height * 0.65;
    upper.position.z = -DIM.length * 0.05;
    upper.castShadow = true;
    upper.receiveShadow = true;
    group.add(upper);

    // Hood (front)
    const hoodGeo = new THREE.BoxGeometry(DIM.width * 0.85, DIM.height * 0.25, DIM.length * 0.35);
    const hood = new THREE.Mesh(hoodGeo, paintMat);
    hood.position.y = DIM.height * 0.2;
    hood.position.z = DIM.length * 0.35;
    hood.castShadow = true;
    group.add(hood);

    // Rear deck
    const rearGeo = new THREE.BoxGeometry(DIM.width * 0.85, DIM.height * 0.25, DIM.length * 0.3);
    const rear = new THREE.Mesh(rearGeo, paintMat);
    rear.position.y = DIM.height * 0.2;
    rear.position.z = -DIM.length * 0.35;
    rear.castShadow = true;
    group.add(rear);

    // Windshield
    const wsGeo = new THREE.BoxGeometry(DIM.width * 0.68, DIM.height * 0.5, 0.05);
    const ws = new THREE.Mesh(wsGeo, glassMat);
    ws.position.y = DIM.height * 0.6;
    ws.position.z = DIM.length * 0.15;
    group.add(ws);

    // Rear window
    const rwGeo = new THREE.BoxGeometry(DIM.width * 0.65, DIM.height * 0.35, 0.05);
    const rw = new THREE.Mesh(rwGeo, glassMat);
    rw.position.y = DIM.height * 0.6;
    rw.position.z = -DIM.length * 0.25;
    group.add(rw);

    // Side windows
    const swGeo = new THREE.BoxGeometry(0.05, DIM.height * 0.35, DIM.length * 0.35);
    const swL = new THREE.Mesh(swGeo, glassMat);
    swL.position.set(-DIM.width * 0.35, DIM.height * 0.55, -DIM.length * 0.05);
    group.add(swL);
    const swR = new THREE.Mesh(swGeo, glassMat);
    swR.position.set(DIM.width * 0.35, DIM.height * 0.55, -DIM.length * 0.05);
    group.add(swR);

    // Front splitter
    const splitterGeo = new THREE.BoxGeometry(DIM.width * 0.9, 0.08, DIM.length * 0.25);
    const splitter = new THREE.Mesh(splitterGeo, darkMat);
    splitter.position.y = 0.08;
    splitter.position.z = DIM.length * 0.4;
    splitter.castShadow = true;
    group.add(splitter);

    // Rear diffuser
    const diffuserGeo = new THREE.BoxGeometry(DIM.width * 0.8, 0.15, DIM.length * 0.2);
    const diffuser = new THREE.Mesh(diffuserGeo, darkMat);
    diffuser.position.y = 0.12;
    diffuser.position.z = -DIM.length * 0.4;
    diffuser.castShadow = true;
    group.add(diffuser);

    // Exhaust pipes
    const exhaustGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 12);
    [-0.4, 0.4].forEach(x => {
      const exhaust = new THREE.Mesh(exhaustGeo, chromeMat);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(x, 0.2, -DIM.length * 0.45);
      exhaust.castShadow = true;
      group.add(exhaust);
    });

    // Side skirts
    const skirtGeo = new THREE.BoxGeometry(0.08, DIM.height * 0.25, DIM.length * 0.6);
    [-1, 1].forEach(side => {
      const skirt = new THREE.Mesh(skirtGeo, darkMat);
      skirt.position.set(side * DIM.width * 0.48, DIM.height * 0.15, -DIM.length * 0.05);
      skirt.castShadow = true;
      group.add(skirt);
    });

    bodyMesh = group;
    return group;
  }

  function createWheel(isFront) {
    const group = new THREE.Group();

    // Tire - rotate geometry instead of mesh
    const tireGeo = new THREE.CylinderGeometry(DIM.wheelRadius, DIM.wheelRadius, DIM.wheelWidth, 24);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({
      map: Textures.tireTread(),
      roughness: 0.9,
      metalness: 0.05,
      color: 0x111111
    });
    tireMat.map.wrapS = THREE.RepeatWrapping;
    tireMat.map.repeat.set(1, 1);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    group.add(tire);
    group.userData.tire = tire;

    // Rim - spoked design
    const rimGroup = new THREE.Group();
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.2, metalness: 0.9 });
    const spokeMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.15, metalness: 0.95 });

    // Rim outer ring
    const rimOuterGeo = new THREE.TorusGeometry(DIM.wheelRadius * 0.9, 0.025, 8, 32);
    rimOuterGeo.rotateX(Math.PI / 2);
    const rimOuter = new THREE.Mesh(rimOuterGeo, rimMat);
    rimGroup.add(rimOuter);

    // Rim inner ring
    const rimInnerGeo = new THREE.TorusGeometry(DIM.wheelRadius * 0.45, 0.02, 8, 32);
    rimInnerGeo.rotateX(Math.PI / 2);
    const rimInner = new THREE.Mesh(rimInnerGeo, rimMat);
    rimGroup.add(rimInner);

    // Spokes (5 spokes)
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spokeGeo = new THREE.BoxGeometry(0.035, DIM.wheelRadius * 0.45, 0.025);
      const spoke = new THREE.Mesh(spokeGeo, spokeMat);
      spoke.position.set(
        Math.cos(angle) * DIM.wheelRadius * 0.67,
        Math.sin(angle) * DIM.wheelRadius * 0.67,
        0
      );
      spoke.rotation.z = angle;
      rimGroup.add(spoke);
    }

    // Center cap
    const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16);
    capGeo.rotateX(Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, chromeMat);
    rimGroup.add(cap);

    // Brake disc (visible through spokes)
    const discGeo = new THREE.CylinderGeometry(DIM.wheelRadius * 0.38, DIM.wheelRadius * 0.38, 0.01, 16);
    discGeo.rotateX(Math.PI / 2);
    const discMat = new THREE.MeshStandardMaterial({
      map: Textures.brakeDisc(),
      roughness: 0.4,
      metalness: 0.6
    });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.z = 0.015;
    rimGroup.add(disc);

    rimGroup.rotation.x = Math.PI / 2;
    group.add(rimGroup);
    group.userData.rim = rimGroup;
    group.userData.disc = disc;
    group.userData.isFront = isFront;

    return group;
  }

  function createCaliper() {
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xff3300, roughness: 0.3, metalness: 0.7 });
    const geo = new THREE.BoxGeometry(0.12, 0.08, 0.1);
    const caliper = new THREE.Mesh(geo, caliperMat);
    caliper.position.y = 0;
    return caliper;
  }

  function createLights(carGroup) {
    // Front headlights
    const headlightMat = new THREE.MeshStandardMaterial({
      map: Textures.headlightLens(),
      transparent: true,
      opacity: 0.9,
      emissive: 0xfff5e0,
      emissiveIntensity: 3,
      roughness: 0.05,
      metalness: 0.1
    });
    const headlightGeo = new THREE.BoxGeometry(0.5, 0.15, 0.08);
    
    [-0.65, 0.65].forEach(x => {
      const hl = new THREE.Mesh(headlightGeo, headlightMat);
      hl.position.set(x, DIM.height * 0.35, DIM.length * 0.45);
      hl.rotation.y = x < 0 ? -0.15 : 0.15; // Angled
      carGroup.add(hl);
      frontLights.push(hl);

      // Actual light source (emissive only, no PointLight)
      const glowGeo = new THREE.SphereGeometry(0.12, 16, 8);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xfff5e0,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.position.set(x, DIM.height * 0.35, DIM.length * 0.5);
      glow.scale.set(1, 0.8, 2);
      carGroup.add(glow);
      frontLights.push(glow);
    });

    // Rear taillights - glowing red LED strips
    const tailLightMat = new THREE.MeshStandardMaterial({
      map: Textures.taillightLens(),
      transparent: true,
      opacity: 0.95,
      emissive: 0xff0000,
      emissiveIntensity: 5,
      roughness: 0.1,
      metalness: 0.1
    });
    const tailGeo = new THREE.BoxGeometry(0.8, 0.12, 0.06);
    
    [-0.6, 0.6].forEach(x => {
      const tl = new THREE.Mesh(tailGeo, tailLightMat);
      tl.position.set(x, DIM.height * 0.4, -DIM.length * 0.45);
      carGroup.add(tl);
      rearLights.push(tl);

      // Brake light overlay (brighter when braking)
      const brakeGeo = new THREE.BoxGeometry(0.75, 0.1, 0.05);
      const brakeMat = new THREE.MeshBasicMaterial({
        color: 0xff0000,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const brake = new THREE.Mesh(brakeGeo, brakeMat);
      brake.position.set(x, DIM.height * 0.4, -DIM.length * 0.46);
      carGroup.add(brake);
      brakeLights.push(brake);

      // LED glow
      const glowGeo = new THREE.BoxGeometry(0.85, 0.18, 0.1);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xff0000,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.position.set(x, DIM.height * 0.4, -DIM.length * 0.44);
      carGroup.add(glow);
      rearLights.push(glow);
    });

    // Center LED strip
    const stripGeo = new THREE.BoxGeometry(DIM.width * 0.6, 0.03, 0.04);
    const stripMat = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, DIM.height * 0.25, -DIM.length * 0.45);
    carGroup.add(strip);
    rearLights.push(strip);
  }

  function createRearWing(carGroup) {
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.8 });
    const endplateMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.8 });

    // Main wing element
    const wingGeo = new THREE.BoxGeometry(DIM.width * 0.85, 0.04, 0.35);
    const wing = new THREE.Mesh(wingGeo, wingMat);
    wing.position.set(0, DIM.height * 0.95, -DIM.length * 0.35);
    wing.castShadow = true;
    carGroup.add(wing);

    // Endplates
    const epGeo = new THREE.BoxGeometry(0.03, 0.18, 0.35);
    [-1, 1].forEach(side => {
      const ep = new THREE.Mesh(epGeo, endplateMat);
      ep.position.set(side * DIM.width * 0.41, DIM.height * 0.88, -DIM.length * 0.35);
      ep.castShadow = true;
      carGroup.add(ep);
    });

    // Wing supports
    const supMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.2, metalness: 0.9 });
    const supGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8);
    [-0.5, 0.5].forEach(x => {
      const sup = new THREE.Mesh(supGeo, supMat);
      sup.position.set(x, DIM.height * 0.8, -DIM.length * 0.35);
      sup.castShadow = true;
      carGroup.add(sup);
    });
  }

  function createNitroFlames(carGroup) {
    const flameTex = Textures.nitroFlame();
    const flameMat = new THREE.MeshBasicMaterial({
      map: flameTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const flameGeo = new THREE.PlaneGeometry(0.4, 0.8);

    [-0.35, 0.35].forEach(x => {
      const flame = new THREE.Mesh(flameGeo, flameMat.clone());
      flame.position.set(x, 0.15, -DIM.length * 0.5);
      flame.rotation.x = -Math.PI / 2;
      flame.scale.y = 0;
      carGroup.add(flame);
      nitroFlames.push(flame);
    });
  }

  function createDriftSmoke(carGroup) {
    const smokeTex = Textures.driftSmoke();
    const smokeMat = new THREE.MeshBasicMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide
    });
    const smokeGeo = new THREE.PlaneGeometry(1.5, 1.5);

    // Rear tires smoke
    [-DIM.trackWidth/2, DIM.trackWidth/2].forEach(x => {
      const smoke = new THREE.Mesh(smokeGeo, smokeMat.clone());
      smoke.position.set(x, 0.2, -DIM.wheelbase/2);
      smoke.rotation.x = -Math.PI / 2;
      smoke.scale.set(0.5, 0.5, 0.5);
      carGroup.add(smoke);
      driftSmokeParticles.push({ mesh: smoke, life: 0, x });
    });
  }

  function update(delta, speed, input, audio) {
    if (!carGroup) return;

    // Wheel rotation based on speed
    const wheelSpeed = speed * 0.02; // radians per frame at 60fps
    wheelRotation += wheelSpeed * delta * 60;
    
    wheelMeshes.forEach((wheel, i) => {
      wheel.userData.tire.rotation.x = wheelRotation;
      wheel.userData.rim.rotation.x = wheelRotation;
      wheel.userData.disc.rotation.x = wheelRotation;
      
      // Front wheel steering
      if (wheel.userData.isFront) {
        const targetSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
        steeringAngle = THREE.MathUtils.lerp(steeringAngle, targetSteer * 0.5, 0.15);
        wheel.rotation.y = steeringAngle;
      }
    });

    // Body roll when turning
    const lateralAccel = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const targetRoll = -lateralAccel * (speed / 300) * 0.15;
    bodyRoll = THREE.MathUtils.lerp(bodyRoll, targetRoll, 0.1);
    bodyMesh.rotation.z = bodyRoll;

    // Suspension compression (visual only)
    wheelGroups.forEach((wg, i) => {
      const compression = Math.abs(bodyRoll) * 0.1 * (i < 2 ? 1 : -1) * (i % 2 === 0 ? 1 : -1);
      wg.position.y = DIM.wheelRadius + compression * 0.05;
    });

    // Nitro flames
    nitroActive = input.nitro && speed > 20;
    nitroFlames.forEach((flame, i) => {
      if (nitroActive) {
        flame.material.opacity = 0.7 + Math.random() * 0.3;
        flame.scale.y = 0.8 + Math.random() * 0.6;
        flame.rotation.z = (Math.random() - 0.5) * 0.3;
        if (audio) audio.triggerNitro();
      } else {
        flame.material.opacity *= 0.9;
        flame.scale.y *= 0.95;
      }
    });

    // Drift smoke
    drifting = input.drift && speed > 40 && Math.abs(lateralAccel) > 0.5;
    driftSmokeParticles.forEach(p => {
      if (drifting) {
        p.life = Math.min(1, p.life + delta * 3);
        p.mesh.material.opacity = p.life * 0.4;
        p.mesh.scale.setScalar(0.5 + p.life * 1.5);
        p.mesh.position.y = 0.2 - p.life * 0.1;
        p.mesh.rotation.z += delta * 2;
        if (audio) audio.triggerDrift();
      } else {
        p.life = Math.max(0, p.life - delta * 2);
        p.mesh.material.opacity = p.life * 0.4;
        p.mesh.scale.setScalar(0.5 + p.life * 1.5);
      }
    });

    // Brake lights
    const braking = input.brake || (input.drift && speed > 30);
    brakeLights.forEach(bl => {
      bl.material.opacity = braking ? 0.9 : 0;
    });

    // Taillight intensity
    rearLights.forEach(rl => {
      if (rl.material.emissiveIntensity !== undefined) {
        rl.material.emissiveIntensity = braking ? 8 : 5;
      }
    });

    // Headlight intensity
    frontLights.forEach(fl => {
      if (fl.material.emissiveIntensity !== undefined) {
        fl.material.emissiveIntensity = 3;
      }
    });
  }

  function getPosition() {
    return carGroup.position.clone();
  }

  function getVelocity() {
    // Return forward vector * speed
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(carGroup.quaternion);
    return forward;
  }

  function setPosition(pos) {
    carGroup.position.copy(pos);
  }

  function getGroup() {
    return carGroup;
  }

  function getDimensions() {
    return DIM;
  }

  return { createCar, update, getPosition, getVelocity, setPosition, getGroup, getDimensions };
})();