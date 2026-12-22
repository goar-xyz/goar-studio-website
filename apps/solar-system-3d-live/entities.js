window.SolarEntities = {
  createStarMesh(cfg) {
    const geo = new THREE.SphereGeometry(cfg.radius, 64, 64);
    const mat = new THREE.MeshBasicMaterial({ color: cfg.color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = { id: cfg.id, name: cfg.name, type: cfg.type, radius: cfg.radius };
    return mesh;
  },

  createGlow(cfg) {
    const geo = new THREE.SphereGeometry(cfg.radius * 1.45, 64, 64);
    const mat = new THREE.MeshBasicMaterial({
      color: cfg.emissive,
      transparent: true,
      opacity: 0.35,
      side: THREE.BackSide,
      depthWrite: false
    });
    const glow = new THREE.Mesh(geo, mat);
    return glow;
  },

  createPlanetMesh(cfg) {
    const geo = new THREE.SphereGeometry(cfg.radius, 48, 48);
    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.emissive,
      emissiveIntensity: cfg.emissiveIntensity,
      roughness: 0.7,
      metalness: 0.1
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = {
      id: cfg.id,
      name: cfg.name,
      type: cfg.type,
      radius: cfg.radius,
      info: cfg.info,
      distance: cfg.distance,
      orbitalSpeed: cfg.orbitalSpeed,
      tilt: cfg.tilt
    };
    return mesh;
  },

  createOrbitLine(cfg) {
    const points = [];
    const segments = 128;
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(t) * cfg.distance, 0, Math.sin(t) * cfg.distance));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.25 });
    return new THREE.LineLoop(geo, mat);
  },

  createRings(cfg) {
    const geo = new THREE.RingGeometry(cfg.ringInner, cfg.ringOuter, 128, 1, 0, Math.PI * 2);
    const mat = new THREE.MeshBasicMaterial({
      color: cfg.ringColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6
    });
    const rings = new THREE.Mesh(geo, mat);
    rings.rotation.x = Math.PI / 2;
    return rings;
  },

  createMoonMesh(cfg) {
    const geo = new THREE.SphereGeometry(cfg.moonRadius, 24, 24);
    const mat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.9, metalness: 0.1 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = { id: "moon", name: "The Moon", type: "moon", radius: cfg.moonRadius, info: "Earth's only natural satellite." };
    return mesh;
  },

  createStarfield(cfg) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(cfg.starCount * 3);
    for (let i = 0; i < cfg.starCount * 3; i++) {
      positions[i] = (Math.random() - 0.5) * cfg.starRadius * 2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.8 });
    return new THREE.Points(geo, mat);
  }
};
