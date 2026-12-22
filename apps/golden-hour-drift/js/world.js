console.log('world.js loaded');
// World: City Canyon, Road, Ramps, Checkpoints, Trees, Lamps
const World = (() => {
  let roadMesh, roadMarkingsMesh;
  let buildings = [], sidewalks = [], trees = [], lamps = [], ramps = [], checkpoints = [];
  let checkpointIndex = 0;
  const laneWidth = 5;
  const roadWidth = 40;
  const sidewalkWidth = 8;
  const buildingDepth = 60;
  const segmentLength = 200;
  const numSegments = 30; // 6km of road

  let roadCurve = null;

  function createRoad(scene) {
    console.log('World.createRoad start');
    // Main road geometry - long straight with slight curves
    roadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -segmentLength * 5),
      new THREE.Vector3(20, 0, -segmentLength * 10),
      new THREE.Vector3(-15, 0, -segmentLength * 15),
      new THREE.Vector3(10, 0, -segmentLength * 20),
      new THREE.Vector3(0, 0, -segmentLength * 25),
      new THREE.Vector3(0, 0, -segmentLength * 30),
    ]);
    console.log('Curve created');

    // Test curve
    try {
      const testPos = roadCurve.getPointAt(0.5);
      const testTan = roadCurve.getTangentAt(0.5);
      console.log('Curve test:', testPos, testTan);
    } catch (e) {
      console.error('Curve test failed:', e);
    }

    const roadGeo = new THREE.TubeGeometry(roadCurve, numSegments * 20, roadWidth / 2, 8, false);
    console.log('Road geo created');
    const roadMat = new THREE.MeshStandardMaterial({
      map: Textures.roadSurface(),
      roughness: 0.9,
      metalness: 0.05,
      color: 0x333333
    });
    console.log('Road mat created');
    roadMat.map.repeat.set(1, numSegments * 4);
    roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    roadMesh.rotation.x = -Math.PI / 2;
    scene.add(roadMesh);
    console.log('Road mesh added');

    // Lane markings as separate mesh slightly above road
    const markingGeo = new THREE.TubeGeometry(roadCurve, numSegments * 20, roadWidth / 2 + 0.05, 8, false);
    const markingMat = new THREE.MeshBasicMaterial({
      map: Textures.laneMarkings(),
      transparent: true,
      opacity: 0.95,
      depthTest: true,
      side: THREE.DoubleSide
    });
    markingMat.map.repeat.set(1, numSegments * 2);
    roadMarkingsMesh = new THREE.Mesh(markingGeo, markingMat);
    roadMarkingsMesh.rotation.x = -Math.PI / 2;
    roadMarkingsMesh.renderOrder = 1;
    scene.add(roadMarkingsMesh);
    console.log('Markings added');

    // Sidewalks
    console.log('Creating sidewalks...');
    createSidewalks(roadCurve, scene);
    console.log('Sidewalks done');

    // Buildings along both sides
    console.log('Creating buildings...');
    createBuildings(roadCurve, scene);
    console.log('Buildings done');

    // Trees
    console.log('Creating trees...');
    createTrees(roadCurve, scene);
    console.log('Trees done');

    // Street lamps
    console.log('Creating lamps...');
    createLamps(roadCurve, scene);
    console.log('Lamps done');

    // Stunt ramps
    console.log('Creating ramps...');
    createRamps(roadCurve, scene);
    console.log('Ramps done');

    // Checkpoint rings
    console.log('Creating checkpoints...');
    createCheckpoints(roadCurve, scene);
    console.log('Checkpoints done');

    return { curve: roadCurve, roadMesh, roadMarkingsMesh };
  }

  function createSidewalks(curve, scene) {
    if (!curve || typeof curve.getPointAt !== 'function' || typeof curve.getTangentAt !== 'function') {
      console.error('createSidewalks: invalid curve', curve);
      return;
    }
    const sidewalkGeo = new THREE.BoxGeometry(sidewalkWidth, 0.4, segmentLength);
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: Textures.sidewalk(),
      roughness: 0.95,
      metalness: 0,
      color: 0x4a4a52
    });
    sidewalkMat.map.repeat.set(1, segmentLength / 4);

    for (let i = 0; i < numSegments; i++) {
      const t = (i + 0.5) / numSegments;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      if (!pos || !tangent) {
        console.warn('createSidewalks: invalid pos/tangent at t=', t);
        continue;
      }
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      // Left sidewalk
      const left = new THREE.Mesh(sidewalkGeo, sidewalkMat);
      left.position.copy(pos).addScaledVector(normal, roadWidth / 2 + sidewalkWidth / 2);
      left.position.y = 0.2;
      left.rotation.y = Math.atan2(tangent.x, tangent.z);
      left.receiveShadow = true;
      scene.add(left);
      sidewalks.push(left);

      // Right sidewalk
      const right = new THREE.Mesh(sidewalkGeo, sidewalkMat);
      right.position.copy(pos).addScaledVector(normal, -roadWidth / 2 - sidewalkWidth / 2);
      right.position.y = 0.2;
      right.rotation.y = Math.atan2(tangent.x, tangent.z);
      right.receiveShadow = true;
      scene.add(right);
      sidewalks.push(right);
    }
  }

  function createBuildings(curve, scene) {
    if (!curve || typeof curve.getPointAt !== 'function' || typeof curve.getTangentAt !== 'function') {
      console.error('createBuildings: invalid curve', curve);
      return;
    }
    const windowTex = Textures.buildingWindows();
    const buildingCount = numSegments * 4; // 2 per side per segment

    for (let i = 0; i < buildingCount; i++) {
      const side = i % 2 === 0 ? -1 : 1; // Alternate sides
      const segmentIdx = Math.floor(i / 4);
      const t = Math.max(0.001, Math.min(0.999, (segmentIdx + 0.1 + Math.random() * 0.8) / numSegments));
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      if (!pos || !tangent) {
        console.warn('createBuildings: invalid pos/tangent at t=', t);
        continue;
      }
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const width = 20 + Math.random() * 25;
      const height = 60 + Math.random() * 120;
      const depth = buildingDepth;

      const geo = new THREE.BoxGeometry(width, height, depth);
      
      // Window material on front/back, concrete on sides/top - reduced metalness for no envMap
      const mats = [
        new THREE.MeshStandardMaterial({ map: windowTex, roughness: 0.4, metalness: 0.35, color: 0xffffff }), // right
        new THREE.MeshStandardMaterial({ map: windowTex, roughness: 0.4, metalness: 0.35, color: 0xffffff }), // left
        new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.9, metalness: 0.1 }), // top
        new THREE.MeshStandardMaterial({ color: 0x1a1a2a, roughness: 0.95, metalness: 0 }), // bottom
        new THREE.MeshStandardMaterial({ map: windowTex, roughness: 0.4, metalness: 0.35, color: 0xffffff }), // front
        new THREE.MeshStandardMaterial({ map: windowTex, roughness: 0.4, metalness: 0.35, color: 0xffffff }), // back
      ];
      mats.forEach(m => { if (m.map) { m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(width / 4, height / 8); } });

      const building = new THREE.Mesh(geo, mats);
      const offset = roadWidth / 2 + sidewalkWidth + depth / 2 + 2;
      building.position.copy(pos).addScaledVector(normal, side * offset);
      building.position.y = height / 2;
      building.rotation.y = Math.atan2(tangent.x, tangent.z);
      building.castShadow = true;
      building.receiveShadow = true;
      scene.add(building);
      buildings.push(building);

      // Add rooftop details (AC units, helipads)
      if (Math.random() < 0.3) {
        addRooftopDetail(building, scene);
      }
    }
  }

  function addRooftopDetail(building, scene) {
    const bbox = new THREE.Box3().setFromObject(building);
    const size = new THREE.Vector3(); bbox.getSize(size);
    const center = new THREE.Vector3(); bbox.getCenter(center);
    
    const detailGeo = new THREE.BoxGeometry(4, 3, 4);
    const detailMat = new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.8, metalness: 0.2 });
    const detail = new THREE.Mesh(detailGeo, detailMat);
    detail.position.set(
      center.x + (Math.random() - 0.5) * size.x * 0.6,
      center.y + size.y / 2 + 1.5,
      center.z + (Math.random() - 0.5) * size.z * 0.6
    );
    detail.castShadow = true;
    scene.add(detail);
  }

  function createTrees(curve, scene) {
    if (!curve || typeof curve.getPointAt !== 'function' || typeof curve.getTangentAt !== 'function') {
      console.error('createTrees: invalid curve', curve);
      return;
    }
    const barkTex = Textures.treeBark();
    const leafTex = Textures.treeLeaves();
    
    const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95, metalness: 0 });
    const leafMat = new THREE.MeshStandardMaterial({ 
      map: leafTex, 
      transparent: true, 
      opacity: 0.95, 
      alphaTest: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    for (let i = 0; i < numSegments * 2; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const segmentIdx = Math.floor(i / 4);
      const t = (segmentIdx + 0.15 + Math.random() * 0.7) / numSegments;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      if (!pos || !tangent) {
        console.warn('createTrees: invalid pos/tangent at t=', t);
        continue;
      }
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const offset = roadWidth / 2 + sidewalkWidth + 5 + Math.random() * 15;
      const treePos = pos.clone().addScaledVector(normal, side * offset);

      const group = new THREE.Group();
      
      // Trunk
      const trunkH = 6 + Math.random() * 4;
      const trunkR = 0.5 + Math.random() * 0.3;
      const trunkGeo = new THREE.CylinderGeometry(trunkR * 0.7, trunkR, trunkH, 8);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = trunkH / 2;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      group.add(trunk);

      // Foliage - multiple layers
      const foliageCount = 3 + Math.floor(Math.random() * 3);
      for (let f = 0; f < foliageCount; f++) {
        const foliageGeo = new THREE.SphereGeometry(3 + Math.random() * 2, 8, 6);
        const foliage = new THREE.Mesh(foliageGeo, leafMat);
        foliage.position.y = trunkH + f * 2.5 + Math.random() * 1.5;
        foliage.position.x = (Math.random() - 0.5) * 2;
        foliage.position.z = (Math.random() - 0.5) * 2;
        foliage.scale.y = 0.7 + Math.random() * 0.3;
        foliage.castShadow = true;
        group.add(foliage);
      }

      group.position.copy(treePos);
      group.rotation.y = Math.random() * Math.PI * 2;
      scene.add(group);
      trees.push(group);
    }
  }

  function createLamps(curve, scene) {
    if (!curve || typeof curve.getPointAt !== 'function' || typeof curve.getTangentAt !== 'function') {
      console.error('createLamps: invalid curve', curve);
      return;
    }
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.8 });
    // Emissive glass - no point light needed
    const glassMat = new THREE.MeshStandardMaterial({ 
      color: 0xfff0c0, 
      emissive: 0xffd880, 
      emissiveIntensity: 4,
      transparent: true,
      opacity: 0.9,
      roughness: 0.1,
      metalness: 0.2
    });
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.18, 10, 8);
    const headGeo = new THREE.BoxGeometry(1.5, 0.6, 1.5);
    const glassGeo = new THREE.BoxGeometry(1.2, 0.4, 1.2);

    for (let i = 0; i < numSegments * 2; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const segmentIdx = Math.floor(i / 4);
      const t = (segmentIdx + 0.5) / numSegments;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      if (!pos || !tangent) {
        console.warn('createLamps: invalid pos/tangent at t=', t);
        continue;
      }
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const offset = roadWidth / 2 + sidewalkWidth / 2;
      const lampPos = pos.clone().addScaledVector(normal, side * offset);

      const group = new THREE.Group();
      
      const pole = new THREE.Mesh(poleGeo, lampMat);
      pole.position.y = 5;
      pole.castShadow = true;
      group.add(pole);

      const head = new THREE.Mesh(headGeo, lampMat);
      head.position.y = 10.3;
      head.castShadow = true;
      group.add(head);

      const glass = new THREE.Mesh(glassGeo, glassMat);
      glass.position.y = 10.1;
      group.add(glass);

      group.position.copy(lampPos);
      group.rotation.y = Math.atan2(tangent.x, tangent.z);
      scene.add(group);
      lamps.push(group);
    }
  }

  function createRamps(curve, scene) {
    if (!curve || typeof curve.getPointAt !== 'function' || typeof curve.getTangentAt !== 'function') {
      console.error('createRamps: invalid curve', curve);
      return;
    }
    const rampTex = Textures.rampStripes();
    const rampMat = new THREE.MeshStandardMaterial({
      map: rampTex,
      roughness: 0.7,
      metalness: 0.1,
      color: 0xffffff
    });
    rampMat.map.repeat.set(1, 4);

    // Place ramps at specific segments
    const rampSegments = [5, 10, 15, 20, 25];
    rampSegments.forEach(seg => {
      const t = seg / numSegments;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      if (!pos || !tangent) {
        console.warn('createRamps: invalid pos/tangent at t=', t);
        return;
      }
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      // Two ramps per segment (left and right)
      [-1, 1].forEach(side => {
        const rampGeo = new THREE.BoxGeometry(12, 1, 25);
        const ramp = new THREE.Mesh(rampGeo, rampMat);
        ramp.position.copy(pos).addScaledVector(normal, side * (roadWidth / 2 + 6));
        ramp.position.y = 0.5;
        ramp.rotation.y = Math.atan2(tangent.x, tangent.z);
        // Ramp up
        const rampUpGeo = new THREE.BoxGeometry(12, 3, 15);
        const rampUp = new THREE.Mesh(rampUpGeo, rampMat);
        rampUp.position.copy(ramp.position).addScaledVector(new THREE.Vector3(tangent.x, 0, tangent.z), -20);
        rampUp.position.y = 3;
        rampUp.rotation.y = ramp.rotation.y;
        rampUp.rotation.x = -Math.PI / 6; // 30 degree incline
        rampUp.castShadow = true;
        rampUp.receiveShadow = true;
        scene.add(rampUp);
        ramps.push(rampUp);

        ramp.castShadow = true;
        ramp.receiveShadow = true;
        scene.add(ramp);
        ramps.push(ramp);

        // Landing platform
        const landGeo = new THREE.BoxGeometry(14, 1, 10);
        const land = new THREE.Mesh(landGeo, rampMat);
        land.position.copy(rampUp.position).addScaledVector(new THREE.Vector3(tangent.x, 0, tangent.z), -12);
        land.position.y = 6;
        land.rotation.y = ramp.rotation.y;
        land.castShadow = true;
        land.receiveShadow = true;
        scene.add(land);
        ramps.push(land);
      });
    });
  }

  function createCheckpoints(curve, scene) {
    if (!curve || typeof curve.getPointAt !== 'function' || typeof curve.getTangentAt !== 'function') {
      console.error('createCheckpoints: invalid curve', curve);
      return;
    }
    const glowTex = Textures.checkpointGlow();
    const ringMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffd700
    });

    const ringGeo = new THREE.RingGeometry(4, 5.5, 32);
    const postMat = new THREE.MeshStandardMaterial({ 
      color: 0xffd700, 
      emissive: 0xffaa00, 
      emissiveIntensity: 2,
      roughness: 0.3,
      metalness: 0.8
    });
    const postGeo = new THREE.CylinderGeometry(0.3, 0.3, 12, 8);

    // Checkpoints every few segments
    for (let i = 1; i < numSegments; i += 3) {
      const t = i / numSegments;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      if (!pos || !tangent) {
        console.warn('createCheckpoints: invalid pos/tangent at t=', t);
        continue;
      }

      const group = new THREE.Group();
      
      // Ring
      const ring = new THREE.Mesh(ringGeo, ringMat.clone());
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 4;
      ring.userData.baseY = 4;
      group.add(ring);

      // Support posts
      [-1, 1].forEach(side => {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(side * 5.5, 6, 0);
        post.castShadow = true;
        group.add(post);
      });

      group.position.copy(pos);
      group.position.y = 0;
      group.rotation.y = Math.atan2(tangent.x, tangent.z) + Math.PI / 2;
      group.userData = { index: checkpoints.length, passed: false, ring };
      scene.add(group);
      checkpoints.push(group);
    }
  }

  function updateCheckpoints(carPos, car) {
    let passed = false;
    checkpoints.forEach(cp => {
      if (!cp.userData.passed) {
        const dist = carPos.distanceTo(cp.position);
        if (dist < 8) {
          cp.userData.passed = true;
          cp.userData.ring.material.color.setHex(0x00ff88);
          cp.userData.ring.material.emissive = new THREE.Color(0x00ff88);
          passed = true;
          checkpointIndex = (checkpointIndex + 1) % checkpoints.length;
        }
      }
      // Animate ring
      const ring = cp.userData.ring;
      ring.position.y = cp.userData.baseY + Math.sin(Date.now() * 0.003 + cp.userData.index) * 0.5;
      ring.rotation.z += 0.01;
      ring.material.opacity = 0.5 + Math.sin(Date.now() * 0.005 + cp.userData.index) * 0.3;
    });
    return passed;
  }

  function getRoadInfoAt(z) {
    // Return road center position and tangent at world Z
    // Simplified for straight sections
    return {
      center: new THREE.Vector3(0, 0, z),
      tangent: new THREE.Vector3(0, 0, -1),
      normal: new THREE.Vector3(1, 0, 0)
    };
  }

  function getCurve() {
    return roadCurve;
  }

  return { createRoad, updateCheckpoints, getRoadInfoAt, getCurve, checkpoints, ramps };
})();