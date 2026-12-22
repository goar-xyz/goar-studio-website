const World = (() => {
  let scene;
  const colliders = [];
  const enemiesSpawns = [];

  const metalColor = 0x4a4a4a;

  const init = (s) => {
    scene = s;

    const tx = Textures;

    // Sunlight
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(60, 80, 40);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.left = -120;
    dirLight.shadow.camera.right = 120;
    dirLight.shadow.camera.top = 120;
    dirLight.shadow.camera.bottom = -120;
    scene.add(dirLight);

    const amb = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(amb);

    // Sky dome gradient
    const skyGeo = new THREE.SphereGeometry(500, 32, 32);
    skyGeo.scale(-1, 1, 1);
    const skyMat = new THREE.MeshBasicMaterial({ map: tx.sky(), side: THREE.BackSide, fog: false });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    scene.add(sky);

    // Fog
    scene.fog = new THREE.Fog(0xe8dcc8, 40, 160);

    // Ground desert plane with sand texture
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({ map: tx.sand(), roughness: 1, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Sand detail decals (rocks/ridges)
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xc49a6b, roughness: 1, metalness: 0 });
    for (let i = 0; i < 60; i++) {
      const rx = (Math.random() - 0.5) * 360;
      const rz = (Math.random() - 0.5) * 360;
      const h = 0.6 + Math.random() * 1.4;
      const rock = new THREE.Mesh(
        new THREE.ConeGeometry(0.9 + Math.random(), h, 6),
        rockMat
      );
      rock.position.set(rx, h / 2, rz);
      rock.rotation.y = Math.random() * Math.PI;
      rock.castShadow = true;
      rock.receiveShadow = true;
      scene.add(rock);
    }

    buildCompound(tx);
    buildHumvee(tx);
  };

  const box = (w, h, d, mat, x, y, z, rx = 0, ry = 0, cast = true, receive = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    m.castShadow = cast;
    m.receiveShadow = receive;
    scene.add(m);
    return m;
  };

  const buildCompound = (tx) => {
    const wallMat = new THREE.MeshStandardMaterial({ map: tx.concrete(), roughness: 0.9, metalness: 0.1 });
    const trimMat = new THREE.MeshStandardMaterial({ map: tx.metal(), roughness: 0.8, metalness: 0.2 });
    const sandbagMat = new THREE.MeshStandardMaterial({ map: tx.sand(), roughness: 1, metalness: 0 });

    // Perimeter walls creating yard alleys
    const wallSegments = [
      { x: -90, y: 2, z: -90, w: 180, h: 5, d: 1 },
      { x: -90, y: 2, z: 90, w: 180, h: 5, d: 1 },
      { x: -90, y: 2, z: -90, w: 1, h: 5, d: 180 },
      { x: 90, y: 2, z: -90, w: 1, h: 5, d: 180 },
      { x: -30, y: 2, z: -60, w: 60, h: 4, d: 1 },
      { x: 30, y: 2, z: 60, w: 60, h: 4, d: 1 },
      { x: -60, y: 2, z: -30, w: 1, h: 4, d: 60 },
      { x: 60, y: 2, z: 30, w: 1, h: 4, d: 60 },
    ];
    wallSegments.forEach(seg => {
      const w = box(seg.w, seg.h, seg.d, wallMat, seg.x, seg.y, seg.z);
      colliders.push({ mesh: w, type: 'box', half: new THREE.Vector3(seg.w / 2, seg.h / 2, seg.d / 2) });
      box(seg.w + 0.4, 0.5, seg.d + 0.4, trimMat, seg.x, seg.y + seg.h / 2 + 0.25, seg.z);
    });

    // Watchtowers at corners
    const towerPos = [
      { x: -80, z: -80 }, { x: 80, z: -80 },
      { x: -80, z: 80 }, { x: 80, z: 80 }
    ];
    towerPos.forEach(p => {
      const base = box(6, 12, 6, wallMat, p.x, 6, p.z);
      colliders.push({ mesh: base, type: 'box', half: new THREE.Vector3(3, 6, 3) });
      box(8, 1, 8, trimMat, p.x, 12, p.z);
      box(5, 4, 5, wallMat, p.x, 14.5, p.z);
      box(0.3, 12, 0.3, trimMat, p.x - 2.6, 6, p.z);
      const light = new THREE.SpotLight(0xfffde7, 2, 40, 0.5, 0.5, 1);
      light.position.set(p.x, 16, p.z);
      light.target.position.set(p.x + 20, 0, p.z + 20);
      light.castShadow = true;
      scene.add(light);
      scene.add(light.target);
      enemiesSpawns.push(new THREE.Vector3(p.x, 14.5, p.z));
    });

    // Sandbag bunkers in yard
    const bunkerPos = [
      { x: -40, z: -30 }, { x: 40, z: 30 },
      { x: -20, z: 60 }, { x: 20, z: -60 },
      { x: 0, z: 0 }
    ];
    bunkerPos.forEach(p => {
      for (let dy = 0; dy < 3; dy++) {
        const bag = box(4, 1.4, 2.5, sandbagMat, p.x, 0.7 + dy * 1.4, p.z);
        colliders.push({ mesh: bag, type: 'box', half: new THREE.Vector3(2, 0.7, 1.25) });
      }
      box(6, 1.4, 1.2, sandbagMat, p.x + 3, 0.7, p.z);
      colliders.push({ mesh: null, type: 'box', half: new THREE.Vector3(3, 0.7, 0.6), pos: new THREE.Vector3(p.x + 3, 0.7, p.z) });
    });

    // Guard shack
    const shack = box(10, 4, 8, wallMat, 50, 2, -50);
    colliders.push({ mesh: shack, type: 'box', half: new THREE.Vector3(5, 2, 4) });
    box(12, 0.6, 10, trimMat, 50, 4, -50);
    box(10, 0.6, 8, trimMat, 50, 4.3, -50);
    enemiesSpawns.push(new THREE.Vector3(50, 2, -50));
  };

  const buildHumvee = (tx) => {
    const hx = -20, hz = 40;
    const trimMat = new THREE.MeshStandardMaterial({ map: tx.metal(), roughness: 0.8, metalness: 0.2 });
    const bodyMat = new THREE.MeshStandardMaterial({ map: tx.metal(), color: 0x6b7a85, roughness: 0.3, metalness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x2a4a5a, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.55 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 1, metalness: 0.2 });

    const chassis = box(5, 1.6, 2.6, bodyMat, hx, 1.6, hz);
    colliders.push({ mesh: chassis, type: 'box', half: new THREE.Vector3(2.5, 0.8, 1.3) });
    box(3.2, 2.2, 2.2, bodyMat, hx + 0.6, 2.9, hz);
    colliders.push({ mesh: null, type: 'box', half: new THREE.Vector3(1.6, 1.1, 1.1), pos: new THREE.Vector3(hx + 0.6, 2.9, hz) });
    box(2.6, 1.2, 0.25, glassMat, hx + 1.6, 3.3, hz);

    const tireGeo = new THREE.CylinderGeometry(0.7, 0.7, 1.0, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const tirePos = [
      { x: hx - 2.6, z: hz - 1.4 }, { x: hx - 2.6, z: hz + 1.4 },
      { x: hx + 3.8, z: hz - 1.4 }, { x: hx + 3.8, z: hz + 1.4 }
    ];
    tirePos.forEach(p => {
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.position.set(p.x, 1.0, p.z);
      tire.castShadow = true;
      tire.receiveShadow = true;
      scene.add(tire);
      colliders.push({ mesh: tire, type: 'cylinder', radius: 0.7, halfHeight: 0.5, pos: new THREE.Vector3(p.x, 1.0, p.z) });
    });
    box(5.4, 0.5, 0.4, trimMat, hx, 2.5, hz - 1.5);
    box(5.4, 0.5, 0.4, trimMat, hx, 2.5, hz + 1.5);
    box(0.4, 0.4, 1.6, new THREE.MeshStandardMaterial({ color: metalColor, roughness: 0.3, metalness: 0.6 }), hx + 2.2, 3.6, hz);
    enemiesSpawns.push(new THREE.Vector3(hx, 2, hz));
  };

  const getColliders = () => colliders;
  const getSpawns = () => enemiesSpawns;

  return { init, getColliders, getSpawns };
})();
