export function createViewmodel(scene, camera, textures) {
  const THREE = window.THREE;

  const vm = new THREE.Group();
  vm.position.set(0.45, -0.25, -0.9);
  vm.rotation.set(-0.12, 0.18, 0);
  camera.add(vm);

  const metal = new THREE.MeshStandardMaterial({ color: 0x7a7a7a, roughness: 0.35, metalness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3d3d3d, roughness: 0.4, metalness: 0.45 });
  const tan = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: 0.15, metalness: 0.35 });

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.62), metal);
  body.position.set(0, 0, -0.31);
  body.castShadow = true;
  vm.add(body);

  // Barrel
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.42), dark);
  barrel.position.set(0, -0.025, -0.62);
  barrel.castShadow = true;
  vm.add(barrel);

  // Muzzle
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.06), dark);
  muzzle.position.set(0, -0.025, -0.86);
  vm.add(muzzle);

  // Stock
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.34), tan);
  stock.position.set(0, 0.06, 0.14);
  stock.rotation.x = 0.25;
  stock.castShadow = true;
  vm.add(stock);

  // Magazine
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.10), dark);
  mag.position.set(0, -0.17, -0.05);
  mag.castShadow = true;
  vm.add(mag);

  // Handguard
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.30), tan);
  handguard.position.set(0, -0.025, -0.44);
  handguard.castShadow = true;
  vm.add(handguard);

  // Red dot sight mount + lens
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.09), dark);
  mount.position.set(0, 0.105, -0.42);
  vm.add(mount);

  const sightBase = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.05, 0.05), glass);
  sightBase.position.set(0, 0.135, -0.385);
  vm.add(sightBase);

  // Holographic red dot (emissive-ish red circle)
  const dotGeo = new THREE.RingGeometry(0.006, 0.011, 24);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  const dot = new THREE.Mesh(dotGeo, dotMat);
  dot.position.set(0, 0.135, -0.34);
  dot.rotation.x = -Math.PI / 2;
  vm.add(dot);

  // ADS target states
  const hipPos = new THREE.Vector3(0.45, -0.25, -0.9);
  const hipRot = new THREE.Euler(-0.12, 0.18, 0);
  const adsPos = new THREE.Vector3(0.02, 0.02, -0.75);
  const adsRot = new THREE.Euler(-0.02, 0.0, 0);

  const curPos = vm.position.clone();
  const curRot = vm.rotation.clone();

  let ads = false;
  let adsT = 0;
  let bobTime = 0;
  let recoil = 0;
  let reloadState = 'idle'; // idle, reloading
  let reloadT = 0;
  const magMesh = mag;

  function kick() {
    recoil = 0.14;
  }

  function startReload() {
    if (reloadState === 'reloading') return;
    reloadState = 'reloading';
    reloadT = 0;
  }

  function update(dt, adsInput, moveSpeed) {
    // ADS lerp
    if (adsInput) {
      adsT = Math.min(1, adsT + dt * 6);
    } else {
      adsT = Math.max(0, adsT - dt * 6);
    }
    ads = adsT > 0.01;

    curPos.lerpVectors(hipPos, adsPos, adsT);
    curRot.x = THREE.MathUtils.lerp(hipRot.x, adsRot.x, adsT);
    curRot.y = THREE.MathUtils.lerp(hipRot.y, adsRot.y, adsT);
    curRot.z = THREE.MathUtils.lerp(hipRot.z, adsRot.z, adsT);

    vm.position.copy(curPos);
    vm.rotation.copy(curRot);

    // Recoil decay
    if (recoil > 0) {
      recoil = Math.max(0, recoil - dt * 8);
      vm.position.z += recoil * 0.05;
      vm.rotation.x += recoil * 0.4;
    }

    // Breathing sway
    const sway = Math.sin(Date.now() * 0.0015) * 0.008;
    vm.position.x += sway;

    // Reload animation
    if (reloadState === 'reloading') {
      reloadT += dt;
      const rt = reloadT;
      // drop mag
      if (rt < 0.35) {
        magMesh.position.y = -0.17 + (rt / 0.35) * 0.45;
      } else if (rt < 0.7) {
        magMesh.position.y = 0.28 - ((rt - 0.35) / 0.35) * 0.45;
      } else if (rt < 1.1) {
        // rack bolt
        const bolt = Math.sin((rt - 0.7) / 0.4 * Math.PI) * 0.03;
        barrel.position.z = -0.62 + bolt;
      } else {
        reloadState = 'idle';
      }
    }

    // Walk bobbing
    if (moveSpeed > 0.02) {
      bobTime += dt * (moveSpeed * 6);
      const bob = Math.sin(bobTime) * 0.012 * moveSpeed;
      const lean = Math.cos(bobTime) * 0.006 * moveSpeed;
      vm.position.y = (ads ? adsPos.y : hipPos.y) + bob;
      vm.rotation.z = lean;
    } else {
      if (reloadState === 'idle') {
        vm.position.y = ads ? adsPos.y : hipPos.y;
        vm.rotation.z = THREE.MathUtils.lerp(vm.rotation.z, 0, dt * 4);
      }
    }
  }

  return { vm, update, kick, startReload, getAds: () => ads };
}
