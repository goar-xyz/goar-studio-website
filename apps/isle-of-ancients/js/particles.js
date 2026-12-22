/**
 * Stark Knight Particle VFX Engine
 * Sword Slash Light Arcs, Footstep Dust, Ocean Splashes, and Ambient Fireflies
 */

class StarkVFX {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.fireflies = [];
    this.initAmbientFireflies();
  }

  // Floating glowing fireflies throughout the island
  initAmbientFireflies() {
    const fireflyGeo = new THREE.BufferGeometry();
    const count = 90;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const radius = 15 + Math.random() * 110;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 2.0 + Math.random() * 8.0;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
      seeds[i] = Math.random() * 100;
    }

    fireflyGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const fireflyMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.85,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });

    this.fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
    this.fireflySeeds = seeds;
    this.scene.add(this.fireflyPoints);
  }

  // Emit Sword Slash Arc Particles
  emitSwordSlash(origin, dir, comboIndex) {
    const count = 16;
    const color = comboIndex === 3 ? 0xf59e0b : 0x38bdf8;
    for (let i = 0; i < count; i++) {
      const geo = new THREE.SphereGeometry(0.12, 4, 4);
      const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(geo, mat);

      const spread = (i / count - 0.5) * 1.8;
      const pos = origin.clone().add(new THREE.Vector3(spread, (Math.random() - 0.5) * 0.4, 0));
      mesh.position.copy(pos);

      const vel = dir.clone().multiplyScalar(4 + Math.random() * 6);
      vel.y += (Math.random() - 0.5) * 2;

      this.particles.push({
        mesh: mesh,
        velocity: vel,
        life: 0.28,
        maxLife: 0.28
      });
      this.scene.add(mesh);
    }
  }

  // Emit Footstep Dust or Water Splash
  emitFootstep(pos, isWater) {
    const count = 6;
    const color = isWater ? 0x93c5fd : 0xd4af37;
    for (let i = 0; i < count; i++) {
      const geo = new THREE.SphereGeometry(isWater ? 0.14 : 0.09, 4, 4);
      const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.7
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.4,
        pos.y + 0.1,
        pos.z + (Math.random() - 0.5) * 0.4
      );

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 1.8,
        Math.random() * 2.2 + 0.8,
        (Math.random() - 0.5) * 1.8
      );

      this.particles.push({
        mesh: mesh,
        velocity: vel,
        life: 0.35,
        maxLife: 0.35
      });
      this.scene.add(mesh);
    }
  }

  // Emit Obelisk Awakening Sparks
  emitObeliskAwakening(pos) {
    const count = 48;
    for (let i = 0; i < count; i++) {
      const geo = new THREE.SphereGeometry(0.18, 4, 4);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 1.0
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 6 + Math.random() * 12;
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.abs(Math.cos(phi)) * speed + 3,
        Math.sin(phi) * Math.sin(theta) * speed
      );

      this.particles.push({
        mesh: mesh,
        velocity: vel,
        life: 1.2,
        maxLife: 1.2
      });
      this.scene.add(mesh);
    }
  }

  update(delta, time) {
    // Animate Fireflies
    if (this.fireflyPoints) {
      const pos = this.fireflyPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const seed = this.fireflySeeds[i];
        const y = pos.getY(i) + Math.sin(time * 2.0 + seed) * delta * 0.8;
        const x = pos.getX(i) + Math.cos(time * 1.2 + seed) * delta * 0.4;
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }

    // Update & Prune Dynamic Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= delta;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
      } else {
        p.mesh.position.addScaledVector(p.velocity, delta);
        p.velocity.y -= 9.8 * delta; // Gravity
        p.mesh.material.opacity = p.life / p.maxLife;
      }
    }
  }
}

window.StarkVFX = StarkVFX;
