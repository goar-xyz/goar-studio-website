// World construction: Mediterranean coastal city, highway, cliffs, bridge, palm trees.
const World = (function () {
  const objects = [];
  let highwayPath = []; // {x, z, tx, tz}
  const cliffZones = []; // {x, z, w, d, h}

  function catmullRom(p0, p1, p2, p3, t) {
    const v0 = (p2 - p0) * 0.5;
    const v1 = (p3 - p1) * 0.5;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * p1 - 2 * p2 + v0 + v1) * t3 +
           (-3 * p1 + 3 * p2 - 2 * v0 - v1) * t2 +
           v0 * t + p1;
  }

  function buildSpline(ctrl, samplesPerSeg = 24) {
    const path = [];
    const n = ctrl.length;
    for (let s = 0; s < n - 1; s++) {
      const p0 = ctrl[(s + n - 1) % n];
      const p1 = ctrl[s];
      const p2 = ctrl[s + 1];
      const p3 = ctrl[(s + 2) % n];
      for (let i = 0; i <= samplesPerSeg; i++) {
        const t = i / samplesPerSeg;
        const x = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
        const z = catmullRom(p0.z, p1.z, p2.z, p3.z, t);
        // tangent approx
        const dt = 0.02;
        const nx = catmullRom(p0.x, p1.x, p2.x, p3.x, Math.min(1, t + dt));
        const nz = catmullRom(p0.z, p1.z, p2.z, p3.z, Math.min(1, t + dt));
        const px2 = catmullRom(p0.x, p1.x, p2.x, p3.x, Math.max(0, t - dt));
        const pz2 = catmullRom(p0.z, p1.z, p2.z, p3.z, Math.max(0, t - dt));
        const tx = nx - px2;
        const tz = nz - pz2;
        const len = Math.sqrt(tx * tx + tz * tz) || 1;
        path.push({ x, z, tx: tx / len, tz: tz / len });
      }
    }
    return path;
  }

  function addBox(scene, w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    objects.push(mesh);
    return mesh;
  }

  function addCylinder(scene, rTop, rBot, h, x, y, z, mat, rx = 0) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 12), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    objects.push(mesh);
    return mesh;
  }

  return {
    objects,
    get highwayPath() { return highwayPath; },

    init(scene, T) {
      // Lights
      const amb = new THREE.AmbientLight(0xffffff, 0.55);
      scene.add(amb);

      const sun = new THREE.DirectionalLight(0xfff3e0, 1.1);
      sun.position.set(60, 70, 30);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.left = -120;
      sun.shadow.camera.right = 120;
      sun.shadow.camera.top = 120;
      sun.shadow.camera.bottom = -120;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 300;
      scene.add(sun);

      const fill = new THREE.DirectionalLight(0xcfd8e6, 0.35);
      fill.position.set(-40, 30, -40);
      scene.add(fill);

      scene.fog = new THREE.Fog(0xe8f4fc, 40, 260);
      scene.background = new THREE.Color(0xe8f4fc);

      // Ground plain (asphalt / coastal road base)
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(2000, 2000),
        new THREE.MeshStandardMaterial({ map: T.asphalt(), roughness: 0.9, metalness: 0.05 })
      );
      ground.material.map.repeat.set(40, 40);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);
      objects.push(ground);

      // Grass verges
      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(2200, 2200),
        new THREE.MeshStandardMaterial({ map: T.grass(), roughness: 1, metalness: 0 })
      );
      grass.material.map.repeat.set(60, 60);
      grass.rotation.x = -Math.PI / 2;
      grass.position.y = 0.01;
      grass.receiveShadow = true;
      scene.add(grass);
      objects.push(grass);

      // Ocean at far edge
      const ocean = new THREE.Mesh(
        new THREE.PlaneGeometry(2400, 1200),
        new THREE.MeshStandardMaterial({ map: T.water(), roughness: 0.3, metalness: 0.1 })
      );
      ocean.rotation.x = -Math.PI / 2;
      ocean.position.set(0, 0.02, 420);
      ocean.receiveShadow = true;
      scene.add(ocean);
      objects.push(ocean);

      // Sand beach between plain and ocean
      const sand = new THREE.Mesh(
        new THREE.PlaneGeometry(2400, 260),
        new THREE.MeshStandardMaterial({ map: T.sand(), roughness: 1, metalness: 0 })
      );
      sand.rotation.x = -Math.PI / 2;
      sand.position.set(0, 0.02, 290);
      sand.receiveShadow = true;
      scene.add(sand);
      objects.push(sand);

      // ---- Cliffs along coast ----
      const cliffMat = new THREE.MeshStandardMaterial({ map: T.terracotta(), roughness: 0.8, metalness: 0.1 });
      const wallMat = new THREE.MeshStandardMaterial({ map: T.stucco(), roughness: 0.85, metalness: 0 });
      const cliffDefs = [
        { x: -300, z: 250, w: 220, d: 60, h: 22 },
        { x: -60, z: 270, w: 160, d: 50, h: 26 },
        { x: 260, z: 240, w: 200, d: 60, h: 20 },
        { x: -420, z: 100, w: 120, d: 80, h: 18 },
        { x: 460, z: 80, w: 140, d: 70, h: 16 },
      ];
      cliffDefs.forEach(c => {
        cliffZones.push(c);
        addBox(scene, c.w, c.h, c.d, c.x, c.h / 2, c.z, cliffMat);
        // cap wall
        addBox(scene, c.w, 1.2, c.d, c.x, c.h - 0.6, c.z, wallMat);
      });

      // ---- Mediterranean buildings on cliffs / city ----
      const buildDefs = [
        { x: -220, z: 230, w: 14, h: 16, d: 18, roof: true },
        { x: -200, z: 210, w: 12, h: 14, d: 14, roof: true },
        { x: -180, z: 240, w: 16, h: 18, d: 20, roof: true },
        { x: 60, z: 250, w: 14, h: 15, d: 16, roof: true },
        { x: 85, z: 225, w: 12, h: 13, d: 12, roof: true },
        { x: 110, z: 255, w: 18, h: 17, d: 22, roof: true },
        { x: -360, z: 60, w: 14, h: 13, d: 16, roof: true },
        { x: -340, z: 90, w: 12, h: 12, d: 14, roof: true },
        { x: 400, z: 40, w: 16, h: 14, d: 18, roof: true },
        { x: 425, z: 75, w: 13, h: 13, d: 15, roof: true },
      ];
      buildDefs.forEach(b => {
        addBox(scene, b.w, b.h, b.d, b.x, b.h / 2, b.z, wallMat);
        addBox(scene, b.w * 1.12, 1.6, b.d * 1.12, b.x, b.h - 0.8, b.z, cliffMat);
      });

      // ---- Palm trees ----
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9, metalness: 0 });
      const palmDefs = [
        { x: -250, z: 200 }, { x: -230, z: 225 }, { x: -210, z: 190 },
        { x: 40, z: 205 }, { x: 65, z: 235 }, { x: 95, z: 200 },
        { x: -380, z: 40 }, { x: -360, z: 75 }, { x: 430, z: 20 }, { x: 455, z: 55 },
        { x: -120, z: 60 }, { x: -90, z: 85 }, { x: 300, z: 40 }, { x: 330, z: 70 },
      ];
      palmDefs.forEach(p => {
        const ty = 6;
        addCylinder(scene, 0.5, 0.42, ty, p.x, ty / 2, p.z, trunkMat);
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
          const lx = p.x + Math.cos(a) * 2.6;
          const lz = p.z + Math.sin(a) * 2.6;
          const leaf = new THREE.Mesh(new THREE.PlaneGeometry(5, 11), new THREE.MeshStandardMaterial({ map: T.palmLeaf(), transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
          leaf.position.set(lx, ty + 2, lz);
          leaf.lookAt(p.x, ty + 5, p.z);
          leaf.rotation.z += 0.3;
          leaf.castShadow = false;
          scene.add(leaf);
          objects.push(leaf);
        }
      });

      // ---- Highway: winding coastal road + bridge ----
      const ctrl = [
        { x: -400, z: -100 }, { x: -250, z: -40 }, { x: -100, z: -80 },
        { x: 40, z: -150 }, { x: 180, z: -120 }, { x: 300, z: -60 },
        { x: 380, z: 40 }, { x: 340, z: 180 }, { x: 220, z: 260 },
        { x: 60, z: 300 }, { x: -100, z: 280 }, { x: -260, z: 200 },
        { x: -360, z: 80 }, { x: -380, z: -60 },
      ];
      highwayPath = buildSpline(ctrl, 20);

      const roadMat = new THREE.MeshStandardMaterial({ color: 0x333a45, roughness: 0.95, metalness: 0.1 });
      const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0 });

      // Draw highway as segments along spline.
      const segW = 12;
      for (let i = 0; i < highwayPath.length - 1; i++) {
        const a = highwayPath[i];
        const b = highwayPath[i + 1];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.sqrt(dx * dx + dz * dz) || 1;
        const midX = (a.x + b.x) / 2;
        const midZ = (a.z + b.z) / 2;
        const ang = Math.atan2(dx, dz);
        const seg = new THREE.Mesh(new THREE.BoxGeometry(dist, 0.6, segW), roadMat);
        seg.position.set(midX, 0.31, midZ);
        seg.rotation.y = ang;
        seg.receiveShadow = true;
        scene.add(seg);
        objects.push(seg);

        // center dashed line
        if (i % 2 === 0) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(dist * 0.5, 0.35, 0.5), lineMat);
          line.position.set(midX, 0.32, midZ);
          line.rotation.y = ang;
          scene.add(line);
          objects.push(line);
        }
      }

      // Bridge over a coastal gap (elevated segment)
      const bridge = addBox(scene, 260, 3, 14, 0, 1.5 + 1.5, 120, wallMat);
      bridge.rotation.y = 0;
      const rail = new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.8, metalness: 0 });
      addBox(scene, 260, 0.9, 1.2, 0, 1.5 + 3 + 0.45, 120 - 6.5, rail);
      addBox(scene, 260, 0.9, 1.2, 0, 1.5 + 3 + 0.45, 120 + 6.5, rail);

      // Ground height function: base 0, highway elevated where near path, cliffs raised.
      this.groundHeight = function (x, z) {
        let h = 0;
        // highway surface
        let nearest = 1e9;
        let roadH = 0;
        for (const p of highwayPath) {
          const d = Math.abs((p.z - z) * p.tx - (p.x - x) * p.tz); // lateral distance to tangent line
          const along = (x - p.x) * p.tx + (z - p.z) * p.tz;
          if (along >= 0 && along <= 40 && d < nearest) {
            nearest = d;
            roadH = 0.6;
          }
        }
        if (nearest < 7) h = roadH;
        // cliffs
        for (const c of cliffZones) {
          if (Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2) {
            h = Math.max(h, c.h);
          }
        }
        return h;
      };
    },

    getCliffZones() { return cliffZones; }
  };
})();
