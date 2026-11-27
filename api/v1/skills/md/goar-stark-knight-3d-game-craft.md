---
name: goar-stark-knight-3d-game-craft
description: "Build AAA-atmosphere 3D open-world exploration, third-person action, and 2D/2.5D browser games modeled on StarKnightt/island craftsmanship — custom GLSL ocean & sky shaders, procedural terrain biomes, InstancedMesh foliage wind, continuous day/night & weather cycles, procedural Web Audio spatial soundscapes, mobile touch joysticks, and 60fps Android WebView budgets."
short-description: "StarKnightt/island-grade 3D worlds, shaders, foliage, audio & juicy games"
when-to-use: "Whenever building any 3D game, open-world island/exploration scene, Three.js experience, 2D/2.5D action game, dungeon crawler, shader art, or playable interactive cartridge"
allowed-tools: create_project_file, edit_project_file, read_project_file, game_create_modular_cartridge, publish_app_hub, web_app_build
triggers: game, 3d game, stark knight, island, three.js, webgl, webgpu, phaser, pixi, open world, shader, ocean, terrain, platformer, dungeon, rpg, shooter, racer, sandbox, playable
user-invocable: true
disable-model-invocation: false
category: design
modes: build, ask, interactive
---
# Goar Master Skill: StarKnightt-Grade 3D Worlds & Action Game Craft

Never ship a flat primitive cube on a green plane with default lights. Every game built in Goar Studio must achieve **atmospheric, tactile, portfolio-grade craft** inspired by real-time browser showcases like **`StarKnightt/island`** (Three.js open-world exploration with dynamic ocean shaders, biome terrain, instanced rainforests, day/night sky & weather squalls, and surface-reactive procedural audio).

---

## 1. Verified jsDelivr ESM Import Map (Zero-Build Browser & Android WebView Ready)

Always pin exact versions via **jsDelivr** so games boot cleanly in Android WebView & desktop browsers with zero bundler required:

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/"
  }
}
</script>
```

For 2D / 2.5D action games (dungeon crawlers, platformers, arcade shooters), use verified jsDelivr builds:
- **Phaser 3**: `https://cdn.jsdelivr.net/npm/phaser@3.88.2/dist/phaser.esm.js`
- **PixiJS 8**: `https://cdn.jsdelivr.net/npm/pixi.js@8.9.1/dist/pixi.mjs`
- **KAPLAY**: `https://cdn.jsdelivr.net/npm/kaplay@3001.0.19/dist/kaplay.mjs`
- **Cannon-es (3D Physics)**: `https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js`
- **Simplex Noise**: `https://cdn.jsdelivr.net/npm/simplex-noise@4.0.3/dist/esm/simplex-noise.js`

---

## 2. Modular Cartridge Architecture (Mandatory Separation)

Never dump 2,000 lines of unstructured spaghetti into one `<script>` tag. Split every game cleanly into single-responsibility modules:
1. `index.html` — Viewport (`viewport-fit=cover`, `user-scalable=no`), import map, minimal translucent HUD (compass/minimap, time-of-day indicator, crisp icon buttons), dual-thumb touch controls overlay (auto-shown on touch devices).
2. `config.js` — Deterministic seed, biome elevation thresholds, lighting keyframes (dawn/noon/golden-hour/night), weather parameters, physics constants, mobile/desktop quality budgets.
3. `world.js` — Seeded fBM / simplex heightmap generator, slope-based biome splatting (underwater sand → wet shoreline → dry beach → lush grass/rainforest → basalt cliff face → summit rock), landmark placement (lighthouse, stilt pier, ruins, waterfall basin).
4. `shaders.js` — Custom GLSL vertex/fragment materials:
   - **Dynamic Ocean**: Multi-octave Gerstner wave displacement, Fresnel sky reflection, depth-based absorption (`deep indigo -> turquoise shallows`), animated shoreline foam band where `terrainHeight` nears `seaLevel`, specular sun glitter.
   - **Atmospheric Sky Dome**: Physically inspired Rayleigh/Mie horizon glow driven by normalized `sunDir`, smooth starfield fade at night, drifting procedural cloud bands.
   - **Instanced Foliage Wind**: `onBeforeCompile` vertex hook applying world-space sinusoidal wind gust + micro leaf flutter weighted by vertex Y height (zero CPU matrix updates per frame!).
5. `audio.js` — Pure **Web Audio API** procedural spatial soundscape (zero external `.mp3` dependencies that 404!):
   - Filtered pink/brown noise waves with slow LFO amplitude modulation for **ocean surf** (volume scales inversely with distance to shoreline).
   - High-pass resonant wind gusts that rise with player elevation & storm intensity.
   - **Surface-reactive footsteps**: detect current biome under player (`sand` = soft low-pass brush, `water` = resonant splash burst, `rock` = crisp short click, `grass` = rustle) triggered on stride phase.
   - **Rain squall layer**: dense bandpass droplet noise + occasional distant low-pass thunder rumble.
6. `entities.js` — Third-person / first-person articulated character controller with smooth acceleration, coyote time, jump buffering, ground normal alignment, swimming buoyancy below `seaLevel`, and interactive world objects (campfires with flickering point lights, collectibles, NPCs, enemies with telegraphing & knockback).
7. `game.js` — Fixed-timestep simulation (`FIXED_DT = 1 / 60`, clamped `dt <= 0.05`), spring-damped orbit/follow camera with terrain collision prevention, weather state machine, and clean `dispose()` lifecycle.

---

## 3. StarKnightt/island Visual Pillars (Required Quality Bar)

### A. Lighting, Tone Mapping & Color Pipeline
- Always configure renderer with:
  ```js
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  ```
- Never use pure black ambient light. Combine `THREE.HemisphereLight(skyColor, groundBounceColor, intensity)` + directional sun with tight shadow frustum following the player (`shadow.camera` snapped to texel grid to eliminate shadow swimming!).
- Add exponential distance fog (`THREE.FogExp2`) whose color tracks the live horizon color every frame so distant sea and cliffs dissolve atmospherically into the sky.

### B. Multi-Biome Procedural Terrain with Vertex Colors + Slope Splatting
Compute both `height(x, z)` and analytical surface slope `normal.y`:
- `h < -0.4`: Deep seafloor silt (`#1b3544`)
- `-0.4 <= h < 0.35`: Wet shoreline sand (`#9b8562`, low roughness `0.28` for wet sheen!)
- `0.35 <= h < 2.2`: Dry sun-warmed beach (`#d7c39a`, roughness `0.88`)
- `normal.y < 0.68`: Steep volcanic basalt cliffs (`#46444a` with strata bands from `sin(y * 1.4)`)
- `h >= 2.2 && normal.y >= 0.68`: Layered tropical grass / moss (`#3f6d3b` → `#2b532c` with fBM color variation)
- Always bake subtle **ambient occlusion** into vertex colors at concave crevices and beach-cliff intersections.

### C. High-Density Instanced Vegetation (`THREE.InstancedMesh`)
- Populate **800–2,500** palm trunks, frond clusters, ferns, boulders, and grass tufts using **only 4–8 `InstancedMesh` draw calls** (NEVER individual `THREE.Mesh` objects per tree!).
- Reject placements below `seaLevel + 1.2`, on steep cliffs (`normal.y < 0.78`), or inside cleared landmark radii (village/path/lighthouse).
- Apply per-instance scale jitter (`0.75..1.35`), random Y rotation, subtle tilt toward slope normal, and per-instance color tint (`setColorAt`) so no two trees look identical.

### D. Continuous Day/Night & Dynamic Weather State Machine
- Drive time with a smooth scalar `timeOfDay` (`0..1`, default starting at golden-hour `0.28` or crisp morning `0.34` so the first frame is IMMEDIATELY breathtaking!).
- Provide a subtle HUD slider/toggle to scrub time-of-day or trigger a rain squall on demand.
- Weather squalls smoothly interpolate `stormFactor` (`0..1`): clouds darken, fog thickens, ocean wave amplitude rises `+45%`, wind speed doubles, instanced rain streaks spawn around the camera, and ambient rain audio swells smoothly.

### E. Tactile Game Feel & Mobile-First Controls
- **Desktop**: `WASD` / Arrows move, `Shift` sprint, `Space` jump/swim up, mouse drag or pointer-lock camera look, `E` interact.
- **Mobile Android WebView (MANDATORY)**:
  - Left thumb: floating dynamic virtual joystick (appears where the thumb lands or anchored bottom-left with clean frosted glass ring).
  - Right half drag: smooth camera orbit look with inertia damping.
  - Bottom-right crisp circular touch buttons: Jump / Action / Sprint (48×48dp minimum touch targets, `touch-action: none` on canvas so page never scrolls or zooms!).
- **Action / Combat Juice (for action/arcade/dungeon games)**:
  - `45–70ms` hitstop freeze-frame on heavy impacts.
  - Trauma-based camera screen shake (`trauma² * maxOffset`) with fast exponential decay.
  - Anticipation wind-up frames + glowing slash trails + GPU/pooled particle bursts + crisp floating damage/combo popups.
  - First-frame title overlay that fades seamlessly INTO the live animated 3D world (never a dead black screen waiting for start!).

---

## 4. Mobile GPU & Performance Budgets (Android WebView 60fps Gate)
- Keep total draw calls **< 60** on mobile (`InstancedMesh` + merged static architecture).
- Cap shadow map size to `1024×1024` on touch/mobile viewports (`2048×2048` on desktop).
- Pool all particles, projectiles, and temporary `THREE.Vector3` / `THREE.Quaternion` / `THREE.Matrix4` objects outside the `requestAnimationFrame` loop — **zero per-frame heap allocations** in hot update paths!
- Handle `resize` cleanly (`camera.aspect`, `renderer.setSize`) and pause audio/loop cleanly on `visibilitychange`.

## 5. Pre-Ship Self-Verification Checklist
Before handing any game back to the user:
1. Verify **zero console errors**, **zero missing asset 404s**, and **zero unpinned `latest` CDN URLs**.
2. Confirm the **first rendered frame** shows rich atmospheric lighting, horizon fog, foreground interest, and clear controls — never an empty void or unlit primitives.
3. Confirm both **touch controls** (Android portrait & landscape) AND **keyboard/mouse controls** work cleanly with zero scroll bleed.
4. Publish cleanly to Goar's **App Library** (`publish_app_hub`) so the user can launch it full-screen immediately.
