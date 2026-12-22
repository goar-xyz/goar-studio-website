---
name: 3d-webgl-game-craft
description: "Console-grade Three.js and WebGL 3D game craft: procedural PBR canvas textures, atmospheric sky/fog/lighting, custom GLSL shaders, fixed-timestep movement & combat physics, mobile twin-stick virtual joystick + touch-drag camera, procedural Web Audio SFX, offline /libs/three.min.js loading, and 60fps mobile GPU budgeting."
short-description: "Three.js / WebGL 3D game craft, procedural PBR, GLSL shaders, touch controls & 60fps tuning"
when-to-use: "When building, upgrading, or debugging 3D WebGL / Three.js games, interactive 3D worlds, arenas, racers, platformers, or custom GLSL scenes"
allowed-tools: game_create_modular_cartridge, game_list_modular_starters, game_studio_create_project, game_studio_update_scene, game_studio_list_projects, builder_write_file, builder_read_file, builder_start_dev_server, app_hub_publish_app, open_webview
triggers: 3d game, three.js, threejs, webgl, webgpu, glsl, shader, 3d world, 3d scene, 3d arena, 3d racer, 3d platformer, voxel, terrain, orbitcontrols, twin stick
user-invocable: true
disable-model-invocation: false
category: apps_and_games
modes: build, interactive
---
# 3D WebGL Game Craft Playbook

Ship tactile, high-craft 3D WebGL games that launch instantly inside Android WebView and desktop browsers at a locked 60fps, with zero external binary asset 404s and offline-ready rendering.

## 1. Goar Game Studio Tool Workflow

1. **Scaffold Modular Cartridge**:
   - Call `game_create_modular_cartridge(slug, title, dimension="3d", genre, accent_hex)` to create editable files (`index.html`, `config.js`, `levels.js`, `entities.js`, `game.js`) wired to workspace and App Hub, or update an existing project with `game_studio_update_scene`.
   - Customize each module via `builder_write_file`:
     - `config.js`: physics constants, camera offsets, lighting palette, difficulty curve, mobile GPU budgets.
     - `levels.js`: deterministic terrain `getHeight(x, z)`, biome landmarks, colliders, collectibles, wave choreography.
     - `entities.js`: articulated procedural characters, vehicles, enemies, projectiles, pooled VFX emitters.
     - `game.js`: fixed-timestep loop, keyboard + touch input, HUD state machine, procedural Web Audio SFX.
2. **Offline-Safe Three.js Loading (Mandatory)**:
   - Load Goar's bundled local libraries served by `LocalDevServer`:
     ```html
     <script src="/libs/three.min.js"></script>
     <script src="/libs/OrbitControls.js"></script>
     ```
   - Guard startup with `if (!window.THREE)` and fall back to pinned jsDelivr (`https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.min.js`) only when local loading is unavailable; render a clean fallback notice if WebGL context creation fails.

## 2. Procedural PBR Materials, Atmosphere & Custom GLSL

Never leave flat untextured `MeshBasicMaterial` primitives. Generate paired **albedo + roughnessMap + bumpMap** `CanvasTexture`s (`256x256`–`512x512`, `RepeatWrapping`, `anisotropy = Math.min(4, maxAniso)`) once at startup and cache by material ID (cobblestone, brushed alloy, foliage, asphalt, glowing trim).

- **Tone Mapping & Three-Point Lighting**:
  - Enable `THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.08`, and `outputColorSpace = THREE.SRGBColorSpace` (guarded for older builds).
  - Combine `HemisphereLight(skyHex, groundHex, 0.75)` + shadow-casting sun `DirectionalLight` (`1024x1024` shadow map on mobile, tight `±32` shadow frustum recentered on the player each frame, `shadow.bias = -0.0005`).
  - Match `THREE.FogExp2(horizonHex, 0.009–0.016)` to a procedural gradient sky dome `ShaderMaterial` (zenith -> horizon -> sun halo).
- **Custom GLSL Shaders**:
  - Use branch-light `ShaderMaterial` (`mediump float` fragment on mobile) for animated water (scrolling dual sine waves + Fresnel sky tint + shore foam), shields, or speed trails.

## 3. Fixed-Timestep Physics, Controls & Game Feel

```js
const FIXED_DT = 1 / 60;
let accum = 0, last = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (state.phase === 'playing') {
    accum += dt;
    while (accum >= FIXED_DT) { stepPhysics(FIXED_DT); accum -= FIXED_DT; }
    stepVisuals(dt);
  }
  renderer.render(scene, camera);
}
```

- **Kinesthetics**: Spring-damped chase camera (`pos.lerp(target, 1 - Math.exp(-8 * dt))`) clamped above `getHeight(x, z) + 1.4`; coyote time (`0.12s`), jump buffer (`0.12s`), impact hitstop (`45ms`), trauma shake, and knockback impulses.
- **Mobile Twin-Stick + Touch-Drag Camera**:
  - Left thumb zone: floating virtual joystick (`PointerEvent` tracked by `pointerId`, deadzone `0.14`) driving camera-relative movement.
  - Right screen zone: single-finger touch-drag orbits camera yaw/pitch (`touch-action: none; user-select: none`) plus thumb-reachable `>= 56px` action buttons (`Jump`, `Attack`/`Boost`, `Dash`).
  - Desktop parity: WASD/Arrows, Space, Shift, Mouse/Q/E yaw, `P` pause, `R` restart.

## 4. Procedural Web Audio & Mobile 60fps GPU Budget

- **Zero-Asset Web Audio SFX**: Lazily resume `AudioContext` on first gesture; synthesize footsteps (bandpass noise), swings/lasers (swept oscillators), hits (sub-sine thump + noise snap), and chimes through a master `DynamicsCompressorNode` + HUD mute toggle.
- **60fps Mobile Budget**:
  - Clamp `renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))`.
  - Keep draw calls `< 120` via `THREE.InstancedMesh` for foliage, rocks, debris, and projectiles.
  - Zero per-frame `new THREE.Vector3()`/geometry allocations inside `requestAnimationFrame`; reuse pooled objects, dispose on reset, handle `resize` cleanly, and keep HUD overlays under 15% of viewport area.
