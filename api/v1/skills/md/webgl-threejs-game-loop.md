---
name: webgl-threejs-game-loop
description: "Build self-contained 60fps Three.js 3D and HTML5 Canvas 2D games with procedural Web Audio SFX and mobile touch controls."
category: frontend
user-invocable: true
---
# 2D & 3D WebGL Game Engineering

## Rules
1. Clamp `dt = Math.min((now - last) / 1000, 0.05)` to prevent tunneling on tab switches and cap `devicePixelRatio` at `2`.
2. Generate procedural textures, meshes, and `AudioContext` SFX in code so games run 100% offline with zero broken asset URLs.
3. Always include responsive on-screen touch controls (`pointerdown`/`pointermove`, `touch-action: none`) alongside WASD/Arrow keyboard controls.
