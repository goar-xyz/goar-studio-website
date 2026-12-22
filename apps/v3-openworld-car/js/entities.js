// Car entity with sprung-chassis drift physics, and AI traffic cars.
const Car = (function () {
  const wheelRadius = 0.55;
  const restLen = 1.0;
  const springK = 22;
  const rideHeight = 1.05;

  function Car(color) {
    this.group = new THREE.Group();
    this.mesh = this.group;

    // Chassis
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.1, 4.4),
      new THREE.MeshStandardMaterial({ color: color || 0xdc2626, roughness: 0.35, metalness: 0.25 })
    );
    chassis.position.y = 0.55;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.group.add(chassis);
    this.chassis = chassis;

    // Roof / cabin
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.9, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6, metalness: 0.1 })
    );
    cabin.position.set(0, 1.35, 0);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    chassis.add(cabin);

    // Wheels
    this.wheels = [];
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9, metalness: 0.2 });
    const positions = [
      { x: -1.25, z: 1.6 }, { x: 1.25, z: 1.6 },
      { x: -1.25, z: -1.6 }, { x: 1.25, z: -1.6 }
    ];
    positions.forEach(p => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.7, 16), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(p.x, 0.55, p.z);
      w.castShadow = true;
      w.receiveShadow = true;
      chassis.add(w);
      this.wheels.push({ mesh: w, localX: p.x, localZ: p.z, compression: 0 });
    });

    // Physics state
    this.position = new THREE.Vector3(0, 1.5, 0);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.speed = 0; // m/s forward
    this.steer = 0;
    this.throttle = 0;
    this.brake = 0;
    this.handbrake = false;
    this.drifting = false;
    this.wheelAngle = 0;
  }

  Car.prototype.update = function (dt, input, groundHeight) {
    const s = input.steer || 0;
    const th = input.throttle || 0;
    const br = input.brake || 0;
    const hb = !!input.handbrake;

    // Forward direction
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);

    // Speed
    this.speed = this.velocity.dot(forward);

    // Engine / brake force along forward
    const maxForce = 260;
    const brakeForce = 420;
    const accel = th * maxForce - br * brakeForce;
    // reverse allowed at low speed
    if (this.speed < -8 && th > 0) {
      // engine braking when reversing into throttle
    }
    this.velocity.addScaledVector(forward, accel * dt);

    // Drag and rolling resistance
    this.velocity.addScaledVector(this.velocity, -0.55 * dt);
    this.velocity.addScaledVector(forward, -0.12 * this.speed * dt);

    // Steering -> yaw rate
    const steerSpeed = 2.6;
    const speedFactor = Math.min(1.2, 0.4 + Math.abs(this.speed) / 70);
    this.yaw += s * steerSpeed * speedFactor * dt;

    // Drift / handbrake: reduce lateral grip, add yaw
    const slipping = Math.abs(s) > 0.35 && Math.abs(this.speed) > 22;
    this.drifting = hb || slipping;

    // Decompose velocity
    const lat = this.velocity.clone().subScaledVector(forward, this.speed);
    const lateralGrip = this.drifting ? 0.88 : 0.972;
    lat.multiplyScalar(Math.pow(lateralGrip, dt * 60));
    this.velocity.copy(forward).multiplyScalar(this.speed).add(lat);

    // Handbrake extra yaw rotation toward slide
    if (hb && Math.abs(this.speed) > 10) {
      this.yaw += s * 1.6 * dt * (Math.abs(this.speed) / 60);
    }

    // Integrate position
    this.position.addScaledVector(this.velocity, dt);

    // Suspension: sample ground at 4 wheel contact patches
    const cos = Math.cos(this.yaw);
    const sin = Math.sin(this.yaw);
    const comps = [];
    let avgGround = 0;
    let leftSum = 0, rightSum = 0, frontSum = 0, rearSum = 0;
    this.wheels.forEach(w => {
      // world wheel xz offset
      const wx = this.position.x + (w.localX * cos - w.localZ * sin);
      const wz = this.position.z + (w.localX * sin + w.localZ * cos);
      const groundY = groundHeight(wx, wz);
      const wheelY = this.position.y + 0.55; // chassis bottom approx
      const suspLen = wheelY - groundY;
      const comp = Math.max(0, Math.min(1, (restLen - suspLen) / restLen));
      w.compression = comp;
      comps.push(comp);
      avgGround += groundY;
      if (w.localX < 0) leftSum += comp; else rightSum += comp;
      if (w.localZ > 0) frontSum += comp; else rearSum += comp;
    });
    avgGround /= 4;

    // Body height target
    const targetY = avgGround + rideHeight;
    this.position.y += (targetY - this.position.y) * Math.min(1, 12 * dt);

    // Roll / pitch from compression differences
    const roll = (leftSum - rightSum) * 0.5;
    const pitch = (frontSum - rearSum) * 0.4;
    this.chassis.rotation.x = pitch;
    this.chassis.rotation.z = roll;

    // Wheel spin
    this.wheelAngle += (this.speed / wheelRadius) * dt;
    this.wheels.forEach(w => {
      w.mesh.rotation.x = this.wheelAngle;
      w.mesh.position.y = 0.55 - w.compression * 0.45; // suspension compression visual
    });

    // Update group transform
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
    this.group.position.y = this.position.y;

    // Audio feedback (km/h)
    const kmh = Math.abs(this.speed) * 3.6;
    AudioSys.setEngine(kmh, this.drifting);
    const slip = this.drifting ? lat.length() * 0.6 : 0;
    AudioSys.setScreech(slip);
  };

  return Car;
})();

// Simple AI traffic following the highway spline.
const TrafficCar = (function () {
  function TrafficCar(color, path, startIndex, dir) {
    this.mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.0, 4.1),
      new THREE.MeshStandardMaterial({ color: color || 0x3b82f6, roughness: 0.4, metalness: 0.3 })
    );
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.path = path;
    this.index = startIndex || 0;
    this.dir = dir || 1; // 1 forward, -1 backward
    this.speed = 14 + Math.random() * 6; // m/s
    this.offset = (Math.random() - 0.5) * 2.2; // lateral lane offset
    this.position = new THREE.Vector3();
    this.yaw = 0;
    this.placeAt(this.index);
  }

  TrafficCar.prototype.placeAt = function (idx) {
    const p = this.path[Math.floor(idx) % this.path.length];
    this.position.set(p.x, 0.6, p.z);
    this.yaw = Math.atan2(p.tx, p.tz);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
  };

  TrafficCar.prototype.update = function (dt) {
    const path = this.path;
    const n = path.length;
    // advance along path by arc-length approx
    const step = (this.speed * dt) / 22; // path index units per second approx
    this.index = (this.index + this.dir * step + n) % n;
    const p0 = path[Math.floor(this.index) % n];
    const p1 = path[Math.floor(this.index + 1) % n];
    // position interpolated between points
    const f = this.index % 1;
    const x = p0.x + (p1.x - p0.x) * f;
    const z = p0.z + (p1.z - p0.z) * f;
    // lateral offset
    this.position.set(x + p0.tz * this.offset, 0.6, z - p0.tx * this.offset);
    this.yaw = Math.atan2(p0.tx, p0.tz);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
  };

  return TrafficCar;
})();
