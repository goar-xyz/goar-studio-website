---
name: android-jetpack-compose-glass-ui
description: "Build high-contrast monochrome frosted-glass Android UIs in Jetpack Compose with Haze blur, edge-to-edge insets, and stable LazyColumn rendering."
category: mobile
user-invocable: true
---
# Monochrome Frosted-Glass Jetpack Compose UI

## Guidelines
1. Anchor dark mode on pure Obsidian (`#060608` background, `#0F0F13` surface, `#16161B` elevated cards) and light mode on clean off-white (`#FAFAFB`).
2. Keep borders neutral hairlines (`1.dp`) with crisp contrast — avoid decorative color blobs or unnecessary gradient overlays.
3. Pass stable keys on `LazyColumn`/`LazyVerticalGrid`, hoist `HazeState`, and isolate frequently changing state reads inside narrow composable scopes.
