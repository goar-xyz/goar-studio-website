---
name: flutter-clean-architecture
description: Structure scalable cross-platform Flutter apps with layered state management, responsive breakpoints, and widget tests.
license: MIT
---
# Flutter Clean UI & Architecture

## Objective
Ship responsive, maintainable Flutter applications across mobile, tablet, and web with clear separation between UI, logic, and data.

## Playbook
1. **Layered Boundaries**:
   - Separate repositories/services (data), notifiers/controllers (state), and dumb widgets (presentation) so business logic is unit-testable without UI pumps.
2. **Responsive Layouts**:
   - Adapt navigation and grid columns cleanly using `LayoutBuilder` and `MediaQuery.sizeOf(context)`, avoiding hardcoded pixel widths that cause RenderFlex overflows.
3. **Widget Performance**:
   - Mark immutable widgets `const`, use `ListView.builder` for long feeds, and isolate animated subtrees with `RepaintBoundary` when profiling shows heavy repaints.
4. **Verification**:
   - Run `dart analyze`, `flutter test`, and widget tests covering loading, empty, and error states before every release.
