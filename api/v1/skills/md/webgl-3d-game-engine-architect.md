---
name: webgl-3d-game-engine-architect
short-description: "Build self-contained 3D WebGL (Three.js), Phaser 3 2D WebGL, and HTML5 Canvas physics games with Web Audio synthesis and optional Playgama Bridge SDK."
category: web_and_game_studio
modes: build, interactive
bots: architect, muse
tools: game_studio_list_projects, game_studio_create_project, game_studio_update_scene, app_hub_publish_app, app_hub_launch_app
triggers: game, 3d, 2d, webgl, threejs, three.js, phaser, playgama, physics, arcade, platformer, shooter, racing, voxel, canvas, shader, web audio, synth
user-invocable: true
---
# 2D & 3D WebGL Game Engine Architect (Three.js • Phaser 3 • Canvas • Playgama SDK)

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Interactive`
- **Aligned Specialists**: `@architect`, `@muse`
- **Primary Tools**: `game_studio_create_project`, `game_studio_update_scene`, `game_studio_list_projects`, `app_hub_publish_app`, `app_hub_launch_app`

## Self-Contained Procedural Engine Rules
1. **Engine Selection & Zero Broken External Assets**:
   - **3D WebGL**: Use Three.js r128 (`THREE.Scene`, `THREE.PerspectiveCamera`, `THREE.WebGLRenderer`, `UnrealBloomPass`, procedural meshes/materials/lighting).
   - **Phaser 3 (Optional 2D WebGL)**: Load `https://cdn.jsdelivr.net/npm/phaser@3.87.0/dist/phaser.min.js`, generate crisp procedural textures via `this.make.graphics().generateTexture(...)` inside `preload()`/`create()`, and drive physics with `physics: { default: 'arcade' }` or `'matter'`.
   - **HTML5 Canvas 2D**: Zero-dependency deterministic `<canvas>` physics, collision resolution, and particle emitters.
   - Never rely on dead external sprite PNGs or MP3 URLs.
2. **Optional Playgama Bridge SDK (`@playgama/bridge`)**:
   - When Playgama SDK is enabled on a project (or requested by the user), load `https://cdn.jsdelivr.net/npm/@playgama/bridge@1.23.0/dist/playgama-bridge.min.js` with a safe offline `window.bridge` fallback shim so the game always boots inside offline Android WebViews.
   - Call `await bridge.initialize()`, then `bridge.platform.sendMessage('game_ready')` once the first playable frame renders; wire `bridge.storage` (with `localStorage` fallback) for high scores/saves, `bridge.leaderboards` for score submission, and mute Web Audio automatically when `bridge.advertisement` interstitial/rewarded states or visibility changes fire.
3. **Procedural Web Audio Synthesizer**:
   - Synthesize all sound effects (lasers, impacts, thrusters, pickups) and background arpeggios dynamically using the standard browser `AudioContext` (`createOscillator`, `createGain`, `createBiquadFilter`).
4. **Dual Mobile Touch & Desktop Controls at 60 FPS**:
   - Always include responsive on-screen touch controls (virtual joystick / action buttons with `pointerdown`/`pointermove`/`pointerup` and `touch-action: none`) alongside keyboard (`WASD`/Arrows/Space) and mouse support, clamping `devicePixelRatio` to `Math.min(window.devicePixelRatio, 2)`.