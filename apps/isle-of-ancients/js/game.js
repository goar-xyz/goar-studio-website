/**
 * Stark Knight: Isle of Ancients
 * Main Engine Game Loop & System Coordinator
 */

class StarkGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.clock = new THREE.Clock();
    this.activatedObelisksCount = 0;
    this.activePromptObelisk = null;

    // FPS calculation
    this.frameCount = 0;
    this.lastFpsUpdate = performance.now();
    this.fps = 60;

    this.initThree();
    this.initSystems();
    this.bindUI();
    this.animate();
  }

  initThree() {
    // Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.2,
      1200
    );

    // Hardware Accelerated WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Window Resize Handler
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  initSystems() {
    // 1. World & Ocean
    this.world = new window.StarkWorld(this.scene, this.renderer);

    // 2. Knight Hero Rig
    this.knight = new window.StarkKnight(this.scene, this.world);

    // 3. Particle VFX
    this.vfx = new window.StarkVFX(this.scene);

    // 4. Controls
    this.controls = new window.StarkControls(this.canvas);
  }

  bindUI() {
    // Time of Day Button
    const btnTod = document.getElementById("btn-tod");
    const tods = ["golden", "sunset", "night", "noon"];
    let todIdx = 0;
    if (btnTod) {
      btnTod.addEventListener("click", () => {
        todIdx = (todIdx + 1) % tods.length;
        const newTod = tods[todIdx];
        this.world.setTimeOfDay(newTod);
        btnTod.innerHTML = newTod === "golden" ? "☀️" : newTod === "sunset" ? "🌅" : newTod === "night" ? "🌙" : "🔆";
      });
    }

    // Audio Mute Button
    const btnAudio = document.getElementById("btn-audio");
    if (btnAudio) {
      btnAudio.addEventListener("click", () => {
        if (window.StarkAudio) {
          window.StarkAudio.init();
          const muted = window.StarkAudio.toggleMute();
          btnAudio.innerHTML = muted ? "🔇" : "🔊";
        }
      });
    }

    // Settings Modal
    const btnSettings = document.getElementById("btn-settings");
    const modalSettings = document.getElementById("modal-settings");
    const btnCloseSettings = document.getElementById("btn-close-settings");

    if (btnSettings && modalSettings) {
      btnSettings.addEventListener("click", () => modalSettings.classList.add("open"));
    }
    if (btnCloseSettings && modalSettings) {
      btnCloseSettings.addEventListener("click", () => modalSettings.classList.remove("open"));
    }

    // Tap on interact prompt
    const promptEl = document.getElementById("interact-prompt");
    if (promptEl) {
      promptEl.addEventListener("click", () => {
        if (this.activePromptObelisk !== null) {
          this.triggerObeliskAwaken(this.activePromptObelisk);
        }
      });
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const delta = Math.min(this.clock.getDelta(), 0.08); // Cap delta to avoid physics explosion
    const time = this.clock.getElapsedTime();

    // 1. Process Input & Triggers
    const moveDir = this.controls.getMovementVector();
    const { jump, attack, roll, interact } = this.controls.consumeTriggers();

    // 2. Update Knight Character
    this.knight.update(delta, moveDir, this.controls.isSprinting, jump, attack, roll);

    // 3. Emit Slash VFX during attacks
    if (attack && this.knight.comboIndex) {
      const swordPos = this.knight.swordGroup.getWorldPosition(new THREE.Vector3());
      const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.knight.rotationY);
      this.vfx.emitSwordSlash(swordPos, fwd, this.knight.comboIndex);
    }

    // 4. Update World Shaders & Obelisks
    this.world.update(delta);

    // 5. Update Particle Systems
    this.vfx.update(delta, time);

    // 6. Check Obelisk Proximity & Interaction
    this.checkObeliskProximity(interact);

    // 7. Update Third-Person Chase Camera
    this.updateCamera(delta);

    // 8. Update HUD Elements
    this.updateHUD();

    // 9. Render Scene
    this.renderer.render(this.scene, this.camera);
  }

  // Camera Third-Person Orbit Controller
  updateCamera(delta) {
    const targetPos = this.knight.position.clone().add(new THREE.Vector3(0, 1.8, 0));

    const yaw = this.controls.cameraYaw;
    const pitch = this.controls.cameraPitch;
    const dist = this.controls.cameraDist;

    const camX = targetPos.x - Math.sin(yaw) * Math.cos(pitch) * dist;
    const camZ = targetPos.z - Math.cos(yaw) * Math.cos(pitch) * dist;
    let camY = targetPos.y + Math.sin(pitch) * dist;

    // Ground collision clamp for camera
    const terrainHeightAtCam = this.world.getTerrainHeight(camX, camZ);
    const minCamY = Math.max(terrainHeightAtCam + 0.8, 0.6);
    if (camY < minCamY) {
      camY = minCamY;
    }

    const desiredCamPos = new THREE.Vector3(camX, camY, camZ);
    this.camera.position.lerp(desiredCamPos, 0.18);
    this.camera.lookAt(targetPos);
  }

  // Obelisk Proximity Detection
  checkObeliskProximity(interactPressed) {
    const promptEl = document.getElementById("interact-prompt");
    let foundNear = null;

    for (let i = 0; i < this.world.obelisks.length; i++) {
      const o = this.world.obelisks[i];
      const dx = this.knight.position.x - o.x;
      const dz = this.knight.position.z - o.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < 6.8 && !o.isActivated) {
        foundNear = i;
        break;
      }
    }

    if (foundNear !== null) {
      this.activePromptObelisk = foundNear;
      if (promptEl) {
        promptEl.style.display = "block";
        promptEl.innerText = `[E] / TAP TO AWAKEN ${this.world.obelisks[foundNear].name.toUpperCase()}`;
      }

      if (interactPressed) {
        this.triggerObeliskAwaken(foundNear);
      }
    } else {
      this.activePromptObelisk = null;
      if (promptEl) promptEl.style.display = "none";
    }
  }

  // Awaken an Obelisk
  triggerObeliskAwaken(id) {
    const activated = this.world.activateObelisk(id);
    if (activated) {
      this.activatedObelisksCount++;
      const obelisk = this.world.obelisks[id];

      // Audio & Particle FX
      if (window.StarkAudio) window.StarkAudio.playObeliskActivated();
      this.vfx.emitObeliskAwakening(new THREE.Vector3(obelisk.x, obelisk.y + 5.5, obelisk.z));

      // Show Banner
      this.showBanner("ANCIENT RUNE AWAKENED", obelisk.name);

      // Update Runes count
      const runesCountEl = document.getElementById("runes-val");
      if (runesCountEl) runesCountEl.innerText = `${this.activatedObelisksCount} / 4`;

      // Check Victory Condition
      if (this.activatedObelisksCount === 4) {
        setTimeout(() => {
          this.world.setTimeOfDay("golden");
          this.showBanner("CELESTIAL HARMONY RESTORED", "All four ancient pillars have awakened the island!");
        }, 1200);
      }
    }
  }

  showBanner(title, sub) {
    const banner = document.getElementById("discovery-banner");
    const bannerTitle = document.getElementById("banner-title");
    const bannerSub = document.getElementById("banner-sub");

    if (banner && bannerTitle && bannerSub) {
      bannerTitle.innerText = title;
      bannerSub.innerText = sub;
      banner.classList.add("show");
      setTimeout(() => {
        banner.classList.remove("show");
      }, 4200);
    }
  }

  // Telemetry HUD Update
  updateHUD() {
    // Vitals
    const hpFill = document.getElementById("health-fill");
    if (hpFill) hpFill.style.width = `${(this.knight.hp / this.knight.maxHp) * 100}%`;

    const stamFill = document.getElementById("stamina-fill");
    if (stamFill) stamFill.style.width = `${(this.knight.stamina / this.knight.maxStamina) * 100}%`;

    // Compass
    const compassEl = document.getElementById("compass-val");
    if (compassEl) {
      const deg = ((-this.knight.rotationY * 180 / Math.PI) % 360 + 360) % 360;
      const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
      const dirIdx = Math.round(deg / 45) % 8;
      compassEl.innerText = `${dirs[dirIdx]} ${Math.round(deg)}°`;
    }

    // FPS
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsUpdate >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsUpdate = now;
      const fpsEl = document.getElementById("fps-val");
      if (fpsEl) fpsEl.innerText = `${this.fps} FPS`;
    }
  }
}

// Start Game on Window Load
window.addEventListener("DOMContentLoaded", () => {
  window.game = new StarkGame();
});
