---
name: goar-jsdelivr-cdn-libraries-and-apis
description: "Authoritative catalog of verified jsDelivr CDN ESM/UMD libraries (Three.js, Phaser, PixiJS, GSAP, Motion, ECharts, Chart.js, D3, MapLibre, Tone.js, Lucide, Phosphor) paired with Goar's 61 zero-key live APIs and 60 official MCP servers for rich zero-build web apps."
short-description: "Verified jsDelivr CDN libraries, ESM import maps & live API wiring"
when-to-use: "Whenever building interactive web apps, dashboards, charts, maps, audio tools, rich animations, 2D/3D visualizations, or API-powered apps inside Goar Studio"
allowed-tools: connector_discover_and_install, create_project_file, edit_project_file, read_project_file, publish_app_hub
triggers: jsdelivr, cdn, library, api, chart, dashboard, map, audio, animation, gsap, three.js, echarts, d3, lucide, tone.js, leaflet, maplibre, live data, weather, crypto, finance
user-invocable: true
disable-model-invocation: false
category: frontend
modes: build, ask, interactive
---
# Goar Master Skill: Verified jsDelivr CDN Libraries & Live API Integration

Goar Studio builds zero-bundler, instant-launch web apps and 3D worlds that run natively inside Android WebView and desktop browsers. Using **pinned jsDelivr CDN modules** (`https://cdn.jsdelivr.net/npm/<pkg>@<ver>/...`) lets every generated app tap into studio-grade engines without fragile build steps or hand-rolling crude SVGs from scratch.

---

## 1. Verified jsDelivr CDN Library Registry (Always Pin Exact Versions)

Never use unpinned `@latest` tags or guess file paths. Use these verified jsDelivr endpoints:

### 3D, Shaders & Physics
- **Three.js (ESM)**:
  - Core: `https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.module.js`
  - Addons (`OrbitControls`, `EffectComposer`, `UnrealBloomPass`, `GLTFLoader`, `Water`, `Sky`): `https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/`
- **Cannon-es (3D rigid body physics)**: `https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js`
- **Simplex Noise (Procedural terrain & textures)**: `https://cdn.jsdelivr.net/npm/simplex-noise@4.0.3/dist/esm/simplex-noise.js`

### 2D Games & Interactive Canvas
- **Phaser 3**: `https://cdn.jsdelivr.net/npm/phaser@3.88.2/dist/phaser.esm.js`
- **PixiJS 8**: `https://cdn.jsdelivr.net/npm/pixi.js@8.9.1/dist/pixi.mjs`
- **KAPLAY (Kaboom successor)**: `https://cdn.jsdelivr.net/npm/kaplay@3001.0.19/dist/kaplay.mjs`
- **Matter.js (2D physics)**: `https://cdn.jsdelivr.net/npm/matter-js@0.20.0/+esm`

### Motion, Scroll & Tactile Effects
- **GSAP 3**: `https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/gsap.min.js`
  - ScrollTrigger: `https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/ScrollTrigger.min.js`
- **Motion One**: `https://cdn.jsdelivr.net/npm/motion@12.4.7/+esm`
- **Lenis (Smooth inertial scroll)**: `https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js`
- **Canvas Confetti**: `https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/+esm`

### Data Visualization, Financial Charts & Maps
- **Apache ECharts 5** (Rich animated dashboards, gauges, candlestcks, heatmaps): `https://cdn.jsdelivr.net/npm/echarts@5.6.0/dist/echarts.esm.min.js`
- **Chart.js 4**: `https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js`
- **D3 v7**: `https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm`
- **Lightweight Charts (TradingView-grade financial charts)**: `https://cdn.jsdelivr.net/npm/lightweight-charts@4.2.2/dist/lightweight-charts.standalone.production.js`
- **Leaflet (Interactive maps)**:
  - JS: `https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js`
  - CSS: `https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css`
- **MapLibre GL JS (Vector 3D maps)**:
  - JS: `https://cdn.jsdelivr.net/npm/maplibre-gl@5.1.0/dist/maplibre-gl.js`
  - CSS: `https://cdn.jsdelivr.net/npm/maplibre-gl@5.1.0/dist/maplibre-gl.css`

### Procedural Audio, Music & Sound Design
- **Tone.js (Web Audio synth & adaptive music)**: `https://cdn.jsdelivr.net/npm/tone@15.0.4/build/Tone.js`
- **Howler.js**: `https://cdn.jsdelivr.net/npm/howler@2.2.4/dist/howler.min.js`

### Icons, Markdown, Math & Sketch Graphics
- **Lucide Icons**: `https://cdn.jsdelivr.net/npm/lucide@0.475.0/dist/umd/lucide.min.js`
- **Phosphor Icons Web**: `https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/index.js`
- **Marked (Markdown renderer)**: `https://cdn.jsdelivr.net/npm/marked@15.0.7/marked.min.js`
- **Rough.js (Hand-drawn diagrams)**: `https://cdn.jsdelivr.net/npm/roughjs@4.6.6/bundled/rough.esm.js`
- **KaTeX (Math rendering)**: `https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.js`

---

## 2. Offline Resilience & CDN Fallback Pattern (Mandatory for Android)

When a user opens a saved app on an airplane with no signal, a bare CDN script can fail unless guarded cleanly:
1. Always show a graceful **offline fallback UI or cached state** if `import(...)` fails or `navigator.onLine === false`.
2. Cache fetched API responses in `localStorage` with a timestamp (`stale-while-revalidate` pattern) so dashboards render real data in `0ms` on reopen and refresh silently when online!

```js
async function fetchWithCache(key, url, ttlMs = 300_000) {
  const cached = JSON.parse(localStorage.getItem(key) || 'null');
  if (cached && Date.now() - cached.ts < ttlMs) return cached.data;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
    return data;
  } catch (err) {
    if (cached) return cached.data; // Serve cached data cleanly offline
    throw err;
  }
}
```

---

## 3. Verified Live Zero-Key APIs (CORS-Friendly, Instant Real Data)

Pair jsDelivr visual engines with real live data — **never fake hardcoded JSON when a live zero-key endpoint exists**:

| Use Case | Verified Zero-Key Endpoint |
|---|---|
| **Weather & Hourly Forecast** | `https://api.open-meteo.com/v1/forecast?latitude=-33.87&longitude=151.21&current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m` |
| **City Geocoding** | `https://geocoding-api.open-meteo.com/v1/search?name=Tokyo&count=5` |
| **Air Quality & UV** | `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=-33.87&longitude=151.21&current=european_aqi,pm2_5,uv_index` |
| **Live Crypto Prices** | `https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT` or `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true` |
| **Live Forex Rates** | `https://api.frankfurter.app/latest?from=USD&to=AUD,EUR,GBP,JPY` |
| **Global Earthquakes** | `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&limit=20&minmagnitude=4.0` |
| **Scholarly Papers** | `https://api.openalex.org/works?search=robotics&per-page=10` |
| **Wikipedia Summaries** | `https://en.wikipedia.org/api/rest_v1/page/summary/Great_Barrier_Reef` |
| **Books & Covers** | `https://openlibrary.org/search.json?q=architecture&limit=10` |
| **Countries & Flags** | `https://restcountries.com/v3.1/all?fields=name,capital,population,region,flags` |
| **Public Holidays** | `https://date.nager.at/api/v3/PublicHolidays/2026/AU` |
| **Nutrition & Barcodes** | `https://world.openfoodfacts.org/api/v2/product/737628064502.json` |
| **SpaceX & NASA** | `https://api.spacexdata.com/v4/launches/latest` / `https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY` |

## 4. Authenticated Services (MCP-First Rule)
Whenever the user's app or workflow touches **GitHub, Notion, Linear, Stripe, Figma, Cloudflare, Supabase, Vercel, Neon, PostHog, Slack, Canva, Miro, Square, ClickUp, Asana, HubSpot, Dropbox, Box, or Sentry**, ALWAYS call `connector_discover_and_install` first to connect via the vendor's **Official Remote MCP** instead of asking users to manually paste raw REST headers.
