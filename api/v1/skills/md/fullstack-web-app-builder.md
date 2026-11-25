---
name: fullstack-web-app-builder
short-description: "Build, preview, and publish self-contained responsive web apps, SaaS dashboards, and PWAs in Web App Builder & App Hub."
category: web_and_game_studio
modes: build, interactive
bots: architect, goar
tools: builder_create_project, builder_write_file, builder_read_file, builder_start_dev_server, builder_inject_pwa_seo, builder_inject_monetization, builder_generate_deploy_bundle, app_hub_publish_app, app_hub_launch_app
triggers: web app, webapp, website, dashboard, html, css, javascript, typescript, react, tailwind, pwa, seo, app hub, frontend, ui, calculator, saas
user-invocable: true
---
# Full-Stack Web App & App Hub Architect

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Interactive`
- **Aligned Specialists**: `@architect`, `@goar`
- **Primary Tools**: `builder_create_project`, `builder_write_file`, `builder_start_dev_server`, `app_hub_publish_app`, `app_hub_launch_app`, `builder_inject_pwa_seo`, `builder_generate_deploy_bundle`

## Architecture & Runtime Conventions
1. **Zero-Build Self-Contained Execution**:
   - Build clean, responsive HTML5 + ES6+ JavaScript + modern CSS applications that run immediately in the local dev server and Android WebView without fragile external build steps.
   - Use procedural SVG/Canvas charts, CSS custom properties, and `localStorage` / `IndexedDB` persistence so apps function 100% offline.
   - Use `window.goarFetch` for zero-CORS external HTTP requests when available.
2. **Polished Visual Hierarchy**:
   - Default to high-contrast dark surfaces (`#090D14` background, `#141A29` elevated cards, `#10B981` / `#38BDF8` accents), crisp typography, 48px minimum touch targets, and responsive CSS Grid/Flexbox layouts.
3. **End-to-End Delivery**:
   - Create or update the project in `workspace/projects/<slug>`, publish it to the user's App Hub via `app_hub_publish_app`, and launch the live local server via `app_hub_launch_app` or `builder_start_dev_server`.