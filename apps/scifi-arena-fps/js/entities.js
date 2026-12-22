// Entities: rifle viewmodel + 7-part articulated bots
window.Entities = (() => {
  let scene, camera, tex;

  // ---------- Rifle Viewmodel ----------
  const Viewmodel = (() => {
    let group, receiver, handguard, barrel, holoSight, holoDot, magazine, muzzleFlash, muzzleLight;
    let bobTime = 0;
    let recoil = 0;
    let reloadTilt = 0;
    let ads = false;

    function init(sceneRef, cameraRef, textures) {
      scene = sceneRef;
      camera = cameraRef;
      tex = textures;

      group = new THREE.Group();
      // Viewmodel is a child of camera so it moves with the view
      camera.add(group);
      group.position.set(0.35, -0.25, -0.6);
      group.rotation.set(0.1, 0.1, 0);

      const metalMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.28 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.24, metalness: 0.28 });
      const accentMat = new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x004444, emissiveIntensity: 1, roughness: 0.2, metalness: 0.3 });

      // Receiver
      receiver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.5), metalMat);
      receiver.position.set(0, 0.02, -0.1);
      receiver.castShadow = true;
      group.add(receiver);

      // Handguard
      handguard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.42), darkMat);
      handguard.position.set(0, -0.01, -0.32);
      handguard.castShadow = true;
      group.add(handguard);

      // Barrel
      barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 12), metalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0, -0.52);
      barrel.castShadow = true;
      group.add(barrel);

      // Holo-sight
      holoSight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.09), accentMat);
      holoSight.position.set(0, 0.095, -0.18);
      group.add(holoSight);

      // Holo dot (glowing)
      holoDot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: 0x00ffff }));
      holoDot.position.set(0, 0.125, -0.23);
      group.add(holoDot);

      // Magazine
      magazine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.09), darkMat);
      magazine.position.set(0, -0.14, 0.05);
      magazine.castShadow = true;
      group.add(magazine);

      // Muzzle flash (emissive mesh, starts hidden)
      muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffff00 }));
      muzzleFlash.position.set(0, 0, -0.68);
      muzzleFlash.visible = false;
      group.add(muzzleFlash);

      // Muzzle light — exactly ONE non-shadow PointLight for muzzle flash
      muzzleLight = new THREE.PointLight(0xffff00, 2, 6);
      muzzleLight.position.set(0, 0, -0.68);
      muzzleLight.visible = false;
      group.add(muzzleLight);
    }

    function update(dt, firing, reloading, adsNow) {
      ads = adsNow;

      // Walk bob
      bobTime += dt * 8;
      const bob = Math.sin(bobTime) * 0.015;
      group.position.y = -0.25 + bob;
      group.position.x = 0.35 + Math.cos(bobTime * 1.3) * 0.01;

      // Recoil kick
      if (recoil > 0) {
        recoil = Math.max(0, recoil - dt * 10);
        group.position.z = -0.6 - recoil * 0.15;
        group.rotation.x = 0.1 + recoil * 0.4;
      } else {
        group.position.z = -0.6;
        group.rotation.x = 0.1;
      }

      // Reload tilt
      if (reloading) {
        reloadTilt = Math.min(1, reloadTilt + dt * 3);
      } else {
        reloadTilt = Math.max(0, reloadTilt - dt * 3);
      }
      group.rotation.z = reloadTilt * 0.6;

      // ADS: move gun closer to center
      const targetX = ads ? 0.05 : 0.35;
      group.position.x += (targetX - group.position.x) * dt * 6;
      const targetZ = ads ? -0.45 : -0.6;
      group.position.z += (targetZ - group.position.z) * dt * 6;
    }

    function fire() {
      recoil = 1.0;
      muzzleFlash.visible = true;
      muzzleLight.visible = true;
      setTimeout(() => {
        muzzleFlash.visible = false;
        muzzleLight.visible = false;
      }, 60);
    }

    function getGroup() { return group; }
    return { init, update, fire, getGroup };
  })();

  // ---------- 7-Part Articulated Bot ----------
  const Bot = (() => {
    function create(sceneRef, textures, spawnPos) {
      scene = sceneRef;
      tex = textures;

      const grp = new THREE.Group();
      grp.position.copy(spawnPos);

      const armorMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.24, metalness: 0.28 });
      const visorMat = new THREE.MeshStandardMaterial({ map: tex.visor, emissive: 0x00ffff, emissiveIntensity: 1.5 });
      const limbMat = new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.5, metalness: 0.4 });

      // 1. Torso
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.5), armorMat);
      torso.position.y = 1.3;
      torso.castShadow = true;
      torso.receiveShadow = true;
      grp.add(torso);

      // 2. Head
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), armorMat);
      head.position.y = 2.1;
      head.castShadow = true;
      grp.add(head);

      // 3. Helmet visor (glowing)
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.02), visorMat);
      visor.position.set(0, 2.1, 0.26);
      grp.add(visor);

      // 4. Left arm
      const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 0.25), limbMat);
      lArm.position.set(-0.65, 1.3, 0);
      lArm.castShadow = true;
      grp.add(lArm);

      // 5. Right arm (holds rifle)
      const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 0.25), limbMat);
      rArm.position.set(0.65, 1.3, 0);
      rArm.castShadow = true;
      grp.add(rArm);

      // 6. Left leg
      const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 0.3), limbMat);
      lLeg.position.set(-0.3, 0.45, 0);
      lLeg.castShadow = true;
      grp.add(lLeg);

      // 7. Right leg
      const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 0.3), limbMat);
      rLeg.position.set(0.3, 0.45, 0);
      rLeg.castShadow = true;
      grp.add(rLeg);

      // Bot rifle
      const botRifle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.28 }));
      botRifle.position.set(0.9, 1.35, 0);
      botRifle.rotation.z = Math.PI / 6;
      grp.add(botRifle);

      // Floating HP bar
      const hpBarBack = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.02), new THREE.MeshBasicMaterial({ color: 0x330000 }));
      hpBarBack.position.set(0, 2.6, 0.6);
      const hpBarFill = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.02), new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
      hpBarFill.position.set(0, 2.6, 0.61);
      const hpGrp = new THREE.Group();
      hpGrp.add(hpBarBack); hpGrp.add(hpBarFill);
      grp.add(hpGrp);

      const bot = {
        mesh: grp,
        torso, head, visor, lArm, rArm, lLeg, rLeg, botRifle,
        hpBarBack, hpBarFill, hpGrp,
        hp: 100, maxHp: 100, active: true,
        state: 'patrol', // patrol | strafe | fire | die
        patrolT: 0,
        fireCooldown: 0,
        hitFlash: 0,
        speed: 2.5 + Math.random() * 1.5,
        dir: new THREE.Vector3((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2).normalize()
      };

      scene.add(grp);
      return bot;
    }

    function update(bot, dt, playerPos) {
      if (!bot.active) return;

      // Hit flash decay
      if (bot.hitFlash > 0) {
        bot.hitFlash = Math.max(0, bot.hitFlash - dt * 5);
        bot.torso.material.emissive.setHex(0x440000 * bot.hitFlash);
        bot.torso.material.emissiveIntensity = bot.hitFlash;
      } else {
        bot.torso.material.emissive.setHex(0x000000);
      }

      // HP bar follows bot and faces camera
      bot.hpGrp.position.set(0, 2.7, 0.6);
      bot.hpGrp.lookAt(camera ? camera.position : new THREE.Vector3(0, 0, 0));
      bot.hpGrp.rotation.x = 0;
      bot.hpGrp.rotation.z = 0;
      const hpPct = Math.max(0, bot.hp / bot.maxHp);
      bot.hpBarFill.scale.x = hpPct;
      bot.hpBarFill.position.x = -0.5 * (1 - hpPct);
      bot.hpBarFill.material.color.setHex(hpPct > 0.5 ? 0x00ff00 : hpPct > 0.25 ? 0xffff00 : 0xff0000);

      // Simple AI: patrol -> strafe -> fire
      const dist = bot.mesh.position.distanceTo(playerPos);
      bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);

      if (dist < 12 && bot.fireCooldown <= 0) {
        bot.state = 'fire';
        bot.fireCooldown = 1.5;
      } else if (dist < 20) {
        bot.state = 'strafe';
      } else {
        bot.state = 'patrol';
      }

      // Movement
      const move = new THREE.Vector3();
      if (bot.state === 'patrol') {
        bot.patrolT += dt * 0.5;
        bot.dir.x = Math.sin(bot.patrolT) * 0.7;
        bot.dir.z = Math.cos(bot.patrolT) * 0.7;
        bot.dir.normalize();
        move.copy(bot.dir).multiplyScalar(bot.speed * dt * 0.6);
      } else if (bot.state === 'strafe') {
        const away = new THREE.Vector3().subVectors(bot.mesh.position, playerPos).normalize();
        move.copy(away).multiplyScalar(bot.speed * dt * 0.8);
      }

      bot.mesh.position.add(move);

      // Leg animation
      const walk = Math.sin(Date.now() * 0.01) * 0.15;
      bot.lLeg.rotation.x = walk;
      bot.rLeg.rotation.x = -walk;
      bot.lArm.rotation.x = -walk * 0.5;
      bot.rArm.rotation.x = walk * 0.5;

      // Head tracks player
      const targetHead = new THREE.Vector3().subVectors(playerPos, bot.head.position).normalize();
      bot.head.lookAt(playerPos);
    }

    function takeDamage(bot, amount) {
      bot.hp -= amount;
      bot.hitFlash = 1.0;
      if (bot.hp <= 0) {
        bot.active = false;
        bot.mesh.visible = false;
        AudioSys.play('death');
        return true;
      }
      AudioSys.play('hit');
      return false;
    }

    return { create, update, takeDamage };
  })();

  return { Viewmodel, Bot };
})();