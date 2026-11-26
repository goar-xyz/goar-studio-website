---
name: canvas-2d-game-loop
description: Architect deterministic fixed-timestep 2D browser games with sprite animations, hitboxes, Web Audio SFX, and mobile touch controls.
license: MIT
---
# 2D Canvas & Phaser Game Loops

## Objective
Deliver juicy, responsive 2D web and mobile games with predictable physics regardless of display refresh rate.

## Playbook
1. **Fixed-Timestep Simulation**:
   - Separate `update(dt)` (fixed 60Hz accumulator, clamped delta <= 50ms) from `render(alpha)` so physics behaves identically on 60Hz and 120Hz screens.
2. **Game Feel & Feedback**:
   - Add coyote time, input buffering, subtle screen shake, hit-stop frames, particle bursts, and synthesized Web Audio sound effects unlocked on first gesture.
3. **Responsive Scaling & Controls**:
   - Scale the logical canvas cleanly to viewport aspect ratios and include both keyboard bindings and ergonomic on-screen touch controls for mobile play.
4. **Clean State Machine**:
   - Structure clear `TITLE -> PLAYING -> PAUSED -> GAME_OVER` transitions with instant zero-reload restart and persisted high scores.
