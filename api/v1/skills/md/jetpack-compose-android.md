---
name: jetpack-compose-android
description: Build jank-free Android apps with Jetpack Compose, unidirectional state flow, Material 3 tokens, and proper lifecycle scoping.
license: MIT
---
# Jetpack Compose & Material 3

## Objective
Craft smooth, maintainable Android UIs with predictable state management and zero unnecessary recompositions.

## Playbook
1. **Unidirectional Data Flow**:
   - Expose immutable `StateFlow<UiState>` from ViewModels, collect via `collectAsStateWithLifecycle()`, and hoist state out of reusable UI composables.
2. **Recomposition Performance**:
   - Supply stable `key` lambdas on `LazyColumn`/`LazyRow` items, derive computed values with `remember`/`derivedStateOf`, and keep heavy I/O on `Dispatchers.IO`.
3. **Edge-to-Edge & Accessibility**:
   - Respect `imePadding()` and `navigationBarsPadding()`, enforce 48dp minimum touch targets, and provide `contentDescription` for meaningful icons.
4. **Modular Theming**:
   - Centralize brand colors, typography, and shapes in `MaterialTheme` tokens so Light and Dark modes render cleanly across every sheet and dialog.
