export function buildWorld(scene, textures) {
  const THREE = window.THREE;

  // Lights
  const hemi = new THREE.HemisphereLight(0xffeebb, 0x445566, 1.15);
  scene.add(hemi);

  const rim = new THREE.DirectionalLight(0xbbddff, 0.5);
  rim.position.set(-40, 60, -20);
  scene.add(rim);

  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(60, 80, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 250;
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  scene.add(sun);

  // Desert ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: 0xd4b483, roughness: 1.0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const enemies = [];

  // Material helpers
  const concreteMat = new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.8 });
  const sandbagMat = new THREE.MeshStandardMaterial({ map: textures.sandbag, roughness: 1.0 });
  const containerMat = new THREE.MeshStandardMaterial({ map: textures.container, roughness: 0.6 });

  // Sandbag wall (stacked)
  const sandbagGeo = new THREE.BoxGeometry(1.6, 0.9, 1.6);
  const sandbagGroup = new THREE.Group();
  const rows = 3;
  const cols = 10;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bag = new THREE.Mesh(sandbagGeo, sandbagMat);
      bag.position.set((c - (cols - 1) / 2) * 1.55, r * 0.88, -25 + r * 0.1);
      bag.castShadow = true;
      bag.receiveShadow = true;
      sandbagGroup.add(bag);
    }
  }
  sandbagGroup.position.set(-28, 0.45, -10);
  sandbagGroup.rotation.y = 0.35;
  scene.add(sandbagGroup);

  // Second sandbag cover
  const sandbagGroup2 = sandbagGroup.clone();
  sandbagGroup2.position.set(22, 0.45, -18);
  sandbagGroup2.rotation.y = -0.4;
  scene.add(sandbagGroup2);

  // Shipping containers
  const containerGeo = new THREE.BoxGeometry(6, 3, 12);
  const container1 = new THREE.Mesh(containerGeo, containerMat);
  container1.position.set(-12, 1.5, -40);
  container1.rotation.y = 0.2;
  container1.castShadow = true;
  container1.receiveShadow = true;
  scene.add(container1);

  const container2 = new THREE.Mesh(containerGeo, containerMat);
  container2.position.set(14, 1.5, -55);
  container2.rotation.y = -0.25;
  container2.castShadow = true;
  container2.receiveShadow = true;
  scene.add(container2);

  const container3 = new THREE.Mesh(containerGeo, containerMat);
  container3.position.set(0, 1.5, -75);
  container3.rotation.y = 0.0;
  container3.castShadow = true;
  container3.receiveShadow = true;
  scene.add(container3);

  // Enemy soldier factory
  function createEnemy(x, z) {
    const g = new THREE.Group();
    g.isSoldier = true;
    g.health = 100;
    g.alive = true;

    const skin = new THREE.MeshStandardMaterial({ color: 0xe0ac69 });
    const uniform = new THREE.MeshStandardMaterial({ color: 0x4a5d3a });
    const gear = new THREE.MeshStandardMaterial({ color: 0x2b2b2b });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.3), uniform);
    torso.position.y = 1.35;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skin);
    head.position.y = 1.9;
    head.castShadow = true;
    g.add(head);

    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 0.18), uniform);
    lArm.position.set(-0.34, 1.35, 0);
    lArm.castShadow = true;
    g.add(lArm);

    const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 0.18), uniform);
    rArm.position.set(0.34, 1.35, 0);
    rArm.castShadow = true;
    g.add(rArm);

    const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.22), gear);
    lLeg.position.set(-0.16, 0.7, 0);
    lLeg.castShadow = true;
    g.add(lLeg);

    const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.22), gear);
    rLeg.position.set(0.16, 0.7, 0);
    rLeg.castShadow = true;
    g.add(rLeg);

    g.position.set(x, 0, z);
    scene.add(g);
    enemies.push(g);

    g.takeDamage = function (dmg) {
      if (!this.alive) return;
      this.health -= dmg;
      // flash red
      const orig = {};
      this.traverse((o) => {
        if (o.isMesh) {
          orig[o.uuid] = o.material.color.getHex();
          o.material.color.setHex(0xff0000);
        }
      });
      setTimeout(() => {
        this.traverse((o) => {
          if (o.isMesh && orig[o.uuid] !== undefined) {
            o.material.color.setHex(orig[o.uuid]);
          }
        });
      }, 120);
      if (this.health <= 0) {
        this.alive = false;
        g.position.y = -2;
        g.visible = false;
      }
    };

    return g;
  }

  // Clear sightline enemies
  createEnemy(-6, -30);
  createEnemy(4, -45);
  createEnemy(-16, -60);
  createEnemy(10, -70);
  createEnemy(0, -85);
  createEnemy(20, -50);
  createEnemy(-22, -75);

  return { enemies, sun, ground };
}
