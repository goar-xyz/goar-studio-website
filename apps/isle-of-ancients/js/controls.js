/**
 * Stark Knight Dual Input System
 * Flawless Desktop Keyboard/Mouse & Mobile Multi-Touch Virtual Controls
 */

class StarkControls {
  constructor(canvas) {
    this.canvas = canvas;

    // Movement Vectors
    this.moveDir = new THREE.Vector3(0, 0, 0);
    this.isSprinting = false;
    this.jumpPressed = false;
    this.attackPressed = false;
    this.rollPressed = false;
    this.interactPressed = false;

    // Camera Orbit State
    this.cameraYaw = 0;
    this.cameraPitch = 0.28;
    this.cameraDist = 7.5;
    this.minDist = 3.5;
    this.maxDist = 14.0;

    // Mouse drag state
    this.isMouseDown = false;
    this.prevMousePos = { x: 0, y: 0 };

    // Keyboard state
    this.keys = {};

    // Touch Joystick State
    this.touchJoystick = {
      active: false,
      identifier: null,
      startX: 0,
      startY: 0,
      currX: 0,
      currY: 0,
      vector: { x: 0, y: 0 }
    };

    // Touch Look / Aim State (Right side of screen)
    this.touchLook = {
      active: false,
      identifier: null,
      prevX: 0,
      prevY: 0
    };

    this.bindKeyboard();
    this.bindMouse();
    this.bindTouch();
  }

  bindKeyboard() {
    window.addEventListener("keydown", (e) => {
      // Audio unlock on first user gesture
      if (window.StarkAudio) window.StarkAudio.init();

      this.keys[e.code] = true;

      if (e.code === "Space") this.jumpPressed = true;
      if (e.code === "KeyQ" || e.code === "KeyC") this.rollPressed = true;
      if (e.code === "KeyE" || e.code === "KeyF") this.interactPressed = true;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.isSprinting = true;
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.isSprinting = false;
    });
  }

  bindMouse() {
    this.canvas.addEventListener("mousedown", (e) => {
      if (window.StarkAudio) window.StarkAudio.init();
      if (e.button === 0) {
        // Left click is attack
        this.attackPressed = true;
      }
      if (e.button === 2 || e.button === 0) {
        this.isMouseDown = true;
        this.prevMousePos = { x: e.clientX, y: e.clientY };
      }
    });

    window.addEventListener("mouseup", () => {
      this.isMouseDown = false;
    });

    window.addEventListener("mousemove", (e) => {
      if (this.isMouseDown) {
        const dx = e.clientX - this.prevMousePos.x;
        const dy = e.clientY - this.prevMousePos.y;
        this.cameraYaw -= dx * 0.0055;
        this.cameraPitch = Math.max(0.05, Math.min(1.2, this.cameraPitch + dy * 0.0055));
        this.prevMousePos = { x: e.clientX, y: e.clientY };
      }
    });

    this.canvas.addEventListener("wheel", (e) => {
      this.cameraDist = Math.max(this.minDist, Math.min(this.maxDist, this.cameraDist + e.deltaY * 0.01));
    }, { passive: true });

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  bindTouch() {
    const joyZone = document.getElementById("joystick-zone");
    const joyStick = document.getElementById("joystick-stick");

    if (joyZone) {
      joyZone.addEventListener("touchstart", (e) => {
        if (window.StarkAudio) window.StarkAudio.init();
        e.preventDefault();
        const touch = e.changedTouches[0];
        const rect = joyZone.getBoundingClientRect();
        this.touchJoystick.active = true;
        this.touchJoystick.identifier = touch.identifier;
        this.touchJoystick.startX = rect.left + rect.width / 2;
        this.touchJoystick.startY = rect.top + rect.height / 2;
        this.updateJoystick(touch.clientX, touch.clientY, joyStick);
      }, { passive: false });

      window.addEventListener("touchmove", (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const touch = e.changedTouches[i];
          if (touch.identifier === this.touchJoystick.identifier) {
            e.preventDefault();
            this.updateJoystick(touch.clientX, touch.clientY, joyStick);
          } else if (touch.identifier === this.touchLook.identifier) {
            // Camera orbit drag
            const dx = touch.clientX - this.touchLook.prevX;
            const dy = touch.clientY - this.touchLook.prevY;
            this.cameraYaw -= dx * 0.006;
            this.cameraPitch = Math.max(0.05, Math.min(1.2, this.cameraPitch + dy * 0.006));
            this.touchLook.prevX = touch.clientX;
            this.touchLook.prevY = touch.clientY;
          }
        }
      }, { passive: false });

      window.addEventListener("touchend", (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const touch = e.changedTouches[i];
          if (touch.identifier === this.touchJoystick.identifier) {
            this.touchJoystick.active = false;
            this.touchJoystick.identifier = null;
            this.touchJoystick.vector = { x: 0, y: 0 };
            if (joyStick) joyStick.style.transform = `translate(-50%, -50%)`;
          }
          if (touch.identifier === this.touchLook.identifier) {
            this.touchLook.active = false;
            this.touchLook.identifier = null;
          }
        }
      });
    }

    // Touch Look on canvas background
    this.canvas.addEventListener("touchstart", (e) => {
      if (window.StarkAudio) window.StarkAudio.init();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        // Only trigger if on right half of screen
        if (touch.clientX > window.innerWidth * 0.35 && !this.touchLook.active) {
          this.touchLook.active = true;
          this.touchLook.identifier = touch.identifier;
          this.touchLook.prevX = touch.clientX;
          this.touchLook.prevY = touch.clientY;
        }
      }
    });

    // Touch Buttons
    const btnAttack = document.getElementById("btn-attack");
    const btnJump = document.getElementById("btn-jump");
    const btnRoll = document.getElementById("btn-roll");
    const btnSprint = document.getElementById("btn-sprint");

    if (btnAttack) {
      btnAttack.addEventListener("touchstart", (e) => {
        e.preventDefault();
        this.attackPressed = true;
        btnAttack.classList.add("active");
      });
      btnAttack.addEventListener("touchend", () => btnAttack.classList.remove("active"));
    }

    if (btnJump) {
      btnJump.addEventListener("touchstart", (e) => {
        e.preventDefault();
        this.jumpPressed = true;
        btnJump.classList.add("active");
      });
      btnJump.addEventListener("touchend", () => btnJump.classList.remove("active"));
    }

    if (btnRoll) {
      btnRoll.addEventListener("touchstart", (e) => {
        e.preventDefault();
        this.rollPressed = true;
        btnRoll.classList.add("active");
      });
      btnRoll.addEventListener("touchend", () => btnRoll.classList.remove("active"));
    }

    if (btnSprint) {
      btnSprint.addEventListener("touchstart", (e) => {
        e.preventDefault();
        this.isSprinting = !this.isSprinting; // Toggle sprint on mobile
        btnSprint.classList.toggle("active", this.isSprinting);
      });
    }
  }

  updateJoystick(touchX, touchY, joyStick) {
    const maxRadius = 46;
    const dx = touchX - this.touchJoystick.startX;
    const dy = touchY - this.touchJoystick.startY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);

    const stickX = Math.cos(angle) * clampedDist;
    const stickY = Math.sin(angle) * clampedDist;

    if (joyStick) {
      joyStick.style.transform = `translate(calc(-50% + ${stickX}px), calc(-50% + ${stickY}px))`;
    }

    this.touchJoystick.vector = {
      x: stickX / maxRadius,
      y: stickY / maxRadius
    };
  }

  // Calculate world-space movement vector relative to camera yaw
  getMovementVector() {
    let forward = 0;
    let right = 0;

    // Keyboard inputs
    if (this.keys["KeyW"] || this.keys["ArrowUp"]) forward += 1;
    if (this.keys["KeyS"] || this.keys["ArrowDown"]) forward -= 1;
    if (this.keys["KeyA"] || this.keys["ArrowLeft"]) right -= 1;
    if (this.keys["KeyD"] || this.keys["ArrowRight"]) right += 1;

    // Add Virtual Joystick input
    if (this.touchJoystick.active) {
      right += this.touchJoystick.vector.x;
      forward -= this.touchJoystick.vector.y;
    }

    const inputVec = new THREE.Vector2(right, forward);
    if (inputVec.lengthSq() > 1.0) {
      inputVec.normalize();
    }

    if (inputVec.lengthSq() < 0.001) {
      return new THREE.Vector3(0, 0, 0);
    }

    // Transform into 3D world direction relative to Camera Yaw
    const sinYaw = Math.sin(this.cameraYaw);
    const cosYaw = Math.cos(this.cameraYaw);

    const worldX = inputVec.x * cosYaw + inputVec.y * sinYaw;
    const worldZ = -inputVec.x * sinYaw + inputVec.y * cosYaw;

    return new THREE.Vector3(worldX, 0, worldZ);
  }

  // Consume instantaneous trigger buttons
  consumeTriggers() {
    const jump = this.jumpPressed;
    const attack = this.attackPressed;
    const roll = this.rollPressed;
    const interact = this.interactPressed;

    this.jumpPressed = false;
    this.attackPressed = false;
    this.rollPressed = false;
    this.interactPressed = false;

    return { jump, attack, roll, interact };
  }
}

window.StarkControls = StarkControls;
