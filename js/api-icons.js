/* ============================================================================
 * GOAR STUDIO — UNIFIED API & MCP ICON RESOLVER (website/js/api-icons.js)
 * Applies crisp architectural icons to 100% of 185 REST APIs & 31 MCP Servers:
 *   1. Goar Studio flagship SVG emblem (goar_studio_api)
 *   2. 76 native crisp vector brand marks from Goar Android (window.GOAR_ICON_MAP)
 *   3. High-res 64px domain favicons with seamless category-specific inline SVG fallback
 * ============================================================================ */

(function () {
  const esc = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  // Crisp transparent-background monochrome brand SVGs (replacing solid-backdrop ic_brand_* drawables)
  const CLEAN_BRAND_SVGS = {
    vercel: '<path d="M12 4.2L21.2 20H2.8L12 4.2Z" fill="currentColor"/>',
    supabase: '<path d="M13.5 3.2L4.8 14.1h6.8l-1.1 6.7 8.7-10.9h-6.8l1.1-6.7Z" fill="currentColor"/>',
    figma: '<path d="M9 3.5h3v5.6H9a2.8 2.8 0 0 1 0-5.6Zm3 0h3a2.8 2.8 0 0 1 0 5.6h-3V3.5Zm0 5.6h3a2.8 2.8 0 1 1-3 2.8V9.1Zm-3 0h3v5.6H9a2.8 2.8 0 0 1 0-5.6Zm0 5.6h3v2.8a2.8 2.8 0 1 1-3-2.8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    discord: '<path d="M18.9 6.2a15 15 0 0 0-3.7-1.2l-.4.9a13.8 13.8 0 0 0-5.6 0l-.4-.9A15 15 0 0 0 5.1 6.2C2.8 9.6 2.1 13 2.4 16.3a15.2 15.2 0 0 0 4.6 2.3l1-1.6a9.8 9.8 0 0 1-1.6-.8l.4-.3a10.8 10.8 0 0 0 10.4 0l.4.3a9.8 9.8 0 0 1-1.6.8l1 1.6a15.2 15.2 0 0 0 4.6-2.3c.4-3.8-.6-7.2-2.7-10.1ZM9.2 14.2a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8Zm5.6 0a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8Z" fill="currentColor"/>',
    hubspot: '<circle cx="15" cy="12" r="3.4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="15" cy="5" r="1.6" fill="currentColor"/><circle cx="6.2" cy="8" r="1.7" fill="currentColor"/><circle cx="7.4" cy="17.8" r="1.5" fill="currentColor"/><path d="M15 6.6V8.6M7.6 8.8l4.4 2.1M8.6 16.8l3.7-2.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    postman: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16.4 7.6l-6.6 3.2 2.2 2.2 4.4-5.4ZM8.6 14.8l2.6-2.6 1.8 1.8-2.6 2.6a1.4 1.4 0 1 1-1.8-1.8Z" fill="currentColor"/>'
  };

  // Direct ID -> GOAR_ICON_MAP or CLEAN_BRAND_SVGS key overrides (APIs & MCPs)
  const EXACT_ID_ICONS = {
    // Official MCP servers
    "notion-official-mcp": "ic_mcp_notion",
    "linear-official-mcp": "ic_mcp_linear",
    "sentry-official-mcp": "ic_mcp_sentry",
    "vercel-deployment-mcp": "clean:vercel",
    "vercel-official-mcp": "clean:vercel",
    "supabase-official-mcp": "clean:supabase",
    "cloudflare-official-mcp": "ic_mcp_cloudflare",
    "cloudflare-workers-bindings-mcp": "ic_mcp_cloudflare",
    "cloudflare-observability-dns-mcp": "ic_mcp_cloudflare",
    "stripe-official-mcp": "provider_stripe",
    "figma-dev-mode-official-mcp": "clean:figma",
    "figma-official-mcp": "clean:figma",
    "hubspot-crm-marketing-mcp": "clean:hubspot",
    "hubspot-official-mcp": "clean:hubspot",
    "paypal-official-mcp": "provider_paypal",
    "github-copilot-remote-mcp": "ic_mcp_github",
    "github-official-mcp": "ic_mcp_github",
    "shopify-dev-storefront-mcp": "ic_mcp_shopify",
    "shopify-official-mcp": "ic_mcp_shopify",
    "postman-official-mcp": "clean:postman",
    "hugging-face-official-mcp": "provider_huggingface",
    "huggingface-official-mcp": "provider_huggingface",
    "slack-official-mcp": "ic_mcp_slack",
    "airtable-official-mcp": "ic_mcp_airtable",
    "tavily-official-mcp": "provider_tavily",
    "neon-official-mcp": "ic_mcp_postgres",
    "turso-official-mcp": "ic_mcp_postgres",
    "local-proot-mcp-gateway": "ic_alpine_linux",
    "local-proot-mcp-gateway-x-socials-custom": "ic_alpine_linux",
    "local-sqlite-postgres-mcp": "ic_mcp_postgres",
    "local-filesystem-mcp": "ic_nav_files",

    // REST APIs matching native Goar vector drawables
    "github_public": "ic_mcp_github",
    "github": "ic_mcp_github",
    "docker_hub": "ic_mcp_docker",
    "huggingface_hub": "provider_huggingface",
    "cloudflare": "ic_mcp_cloudflare",
    "cloudflare_doh": "ic_mcp_cloudflare",
    "vercel": "clean:vercel",
    "supabase": "clean:supabase",
    "stripe": "provider_stripe",
    "paypal": "provider_paypal",
    "figma": "clean:figma",
    "linear": "ic_mcp_linear",
    "notion": "ic_mcp_notion",
    "slack": "ic_mcp_slack",
    "discord": "clean:discord",
    "telegram": "provider_telegram",
    "hubspot": "clean:hubspot",
    "sentry": "ic_mcp_sentry",
    "postman": "clean:postman",
    "shopify": "ic_mcp_shopify",
    "airtable": "ic_mcp_airtable",
    "instagram": "ic_mcp_instagram",
    "instagram_graph": "ic_mcp_instagram",
    "gmail": "ic_mcp_gmail",
    "google_drive": "ic_mcp_gdrive",
    "google_calendar": "ic_mcp_gcalendar",
    "twilio": "provider_twilio",
    "anthropic_api": "provider_anthropic",
    "openai_api": "provider_openai",
    "google_gemini_api": "provider_gemini",
    "deepseek_api": "provider_deepseek",
    "mistral_api": "provider_mistral",
    "groq_api": "provider_groq",
    "cohere_api": "provider_cohere",
    "fireworks_ai": "provider_fireworks",
    "together_ai": "provider_together",
    "nvidia_nim_api": "provider_nvidia",
    "openrouter_api": "provider_openrouter",
    "xai_grok_api": "provider_xai",
    "perplexity": "provider_perplexity",
    "perplexity_api": "provider_perplexity",
    "serper_google": "provider_serper",
    "tavily": "provider_tavily",
    "tavily_search": "provider_tavily",
    "brave_search": "provider_brave",
    "duckduckgo": "provider_duckduckgo",
    "pollinations": "provider_pollinations",
    "neon_postgres": "ic_mcp_postgres",
    "outlook": "provider_outlook",
    "microsoft_graph": "provider_outlook",
    "whatsapp_cloud": "provider_meta",
    "threads_api": "provider_meta"
  };

  // Domain substring -> GOAR_ICON_MAP key
  const DOMAIN_BRAND_ICONS = [
    ["github.com", "ic_mcp_github"],
    ["githubcopilot.com", "ic_mcp_github"],
    ["anthropic.com", "provider_anthropic"],
    ["openai.com", "provider_openai"],
    ["ai.google.dev", "provider_gemini"],
    ["generativelanguage.googleapis.com", "provider_gemini"],
    ["cloudflare.com", "ic_mcp_cloudflare"],
    ["cloudflare-dns.com", "ic_mcp_cloudflare"],
    ["vercel.com", "clean:vercel"],
    ["supabase.com", "clean:supabase"],
    ["stripe.com", "provider_stripe"],
    ["paypal.com", "provider_paypal"],
    ["figma.com", "clean:figma"],
    ["linear.app", "ic_mcp_linear"],
    ["notion.so", "ic_mcp_notion"],
    ["notion.com", "ic_mcp_notion"],
    ["slack.com", "ic_mcp_slack"],
    ["discord.com", "clean:discord"],
    ["telegram.org", "provider_telegram"],
    ["hubspot.com", "clean:hubspot"],
    ["sentry.io", "ic_mcp_sentry"],
    ["sentry.dev", "ic_mcp_sentry"],
    ["postman.com", "clean:postman"],
    ["docker.com", "ic_mcp_docker"],
    ["shopify.com", "ic_mcp_shopify"],
    ["airtable.com", "ic_mcp_airtable"],
    ["instagram.com", "ic_mcp_instagram"],
    ["twilio.com", "provider_twilio"],
    ["nvidia.com", "provider_nvidia"],
    ["deepseek.com", "provider_deepseek"],
    ["mistral.ai", "provider_mistral"],
    ["groq.com", "provider_groq"],
    ["huggingface.co", "provider_huggingface"],
    ["openrouter.ai", "provider_openrouter"],
    ["cohere.com", "provider_cohere"],
    ["perplexity.ai", "provider_perplexity"],
    ["together.ai", "provider_together"],
    ["together.xyz", "provider_together"],
    ["fireworks.ai", "provider_fireworks"],
    ["cerebras.ai", "provider_cerebras"],
    ["serper.dev", "provider_serper"],
    ["tavily.com", "provider_tavily"],
    ["brave.com", "provider_brave"],
    ["duckduckgo.com", "provider_duckduckgo"],
    ["kagi.com", "provider_kagi"],
    ["pollinations.ai", "provider_pollinations"],
    ["deepinfra.com", "provider_deepinfra"],
    ["sambanova.ai", "provider_sambanova"],
    ["hyperbolic.xyz", "provider_hyperbolic"],
    ["venice.ai", "provider_venice"],
    ["ollama.com", "provider_ollama"],
    ["x.ai", "provider_xai"]
  ];

  // Clean subdomain -> canonical favicon host overrides where API subdomains lack a favicon
  const CANONICAL_HOST_MAP = {
    "mcp.atlassian.com": "atlassian.com",
    "mcp.asana.com": "asana.com",
    "mcp.intercom.com": "intercom.com",
    "mcp.zapier.com": "zapier.com",
    "eu1.make.com": "make.com",
    "mcp.firecrawl.dev": "firecrawl.dev",
    "mcp.exa.ai": "exa.ai",
    "mcp.context7.com": "context7.com",
    "mcp.deepwiki.com": "deepwiki.com",
    "mcp.canva.com": "canva.com",
    "mcp.miro.com": "miro.com",
    "mcp.semgrep.ai": "semgrep.dev",
    "mcp.cloudflare.com": "cloudflare.com",
    "mcp.neon.tech": "neon.tech",
    "mcp.posthog.com": "posthog.com",
    "mcp.squareup.com": "squareup.com",
    "mcp.clickup.com": "clickup.com",
    "mcp.monday.com": "monday.com",
    "mcp.box.com": "box.com",
    "mcp.netlify.com": "netlify.com",
    "mcp.render.com": "render.com",
    "mcp.tavily.com": "tavily.com",
    "mcp.datadoghq.com": "datadoghq.com",
    "mcp.paddle.com": "paddle.com",
    "api.elevenlabs.io": "elevenlabs.io",
    "mcp.replicate.com": "replicate.com",
    "mcp.dropbox.com": "dropbox.com",
    "mcp.calendly.com": "calendly.com",
    "mcp.airtable.com": "airtable.com",
    "mcp.upstash.com": "upstash.com",
    "mcp.turso.ai": "turso.tech",
    "mcp.api.coingecko.com": "coingecko.com",
    "mcp.klaviyo.com": "klaviyo.com",
    "ai.todoist.net": "todoist.com",
    "mcp.mapbox.com": "mapbox.com",
    "mcp.mux.com": "mux.com",
    "mcp.cloudinary.com": "cloudinary.com",
    "developerknowledge.googleapis.com": "developers.google.com",
    "aws-mcp.us-east-1.api.aws": "aws.amazon.com",
    "api.salesforce.com": "salesforce.com",
    "learn.microsoft.com": "microsoft.com",
    "developers.amadeus.com": "amadeus.com",
    "aws.amazon.com": "aws.amazon.com",
    "api.github.com": "github.com",
    "api.openalex.org": "openalex.org",
    "api.crossref.org": "crossref.org",
    "api.semanticscholar.org": "semanticscholar.org",
    "api.open-meteo.com": "open-meteo.com",
    "api.coingecko.com": "coingecko.com",
    "api.coincap.io": "coincap.io",
    "api.binance.com": "binance.com",
    "api.frankfurter.app": "frankfurter.app",
    "api.dictionaryapi.dev": "dictionaryapi.dev",
    "registry.npmjs.org": "npmjs.com",
    "pypi.org": "pypi.org",
    "pubmed.ncbi.nlm.nih.gov": "ncbi.nlm.nih.gov",
    "clinicaltrials.gov": "clinicaltrials.gov",
    "business.whatsapp.com": "whatsapp.com",
    "analytics.google.com": "google.com",
    "cloud.google.com": "cloud.google.com",
    "firebase.google.com": "firebase.google.com",
    "maps.google.com": "google.com"
  };

  // Crisp architectural inline SVG fallbacks per API category & MCP
  const CATEGORY_FALLBACK_SVGS = {
    "AI & LLMs": '<path d="M12 3l2.2 5.4L19.6 10.6l-5.4 2.2L12 18.2l-2.2-5.4L4.4 10.6l5.4-2.2L12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="18.5" cy="18.5" r="1.4" fill="currentColor"/>',
    "Engineering & Cloud": '<path d="M8 9l-3.5 3L8 15M16 9l3.5 3L16 15M13.5 6.5l-3 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    "Data, Finance & Research": '<path d="M4 18.5h16M6.5 15V11M11 15V7.5M15.5 15V9.5M19 5.5l-3.5 4-4.5-2-4.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    "Productivity": '<rect x="4" y="4.5" width="16" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 9.5h8M8 13.5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    "Socials & Marketing": '<circle cx="18" cy="6" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="18" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.1 10.9l7.8-3.8M8.1 13.1l7.8 3.8" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    "Communication": '<path d="M4.5 6h15a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-4.5 3v-13.5A1.5 1.5 0 0 1 6 6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    "Design & Media": '<rect x="4" y="5" width="16" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="1.5" fill="currentColor"/><path d="M5 17l4.8-4.5 3.4 3.2 2.4-2.2L19 17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    "Security & Recon": '<path d="M12 3.2l7.5 3.2v5.4c0 4.6-3.1 7.9-7.5 9.2-4.4-1.3-7.5-4.6-7.5-9.2V6.4L12 3.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.3 12l2 2 3.6-3.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    "Geo & Weather": '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.8 12h16.4M12 3.5c2.6 2.5 3.8 5.4 3.8 8.5s-1.2 6-3.8 8.5c-2.6-2.5-3.8-5.4-3.8-8.5s1.2-6 3.8-8.5z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    "Knowledge & Media": '<path d="M5 4.5h11a2 2 0 0 1 2 2v13H6.5A1.5 1.5 0 0 1 5 18V4.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 8.5h6M8.5 12h4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    "Zero-Key Instant": '<path d="M13.2 3L5.5 13h5.7l-1.4 8 8.7-10.5h-5.8L13.2 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    "Health & Bio": '<path d="M4 12h3.5l2.2-5 3.6 10 2.4-5H20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    "Science & Research": '<path d="M9.5 4h5M10.5 4v5.2L6.2 17a2 2 0 0 0 1.7 3h8.2a2 2 0 0 0 1.7-3l-4.3-7.8V4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.2 14.5h7.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    "MCP": '<circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="5.5" cy="6.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="18.5" cy="6.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="19" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7.1 7.8l3 2.5M16.9 7.8l-3 2.5M12 14.6v2.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
  };

  function resolveApiHost(item) {
    if (!item) return "";
    let raw = item.domain || "";
    if (!raw && (item.url || item.baseUrl || item.sampleUrl)) {
      try {
        raw = new URL(item.url || item.baseUrl || item.sampleUrl).hostname;
      } catch (_) {
        raw = "";
      }
    }
    raw = String(raw || "").trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].split(":")[0];
    if (!raw || raw === "localhost" || raw === "127.0.0.1") return "";
    if (CANONICAL_HOST_MAP[raw]) return CANONICAL_HOST_MAP[raw];
    // Strip common API-only prefixes that rarely serve a favicon
    if (/^(api|mcp|rest|graph|ws|v1|v2)\./.test(raw) && raw.split(".").length >= 3) {
      const stripped = raw.replace(/^(api|mcp|rest|graph|ws|v1|v2)\./, "");
      if (stripped.split(".").length >= 2) return stripped;
    }
    return raw;
  }

  function resolveNativeBrandIconKey(item, host) {
    if (!item) return null;
    const id = String(item.id || "").toLowerCase();
    if (EXACT_ID_ICONS[id]) return EXACT_ID_ICONS[id];

    const hayHost = String(host || "").toLowerCase();
    const rawDomain = String(item.domain || "").toLowerCase();
    for (let i = 0; i < DOMAIN_BRAND_ICONS.length; i++) {
      const [dom, key] = DOMAIN_BRAND_ICONS[i];
      if (hayHost === dom || hayHost.endsWith("." + dom) || rawDomain === dom || rawDomain.endsWith("." + dom)) {
        return key;
      }
    }
    return null;
  }

  function renderFallbackSvg(category, size) {
    const body = CATEGORY_FALLBACK_SVGS[category] || CATEGORY_FALLBACK_SVGS["Engineering & Cloud"];
    const sz = size || 20;
    return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  function renderApiIcon(item, kind, size) {
    const iconSz = size || 21;
    const isMcp = kind === "mcp";
    const id = String((item && item.id) || "").toLowerCase();
    const name = (item && item.name) || "API";

    // 1. Goar Studio flagship emblem
    if (id === "goar_studio_api" || id.startsWith("goar_studio")) {
      return `<span class="api-icon-tile is-brand-goar" title="Goar Studio Open API"><img src="assets/ic_goar_mark_black.png?v=4.1.0" alt="Goar Studio" width="22" height="22" /></span>`;
    }

    const host = resolveApiHost(item);

    // 2. Clean monochrome brand SVG or native Goar Android vector mark (currentColor)
    const nativeKey = resolveNativeBrandIconKey(item, host);
    if (nativeKey && nativeKey.startsWith("clean:")) {
      const ck = nativeKey.slice(6);
      if (CLEAN_BRAND_SVGS[ck]) {
        return `<span class="api-icon-tile is-svg" title="${esc(name)}"><svg width="${iconSz}" height="${iconSz}" viewBox="0 0 24 24" aria-hidden="true">${CLEAN_BRAND_SVGS[ck]}</svg></span>`;
      }
    }
    if (nativeKey && window.GOAR_ICON_MAP && window.GOAR_ICON_MAP[nativeKey] && window.goarIcon) {
      return `<span class="api-icon-tile is-svg" title="${esc(name)}">${window.goarIcon(nativeKey, iconSz)}</span>`;
    }

    // 3. Localhost / internal MCP without external domain -> crisp MCP node icon
    const fallbackCat = isMcp ? "MCP" : ((item && item.category) || "Engineering & Cloud");
    if (!host) {
      return `<span class="api-icon-tile is-svg" title="${esc(name)}">${renderFallbackSvg(fallbackCat, iconSz)}</span>`;
    }

    // 4. High-res 64px domain favicon with instant zero-flicker inline architectural category-SVG fallback
    const favUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
    return `<span class="api-icon-tile is-favicon" title="${esc(host)}"><img src="${favUrl}" alt="" width="24" height="24" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="if(this.naturalWidth===0){this.parentElement.classList.add('fallback-active')}" onerror="this.parentElement.classList.add('fallback-active')" /><span class="api-icon-fallback">${renderFallbackSvg(fallbackCat, 19)}</span></span>`;
  }

  window.goarResolveApiHost = resolveApiHost;
  window.goarRenderApiIcon = renderApiIcon;
})();
