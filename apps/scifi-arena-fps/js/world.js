// World: bright sci-fi arena, ironclad lighting budget, sky, geometry
window.World = (() => {
  let scene, camera, renderer, tex;
  const objects = [];      // collidable / renderables
  const pickups = [];      // medkit / ammo orbs
  const bots = [];         // bot references for world queries

  function init(rendererRef, sceneRef, cameraRef, textures) {
    renderer = rendererRef;
    scene = sceneRef;
    camera = cameraRef;
    tex = textures;

    // ---- STRICT LIGHT BUDGET (zero shader overflow) ----
    // 1 shadow-casting DirectionalLight (1024x1024)
    const dirLight = new THREE.DirectionalLight(0xfff1d2, 1.35);
    dirLight.position.set(20, 30, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 120;
    dirLight.shadow.camera.left = -40;
    dirLight.shadow.camera.right = 40;
    dirLight.shadow.camera.top = 40;
    dirLight.shadow.camera.bottom = -40;
    scene.add(dirLight);

    // 1 HemisphereLight
    const hemi = new THREE.HemisphereLight(0xffe9c7, 0x455a74, 1.2);
    scene.add(hemi);

    // 1 non-shadow rim DirectionalLight
    const rim = new THREE.DirectionalLight(0x88bbff, 0.45);
    rim.position.set(-20, 10, -20);
    scene.add(rim);

    // ---- Bright sunlit sky & fog ----
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.0015);

    const skyMat = new THREE.MeshBasicMaterial({ map: tex.sky, side: THREE.BackSide, fog: false });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(520, 24, 16), skyMat));

    // ---- Ground ----
    const groundGeo = new THREE.PlaneGeometry(200, 200);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({ map: tex.grid, roughness: 0.6, metalness: 0.1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);
    objects.push({ mesh: ground, type: 'ground' });

    // ---- Walls (multi-level compound) ----
    const wallMat = new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.7, metalness: 0.2 });
    const wallMeta = new THREE.MeshStandardMaterial({ map: tex.metal, roughness: 0.4, metalness: 0.6 });

    function addWall(x, y, z, w, h, d, mat, rx = 0, ry = 0) {
      const geo = new THREE.BoxGeometry(w, h, d);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
      objects.push({ mesh: m, type: 'wall' });
      return m;
    }

    // Outer perimeter walls
    addWall(0, 6, -52, 100, 12, 2, wallMat);
    addWall(0, 6, 52, 100, 12, 2, wallMat);
    addWall(-52, 6, 0, 2, 12, 100, wallMat);
    addWall(52, 6, 0, 2, 12, 100, wallMat);

    // Inner cover walls / catwalk supports
    addWall(-20, 4, -20, 16, 8, 2, wallMat);
    addWall(20, 4, -20, 16, 8, 2, wallMat);
    addWall(-20, 4, 20, 16, 8, 2, wallMat);
    addWall(20, 4, 20, 16, 8, 2, wallMat);
    addWall(0, 4, 0, 12, 8, 2, wallMat);

    // Catwalk (elevated metal platform)
    const catwalkGeo = new THREE.BoxGeometry(40, 1, 20);
    const catwalk = new THREE.Mesh(catwalkGeo, wallMeta);
    catwalk.position.set(0, 10, 0);
    catwalk.receiveShadow = true;
    scene.add(catwalk);
    objects.push({ mesh: catwalk, type: 'catwalk' });

    // Ramp up to catwalk
    const rampShape = new THREE.Shape();
    rampShape.moveTo(-10, 0);
    rampShape.lineTo(10, 0);
    rampShape.lineTo(10, 8);
    rampShape.lineTo(-10, 8);
    const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: 6, bevelEnabled: false });
    const ramp = new THREE.Mesh(rampGeo, wallMeta);
    ramp.position.set(-22, 1, -10);
    ramp.rotation.y = Math.PI / 4;
    ramp.receiveShadow = true;
    scene.add(ramp);
    objects.push({ mesh: ramp, type: 'ramp' });

    // ---- Crates (cover) ----
    const crateMat = new THREE.MeshStandardMaterial({ map: tex.crate, roughness: 0.6, metalness: 0.1 });
    const cratePos = [
      [-30, 1, -30], [30, 1, -30], [-30, 1, 30], [30, 1, 30],
      [-14, 1, -14], [14, 1, -14], [-14, 1, 14], [14, 1, 14]
    ];
    cratePos.forEach((p) => {
      const c = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 6), crateMat);
      c.position.set(p[0], p[1], p[2]);
      c.castShadow = true;
      c.receiveShadow = true;
      scene.add(c);
      objects.push({ mesh: c, type: 'crate' });
    });

    // ---- Explosive barrels (emissive red) ----
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xaa2222, emissive: 0x330000, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.5 });
    const barrelGlow = new THREE.MeshBasicMaterial({ color: 0xff4444 });
    const barrelPos = [[-40, 1, -10], [40, 1, 10], [-10, 1, 40], [10, 1, -40]];
    barrelPos.forEach((p) => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 16), barrelMat);
      body.position.y = 1.1;
      body.castShadow = true;
      body.receiveShadow = true;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.3, 16), barrelGlow);
      top.position.y = 2.35;
      grp.add(body); grp.add(top);
      grp.position.set(p[0], p[1], p[2]);
      scene.add(grp);
      objects.push({ mesh: grp, type: 'barrel' });
    });

    // ---- Rotating medkit / ammo orbs ----
    const orbGeo = new THREE.SphereGeometry(0.7, 16, 16);
    const orbMat = new THREE.MeshStandardMaterial({ map: tex.orb, emissive: 0xff00ff, emissiveIntensity: 1.5, transparent: true, opacity: 0.9 });
    const orbPos = [
      { p: [-25, 1.5, -25], type: 'medkit' },
      { p: [25, 1.5, -25], type: 'ammo' },
      { p: [-25, 1.5, 25], type: 'ammo' },
      { p: [25, 1.5, 25], type: 'medkit' },
      { p: [0, 11, 0], type: 'medkit' } // on catwalk
    ];
    orbPos.forEach((o) => {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(o.p[0], o.p[1], o.p[2]);
      orb.castShadow = true;
      scene.add(orb);
      pickups.push({ mesh: orb, type: o.type, baseY: o.p[1], rot: 0, active: true });
    });

    // ---- Emissive lamps around arena ----
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
    const lampPos = [[-48, 6, -48], [48, 6, -48], [-48, 6, 48], [48, 6, 48]];
    lampPos.forEach((p) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 8), new THREE.MeshStandardMaterial({ color: 0x333333 }));
      pole.position.set(p[0], p[1] - 3, p[2]);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), lampMat);
      globe.position.set(p[0], p[1], p[2]);
      scene.add(pole); scene.add(globe);
    });

    return { objects, pickups, bots };
  }

  function update(dt) {
    // Rotate orbs
    pickups.forEach((p) => {
      if (!p.active) return;
      p.rot += dt * 2.0;
      p.mesh.position.y = p.baseY + Math.sin(p.rot) * 0.35;
      p.mesh.rotation.y = p.rot;
      p.mesh.rotation.x = p.rot * 0.5;
    });
  }

  function getPickups() { return pickups; }
  function getObjects() { return objects; }
  function getBots() { return bots; }

  return { init, update, getPickups, getObjects, getBots };
})();