console.log('visuals.js loaded');
// Sky, Sun, Clouds, Atmosphere
const Visuals = (() => {
  let skyMesh, sunMesh, sunLight, hemiLight, cloudMeshes = [];
  let timeOfDay = 0.75; // Golden hour

  function createSkyDome(scene) {
    const geo = new THREE.SphereGeometry(1000, 64, 32);
    geo.scale(-1, 1, 1); // Inside view

    const vertexShader = `
      varying vec3 vWorldPosition;
      varying vec2 vUv;
      void main() {
        vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const fragmentShader = `
      uniform vec3 sunDirection;
      uniform float timeOfDay;
      varying vec3 vWorldPosition;
      varying vec2 vUv;
      void main() {
        vec3 dir = normalize(vWorldPosition);
        float sunDot = max(dot(dir, normalize(sunDirection)), 0.0);
        float horizon = max(dir.y, 0.0);
        
        // Golden hour colors
        vec3 zenithColor = mix(vec3(0.05, 0.08, 0.15), vec3(0.15, 0.1, 0.05), timeOfDay);
        vec3 horizonColor = mix(vec3(0.3, 0.2, 0.15), vec3(1.0, 0.55, 0.15), timeOfDay);
        vec3 glowColor = vec3(1.0, 0.6, 0.15);
        
        vec3 color = mix(zenithColor, horizonColor, pow(1.0 - horizon, 2.5));
        
        // Sun glow on sky
        float sunGlow = pow(sunDot, 256.0) * 1.5;
        color += glowColor * sunGlow;
        
        // Horizon glow band
        float horizonGlow = smoothstep(0.0, 0.15, horizon) * (1.0 - smoothstep(0.15, 0.3, horizon));
        color += vec3(1.0, 0.5, 0.1) * horizonGlow * 0.8 * timeOfDay;
        
        // Subtle vignette
        color *= 1.0 - 0.15 * (1.0 - horizon);
        
        gl_FragColor = vec4(color, 1.0);
      }
    `;

    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: {
        sunDirection: { value: new THREE.Vector3(0.3, 0.4, -0.8) },
        timeOfDay: { value: timeOfDay }
      },
      depthWrite: false,
      side: THREE.BackSide
    });

    skyMesh = new THREE.Mesh(geo, material);
    skyMesh.renderOrder = -100;
    scene.add(skyMesh);
    return skyMesh;
  }

  function createSun(scene) {
    // Sun corona sprite
    const coronaTex = Textures.sunCorona();
    const coronaMat = new THREE.SpriteMaterial({
      map: coronaTex,
      color: 0xfff0b4,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const corona = new THREE.Sprite(coronaMat);
    corona.scale.set(120, 120, 1);
    corona.renderOrder = -99;

    // Sun core
    const coreGeo = new THREE.SphereGeometry(8, 32, 16);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffee,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.renderOrder = -98;

    sunMesh = new THREE.Group();
    sunMesh.add(corona);
    sunMesh.add(core);
    scene.add(sunMesh);

    // Sun directional light
    sunLight = new THREE.DirectionalLight(0xfff5e0, 2.5);
    sunLight.position.set(200, 300, -400);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 800;
    sunLight.shadow.camera.left = -200;
    sunLight.shadow.camera.right = 200;
    sunLight.shadow.camera.top = 200;
    sunLight.shadow.camera.bottom = -200;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    // Hemisphere light for fill
    hemiLight = new THREE.HemisphereLight(0xfff0d0, 0x1a1a2a, 0.8);
    scene.add(hemiLight);

    return { sunMesh, sunLight, hemiLight };
  }

  function createClouds(scene) {
    const cloudTex = Textures.cloudPuff();
    const count = 35;
    const radius = 600;
    const heightRange = [180, 350];

    for (let i = 0; i < count; i++) {
      const group = new THREE.Group();
      const puffs = 3 + Math.floor(Math.random() * 4);
      
      for (let p = 0; p < puffs; p++) {
        const mat = new THREE.SpriteMaterial({
          map: cloudTex,
          color: new THREE.Color().setHSL(0.1, 0.1, 0.9 + Math.random() * 0.1),
          transparent: true,
          opacity: 0.5 + Math.random() * 0.3,
          depthWrite: false,
          blending: THREE.NormalBlending
        });
        const sprite = new THREE.Sprite(mat);
        const scale = 40 + Math.random() * 60;
        sprite.scale.set(scale, scale * 0.6, 1);
        sprite.position.set(
          (Math.random() - 0.5) * 80,
          (Math.random() - 0.5) * 30,
          (Math.random() - 0.5) * 40
        );
        sprite.rotation = Math.random() * Math.PI;
        group.add(sprite);
      }

      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const r = radius * (0.7 + Math.random() * 0.5);
      const y = heightRange[0] + Math.random() * (heightRange[1] - heightRange[0]);
      
      group.position.set(
        Math.cos(angle) * r,
        y,
        Math.sin(angle) * r
      );
      group.userData = { baseAngle: angle, radius: r, speed: 0.00005 + Math.random() * 0.0001 };
      group.renderOrder = -90;
      
      cloudMeshes.push(group);
      scene.add(group);
    }
  }

  function createFog(scene, renderer) {
    // Warm golden hour fog - matches sunset horizon
    scene.fog = new THREE.FogExp2(0xe8a87c, 0.0006);
    renderer.setClearColor(0x0a0810, 1);
  }

  function update(delta, camera) {
    // Update sun position (slow rotation)
    if (sunMesh) {
      const angle = Date.now() * 0.000002;
      const radius = 500;
      sunMesh.position.set(
        Math.cos(angle) * radius * 0.8,
        Math.sin(angle) * radius * 0.6 + 200,
        Math.sin(angle) * radius * 0.8 - 200
      );
      sunMesh.lookAt(0, 0, 0);
      
      // Update sun light direction
      if (sunLight) {
        sunLight.position.copy(sunMesh.position);
        sunLight.target.position.set(0, 0, 0);
      }
      
      // Update sky shader uniform
      if (skyMesh && skyMesh.material.uniforms) {
        const sunDir = new THREE.Vector3().subVectors(sunMesh.position, new THREE.Vector3(0,0,0)).normalize();
        skyMesh.material.uniforms.sunDirection.value.copy(sunDir);
      }
    }

    // Animate clouds
    cloudMeshes.forEach(cloud => {
      cloud.userData.baseAngle += cloud.userData.speed * delta * 60;
      const r = cloud.userData.radius;
      cloud.position.x = Math.cos(cloud.userData.baseAngle) * r;
      cloud.position.z = Math.sin(cloud.userData.baseAngle) * r;
      
      // Gentle vertical bob
      cloud.position.y += Math.sin(Date.now() * 0.0005 + cloud.userData.baseAngle * 10) * 0.02 * delta * 60;
    });
  }

  function setTimeOfDay(t) {
    timeOfDay = THREE.MathUtils.clamp(t, 0, 1);
    if (skyMesh && skyMesh.material.uniforms) {
      skyMesh.material.uniforms.timeOfDay.value = timeOfDay;
    }
    if (hemiLight) {
      hemiLight.intensity = 0.5 + timeOfDay * 0.5;
      hemiLight.color.setHSL(0.1, 0.3, 0.9 + timeOfDay * 0.1);
    }
    if (sunLight) {
      sunLight.intensity = 1.5 + timeOfDay * 1.5;
    }
  }

  return { createSkyDome, createSun, createClouds, createFog, update, setTimeOfDay };
})();