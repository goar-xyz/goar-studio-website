---
name: threejs-webgl-scenes
description: Build responsive 60fps Three.js 3D experiences and games with PBR lighting, OrbitControls, instancing, and WebGL cleanup.
license: MIT
---
# Three.js 3D & Interactive WebGL

## Objective
Create high-craft 3D scenes and browser games that render smoothly on mobile GPUs without memory leaks or frame drops.

## Playbook
1. **Renderer & Lighting Baseline**:
   - Configure `ACESFilmicToneMapping`, clamp `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`, and balance hemisphere + directional key/rim lights.
2. **Performance & Instancing**:
   - Use `InstancedMesh` for repeated props, bake static geometry, avoid per-frame allocations inside `requestAnimationFrame`, and pause loops when hidden.
3. **Responsive Controls & Touch**:
   - Support touch drag, pinch zoom, and keyboard controls with clamped camera bounds and crisp HUD overlays.
4. **Lifecycle Cleanup**:
   - Dispose geometries, materials, textures, and resize observers cleanly on unmount so WebGL contexts never leak.
