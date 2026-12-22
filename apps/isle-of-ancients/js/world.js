/**
 * Stark Knight World & Environment Engine
 * Realistic Ocean Gerstner Shaders, Procedural Island Terrain & Atmospheric Sky
 */

class StarkWorld {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.timeOfDay = "golden"; // "noon", "golden", "sunset", "night"
    this.time = 0;
    this.obelisks = [];
    this.vegetation = [];

    this.initSkyAndLighting();
    this.initTerrain();
    this.initOcean();
    this.initAncientRuins();
    this.initVegetation();
  }

  initSkyAndLighting() {
    // Ambient Light
    this.ambientLight = new THREE.AmbientLight(0xffecd2, 0.65);
    this.scene.add(this.ambientLight);

    // Hemisphere Light (Sky / Ground reflection)
    this.hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x1e3a5f, 0.45);
    this.scene.add(this.hemiLight);

    // Directional Sun Light with Shadows
    this.sunLight = new THREE.DirectionalLight(0xffeedd, 1.8);
    this.sunLight.position.set(120, 90, 80);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 380;
    const d = 90;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.scene.add(this.sunLight);

    // Atmospheric Fog
    this.scene.fog = new THREE.FogExp2(0xf8b67a, 0.0035);

    // Procedural Sky Dome
    const skyGeo = new THREE.SphereGeometry(600, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x1e3a8a) },
        bottomColor: { value: new THREE.Color(0xfba567) },
        offset: { value: 33 },
        exponent: { value: 0.6 }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);
  }

  // Island Heightmap Calculation
  getTerrainHeight(x, z) {
    const distFromCenter = Math.sqrt(x * x + z * z);
    const islandRadius = 160;

    if (distFromCenter > islandRadius) {
      return -14.0; // Deep water drop-off
    }

    // Normalized island mask [1 at center, 0 at perimeter]
    const falloff = Math.cos((distFromCenter / islandRadius) * (Math.PI / 2));
    const islandMask = Math.pow(Math.max(0, falloff), 1.6);

    // Perlin-style harmonic elevation
    const elevation =
      Math.sin(x * 0.025) * Math.cos(z * 0.025) * 14 +
      Math.sin(x * 0.05 + 1.2) * Math.cos(z * 0.06 - 0.8) * 8 +
      Math.sin(x * 0.12 - 0.5) * Math.cos(z * 0.14 + 1.1) * 3.5 +
      Math.sin(x * 0.3) * Math.cos(z * 0.3) * 0.9;

    // Central high plateau
    const centralMound = Math.max(0, 1 - distFromCenter / 70) * 16;

    let height = (elevation + centralMound) * islandMask;

    // Smooth shoreline beach transition
    if (height > -1.5 && height < 1.5) {
      height *= 0.5;
    }

    return height;
  }

  initTerrain() {
    const size = 380;
    const segments = 160;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];

    const sandColor = new THREE.Color(0xd4af37);
    const grassColor = new THREE.Color(0x2d6a4f);
    const forestColor = new THREE.Color(0x1b4332);
    const rockColor = new THREE.Color(0x52525b);
    const mossRockColor = new THREE.Color(0x3f4f38);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getTerrainHeight(x, z);
      pos.setY(i, y);

      // Procedural color mapping
      const c = new THREE.Color();
      if (y < 2.0) {
        c.copy(sandColor);
      } else if (y < 12.0) {
        const factor = (y - 2.0) / 10.0;
        c.lerpColors(grassColor, forestColor, factor);
      } else if (y < 18.0) {
        const factor = (y - 12.0) / 6.0;
        c.lerpColors(forestColor, mossRockColor, factor);
      } else {
        c.copy(rockColor);
      }

      // Add subtle noise tint
      const noise = (Math.sin(x * 0.5) * Math.cos(z * 0.5)) * 0.06;
      c.r = Math.min(1, Math.max(0, c.r + noise));
      c.g = Math.min(1, Math.max(0, c.g + noise));
      c.b = Math.min(1, Math.max(0, c.b + noise));

      colors.push(c.r, c.g, c.b);
    }

    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.1,
      flatShading: false
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.terrainMesh.castShadow = true;
    this.scene.add(this.terrainMesh);
  }

  // Stark Knight Signature: Gerstner Ocean Wave Shader
  initOcean() {
    const oceanSize = 800;
    const oceanSegments = 120;
    const oceanGeo = new THREE.PlaneGeometry(oceanSize, oceanSize, oceanSegments, oceanSegments);
    oceanGeo.rotateX(-Math.PI / 2);

    this.oceanMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color(0x06283d) },
        uShallowColor: { value: new THREE.Color(0x14b8a6) },
        uFoamColor: { value: new THREE.Color(0xf0fdfa) },
        uSunDir: { value: this.sunLight.position.clone().normalize() }
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vWaveHeight;

        // Gerstner Wave Formula
        vec3 gerstnerWave(vec4 wave, vec3 p, inout vec3 tangent, inout vec3 binormal) {
          float steepness = wave.z;
          float wavelength = wave.w;
          float k = 2.0 * 3.14159 / wavelength;
          float c = sqrt(9.8 / k);
          vec2 d = normalize(wave.xy);
          float f = k * (dot(d, p.xz) - c * uTime * 0.7);
          float a = steepness / k;

          tangent += vec3(
            -d.x * d.x * (steepness * sin(f)),
            d.x * (steepness * cos(f)),
            -d.x * d.y * (steepness * sin(f))
          );
          binormal += vec3(
            -d.x * d.y * (steepness * sin(f)),
            d.y * (steepness * cos(f)),
            -d.y * d.y * (steepness * sin(f))
          );

          return vec3(
            d.x * (a * cos(f)),
            a * sin(f),
            d.y * (a * cos(f))
          );
        }

        void main() {
          vec3 gridPoint = position;
          vec3 tangent = vec3(1.0, 0.0, 0.0);
          vec3 binormal = vec3(0.0, 0.0, 1.0);
          vec3 p = gridPoint;

          // 3 Wave Octaves
          p += gerstnerWave(vec4(1.0, 0.6, 0.22, 32.0), gridPoint, tangent, binormal);
          p += gerstnerWave(vec4(0.8, 1.0, 0.16, 18.0), gridPoint, tangent, binormal);
          p += gerstnerWave(vec4(-0.5, 0.7, 0.12, 10.0), gridPoint, tangent, binormal);

          vec3 normal = normalize(cross(binormal, tangent));
          vNormal = normal;
          vWaveHeight = p.y;

          vec4 worldPos = modelMatrix * vec4(p, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFoamColor;
        uniform vec3 uSunDir;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vWaveHeight;

        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          vec3 norm = normalize(vNormal);

          // Fresnel Factor
          float fresnel = pow(1.0 - max(0.0, dot(viewDir, norm)), 3.5);

          // Water depth gradient
          vec3 waterCol = mix(uDeepColor, uShallowColor, clamp(vWaveHeight * 0.4 + 0.5, 0.0, 1.0));

          // Specular Sunlight Reflection
          vec3 reflectDir = reflect(-uSunDir, norm);
          float spec = pow(max(dot(viewDir, reflectDir), 0.0), 90.0) * 1.8;

          // Foam on Wave Peaks
          float foam = smoothstep(0.7, 1.2, vWaveHeight);
          vec3 finalColor = mix(waterCol, uFoamColor, foam * 0.7) + vec3(spec * 0.9) + fresnel * 0.35;

          gl_FragColor = vec4(finalColor, 0.92);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide
    });

    this.oceanMesh = new THREE.Mesh(oceanGeo, this.oceanMaterial);
    this.oceanMesh.position.y = 0.0;
    this.scene.add(this.oceanMesh);
  }

  // Ancient Temple Ruins & 4 Runic Obelisks
  initAncientRuins() {
    // 4 Ancient Obelisks to explore
    const obeliskCoords = [
      { x: 0, z: -90, name: "Northern Pillar of Dawn" },
      { x: 85, z: 20, name: "Eastern Pillar of Tides" },
      { x: -75, z: 45, name: "Western Pillar of Zephyr" },
      { x: 10, z: 95, name: "Southern Pillar of Solitude" }
    ];

    obeliskCoords.forEach((coord, idx) => {
      const y = this.getTerrainHeight(coord.x, coord.z);
      const group = new THREE.Group();
      group.position.set(coord.x, y, coord.z);

      // Stone Pedestal
      const baseGeo = new THREE.CylinderGeometry(3.2, 4.0, 1.4, 8);
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.9,
        metalness: 0.15
      });
      const base = new THREE.Mesh(baseGeo, stoneMat);
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      // Carved Tapered Obelisk
      const obeliskGeo = new THREE.CylinderGeometry(1.2, 1.8, 9.5, 4);
      const obeliskMesh = new THREE.Mesh(obeliskGeo, stoneMat);
      obeliskMesh.position.y = 5.2;
      obeliskMesh.castShadow = true;
      group.add(obeliskMesh);

      // Pyramidion Top
      const topGeo = new THREE.ConeGeometry(1.2, 2.2, 4);
      const topMesh = new THREE.Mesh(topGeo, stoneMat);
      topMesh.position.y = 10.8;
      topMesh.castShadow = true;
      group.add(topMesh);

      // Glowing Runic Core
      const runeGeo = new THREE.OctahedronGeometry(1.1, 0);
      const runeMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.4,
        roughness: 0.2
      });
      const runeCore = new THREE.Mesh(runeGeo, runeMat);
      runeCore.position.y = 5.5;
      group.add(runeCore);

      // Point Light from rune
      const runeLight = new THREE.PointLight(0x38bdf8, 2.0, 22);
      runeLight.position.y = 5.5;
      group.add(runeLight);

      this.scene.add(group);
      this.obelisks.push({
        id: idx,
        name: coord.name,
        x: coord.x,
        z: coord.z,
        y: y,
        mesh: group,
        core: runeCore,
        light: runeLight,
        isActivated: false
      });
    });

    // Central Ruins Archway
    const archGroup = new THREE.Group();
    const archY = this.getTerrainHeight(0, 0);
    archGroup.position.set(0, archY, 0);

    const pillarGeo = new THREE.CylinderGeometry(1.2, 1.4, 11, 8);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });

    const p1 = new THREE.Mesh(pillarGeo, pillarMat);
    p1.position.set(-6, 5.5, 0);
    p1.castShadow = true;
    archGroup.add(p1);

    const p2 = new THREE.Mesh(pillarGeo, pillarMat);
    p2.position.set(6, 5.5, 0);
    p2.castShadow = true;
    archGroup.add(p2);

    const lintelGeo = new THREE.BoxGeometry(16, 2.2, 3);
    const lintel = new THREE.Mesh(lintelGeo, pillarMat);
    lintel.position.set(0, 11.5, 0);
    lintel.castShadow = true;
    archGroup.add(lintel);

    this.scene.add(archGroup);
  }

  // Lush Palm Trees and Coastal Rocks
  initVegetation() {
    // Procedural Palm Tree Builder
    const createPalmTree = (x, z) => {
      const y = this.getTerrainHeight(x, z);
      if (y < 1.0 || y > 16.0) return; // Keep to coastal & hill regions

      const tree = new THREE.Group();
      tree.position.set(x, y, z);

      // Trunk segments with natural curvature
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6e473b, roughness: 0.95 });
      const height = 9 + Math.random() * 4;
      const leanX = (Math.random() - 0.5) * 2.2;
      const leanZ = (Math.random() - 0.5) * 2.2;

      const trunkGeo = new THREE.CylinderGeometry(0.55, 0.85, height, 7);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(leanX * 0.4, height / 2, leanZ * 0.4);
      trunk.rotation.x = leanZ * 0.05;
      trunk.rotation.z = -leanX * 0.05;
      trunk.castShadow = true;
      tree.add(trunk);

      // Palm Fronds (Canopy)
      const frondMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.6,
        side: THREE.DoubleSide
      });

      const frondCount = 7;
      for (let i = 0; i < frondCount; i++) {
        const frondGeo = new THREE.ConeGeometry(1.6, 6.5, 4);
        frondGeo.translate(0, 3.2, 0);
        const frond = new THREE.Mesh(frondGeo, frondMat);
        frond.position.set(leanX * 0.8, height, leanZ * 0.8);
        const angle = (i / frondCount) * Math.PI * 2;
        frond.rotation.y = angle;
        frond.rotation.x = 1.1; // Arch outwards
        frond.castShadow = true;
        tree.add(frond);
      }

      this.scene.add(tree);
      this.vegetation.push(tree);
    };

    // Plant 65 Palm Trees around the island
    for (let i = 0; i < 75; i++) {
      const radius = 30 + Math.random() * 105;
      const angle = Math.random() * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      createPalmTree(x, z);
    }
  }

  // Update dynamic shaders and obelisk animations
  update(delta) {
    this.time += delta;

    // Ocean shader animation
    if (this.oceanMaterial) {
      this.oceanMaterial.uniforms.uTime.value = this.time;
    }

    // Animate Obelisk Runes (Hover & Pulse)
    this.obelisks.forEach((o) => {
      if (o.core) {
        o.core.rotation.y += delta * 1.2;
        o.core.rotation.x += delta * 0.6;
        o.core.position.y = 5.5 + Math.sin(this.time * 2.5 + o.id) * 0.35;
      }
      if (o.isActivated && o.light) {
        o.light.intensity = 3.5 + Math.sin(this.time * 8.0) * 1.2;
      }
    });
  }

  // Activate an ancient obelisk
  activateObelisk(id) {
    const obelisk = this.obelisks[id];
    if (!obelisk || obelisk.isActivated) return false;

    obelisk.isActivated = true;
    obelisk.core.material.color.setHex(0xfbbf24);
    obelisk.core.material.emissive.setHex(0xd97706);
    obelisk.core.material.emissiveIntensity = 3.0;
    obelisk.light.color.setHex(0xfbbf24);

    // Create sky beacon beam
    const beamGeo = new THREE.CylinderGeometry(0.6, 0.6, 300, 8);
    beamGeo.translate(0, 150, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.65
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 5.5;
    obelisk.mesh.add(beam);

    return true;
  }

  // Switch time of day
  setTimeOfDay(tod) {
    this.timeOfDay = tod;
    if (tod === "sunset") {
      this.sunLight.color.setHex(0xf97316);
      this.sunLight.intensity = 1.6;
      this.ambientLight.color.setHex(0xfed7aa);
      this.scene.fog.color.setHex(0xf97316);
      this.skyDome.material.uniforms.bottomColor.value.setHex(0xf97316);
      this.skyDome.material.uniforms.topColor.value.setHex(0x312e81);
    } else if (tod === "night") {
      this.sunLight.color.setHex(0x60a5fa);
      this.sunLight.intensity = 0.4;
      this.ambientLight.color.setHex(0x1e293b);
      this.ambientLight.intensity = 0.35;
      this.scene.fog.color.setHex(0x020617);
      this.skyDome.material.uniforms.bottomColor.value.setHex(0x020617);
      this.skyDome.material.uniforms.topColor.value.setHex(0x0f172a);
    } else if (tod === "noon") {
      this.sunLight.color.setHex(0xffffff);
      this.sunLight.intensity = 2.2;
      this.ambientLight.color.setHex(0xffffff);
      this.ambientLight.intensity = 0.7;
      this.scene.fog.color.setHex(0x93c5fd);
      this.skyDome.material.uniforms.bottomColor.value.setHex(0xbfdbfe);
      this.skyDome.material.uniforms.topColor.value.setHex(0x1d4ed8);
    } else { // golden
      this.sunLight.color.setHex(0xffeedd);
      this.sunLight.intensity = 1.8;
      this.ambientLight.color.setHex(0xffecd2);
      this.ambientLight.intensity = 0.65;
      this.scene.fog.color.setHex(0xf8b67a);
      this.skyDome.material.uniforms.bottomColor.value.setHex(0xfba567);
      this.skyDome.material.uniforms.topColor.value.setHex(0x1e3a8a);
    }
  }
}

window.StarkWorld = StarkWorld;
