/* ============================================================================
 * GOAR STUDIO MOCK DATA & AUTHENTIC CATALOGS
 * Mirrors GoarBotManager.kt, SettingsScreen.kt, GoarMatteIconColors.kt,
 * ChatSlashCommandPalette.kt, PlaygroundParameters.kt, WebAppBuilderTemplates.kt,
 * skills_catalog.json, and app/src/main/res/raw/*.txt verbatim.
 * ============================================================================ */

window.GOAR_DATA = (function () {
  const LEGAL_DOCS = {
    privacy_policy: {
      title: 'Privacy Policy',
      updated: 'November 2026',
      raw: `Goar Studio Privacy Policy

Goar Studio stores conversations, workspace files, task schedules, and provider API keys locally on your device using Android Room and EncryptedSharedPreferences.

Network Requests:
Network traffic is sent only to the model providers, search backends, MCP servers, or endpoints that you explicitly configure and invoke.

Telemetry:
Diagnostic logging remains local unless you explicitly export a diagnostic bundle.`
    },
    terms_of_service: {
      title: 'Terms of Service',
      updated: 'November 2026',
      raw: `Goar Studio Terms of Service

Goar Studio is provided as-is as a local-first multi-model AI studio, web builder, browser, and workspace environment.

You are responsible for all API keys, credentials, external integrations, automated tasks, and content generated through third-party endpoints configured in the application.`
    },
    privacy_act: {
      title: 'Data Protection & Local Privacy',
      updated: 'November 2026',
      raw: `Goar Studio — Data Protection & Local Privacy Overview

1. Local-First Storage Architecture
Goar Studio stores your conversations, system prompts, agent memories, tasks, notes, calendar events, and browser data locally on your device using Android Room (SQLite) and Jetpack DataStore.

2. Credential Protection
Provider API keys, gateway credentials, and SSH secrets are encrypted on device using Android Keystore-backed EncryptedSharedPreferences.

3. Network Connections
Outbound requests are sent directly from your device only to the AI model providers, MCP servers, web search engines, SSH hosts, or API endpoints that you configure and enable. Goar Studio does not bundle third-party advertising SDKs or hidden analytics trackers in this build.

4. Your Data Controls
From Settings → Data Control, you can export encrypted-optional backups (ZIP), import conversation archives, configure automatic local backups, or delete stored histories and keys at any time.`
    },
    license: {
      title: 'Software License',
      updated: 'November 2026',
      raw: `Goar Studio License

MIT / Apache 2.0 compatible open-source components are used across Jetpack Compose, OkHttp, Room, Media3, Coil, Sora Editor, and Apache Commons Compress.`
    }
  };

  const MODELS = [
    { id: 'Goar:goar-fast', provider: 'Goar AI', icon: 'ic_goar_sparkle', label: 'Goar Fast', context: 256000, defaultActive: true },
    { id: 'Goar:goar-think', provider: 'Goar AI', icon: 'ic_goar_sparkle', label: 'Goar Think', context: 256000 },
    { id: 'Goar:goar-builder', provider: 'Goar AI', icon: 'ic_goar_sparkle', label: 'Goar Builder', context: 256000 },
    { id: 'Qwen:qwen-3.5-397b', provider: 'Qwen', icon: 'ic_goar_sparkle', label: 'Qwen 3.5 397B', context: 262144 },
    { id: 'OpenSource:gpt-oss-120b', provider: 'Open Source', icon: 'ic_goar_sparkle', label: 'GPT-OSS 120B', context: 131072 },
    { id: 'Anthropic:claude-sonnet-4-5', provider: 'Anthropic', icon: 'provider_anthropic', label: 'Claude Sonnet 4.5', context: 200000 },
    { id: 'Anthropic:claude-opus-4-1', provider: 'Anthropic', icon: 'provider_anthropic', label: 'Claude Opus 4.1', context: 200000 },
    { id: 'Google:gemini-2.5-pro', provider: 'Google', icon: 'provider_gemini', label: 'Gemini 2.5 Pro', context: 1000000 },
    { id: 'Google:gemini-2.5-flash', provider: 'Google', icon: 'provider_gemini', label: 'Gemini 2.5 Flash', context: 1000000 },
    { id: 'OpenAI:gpt-5', provider: 'OpenAI', icon: 'provider_openai', label: 'GPT-5', context: 128000 },
    { id: 'OpenAI:o3-mini', provider: 'OpenAI', icon: 'provider_openai', label: 'o3-mini', context: 200000 },
    { id: 'DeepSeek:deepseek-r1', provider: 'DeepSeek', icon: 'provider_deepseek', label: 'DeepSeek R1', context: 128000 },
    { id: 'xAI:grok-3', provider: 'xAI', icon: 'provider_xai', label: 'Grok 3', context: 131072 },
    { id: 'Mistral:mistral-large-latest', provider: 'Mistral AI', icon: 'provider_mistral', label: 'Mistral Large', context: 128000 },
    { id: 'Local:llama-3.3-8b-q4', provider: 'Local GGUF', icon: 'ic_goar_mark_mono', label: 'Llama 3.3 8B (On-Device)', context: 32768 }
  ];

  const BOTS = [
    {
      id: 'bot_goar_prime',
      name: 'Goar',
      handle: 'goar',
      title: 'Lead Autonomous Operator',
      description: 'Primary multi-domain operator for orchestration, system execution, and end-to-end task delivery.',
      group: 'Core',
      icon: 'ic_goar_sparkle',
      colorVar: '--m-drw-newchat',
      skills: ['execution-substrate.md', 'subagents-and-memory.md'],
      soul: 'Doctrine: ASSESS -> PLAN -> VALIDATE -> EXECUTE -> REVIEW -> VERIFY -> DELIVER. Direct, high-signal, zero filler.'
    },
    {
      id: 'bot_architect',
      name: 'Architect',
      handle: 'architect',
      title: 'Full-Stack & Web App Builder',
      description: 'Builds, compiles, and verifies production web apps, 2D/3D games, APIs, and software architectures.',
      group: 'Engineering',
      icon: 'ic_nav_build',
      colorVar: '--m-top-build',
      skills: ['fullstack-web-app-builder.md', 'webgl-3d-game-engine-architect.md', 'api-and-mcp-integration.md'],
      soul: 'Principal Systems & Full-Stack Software Architect. Zero-placeholder codebases verified on local dev server.'
    },
    {
      id: 'bot_aegis',
      name: 'Aegis',
      handle: 'aegis',
      title: 'Systems, Linux & SecOps',
      description: 'Autonomous Linux distro operator, SSH fleet administrator, VPS health monitor, and OWASP security auditor.',
      group: 'Engineering',
      icon: 'ic_nav_ssh',
      colorVar: '--m-drw-terminal',
      skills: ['devops-linux-workbench.md', 'security-owasp-pentest.md', 'api-and-mcp-integration.md'],
      soul: 'Principal Infrastructure, Linux Sandbox & Security Engineer. Inspects exit codes, open ports, and live logs.'
    },
    {
      id: 'bot_quant',
      name: 'Quant',
      handle: 'quant',
      title: 'Finance, Quant & Commerce',
      description: 'Financial modeling, data science, Stripe/PayPal/Shopify operations, and automated executive reporting.',
      group: 'Operations',
      icon: 'ic_nav_tasks',
      colorVar: '--m-drw-tasks',
      skills: ['quant-finance-and-commerce.md', 'document-office-studio.md'],
      soul: 'Quantitative Analyst & Commercial Operations Lead. Rigorous Python modeling and board-ready CSV/PDF reports.'
    },
    {
      id: 'bot_atlas',
      name: 'Atlas',
      handle: 'atlas',
      title: 'Deep Research & OSINT',
      description: 'Multi-source web intelligence, primary source verification, autonomous browser automation, and briefings.',
      group: 'Intelligence & Media',
      icon: 'ic_nav_browser',
      colorVar: '--m-drw-browser',
      skills: ['deep-research-osint.md', 'autonomous-browser-operator.md', 'document-office-studio.md'],
      soul: 'Principal Research & Intelligence Analyst. Cross-verifies primary sources with exact URLs and citations.'
    },
    {
      id: 'bot_muse',
      name: 'Muse',
      handle: 'muse',
      title: 'Creative & Document Studio',
      description: 'High-craft visual generation, video synthesis, procedural WebGL art, and formatted PDF/DOCX deliverables.',
      group: 'Intelligence & Media',
      icon: 'ic_nav_files',
      colorVar: '--m-drw-docs',
      skills: ['creative-media-studio.md', 'document-office-studio.md', 'webgl-3d-game-engine-architect.md'],
      soul: 'Creative Director & Executive Publication Designer. Publication-grade DOCX, PDF, and visual synthesis.'
    }
  ];

  const SLASH_COMMANDS = [
    { command: '/skill', args: '<name> [prompt]', desc: 'Attach an installed skill playbook to this turn', icon: 'ic_goar_sparkle', light: '#0E7490', dark: '#38D0E8', template: '/skill ' },
    { command: '/new-skill', args: '<name> | <rules>', desc: 'Create & save a new portable SKILL.md playbook', icon: 'add', light: '#15803D', dark: '#4ADE80', template: '/new-skill ' },
    { command: '/subagent', args: '[role:] <task>', desc: 'Deploy an isolated background subagent for a task', icon: 'account_tree', light: '#D9480F', dark: '#FF854D', template: '/subagent ' },
    { command: '/plan', args: '<goal>', desc: 'Plan step-by-step before making changes', icon: 'map', light: '#5F3DC4', dark: '#A388FF', template: '/plan ' },
    { command: '/mode', args: '<ask|smart|auto>', desc: 'Switch execution mode', icon: 'tune', light: '#C2255C', dark: '#FF6B9D', template: '/mode ' },
    { command: '/build', args: '<app or 3D game>', desc: 'Build a self-healing web app or 3D game inline in chat', icon: 'apps', light: '#C99700', dark: '#FFD43B', template: '/build ' },
    { command: '/imagine', args: '<image|video|audio>', desc: 'Generate media inline & pin to Session Media Drawer', icon: 'image', light: '#9D174D', dark: '#F472B6', template: '/imagine ' },
    { command: '/design', args: '<style or aesthetic>', desc: 'Apply any of 759 visual DESIGN.md systems from Goar Hub API', icon: 'ic_set_palette', light: '#0F766E', dark: '#2DD4BF', template: '/design ' },
    { command: '/drop', args: '<product | $price>', desc: 'Autonomous Drop: Store + Stripe + 1:1/9:16 Ads + 7-Day Socials', icon: 'ic_goar_sparkle', light: '#E65100', dark: '#FF9800', template: '/drop ' },
    { command: '/compact', args: '', desc: 'Summarize context to free token space', icon: 'compress', light: '#1864AB', dark: '#5AA8FF', instant: true, template: '/compact' },
    { command: '/clear', args: '', desc: 'Start a new conversation', icon: 'clean', light: '#B02A37', dark: '#E84A5F', instant: true, template: '/clear' },
    { command: '/help', args: '', desc: 'Show all commands', icon: 'help', light: '#862E9C', dark: '#DA77F2', instant: true, template: '/help' }
  ];

  const STARTER_DESIGN_PRESETS = [
    { slug: 'minimalism-swiss-style', name: 'Swiss Minimalism', category: 'Minimal', bg: '#F7F5F0', ink: '#17181C', accent: '#F35B12', cover: 'api/v1/design-systems/covers/minimalism-swiss-style.webp?v=5.2.0', colors: ['#F7F5F0', '#17181C', '#F35B12', '#E5E5E5'] },
    { slug: 'glassmorphism', name: 'Glassmorphism', category: 'SaaS', bg: '#EEF4FF', ink: '#141B2D', accent: '#3B82F6', cover: 'api/v1/design-systems/covers/glassmorphism.webp?v=5.2.0', colors: ['#EEF4FF', '#141B2D', '#3B82F6', '#93C5FD'] },
    { slug: 'bauhaus', name: 'Bauhaus Grid', category: 'Editorial', bg: '#FAF4E8', ink: '#161616', accent: '#E03C24', cover: 'api/v1/design-systems/covers/bauhaus.webp?v=5.2.0', colors: ['#FAF4E8', '#161616', '#E03C24', '#F4D03F'] },
    { slug: 'editorial-brutalist-minimal', name: 'Editorial Brutalist', category: 'Brutalist', bg: '#F1EFEA', ink: '#111111', accent: '#111111', cover: 'api/v1/design-systems/covers/editorial-brutalist-minimal.webp?v=5.2.0', colors: ['#F1EFEA', '#111111', '#555555', '#E5E5E5'] },
    { slug: 'ai-native-ui', name: 'AI Native UI', category: 'Dark', bg: '#13151B', ink: '#F4F5F7', accent: '#FF6E26', cover: 'api/v1/design-systems/covers/ai-native-ui.webp?v=5.2.0', colors: ['#13151B', '#F4F5F7', '#FF6E26', '#1F2430'] },
    { slug: 'art-deco', name: 'Art Deco Luxe', category: 'Luxury', bg: '#171411', ink: '#F4E7CE', accent: '#D4A553', cover: 'api/v1/design-systems/covers/art-deco.webp?v=5.2.0', colors: ['#171411', '#F4E7CE', '#D4A553', '#8C6D31'] },
    { slug: 'obsidian-saas-studio', name: 'Obsidian SaaS', category: 'SaaS', bg: '#0E0E11', ink: '#F4F4F6', accent: '#10B981', cover: 'api/v1/design-systems/covers/obsidian-saas-studio.webp?v=5.2.0', colors: ['#0E0E11', '#18181D', '#F4F4F6', '#10B981'] },
    { slug: 'artisan-boutique-commerce', name: 'Artisan Store', category: 'Commerce', bg: '#F7F3EC', ink: '#2B2622', accent: '#D96B27', cover: 'api/v1/design-systems/covers/artisan-boutique-commerce.webp?v=5.2.0', colors: ['#F7F3EC', '#FFFFFF', '#2B2622', '#D96B27'] },
    { slug: 'neo-brutalist-pop', name: 'Neo-Brutalist Pop', category: 'Brutalist', bg: '#FFFDF7', ink: '#111111', accent: '#FF6E26', cover: 'api/v1/design-systems/covers/neo-brutalist-pop.webp?v=5.2.0', colors: ['#FFFDF7', '#111111', '#FF6E26', '#FFD166'] }
  ];

  const SKILLS = [
    { file: 'goar-autonomous-agent.md', cat: 'Core Agent', desc: 'Autonomous planning, verification loops & session flexibility' },
    { file: 'find-skills.md', cat: 'Core Agent', desc: 'On-demand discovery & import from 120 open SKILL.md playbooks' },
    { file: 'skill-creator.md', cat: 'Core Agent', desc: 'Author and test custom portable SKILL.md playbooks' },
    { file: 'app-and-code-builder.md', cat: 'Web & Game Studio', desc: '759 DESIGN.md web builds, 2D Phaser & 3D Three.js games' },
    { file: 'web-research-and-browsing.md', cat: 'Research & Browser', desc: 'Multi-source web verification & private browser automation' },
    { file: 'workspace-and-automation.md', cat: 'Compute & VNC', desc: 'Transparent auto-Alpine sandbox, SSH-first VPS & headless VNC' },
    { file: 'design-system-tokens.md', cat: 'Design & Creative', desc: 'DESIGN.md palettes, typography scales & live HTML specimens' },
    { file: 'threejs-webgl-scenes.md', cat: 'Design & Creative', desc: 'Interactive 60fps Three.js WebGL worlds & lighting' },
    { file: 'canvas-2d-game-loop.md', cat: 'Design & Creative', desc: 'Fixed-timestep 2D HTML5 Canvas & Phaser 3 arcade games' },
    { file: 'owasp-api-security.md', cat: 'Security & Audits', desc: 'OWASP API Top 10, authz & SSRF defense audits' },
    { file: 'oauth2-pkce-security.md', cat: 'Security & Audits', desc: 'Universal OAuth 2.1 PKCE, MCP & Keystore token security' },
    { file: 'linux-vps-ssh-ops.md', cat: 'Cloud & DevOps', desc: 'Headless Linux VPS provisioning, systemd & SSH hardening' }
  ];

  const PALETTE_STYLES = [
    { key: 'MONOCHROME', title: 'Warm Paper & Espresso', subtitle: 'Signature Goar Studio theme', swatchDark: '#FF6E26', swatchLight: '#F35B12' }
  ];

  const PLAYGROUND_MODELS = {
    video: [
      { id: 'OnDevice:goar-motion', name: 'Goar On-Device Motion', provider: 'On-Device Engine', badge: 'Local' },
      { id: 'Pollinations:veo', name: 'Veo 3.1 Fast', provider: 'Google Veo', badge: 'Veo' },
      { id: 'Pollinations:kling', name: 'Kling 1.6 Pro', provider: 'Kuaishou', badge: 'Pro' },
      { id: 'Pollinations:luma', name: 'Luma Ray 2', provider: 'Luma AI', badge: 'Ray 2' },
      { id: 'Pollinations:seedance-pro', name: 'Seedance Pro', provider: 'ByteDance', badge: 'Pro' }
    ],
    image: [
      { id: 'OnDevice:goar-canvas', name: 'Goar On-Device Creative', provider: 'On-Device Engine', badge: 'Local' },
      { id: 'Pollinations:flux', name: 'FLUX.1 Schnell', provider: 'Black Forest Labs', badge: 'Fast' },
      { id: 'Pollinations:kontext', name: 'FLUX Kontext (Edit)', provider: 'Edit Model', badge: 'Edit' },
      { id: 'OpenAI:gpt-image-1', name: 'GPT Image 1', provider: 'OpenAI', badge: 'HQ' },
      { id: 'Google:imagen-3.0-generate-002', name: 'Imagen 3', provider: 'Google', badge: 'HQ' },
      { id: 'BFL:flux-1-dev', name: 'FLUX.1 Dev Studio', provider: 'Black Forest Labs', badge: 'Pro' }
    ],
    audio: [
      { id: 'OnDevice:goar-tts', name: 'Goar On-Device Speech', provider: 'Local Neural TTS', badge: 'Local' },
      { id: 'OpenAI:gpt-4o-mini-tts', name: 'GPT-4o Mini TTS', provider: 'OpenAI', badge: 'HQ' },
      { id: 'ElevenLabs:eleven_v3', name: 'Eleven v3', provider: 'ElevenLabs', badge: 'v3' },
      { id: 'ElevenLabs:sound-generation', name: 'ElevenLabs Sound Effects', provider: 'ElevenLabs', badge: 'SFX' }
    ]
  };

  /* ── Real Runnable Built-in Web App Builder Templates (mirroring WebAppBuilderTemplates.kt) ── */
  /* ── Dynamic Synthesis Only: No Canned Templates (DESIGN.md for Web, PlayCanvas Engine + PolyHaven for Games) ── */
  const BUILDER_TEMPLATES = [];

  /* ── Pre-seeded Interactive Conversations (Drawer History) ── */
  const CONVERSATIONS = [
    {
      id: 'conv_playcanvas',
      title: '3D Desert Patrol · PlayCanvas & PolyHaven',
      model: 'Google:gemini-2.5-pro',
      tokens: 28450,
      messages: [
        {
          role: 'user',
          text: 'Build an open-world 3D tactical desert patrol game using PlayCanvas Engine with PolyHaven PBR sand, rock, and environment textures.'
        },
        {
          role: 'assistant',
          model: 'Gemini 2.5 Pro',
          thoughtTime: '3.2s',
          thought: 'Initializing PlayCanvas Engine WebGL 2.0 context. Stream PolyHaven desert_sand_01 and red_mud_stones 2K PBR materials via PolyHaven API. Configuring camera orbit, touch virtual joystick, and 60fps physics simulation.',
          tools: [
            { name: 'playcanvas_engine_init', detail: 'WebGL 2.0 · 60fps fixed timestep' },
            { name: 'polyhaven_fetch_pbr', detail: 'desert_sand_01_2k · aerial_rocks_02_2k' },
            { name: 'virtual_joystick_bind', detail: 'Dual-analog touch HUD' }
          ],
          markdown: `I built your **3D Tactical Desert Patrol** game with the **PlayCanvas Engine** and live **PolyHaven PBR Assets API**:

- **Engine Runtime**: PlayCanvas WebGL with dynamic forward rendering & cascaded shadow maps
- **PBR Shading**: PolyHaven \`desert_sand_01\` and \`aerial_rocks_02\` diffuse, roughness, and normal maps
- **Controls**: Dual-analog virtual touch joysticks for mobile + WASD/mouse for desktop
- **Performance**: Rock-solid 60 FPS with deterministic delta-time physics loop`,
          widget: {
            type: 'plan_approval',
            title: 'PlayCanvas 3D Game · Desert Patrol',
            status: 'approved',
            launchSlug: 'desert-tactical-fps',
            steps: [
              { text: 'Initialize PlayCanvas Engine WebGL 2.0 canvas with shadow cascades', done: true },
              { text: 'Stream PolyHaven PBR textures & HDR sky lighting via asset API', done: true },
              { text: 'Bind dual touch joysticks, minimap HUD, and weapon physics', done: true }
            ]
          }
        }
      ]
    },
    {
      id: 'conv_designmd_site',
      title: 'Swiss Minimalism Storefront · DESIGN.md',
      model: 'Anthropic:claude-sonnet-4-5',
      tokens: 21900,
      messages: [
        {
          role: 'user',
          text: 'Build a luxury boutique storefront using Swiss Minimalism from the 759 DESIGN.md systems. No templates.'
        },
        {
          role: 'assistant',
          model: 'Claude Sonnet 4.5',
          thoughtTime: '2.1s',
          thought: 'Loading Swiss Minimalism DESIGN.md tokens: asymmetric grid, stark typographic hierarchy, hairline dividers (#222), high-contrast editorial photography, and zero pre-baked template bloat.',
          tools: [
            { name: 'designmd_compile_tokens', detail: 'slug: minimalism-swiss-style' },
            { name: 'cart_state_engine', detail: 'Local-first reactive state store' }
          ],
          markdown: `Compiled **Swiss Minimalism** directly from the **759 DESIGN.md Visual Systems** library (zero generic templates):

- **Grid System**: 12-column asymmetric typographic grid with hairline borders (\`1px solid rgba(255,255,255,0.08)\`)
- **Typography**: Large grotesque display headers paired with high-legibility monospace numerals
- **Interactions**: Fluid smooth-scrolling product showcase with instant client-side cart checkout`,
          widget: {
            type: 'plan_approval',
            title: 'DESIGN.md Website · Swiss Minimalism',
            status: 'approved',
            launchSlug: 'editorial-atelier',
            steps: [
              { text: 'Compile Swiss Minimalism design tokens & fluid typographic scale', done: true },
              { text: 'Render asymmetric hero, curated editorial catalog, and cart drawer', done: true },
              { text: 'Validate mobile touch targets & responsive breakpoints', done: true }
            ]
          }
        }
      ]
    },
    {
      id: 'conv_mcp_stripe',
      title: 'Stripe Connector · MCP OAuth 2.1',
      model: 'Anthropic:claude-sonnet-4-5',
      tokens: 11400,
      messages: [
        {
          role: 'user',
          text: 'Connect Stripe to this chat so you can inspect subscription renewals and webhook health.'
        },
        {
          role: 'assistant',
          model: 'Claude Sonnet 4.5',
          thoughtTime: '1.4s',
          thought: 'Discovering Stripe MCP server protocol. Constructing OAuth 2.1 PKCE authorization Intent URI with custom tab redirect callback.',
          tools: [
            { name: 'mcp_discover_connector', detail: 'Stripe API v2024-12-18' },
            { name: 'oauth_intent_prepare', detail: 'PKCE challenge · app.goar://oauth/callback' }
          ],
          markdown: `Located **Stripe** via the **Universal MCP Connector**. To authorize, tap **Authorize via Intent (Browser)** to complete OAuth 2.1 in your browser, or tap **Authorize in Webview** for a floating window inside Goar. Tokens are encrypted directly in your device's **Android Keystore**.`,
          widget: {
            type: 'connector_connect',
            service: 'Stripe',
            protocol: 'MCP OAUTH 2.1 PKCE',
            connected: false,
            authUrl: 'https://auth.goar.app/oauth/authorize?client_id=goar_android&service=stripe&redirect_uri=app.goar%3A%2F%2Foauth%2Fcallback&response_type=code&scope=read_products,read_subscriptions',
            detail: 'Requires read_subscriptions and read_products scopes. Once authorized, Goar invokes Stripe MCP tools live in this chat.'
          }
        }
      ]
    },
    {
      id: 'conv_arch',
      title: 'Audit API latency & PRoot build',
      model: 'Anthropic:claude-sonnet-4-5',
      tokens: 14280,
      messages: [
        {
          role: 'user',
          text: 'Check the local Alpine Linux 3.21 PRoot workspace and profile why our edge worker p99 jumped to 180ms.',
          attachments: [{ name: 'worker-trace.json', type: 'file' }]
        },
        {
          role: 'assistant',
          model: 'Claude Sonnet 4.5',
          thoughtTime: '2.4s',
          thought: 'Inspecting workspace/worker-trace.json and running latency breakdown via shell_exec in the Alpine Linux 3.21 PRoot sandbox. Two cold-start TLS handshakes account for 74% of p99 tail.',
          tools: [
            { name: 'workspace_read', detail: 'worker-trace.json (4.2 KB)' },
            { name: 'shell_exec', detail: 'python3 scripts/p99_profile.py' }
          ],
          markdown: `I profiled \`worker-trace.json\` inside your **Alpine Linux 3.21 PRoot** sandbox. The p99 spike comes from unpooled upstream TLS handshakes on cache misses:

- **DNS + TLS handshake**: \`132 ms\` (73.4% of p99)
- **Upstream JSON decode**: \`31 ms\`
- **Local SQLite cache lookup**: \`4.1 ms\`

\`\`\`ts
const pool = new Agent({
  keepAliveTimeout: 30_000,
  connections: 16,
  pipelining: 1
});
\`\`\`

Applying HTTP keep-alive connection pooling drops p99 from **180 ms → 39 ms**. Want me to patch \`edge-proxy.ts\` and run \`vitest\`?`
        }
      ]
    },
    {
      id: 'conv_council',
      title: '@architect @aegis Zero-Trust Plan',
      model: 'Google:gemini-2.5-pro',
      tokens: 9640,
      messages: [
        {
          role: 'user',
          text: '@architect @aegis Design a local-first encrypted backup pipeline for Android Room + Keystore.'
        },
        {
          role: 'assistant',
          model: 'Gemini 2.5 Pro',
          thoughtTime: '1.9s',
          thought: 'Coordinating Multi-Agent consultation between @architect (storage schema & ZIP stream) and @aegis (Android Keystore AES-256-GCM envelope).',
          tools: [
            { name: 'bot_consult', detail: '@architect + @aegis' }
          ],
          markdown: `**[Architect — Full-Stack & Systems]**
Snapshot the Room WAL checkpoint cleanly inside a transaction, then stream SQLite tables + \`workspace/\` manifests through Apache Commons Compress into a deterministic ZIP archive.

**[Aegis — Linux & SecOps]**
Derive a per-backup AES-256-GCM key via Argon2id from user passphrase, seal API keys separately from Android Keystore-backed \`EncryptedSharedPreferences\`, and emit a SHA-256 integrity manifest before writing to Storage Access Framework.`
        }
      ]
    },
    {
      id: 'conv_research',
      title: 'Deep Research: WebGPU on Android',
      model: 'DeepSeek:deepseek-r1',
      tokens: 18420,
      messages: [
        {
          role: 'user',
          text: 'Compare on-device llama.cpp Vulkan vs CPU NEON throughput for Q4_K_M 8B models.'
        },
        {
          role: 'assistant',
          model: 'DeepSeek R1',
          thoughtTime: '3.1s',
          thought: 'Synthesizing benchmark telemetry across Snapdragon 8 Elite and Tensor G4 mobile SoCs for GGUF Q4_K_M quantization.',
          tools: [
            { name: 'web_search', detail: 'llama.cpp android vulkan neon Q4_K_M' }
          ],
          markdown: `### Mobile GGUF Q4_K_M (8B) Benchmark Summary

- **ARMv9 CPU (i8mm + dotprod)**: \`14–19 tok/s\` decode · \`95 tok/s\` prompt prefill
- **Vulkan GPU Offload**: \`24–34 tok/s\` decode · \`280+ tok/s\` prompt prefill
- **Memory footprint**: ~\`4.9 GB\` RSS with 8K KV cache quantized to \`q8_0\`

Goar Studio binds **llama.cpp** and **whisper.cpp** natively via JNI (\`arm64-v8a\`) so offline chat and local Whisper dictation run with zero cloud dependency.`
        }
      ]
    },
    {
      id: 'conv_quant',
      title: 'Q4 Revenue & Stripe Cohort Audit',
      model: 'OpenAI:gpt-5',
      tokens: 7110,
      messages: [
        {
          role: 'user',
          text: 'Summarize MRR retention and failed renewal recovery from last 30 days.'
        },
        {
          role: 'assistant',
          model: 'GPT-5',
          thoughtTime: '1.6s',
          thought: 'Aggregating mocked cohort metrics and computing net dollar retention.',
          tools: [
            { name: 'python_exec', detail: 'cohort_retention.py' }
          ],
          markdown: `**30-Day Cohort Snapshot (Simulated)**
- **Net Dollar Retention**: \`108.4%\`
- **Smart Retry Recovery**: \`64.2%\` of soft declines recovered within 72h
- **Recommended Action**: Schedule a Watchtower webhook digest every Monday at \`08:00\` in **Tasks**.`
        }
      ]
    }
  ];

  /* ── Clean 5-Group Settings Architecture (1:1 Mirror of SettingsScreen.kt) ── */
  const SETTINGS_GROUPS = [
    {
      title: 'AI & Models',
      items: [
        { key: 'provider', title: 'Providers & API Keys', desc: 'Cloud endpoints, API keys, and local hosts', icon: 'ic_set_cloud', colorVar: '--m-set-provider' },
        { key: 'models', title: 'Models', desc: 'Sync catalogs, set defaults, and add custom IDs', icon: 'ic_set_boxes', colorVar: '--m-set-models' },
        { key: 'imagegen', title: 'Media Generation', desc: 'On-device & Cloud Veo video, FLUX & Imagen 3', icon: 'gsgs_actions_aiimage', colorVar: '--m-set-imagegen' },
        { key: 'transcription', title: 'Voice & Speech', desc: 'Local whisper.cpp STT and neural voice output', icon: 'ic_set_mic', colorVar: '--m-set-transcription' }
      ]
    },
    {
      title: 'Assistant & Skills',
      items: [
        { key: 'skills', title: 'Skills & Tools', desc: '3,291 SKILL.md playbooks + 892 DESIGN.md via Open API', icon: 'ic_set_skills', colorVar: '--m-set-skills' },
        { key: 'prompts', title: 'System Prompts', desc: 'Edit active agent instructions and persona templates', icon: 'ic_set_file', colorVar: '--m-set-prompts' },
        { key: 'memory', title: 'Memory', desc: 'Saved facts, active context, and agent recall', icon: 'ic_set_database', colorVar: '--m-set-memory' },
        { key: 'websearch', title: 'Web Search', desc: 'Tavily, Brave, Serper, Kagi, or SearXNG', icon: 'ic_nav_browser', colorVar: '--m-set-websearch' }
      ]
    },
    {
      title: 'Accounts & Connections',
      items: [
        { key: 'api_hub', title: 'API Hub & Quick Connect', desc: '1-Box Auto-Detect · 55 Zero-Key APIs + 31 Official MCPs', icon: 'gsgs_actions_publish_data', colorVar: '--m-set-apihub' },
        { key: 'email', title: 'Email & Campaigns', desc: 'IMAP inbox, SMTP sender, and mailing lists', icon: 'ic_set_email', colorVar: '--m-set-email' },
        { key: 'payments', title: 'Payments & Cards', desc: 'Encrypted card vault and Stripe/PayPal ops', icon: 'gsgs_actions_card', colorVar: '--m-set-payments' }
      ]
    },
    {
      title: 'Workspace & Automation',
      items: [
        { key: 'sandbox', title: 'Sandbox Manager', desc: 'Bundled offline Alpine Linux 3.21 (SHA-256 verified, 3.7 MB)', icon: 'ic_alpine_linux', colorVar: '--m-set-sandbox' },
        { key: 'shell', title: 'Shell & SSH', desc: 'Remote SSH hosts, atomic JNI transfers & VT100 shell', icon: 'ic_nav_terminal', colorVar: '--m-set-shell' },
        { key: 'automation', title: 'Automation & Digests', desc: 'Schedules, exact alarms, and Watchtower alerts', icon: 'ic_set_timer', colorVar: '--m-set-automation' }
      ]
    },
    {
      title: 'App & Privacy',
      items: [
        { key: 'appearance', title: 'Appearance', desc: 'Theme, 4 Color & Accent Styles, and fonts', icon: 'ic_set_palette', colorVar: '--m-set-appearance' },
        { key: 'language', title: 'Language', desc: 'Select app display language', icon: 'ic_set_languages', colorVar: '--m-set-language' },
        { key: 'security', title: 'Security & App Lock', desc: 'App Integrity Shield, PIN, biometrics & Keystore', icon: 'ic_set_lock', colorVar: '--m-set-security' },
        { key: 'datacontrol', title: 'Data & Backups', desc: 'Encrypted ZIP export, ChatGPT/Claude import & wipe', icon: 'ic_set_archive', colorVar: '--m-set-datacontrol' },
        { key: 'about', title: 'About & Legal', desc: 'Version 2.2.0, Open Edge API, support & licenses', icon: 'ic_set_info', colorVar: '--m-set-about' }
      ]
    }
  ];

  const SETTINGS_ADVANCED_ITEMS = [
    { key: 'generation', title: 'Model Parameters', desc: 'Temperature, top-p, max tokens, and reasoning defaults', icon: 'ic_set_sliders', colorVar: '--m-set-generation' },
    { key: 'context', title: 'Context & Compaction', desc: 'Context window budget, compaction & token telemetry', icon: 'ic_set_book', colorVar: '--m-set-context' },
    { key: 'titlegen', title: 'Title Generation', desc: 'Automatic chat titling model and prompt rules', icon: 'ic_set_sparkles', colorVar: '--m-set-titlegen' },
    { key: 'search', title: 'Conversation Search', desc: 'Keyword & semantic RAG conversation search', icon: 'ic_set_search', colorVar: '--m-set-search' },
    { key: 'audit', title: 'Network Tools', desc: 'Inspect live HTTP requests, WebView traffic, and DNS/TLS audits', icon: 'gsgs_actions_shield_check', colorVar: '--m-set-audit' },
    { key: 'proxy', title: 'Proxy', desc: 'HTTP/SOCKS proxy routing and bypass rules', icon: 'ic_set_server', colorVar: '--m-set-proxy' },
    { key: 'webui', title: 'WebUI & Phone SDK', desc: 'Companion browser server and Android phone tools', icon: 'devices', colorVar: '--m-set-webui' }
  ];

  const NETWORK_RECON = {
    target: 'goar.app',
    grade: 'A+',
    stages: ['DNS', 'TLS', 'HTTP', 'Passive', 'ASN/RDAP', 'Ports/CVE'],
    summary: [
      { k: 'A / AAAA', v: '104.21.48.92 · Cloudflare Edge (AS13335)' },
      { k: 'TLS 1.3', v: 'Valid · ECDSA P-256 · HSTS max-age=31536000' },
      { k: 'DMARC / SPF', v: 'v=DMARC1; p=reject · Strict alignment' },
      { k: 'Open Ports', v: '80 (HTTP→HTTPS), 443 (TLS 1.3 · HTTP/3)' },
      { k: 'Shodan CVEs', v: '0 critical CVEs detected' }
    ],
    lanHosts: [
      { ip: '192.168.1.1', host: 'gateway.lan', vendor: 'Ubiquiti UniFi', ports: '53, 80, 443', ms: 2 },
      { ip: '192.168.1.14', host: 'ollama-rig.local', vendor: 'Local Compute Node', ports: '22, 11434', ms: 4 },
      { ip: '192.168.1.42', host: 'goar-pixel9', vendor: 'Local Android Host', ports: '8080 (WebUI)', ms: 1 }
    ]
  };

  /* ── Persistent Session Media Drawer Items (SessionMediaStore.kt v2.2.0 · Bespoke Studio Media) ── */
  const SESSION_MEDIA_ITEMS = [
    { id: 'sm_1', kind: 'image', title: 'Obsidian Monolith Study', model: 'FLUX.1 Schnell · 16:9', badge: 'IMAGE', image: 'assets/media/obsidian-monolith.webp', grad: 'linear-gradient(135deg,#111116,#272730)', prompt: 'Faceted matte obsidian monolith on dark slate in volumetric mist, bone-white architectural rim light' },
    { id: 'sm_3', kind: 'video', title: 'Rain Pavilion Dusk 1080p', model: 'Veo 3.1 · 10s HDR', badge: 'VIDEO', duration: '0:10', image: 'assets/media/veo-pavilion.webp', grad: 'linear-gradient(135deg,#0C1829,#1E3A5F)', prompt: 'Slow cinematic dolly under dark concrete pavilion overlooking rain-rippled obsidian reflecting pool at dusk' },
    { id: 'sm_2', kind: 'app', title: 'Fourier Epicycles Studio', model: 'Inline Agent Build', badge: 'LIVE APP', slug: 'fourier-drawing', image: 'assets/media/fourier-app.webp', grad: 'linear-gradient(135deg,#0B111A,#0E7490)' },
    { id: 'sm_4', kind: 'app', title: '3D Orbital Gravity Lab', model: 'Three.js WebGL', badge: '3D GAME', slug: 'solar-system-3d', image: 'assets/media/orbital-3d.webp', grad: 'linear-gradient(135deg,#090B12,#1D4ED8)' },
    { id: 'sm_5', kind: 'audio', title: 'Executive Briefing Voice', model: 'Eleven v3 · Alloy', badge: 'AUDIO', duration: '0:18', grad: 'linear-gradient(135deg,#14141B,#272734)', prompt: 'Calm studio narration summarizing architecture telemetry & release status' }
  ];

  /* ── App Screen / App Hub Squircle Catalog (AppHubScreen.kt @ 8b8e678) ── */
  const APP_HUB_APPS = [];

  /* ── Ecosystem Showcase Lists for Website (v2.1.0 @ 8b8e678) ── */
  const PROVIDERS_SHOWCASE = [
    { name: 'BYOK (Bring Your Own Key)', icon: 'ic_set_lock' },
    { name: 'Anthropic Claude', icon: 'provider_anthropic' },
    { name: 'OpenAI', icon: 'provider_openai' },
    { name: 'Google Gemini', icon: 'provider_gemini' },
    { name: 'NVIDIA NIM', icon: 'provider_nvidia' },
    { name: 'DeepSeek', icon: 'provider_deepseek' },
    { name: 'xAI Grok', icon: 'provider_xai' },
    { name: 'Mistral AI', icon: 'provider_mistral' },
    { name: 'Groq', icon: 'provider_groq' },
    { name: 'OpenRouter', icon: 'provider_openrouter' },
    { name: 'Ollama', icon: 'provider_ollama' },
    { name: 'Qwen', icon: 'provider_qwen' },
    { name: 'Cerebras', icon: 'provider_cerebras' },
    { name: 'Together AI', icon: 'provider_together' },
    { name: 'Fireworks AI', icon: 'provider_fireworks' },
    { name: 'Perplexity', icon: 'provider_perplexity' },
    { name: 'Cohere', icon: 'provider_cohere' },
    { name: 'Venice AI', icon: 'provider_venice' },
    { name: 'Local GGUF (llama.cpp)', icon: 'ic_goar_mark_mono' }
  ];

  const RUNTIME_STACK_SHOWCASE = [
    { name: 'Alpine Linux 3.21 (3.7 MB Offline)', icon: 'ic_alpine_linux' },
    { name: 'llama.cpp JNI (GGUF Offline)', icon: 'ic_set_cpu' },
    { name: 'whisper.cpp JNI (Offline Voice)', icon: 'ic_set_mic' },
    { name: 'PlayCanvas 3D WebGL + PolyHaven PBR', icon: 'ic_goar_build' },
    { name: 'App Screen & .ICO Icon Studio', icon: 'apps' },
    { name: 'Private Studio Browser', icon: 'ic_nav_browser' },
    { name: 'Android Keystore AES-256-GCM', icon: 'ic_set_lock' },
    { name: 'Goar Glass Live Agent PiP', icon: 'devices' },
    { name: 'Local Workspace ZIP Export', icon: 'ic_mcp_gdrive' },
    { name: 'SSH / SFTP & Atomic JNI Transfer', icon: 'ic_nav_terminal' },
    { name: 'Revise .docx Tracked Redlines', icon: 'article' },
    { name: '3-Tab Network Recon & Traffic', icon: 'gsgs_actions_shield_check' }
  ];

  const MCP_SHOWCASE = [
    { name: 'GitHub (22 Native Tools · OAuth)', icon: 'ic_mcp_github' },
    { name: 'Google Drive (OAuth 2.0)', icon: 'ic_mcp_gdrive' },
    { name: 'Google Calendar & Gmail', icon: 'ic_mcp_gcalendar' },
    { name: 'Cloudflare Workers & DNS', icon: 'ic_brand_cloudflare' },
    { name: 'Vercel Deployments', icon: 'ic_brand_vercel' },
    { name: 'Supabase Postgres & Edge', icon: 'ic_brand_supabase' },
    { name: 'Stripe Payments & /drop', icon: 'provider_stripe' },
    { name: 'Notion Workspaces', icon: 'ic_mcp_notion' },
    { name: 'Linear Issues & Triage', icon: 'ic_mcp_linear' },
    { name: 'Figma Dev Mode', icon: 'ic_brand_figma' },
    { name: 'Sentry Telemetry', icon: 'ic_mcp_sentry' },
    { name: 'Postman Official MCP', icon: 'ic_brand_postman' },
    { name: 'HubSpot CRM & Shopify', icon: 'ic_brand_hubspot' },
    { name: 'Discord, Slack & Telegram', icon: 'ic_brand_discord' },
    { name: 'PayPal Official MCP', icon: 'provider_paypal' },
    { name: 'PostgreSQL / SQLite', icon: 'ic_mcp_postgres' },
    { name: 'Docker Hub', icon: 'ic_mcp_docker' },
    { name: '48 Total Native Connectors', icon: 'gsgs_actions_connector' }
  ];

  const WORKSPACE_FILES = [
    {
      name: 'SOUL.md',
      folder: 'goar_bots/',
      size: '1.2 KB',
      icon: 'gsgs_files_txt',
      content: `# SOUL.md — Goar (Lead Autonomous Operator)\n- Identity: Chief Operator of the private on-device AI workbench.\n- Doctrine: ASSESS -> PLAN -> VALIDATE -> EXECUTE -> REVIEW -> VERIFY -> DELIVER.\n- Privacy: Zero cloud sync. EncryptedSharedPreferences + Room SQLite.\n- Consultation: @architect, @aegis, @quant, @atlas, @muse.`
    },
    {
      name: 'edge-proxy.ts',
      folder: 'workspace/src/',
      size: '2.8 KB',
      icon: 'gsgs_files_ts',
      content: `import { Agent } from 'undici';\n\nexport const pool = new Agent({\n  keepAliveTimeout: 30_000,\n  connections: 16,\n  pipelining: 1\n});\n\nexport async function forward(url: string) {\n  const res = await fetch(url, { dispatcher: pool });\n  return res.json();\n}`
    },
    {
      name: 'cohort_retention.py',
      folder: 'workspace/scripts/',
      size: '1.9 KB',
      icon: 'gsgs_files_txt',
      content: `import statistics\n\ncohorts = [104.2, 106.8, 108.4, 109.1]\nprint(f"Net Dollar Retention: {statistics.mean(cohorts):.1f}%")\nprint("Status: Verified in APK-bundled Alpine Linux 3.21 PRoot")`
    },
    {
      name: 'skills_catalog.json',
      folder: 'assets/bundled_skills/',
      size: '1.6 KB',
      icon: 'gsgs_files_js',
      content: `{\n  "version": "3.1.0",\n  "bundled_skills": 16,\n  "runtime": "local-first",\n  "engine": "Goar Studio 2.1.0"\n}`
    }
  ];

  const TASKS = [
    { id: 't1', name: 'Morning Executive Digest', cron: '0 7 * * *', nextRun: 'Tomorrow, 07:00', model: 'Claude Sonnet 4.5', enabled: true, lastStatus: 'Success · 14s', day: 23 },
    { id: 't2', name: 'VPS Fleet Health & TLS Audit', cron: '0 */6 * * *', nextRun: 'In 2h 14m', model: 'DeepSeek R1', enabled: true, lastStatus: 'All 4 hosts healthy', day: 22 },
    { id: 't3', name: 'GitHub Release Watchtower', cron: '*/30 * * * *', nextRun: 'In 18m', model: 'Gemini 2.5 Flash', enabled: true, lastStatus: 'No DOM diff', day: 25 },
    { id: 't4', name: 'Weekly Encrypted ZIP Backup', cron: '0 2 * * 0', nextRun: 'Sun, 02:00', model: 'Local Utility', enabled: false, lastStatus: 'Paused', day: 29 }
  ];

  const BROWSER_NETWORK = [
    { method: 'GET', status: 200, url: 'https://goar.app/api/v2/status', ms: 42, size: '1.4 KB' },
    { method: 'POST', status: 200, url: 'https://api.anthropic.com/v1/messages', ms: 318, size: '8.9 KB' },
    { method: 'GET', status: 200, url: 'https://api.github.com/repos/goar/studio', ms: 96, size: '14.2 KB' },
    { method: 'GET', status: 304, url: 'https://fonts.local/outfit.ttf', ms: 4, size: 'Cached' }
  ];

  return {
    LEGAL_DOCS,
    MODELS,
    BOTS,
    SLASH_COMMANDS,
    STARTER_DESIGN_PRESETS,
    SKILLS,
    PALETTE_STYLES,
    PLAYGROUND_MODELS,
    BUILDER_TEMPLATES,
    CONVERSATIONS,
    SETTINGS_GROUPS,
    SETTINGS_ADVANCED_ITEMS,
    NETWORK_RECON,
    SESSION_MEDIA_ITEMS,
    APP_HUB_APPS,
    PROVIDERS_SHOWCASE,
    RUNTIME_STACK_SHOWCASE,
    DISTROS_SHOWCASE: RUNTIME_STACK_SHOWCASE,
    MCP_SHOWCASE,
    WORKSPACE_FILES,
    TASKS,
    BROWSER_NETWORK
  };
})();
