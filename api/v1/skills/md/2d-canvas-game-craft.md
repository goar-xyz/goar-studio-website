---
name: 2d-canvas-game-craft
description: "Crisp HTML5 Canvas2D and Phaser 3 2D game engineering for Goar Studio: DPR-scaled rendering, delta-clamped fixed-timestep loop, hitstop/screen-shake/particles, responsive touch & virtual d-pad controls, procedural Web Audio synthesis, and deterministic HUD/restart state machine."
short-description: "HTML5 Canvas2D & Phaser 3 2D game loops, game juice, touch controls & Web Audio"
when-to-use: "When building or upgrading 2D arcade games, platformers, top-down shooters, puzzle games, roguelikes, endless runners, or Phaser 3 experiences"
allowed-tools: game_create_modular_cartridge, game_list_modular_starters, game_studio_create_project, game_studio_update_scene, builder_write_file, builder_read_file, builder_start_dev_server, app_hub_publish_app, open_webview
triggers: 2d game, canvas2d, canvas game, phaser, platformer, arcade, shooter, roguelike, sprite, tilemap, hitstop, pixel art, puzzle game, endless runner
user-invocable: true
disable-model-invocation: false
category: apps_and_games
modes: build, interactive
---
# 2D Canvas & Phaser Game Craft Playbook

Build responsive, tactile 2D games with crisp Retina/HiDPI rendering, rock-solid physics, juicy tactile feedback, and instant restart loops on both mobile touchscreens and desktop keyboards.

## 1. Engine Selection & Goar Modular Scaffolding

- **Default to Native HTML5 Canvas2D** for zero-dependency offline reliability and sub-100ms startup. Scaffold cleanly with `game_create_modular_cartridge(slug, title, dimension="2d", genre, accent_hex)` and customize `config.js`, `levels.js`, `entities.js`, and `game.js` via `builder_write_file`.
- **Use Phaser 3** (`https://cdn.jsdelivr.net/npm/phaser@3.88.2/dist/phaser.min.js`) when the user specifically asks for Phaser scenes, tilemaps, or Arcade/Matter physics; guard CDN load failure with a clear offline notice or fallback renderer.

## 2. HiDPI Canvas Setup & Delta-Clamped Fixed Timestep

Never hardcode unscaled canvas pixels or multiply movement by unclamped frame deltas (switching tabs causes giant tunnel-through jumps).

```js
function resizeCanvas(canvas, ctx) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // For pixel art, disable smoothing: ctx.imageSmoothingEnabled = false;
}

const FIXED_DT = 1 / 60;
let accum = 0, lastTs = performance.now();
function loop(ts) {
  requestAnimationFrame(loop);
  const rawDt = Math.min((ts - lastTs) / 1000, 0.05);
  lastTs = ts;
  if (state.phase === 'playing') {
    if (state.hitstop > 0) {
      state.hitstop = Math.max(0, state.hitstop - rawDt);
    } else {
      accum += rawDt;
      while (accum >= FIXED_DT) {
        updateFixed(FIXED_DT);
        accum -= FIXED_DT;
      }
    }
  }
  render(ctx, viewW, viewH);
}
```

- **Pause on Tab Hide**: Listen to `document.addEventListener('visibilitychange', ...)` to reset `lastTs` and auto-pause active gameplay so players never return to an instant death.

## 3. Collision, Physics & Tactile Game Juice

- **Generous Player-Favorable Hitboxes**:
  - Shrink player hurtboxes by `15–22%` relative to visual sprites; slightly expand collectible pickup radii. Near-misses feel heroic; unfair grazing deaths feel broken.
  - Separate axis resolution for tile/AABB platformers: resolve horizontal X movement + wall clamps first, then vertical Y movement + ground/ceiling snaps to eliminate corner snagging.
- **Platformer & Action Feel Checklist**:
  - **Coyote Time** (`0.11s` grace after walking off a ledge) + **Jump Buffer** (`0.12s` pre-landing queue) + **Variable Jump Height** (cut upward velocity by `0.45x` on early button release).
  - **Hitstop** (`0.035–0.06s` simulation freeze on melee hits/explosions) paired with decaying **trauma screen shake** (`offset = maxShake * trauma * trauma * rand(-1,1)`).
  - **Pooled Particles & Trails**: Ring-buffer 150–300 pooled particle objects (sparks, dust puffs on landing, muzzle flash, damage numbers) with zero per-frame object churn.
  - **Visual Readability**: Distinct high-contrast figure/ground separation — muted atmospheric background parallax layers, crisp outlined or rim-lit foreground entities, white flash frames (`flashTimer = 0.07s`) on enemy hit.

## 4. Responsive Touch Controls & Desktop Parity

- Lock canvas gesture defaults (`touch-action: none; user-select: none; -webkit-user-select: none`).
- Adapt controls to genre:
  - **Platformer / Action**: Left thumb directional pads or floating analog stick + right thumb `Jump` / `Action` buttons (`>= 56px`, translucent with high-contrast icons).
  - **Arcade / Shooter / Runner**: Direct pointer-drag / tap-to-act with generous offset above the finger so the thumb never occludes the player avatar.
- Track multi-touch cleanly using `PointerEvent.pointerId` maps (allowing simultaneous move + jump/shoot). Support `WASD`, `Arrow` keys, `Space`, `P`/`Escape` pause, and `R` instant restart on desktop.

## 5. Procedural Web Audio & State Machine Hygiene

- **Clean Finite State Machine**: `title` -> `playing` -> `paused` / `gameover` -> `playing`.
  - Every `restartGame()` call MUST deterministically reset score, lives, timers, velocity, camera shake, entity pools, particle arrays, and input latch states — zero leftover bullets or stuck keys.
  - Persist `highScore` via safe `localStorage` wrapper.
- **Synthesized Web Audio**:
  - Unlock `AudioContext` on first pointer/key event. Craft distinct percussive/melodic micro-sounds (jump chirp, coin double-tone, laser sweep, filtered noise explosion, boss warning pulse) with short envelopes (`0.03–0.22s`) and a visible mute toggle in the top HUD bar.
