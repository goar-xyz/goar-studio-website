/**
 * Stark Knight Character Controller & Rig
 * Articulated 3D Mesh, Cloth Cape Physics, and Fluid Animation State Machine
 */

class StarkKnight {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;

    // State Variables
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.rotationY = 0;
    this.state = "IDLE";
    this.stateTimer = 0;
    this.comboIndex = 0;
    this.comboWindow = 0;

    // Vitals
    this.hp = 100;
    this.maxHp = 100;
    this.stamina = 100;
    this.maxStamina = 100;

    // Movement Parameters
    this.walkSpeed = 7.5;
    this.sprintSpeed = 14.5;
    this.rollSpeed = 18.0;
    this.jumpForce = 13.5;
    this.gravity = 32.0;
    this.isGrounded = true;
    this.footstepTimer = 0;

    // Build the 3D Knight Rig
    this.buildRig();

    // Spawn on terrain
    this.position.set(0, this.world.getTerrainHeight(0, 0) + 0.1, 10);
    this.mesh.position.copy(this.position);
  }

  buildRig() {
    this.mesh = new THREE.Group();

    // Materials
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x22272e,
      roughness: 0.35,
      metalness: 0.85
    });

    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.3,
      metalness: 0.95
    });

    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 2.2
    });

    const capeMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b, // Crimson velvet
      roughness: 0.8,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.15,
      metalness: 0.95
    });

    // Root Group
    this.bodyGroup = new THREE.Group();
    this.mesh.add(this.bodyGroup);

    // Pelvis / Hips
    const hipsGeo = new THREE.CylinderGeometry(0.5, 0.45, 0.5, 8);
    this.hips = new THREE.Mesh(hipsGeo, armorMat);
    this.hips.position.y = 1.35;
    this.hips.castShadow = true;
    this.bodyGroup.add(this.hips);

    // Torso / Breastplate
    const torsoGeo = new THREE.BoxGeometry(0.9, 0.85, 0.6);
    this.torso = new THREE.Mesh(torsoGeo, armorMat);
    this.torso.position.y = 0.65;
    this.torso.castShadow = true;
    this.hips.add(this.torso);

    // Golden Chest Crest
    const crestGeo = new THREE.OctahedronGeometry(0.18, 0);
    const crest = new THREE.Mesh(crestGeo, goldTrimMat);
    crest.position.set(0, 0.1, 0.32);
    this.torso.add(crest);

    // Helmet & Visor
    const helmGeo = new THREE.BoxGeometry(0.55, 0.6, 0.55);
    this.head = new THREE.Mesh(helmGeo, armorMat);
    this.head.position.y = 0.75;
    this.head.castShadow = true;
    this.torso.add(this.head);

    const visorGeo = new THREE.BoxGeometry(0.42, 0.08, 0.15);
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 0.04, 0.25);
    this.head.add(visor);

    // Helmet Plume / Crest
    const plumeGeo = new THREE.BoxGeometry(0.1, 0.22, 0.5);
    const plume = new THREE.Mesh(plumeGeo, goldTrimMat);
    plume.position.set(0, 0.36, -0.05);
    this.head.add(plume);

    // Pauldrons (Shoulders)
    const pauldronGeo = new THREE.SphereGeometry(0.32, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    this.leftShoulder = new THREE.Mesh(pauldronGeo, goldTrimMat);
    this.leftShoulder.position.set(-0.62, 0.35, 0);
    this.leftShoulder.rotation.z = 0.4;
    this.leftShoulder.castShadow = true;
    this.torso.add(this.leftShoulder);

    this.rightShoulder = new THREE.Mesh(pauldronGeo, goldTrimMat);
    this.rightShoulder.position.set(0.62, 0.35, 0);
    this.rightShoulder.rotation.z = -0.4;
    this.rightShoulder.castShadow = true;
    this.torso.add(this.rightShoulder);

    // Arms
    const armGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.6, 6);
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.55, 0.25, 0);
    const leftArmMesh = new THREE.Mesh(armGeo, armorMat);
    leftArmMesh.position.y = -0.3;
    leftArmMesh.castShadow = true;
    this.leftArm.add(leftArmMesh);
    this.torso.add(this.leftArm);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.55, 0.25, 0);
    const rightArmMesh = new THREE.Mesh(armGeo, armorMat);
    rightArmMesh.position.y = -0.3;
    rightArmMesh.castShadow = true;
    this.rightArm.add(rightArmMesh);
    this.torso.add(this.rightArm);

    // Broadsword (in Right Arm)
    this.swordGroup = new THREE.Group();
    this.swordGroup.position.set(0, -0.55, 0.1);
    this.rightArm.add(this.swordGroup);

    const bladeGeo = new THREE.BoxGeometry(0.12, 1.45, 0.04);
    bladeGeo.translate(0, 0.72, 0);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = true;
    this.swordGroup.add(blade);

    const guardGeo = new THREE.BoxGeometry(0.48, 0.08, 0.12);
    const guard = new THREE.Mesh(guardGeo, goldTrimMat);
    this.swordGroup.add(guard);

    const hiltGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.32, 6);
    hiltGeo.translate(0, -0.16, 0);
    const hilt = new THREE.Mesh(hiltGeo, armorMat);
    this.swordGroup.add(hilt);

    // Glowing Runic Blade Core
    const bladeRuneGeo = new THREE.BoxGeometry(0.04, 1.1, 0.05);
    bladeRuneGeo.translate(0, 0.6, 0);
    const bladeRune = new THREE.Mesh(bladeRuneGeo, visorMat);
    this.swordGroup.add(bladeRune);

    // Kite Shield (on Left Arm)
    const shieldGeo = new THREE.BoxGeometry(0.7, 1.1, 0.1);
    const shield = new THREE.Mesh(shieldGeo, goldTrimMat);
    shield.position.set(0, -0.35, 0.25);
    shield.rotation.y = -0.4;
    shield.castShadow = true;
    this.leftArm.add(shield);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.2, 0.16, 0.7, 6);
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.26, -0.25, 0);
    const leftLegMesh = new THREE.Mesh(legGeo, armorMat);
    leftLegMesh.position.y = -0.35;
    leftLegMesh.castShadow = true;
    this.leftLeg.add(leftLegMesh);
    this.hips.add(this.leftLeg);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.26, -0.25, 0);
    const rightLegMesh = new THREE.Mesh(legGeo, armorMat);
    rightLegMesh.position.y = -0.35;
    rightLegMesh.castShadow = true;
    this.rightLeg.add(rightLegMesh);
    this.hips.add(this.rightLeg);

    // Segmented Flowing Cape (Cloth Wave Simulation)
    this.capeSegments = [];
    const capeSegWidth = 0.85;
    const capeSegHeight = 0.28;
    const segCount = 6;
    let prevSeg = this.torso;

    for (let i = 0; i < segCount; i++) {
      const segGeo = new THREE.PlaneGeometry(capeSegWidth * (1 + i * 0.08), capeSegHeight);
      segGeo.translate(0, -capeSegHeight / 2, 0);
      const segMesh = new THREE.Mesh(segGeo, capeMat);
      segMesh.castShadow = true;

      if (i === 0) {
        segMesh.position.set(0, 0.45, -0.32);
        this.torso.add(segMesh);
      } else {
        segMesh.position.set(0, -capeSegHeight, 0);
        prevSeg.add(segMesh);
      }
      this.capeSegments.push(segMesh);
      prevSeg = segMesh;
    }

    this.scene.add(this.mesh);
  }

  // Animation Update Loop
  update(delta, inputDir, isSprinting, jumpPressed, attackPressed, rollPressed) {
    this.stateTimer += delta;
    if (this.comboWindow > 0) this.comboWindow -= delta;

    // Terrain Elevation Check
    const terrainY = this.world.getTerrainHeight(this.position.x, this.position.z);
    const isWater = terrainY < 0.2;

    // Movement Speed calculation
    let currentSpeed = isSprinting && this.stamina > 5 ? this.sprintSpeed : this.walkSpeed;
    if (isWater) currentSpeed *= 0.72; // Water drag

    // Handle Attack Inputs
    if (attackPressed && this.state !== "ROLL" && this.stamina >= 10) {
      if (this.comboWindow > 0 && this.comboIndex < 3) {
        this.comboIndex++;
      } else {
        this.comboIndex = 1;
      }
      this.state = `ATTACK_${this.comboIndex}`;
      this.stateTimer = 0;
      this.comboWindow = 0.85;
      this.stamina = Math.max(0, this.stamina - 12);
      window.StarkAudio.playSwordSlash(this.comboIndex);
    }

    // Handle Dodge Roll
    if (rollPressed && this.state !== "ROLL" && this.stamina >= 20) {
      this.state = "ROLL";
      this.stateTimer = 0;
      this.stamina = Math.max(0, this.stamina - 22);
      window.StarkAudio.playDodgeRoll();
    }

    // State Transitions
    if (this.state.startsWith("ATTACK")) {
      const attackDuration = 0.38;
      if (this.stateTimer >= attackDuration) {
        this.state = "IDLE";
      }
    } else if (this.state === "ROLL") {
      const rollDuration = 0.48;
      if (this.stateTimer >= rollDuration) {
        this.state = "IDLE";
      }
    }

    // Physics Movement Vector
    if (this.state === "ROLL") {
      const moveVec = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotationY);
      this.velocity.x = moveVec.x * this.rollSpeed;
      this.velocity.z = moveVec.z * this.rollSpeed;
    } else if (this.state.startsWith("ATTACK")) {
      // Small forward step during attacks
      const moveVec = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotationY);
      this.velocity.x = moveVec.x * 2.5;
      this.velocity.z = moveVec.z * 2.5;
    } else {
      if (inputDir.lengthSq() > 0.01) {
        const moveAngle = Math.atan2(inputDir.x, inputDir.z);
        this.rotationY = moveAngle;

        this.velocity.x = inputDir.x * currentSpeed;
        this.velocity.z = inputDir.z * currentSpeed;

        if (this.isGrounded) {
          this.state = isSprinting ? "SPRINT" : "WALK";
          if (isSprinting) {
            this.stamina = Math.max(0, this.stamina - delta * 18);
          } else {
            this.stamina = Math.min(this.maxStamina, this.stamina + delta * 12);
          }
        }
      } else {
        this.velocity.x = 0;
        this.velocity.z = 0;
        if (this.isGrounded) {
          this.state = "IDLE";
          this.stamina = Math.min(this.maxStamina, this.stamina + delta * 24);
        }
      }

      // Jump
      if (jumpPressed && this.isGrounded && this.stamina >= 10) {
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
        this.state = "JUMP";
        this.stamina = Math.max(0, this.stamina - 10);
        window.StarkAudio.playJump();
      }
    }

    // Apply Gravity
    this.velocity.y -= this.gravity * delta;

    // Apply Velocity to Position
    this.position.x += this.velocity.x * delta;
    this.position.z += this.velocity.z * delta;
    this.position.y += this.velocity.y * delta;

    // Ground Collision Check
    const minGroundY = Math.max(terrainY, -0.4); // Can walk into shallow surf
    if (this.position.y <= minGroundY) {
      this.position.y = minGroundY;
      this.velocity.y = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    // Update Mesh Transform
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotationY;

    // Footsteps
    if (this.isGrounded && (this.state === "WALK" || this.state === "SPRINT")) {
      this.footstepTimer += delta * (this.state === "SPRINT" ? 1.6 : 1.0);
      if (this.footstepTimer > 0.38) {
        this.footstepTimer = 0;
        const surface = isWater ? "water" : terrainY < 2.0 ? "sand" : "grass";
        window.StarkAudio.playFootstep(surface);
      }
    }

    // Procedural Joint Animations
    this.animateSkeletalRig(delta);
  }

  // Skeletal procedural animation & Cape wave simulation
  animateSkeletalRig(delta) {
    const time = this.stateTimer * (this.state === "SPRINT" ? 14 : 9);

    if (this.state === "IDLE") {
      // Gentle breathing idle
      this.torso.position.y = 0.65 + Math.sin(this.stateTimer * 2.2) * 0.02;
      this.leftArm.rotation.x = 0.1;
      this.rightArm.rotation.x = -0.15;
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      this.swordGroup.rotation.x = 0;
      this.bodyGroup.rotation.x = 0;
    } else if (this.state === "WALK" || this.state === "SPRINT") {
      // Natural walking / running limb swing
      const swing = Math.sin(time) * (this.state === "SPRINT" ? 0.75 : 0.45);
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.65;
      this.rightArm.rotation.x = swing * 0.65;

      // Sprint forward lean
      this.bodyGroup.rotation.x = this.state === "SPRINT" ? 0.22 : 0.08;
      this.hips.position.y = 1.35 + Math.abs(Math.sin(time)) * 0.08;
    } else if (this.state === "JUMP") {
      // Jump pose
      this.leftLeg.rotation.x = 0.5;
      this.rightLeg.rotation.x = -0.3;
      this.leftArm.rotation.x = -0.8;
      this.rightArm.rotation.x = -0.8;
      this.bodyGroup.rotation.x = -0.15;
    } else if (this.state === "ROLL") {
      // 360 degree forward tumble
      const rollProgress = this.stateTimer / 0.48;
      this.bodyGroup.rotation.x = rollProgress * Math.PI * 2;
      this.hips.position.y = 0.8 + Math.sin(rollProgress * Math.PI) * 0.6;
    } else if (this.state.startsWith("ATTACK")) {
      const progress = this.stateTimer / 0.38;
      if (this.comboIndex === 1) {
        // Horizontal Slash
        this.rightArm.rotation.x = -1.2 + Math.sin(progress * Math.PI) * 2.2;
        this.rightArm.rotation.y = -Math.sin(progress * Math.PI) * 1.4;
        this.swordGroup.rotation.z = Math.sin(progress * Math.PI) * 1.2;
      } else if (this.comboIndex === 2) {
        // Diagonal Backhand
        this.rightArm.rotation.x = 0.8 - Math.sin(progress * Math.PI) * 2.4;
        this.rightArm.rotation.y = Math.sin(progress * Math.PI) * 1.5;
      } else {
        // Heavy Overhead Smash
        this.rightArm.rotation.x = -2.2 + Math.sin(progress * Math.PI) * 3.0;
        this.bodyGroup.rotation.x = Math.sin(progress * Math.PI) * 0.4;
      }
    }

    // Dynamic Cape Cloth Physics (Wind + Movement wave)
    const speed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    const windWave = Math.sin(this.stateTimer * 8.0) * 0.15;
    const velocityBlowback = Math.min(1.2, speed * 0.075);

    this.capeSegments.forEach((seg, idx) => {
      const waveOffset = Math.sin(this.stateTimer * 7.0 - idx * 0.6) * (0.12 + idx * 0.05);
      seg.rotation.x = velocityBlowback + windWave + waveOffset;
    });
  }
}

window.StarkKnight = StarkKnight;
