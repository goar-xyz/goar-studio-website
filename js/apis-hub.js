/* ============================================================================
 * GOAR STUDIO — APIS, OFFICIAL MCPS & LIVE OPEN API EXPLORER (apis.html)
 * ============================================================================ */

(function () {
  window.goarInitTheme && window.goarInitTheme();

  const hub = window.GOAR_APIS_HUB;
  const I = window.goarIcon || (() => "");
  if (!hub) return;

  const SITE_BASE = "https://goarxyz.com";
  const esc = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const apis = hub.apis || [];
  const mcps = hub.mcps || [];

  // KPI counters
  const elApiTotal = document.getElementById("kpi-api-total");
  const elZeroKey = document.getElementById("kpi-api-zerokey");
  const elMcpTotal = document.getElementById("kpi-mcp-total");
  if (elApiTotal) elApiTotal.textContent = String(hub.totalApis || apis.length);
  if (elZeroKey) elZeroKey.textContent = String(hub.zeroKeyCount || apis.filter((a) => a.zeroKey).length);
  if (elMcpTotal) elMcpTotal.textContent = String(hub.totalMcps || mcps.length);

  const copySchemaBtn = document.getElementById("copy-openapi-url");
  if (copySchemaBtn) {
    copySchemaBtn.addEventListener("click", () => {
      const u = `${SITE_BASE}/api/v1/openapi.json`;
      navigator.clipboard && navigator.clipboard.writeText(u).catch(() => {});
      copySchemaBtn.textContent = "Copied!";
      setTimeout(() => { copySchemaBtn.textContent = "Copy Schema"; }, 1300);
    });
  }

  /* ── 1. Live "Use This Site as an API" Interactive Console ── */
  const HUB_ENDPOINTS = [
    { path: "api/v1/index.json", label: "Root API Manifest & Counts" },
    { path: "api/v1/openapi.json", label: "OpenAPI 3.1.0 Schema (1-Tap Import)" },
    { path: "api/v1/search?q=swiss&type=all&limit=5", label: "Live Edge Search (Cloudflare Worker)" },
    { path: "api/v1/health", label: "Live Edge Health & Datacenter" },
    { path: "api/v1/skills/index.json", label: "3,291 SKILL.md Playbooks Index" },
    { path: "api/v1/design-systems/index.json", label: "892 DESIGN.md Systems + 127 Brands + Covers" },
    { path: "api/v1/design-systems/docs.json", label: "37 DESIGN.md Guides, Comparisons & Blog" },
    { path: "api/v1/design-systems/md/brand-linear-app.md", label: "Sample Raw DESIGN.md (Linear)" },
    { path: "_webmcp/manifest.json", label: "WebMCP Discovery Manifest" },
    { path: "api/v1/apis/index.json", label: "186 Curated REST APIs Directory" },
    { path: "api/v1/mcp/index.json", label: "31 Official MCP Servers Directory" },
    { path: "llms.txt", label: "AI Agent Discovery (/llms.txt)" }
  ];

  let activeHubEp = HUB_ENDPOINTS[0];
  const epListEl = document.getElementById("hub-endpoints-list");
  const consoleLabel = document.getElementById("hub-console-label");
  const consoleSnippet = document.getElementById("hub-console-snippet");
  const consoleMeta = document.getElementById("hub-console-meta");
  const consoleOutput = document.getElementById("hub-console-output");

  function renderHubEndpoints() {
    if (!epListEl) return;
    epListEl.innerHTML = HUB_ENDPOINTS.map((ep, idx) => `
      <button type="button" class="open-api-ep-btn ${ep.path === activeHubEp.path ? "active" : ""}" data-hub-ep="${idx}">
        <span style="display:flex;align-items:center;gap:8px;min-width:0">
          <span class="http-get-badge">GET</span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">/${esc(ep.path)}</span>
        </span>
        <span style="font-family:var(--font-sans);font-size:11px;opacity:0.72;flex-shrink:0">${esc(ep.label)}</span>
      </button>
    `).join("");

    const fullUrl = `${SITE_BASE}/${activeHubEp.path}`;
    if (consoleLabel) consoleLabel.textContent = `GET /${activeHubEp.path}`;
    if (consoleSnippet) {
      consoleSnippet.textContent =
        `curl -s "${fullUrl}"\n\n` +
        `// JavaScript / TypeScript (CORS-enabled, zero API key)\n` +
        `const data = await fetch("${fullUrl}").then(r => r.${activeHubEp.path.endsWith(".json") ? "json()" : "text()"});`;
    }
  }

  if (epListEl) {
    epListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hub-ep]");
      if (!btn) return;
      activeHubEp = HUB_ENDPOINTS[Number(btn.dataset.hubEp)] || HUB_ENDPOINTS[0];
      renderHubEndpoints();
      if (consoleOutput) consoleOutput.hidden = true;
      if (consoleMeta) consoleMeta.textContent = 'Click "Run Live →" to inspect the live response.';
    });
  }

  document.getElementById("hub-copy-curl")?.addEventListener("click", (e) => {
    const fullUrl = `${SITE_BASE}/${activeHubEp.path}`;
    navigator.clipboard && navigator.clipboard.writeText(`curl -s "${fullUrl}"`).catch(() => {});
    e.target.textContent = "Copied!";
    setTimeout(() => { e.target.textContent = "Copy cURL"; }, 1200);
  });

  document.getElementById("hub-copy-fetch")?.addEventListener("click", (e) => {
    const fullUrl = `${SITE_BASE}/${activeHubEp.path}`;
    const snippet = `const data = await fetch("${fullUrl}").then(r => r.${activeHubEp.path.endsWith(".json") ? "json()" : "text()"});`;
    navigator.clipboard && navigator.clipboard.writeText(snippet).catch(() => {});
    e.target.textContent = "Copied!";
    setTimeout(() => { e.target.textContent = "Copy fetch()"; }, 1200);
  });

  document.getElementById("hub-run-live")?.addEventListener("click", async () => {
    if (!consoleOutput || !consoleMeta) return;
    consoleOutput.hidden = false;
    consoleOutput.textContent = "Fetching live response…";
    const t0 = performance.now();
    try {
      const res = await fetch(activeHubEp.path);
      const ms = Math.round(performance.now() - t0);
      const raw = await res.text();
      let pretty = raw;
      if (activeHubEp.path.endsWith(".json")) {
        try { pretty = JSON.stringify(JSON.parse(raw), null, 2); } catch (_) {}
      }
      const truncated = pretty.length > 4200 ? pretty.slice(0, 4200) + `\n\n… (${pretty.length.toLocaleString()} bytes total)` : pretty;
      consoleMeta.textContent = `HTTP ${res.status} OK · ${ms} ms · ${(raw.length / 1024).toFixed(1)} KB · CORS public-read`;
      consoleOutput.textContent = truncated;
    } catch (err) {
      consoleMeta.textContent = "Request failed";
      consoleOutput.textContent = String(err && err.message ? err.message : err);
    }
  });

  renderHubEndpoints();

  /* ── 2. Full Filterable APIs & Official MCP Directory ── */
  const modeBar = document.getElementById("apis-mode-bar");
  const catFilterEl = document.getElementById("apis-cat-filter");
  const sortEl = document.getElementById("apis-sort");
  const searchEl = document.getElementById("apis-search");
  const gridEl = document.getElementById("apis-grid");
  const descEl = document.getElementById("apis-cat-desc");
  const countEl = document.getElementById("apis-result-count");

  let activeMode = "all"; // all | zerokey | mcp | goar | saved
  let activeCat = "all";
  let sortBy = "zerokey-first";
  let query = "";

  if (catFilterEl && hub.categories) {
    catFilterEl.innerHTML = `<option value="all">All API Categories (${hub.categories.length})</option>` +
      hub.categories.map((c) => `<option value="${esc(c.name)}">${esc(c.name)} (${c.count})</option>`).join("");
  }

  const MODES = [
    { id: "all", label: "All REST APIs", count: () => apis.length, desc: "All 186 curated REST APIs spanning AI & LLMs, Science, Finance, Geo, Cloud, DevOps, Security, Design & Socials." },
    { id: "zerokey", label: "Zero-Key Instant", count: () => apis.filter((a) => a.zeroKey).length, desc: "55 zero-key public APIs that work immediately with zero credentials — click Test Live on any card to execute live requests." },
    { id: "mcp", label: "Official MCP Servers", count: () => mcps.length, desc: "31 official Model Context Protocol servers (Streamable HTTP & SSE) supporting OAuth 2.1 PKCE and zero-key live docs." },
    { id: "goar", label: "Built Into Goar App", count: () => apis.filter((a) => a.inGoarApp).length, desc: "Pre-wired native connectors already compiled into Goar Studio Android's PluginConnectorsCatalog." },
    { id: "saved", label: "Saved (Firebase)", count: () => (window.goarFirebase ? window.goarFirebase.getState().bookmarks.filter((b) => b.kind === "api" || b.kind === "mcp").length : 0), desc: "Your bookmarked APIs & MCP servers synced via Firebase Cloud Firestore." }
  ];

  function renderModeTabs() {
    if (!modeBar) return;
    modeBar.innerHTML = MODES.map((m) => `
      <button type="button" class="skills-cat-btn ${activeMode === m.id ? "active" : ""}" data-api-mode="${m.id}">
        <span>${esc(m.label)}</span>
        <span class="skills-cat-count">${m.count()}</span>
      </button>
    `).join("");
  }

  function renderGrid() {
    const modeMeta = MODES.find((m) => m.id === activeMode) || MODES[0];
    if (descEl) descEl.textContent = modeMeta.desc;
    const q = query.trim().toLowerCase();

    if (catFilterEl) catFilterEl.style.display = activeMode === "mcp" ? "none" : "";
    if (sortEl) sortEl.style.display = activeMode === "mcp" ? "none" : "";

    if (activeMode === "mcp") {
      const list = mcps.filter((m) => !q || `${m.name} ${m.summary} ${m.url} ${m.transport}`.toLowerCase().includes(q));
      if (countEl) countEl.textContent = `Showing ${list.length} of ${mcps.length} official MCP servers`;
      if (!list.length) {
        gridEl.innerHTML = `<div style="grid-column:1/-1;padding:42px;text-align:center;border-radius:20px;background:var(--surface-container);border:1px solid var(--outline-variant)"><strong>No matching MCP servers found</strong></div>`;
        return;
      }
      gridEl.innerHTML = list.map((m) => {
        const saved = window.goarFirebase && window.goarFirebase.isBookmarked("mcp", m.id);
        return `
          <article class="skill-card">
            <div class="skill-card-head">
              <span class="api-mcp-tag">${esc(m.transport === "STREAMABLE_HTTP" ? "Streamable HTTP" : m.transport)}</span>
              ${m.zeroKey
                ? `<span class="api-zerokey-tag">Zero-Key MCP</span>`
                : (m.oauth21 ? `<span class="api-auth-tag">OAuth 2.1 PKCE</span>` : `<span class="api-auth-tag">Bearer / Token</span>`)}
            </div>
            <h3 class="skill-card-title">${esc(m.name)}</h3>
            <div class="api-url-line" title="${esc(m.url)}">${esc(m.url)}</div>
            <p class="skill-card-desc">${esc(m.summary)}</p>
            <div class="skill-card-foot">
              <button type="button" class="skill-mini-btn ${saved ? "is-bookmarked" : ""}"
                data-bookmark-kind="mcp"
                data-bookmark-slug="${esc(m.id)}"
                data-bookmark-title="${esc(m.name)}"
                data-bookmark-url="${esc(m.url)}">
                <span data-bm-label>${saved ? "Saved" : "Save"}</span>
              </button>
              <div class="skill-card-actions">
                <button type="button" class="skill-mini-btn" data-copy-text="${esc(m.url)}">${I("copy", 12)} Copy URL</button>
                <button type="button" class="skill-mini-btn primary" data-inspect-mcp="${esc(m.id)}">Connect Info</button>
              </div>
            </div>
          </article>
        `;
      }).join("");
      return;
    }

    let list = apis.filter((a) => {
      if (activeMode === "zerokey" && !a.zeroKey) return false;
      if (activeMode === "goar" && !a.inGoarApp) return false;
      if (activeMode === "saved" && !(window.goarFirebase && window.goarFirebase.isBookmarked("api", a.id))) return false;
      if (activeCat !== "all" && a.category !== activeCat) return false;
      if (q) {
        const hay = `${a.name} ${a.id} ${a.category} ${a.domain} ${a.baseUrl} ${a.description} ${a.authType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Also include saved MCPs when on Saved tab
    const savedMcps = activeMode === "saved"
      ? mcps.filter((m) => window.goarFirebase && window.goarFirebase.isBookmarked("mcp", m.id))
      : [];

    if (sortBy === "zerokey-first") {
      list = list.slice().sort((a, b) => (b.zeroKey ? 1 : 0) - (a.zeroKey ? 1 : 0) || (b.sampleUrl ? 1 : 0) - (a.sampleUrl ? 1 : 0) || a.name.localeCompare(b.name));
    } else if (sortBy === "goar-first") {
      list = list.slice().sort((a, b) => (b.inGoarApp ? 1 : 0) - (a.inGoarApp ? 1 : 0) || a.name.localeCompare(b.name));
    } else {
      list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    }

    if (countEl) countEl.textContent = `Showing ${list.length + savedMcps.length} of ${apis.length} APIs`;

    if (!list.length && !savedMcps.length) {
      gridEl.innerHTML = `
        <div style="grid-column:1/-1;padding:48px 24px;text-align:center;border-radius:20px;background:var(--surface-container);border:1px solid var(--outline-variant)">
          <strong style="font-size:16px;color:var(--on-bg)">No matching APIs found</strong>
          <p style="margin:8px 0 0;color:var(--on-surface-variant);font-size:14px">Try another search keyword or category filter.</p>
        </div>
      `;
      return;
    }

    const apiCards = list.map((a) => {
      const saved = window.goarFirebase && window.goarFirebase.isBookmarked("api", a.id);
      const canTest = Boolean(a.sampleUrl);
      return `
        <article class="skill-card">
          <div class="skill-card-head">
            <span class="skill-repo-badge" title="${esc(a.category)}">${esc(a.category)}</span>
            ${a.zeroKey
              ? `<span class="api-zerokey-tag">Zero-Key</span>`
              : `<span class="api-auth-tag">${esc(a.authType || "API Key")}</span>`}
          </div>
          <h3 class="skill-card-title">${esc(a.name)}</h3>
          <div class="api-url-line" title="${esc(a.baseUrl || a.domain)}">${esc(a.baseUrl || a.domain)}</div>
          <p class="skill-card-desc">${esc(a.description)}</p>
          <div class="skill-card-foot">
            <button type="button" class="skill-mini-btn ${saved ? "is-bookmarked" : ""}"
              data-bookmark-kind="api"
              data-bookmark-slug="${esc(a.id)}"
              data-bookmark-title="${esc(a.name)}"
              data-bookmark-url="${esc(a.sampleUrl || a.baseUrl || "")}">
              <span data-bm-label>${saved ? "Saved" : "Save"}</span>
            </button>
            <div class="skill-card-actions">
              <button type="button" class="skill-mini-btn" data-copy-text="${esc(a.sampleUrl || a.baseUrl)}">${I("copy", 12)} URL</button>
              <button type="button" class="skill-mini-btn primary" data-inspect-api="${esc(a.id)}">${canTest ? "Test Live ⚡" : "Inspect"}</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    const savedMcpCards = savedMcps.map((m) => `
      <article class="skill-card">
        <div class="skill-card-head">
          <span class="api-mcp-tag">MCP · ${esc(m.transport)}</span>
          <span class="api-auth-tag">${m.zeroKey ? "Zero-Key" : "OAuth 2.1"}</span>
        </div>
        <h3 class="skill-card-title">${esc(m.name)}</h3>
        <div class="api-url-line">${esc(m.url)}</div>
        <p class="skill-card-desc">${esc(m.summary)}</p>
        <div class="skill-card-foot">
          <button type="button" class="skill-mini-btn is-bookmarked" data-bookmark-kind="mcp" data-bookmark-slug="${esc(m.id)}" data-bookmark-title="${esc(m.name)}" data-bookmark-url="${esc(m.url)}"><span data-bm-label>Saved</span></button>
          <button type="button" class="skill-mini-btn primary" data-inspect-mcp="${esc(m.id)}">Connect Info</button>
        </div>
      </article>
    `).join("");

    gridEl.innerHTML = apiCards + savedMcpCards;
  }

  /* ── 3. Live In-Browser API Tester Modal ── */
  const modalBackdrop = document.getElementById("api-modal-backdrop");
  const modalTitle = document.getElementById("api-modal-title");
  const modalMeta = document.getElementById("api-modal-meta");
  const testerUrl = document.getElementById("api-tester-url");
  const testerSend = document.getElementById("api-tester-send");
  const testerStatus = document.getElementById("api-tester-status");
  const testerOutput = document.getElementById("api-tester-output");
  const opsWrap = document.getElementById("api-modal-ops-wrap");
  const opsList = document.getElementById("api-modal-ops");

  async function runTesterGet() {
    const url = testerUrl.value.trim();
    if (!url) return;
    testerStatus.textContent = "Sending live GET request…";
    testerOutput.textContent = "Loading…";
    const t0 = performance.now();
    try {
      const res = await fetch(url);
      const ms = Math.round(performance.now() - t0);
      const raw = await res.text();
      let pretty = raw;
      try { pretty = JSON.stringify(JSON.parse(raw), null, 2); } catch (_) {}
      testerStatus.textContent = `HTTP ${res.status} · ${ms} ms · ${(raw.length / 1024).toFixed(1)} KB`;
      testerOutput.textContent = pretty.length > 6000 ? pretty.slice(0, 6000) + "\n\n… (truncated)" : pretty;
    } catch (err) {
      testerStatus.textContent = "Browser CORS or network restriction — use cURL or Goar Studio Android (native OkHttp has zero CORS limits).";
      testerOutput.textContent = `curl -s "${url}"\n\n// Browser error: ${err && err.message ? err.message : err}`;
    }
  }

  function openApiModal(apiObj) {
    modalTitle.textContent = apiObj.name;
    modalMeta.textContent = `${apiObj.category} · ${apiObj.authType}${apiObj.inGoarApp ? " · Built into Goar Android" : ""}`;
    const targetUrl = apiObj.sampleUrl || apiObj.baseUrl || `https://${apiObj.domain}`;
    testerUrl.value = targetUrl;

    if (apiObj.operations && apiObj.operations.length) {
      opsWrap.hidden = false;
      opsList.innerHTML = apiObj.operations.map((op) => `
        <div class="fb-saved-row" style="padding:8px 12px">
          <div style="display:flex;align-items:center;gap:8px;min-width:0">
            <span class="http-get-badge">${esc(op.method)}</span>
            <code style="font-size:11.5px;color:var(--on-bg)">${esc(op.path)}</code>
          </div>
          <span style="font-size:12px;color:var(--on-surface-variant)">${esc(op.summary)}</span>
        </div>
      `).join("");
    } else {
      opsWrap.hidden = true;
    }

    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";

    if (apiObj.sampleUrl) {
      runTesterGet();
    } else {
      testerStatus.textContent = apiObj.zeroKey
        ? "Zero-key endpoint ready. Click Send Live GET or copy cURL."
        : `Requires ${apiObj.authType}. Connect directly in Goar Studio Android → API Hub Quick Connect.`;
      testerOutput.textContent = `curl -i "${targetUrl}"${apiObj.zeroKey ? "" : `\n  -H "Authorization: Bearer $API_KEY"`}`;
    }
  }

  function openMcpModal(mcpObj) {
    modalTitle.textContent = mcpObj.name;
    modalMeta.textContent = `MCP Server · ${mcpObj.transport} · ${mcpObj.zeroKey ? "Zero-Key" : (mcpObj.oauth21 ? "OAuth 2.1 PKCE" : "Bearer Token")}`;
    testerUrl.value = mcpObj.url;
    opsWrap.hidden = true;
    testerStatus.textContent = "Paste this MCP URL straight into Goar Studio Android → Settings → API Hub (auto-detects MCP + OAuth 2.1 PKCE).";
    testerOutput.textContent = JSON.stringify({
      mcpServers: {
        [mcpObj.id]: {
          url: mcpObj.url,
          transport: mcpObj.transport,
          auth: mcpObj.zeroKey ? "none" : (mcpObj.oauth21 ? "oauth2.1-pkce" : "bearer")
        }
      }
    }, null, 2);
    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  modeBar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-api-mode]");
    if (!btn) return;
    activeMode = btn.dataset.apiMode;
    renderModeTabs();
    renderGrid();
  });
  searchEl.addEventListener("input", () => { query = searchEl.value; renderGrid(); });
  catFilterEl.addEventListener("change", () => { activeCat = catFilterEl.value; renderGrid(); });
  sortEl.addEventListener("change", () => { sortBy = sortEl.value; renderGrid(); });

  gridEl.addEventListener("click", (e) => {
    const cpBtn = e.target.closest("[data-copy-text]");
    if (cpBtn) {
      navigator.clipboard && navigator.clipboard.writeText(cpBtn.dataset.copyText).catch(() => {});
      const prev = cpBtn.innerHTML;
      cpBtn.innerHTML = `${I("check", 12)} Copied`;
      setTimeout(() => { cpBtn.innerHTML = prev; }, 1200);
      return;
    }
    const apiBtn = e.target.closest("[data-inspect-api]");
    if (apiBtn) {
      const obj = apis.find((a) => a.id === apiBtn.dataset.inspectApi);
      if (obj) openApiModal(obj);
      return;
    }
    const mcpBtn = e.target.closest("[data-inspect-mcp]");
    if (mcpBtn) {
      const obj = mcps.find((m) => m.id === mcpBtn.dataset.inspectMcp);
      if (obj) openMcpModal(obj);
    }
  });

  testerSend.addEventListener("click", runTesterGet);
  document.getElementById("api-modal-close").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modalBackdrop.hidden) closeModal(); });

  document.getElementById("api-modal-copy-url").addEventListener("click", (e) => {
    navigator.clipboard && navigator.clipboard.writeText(testerUrl.value.trim()).catch(() => {});
    e.target.textContent = "Copied!";
    setTimeout(() => { e.target.textContent = "Copy Endpoint"; }, 1200);
  });
  document.getElementById("api-modal-copy-curl").addEventListener("click", (e) => {
    navigator.clipboard && navigator.clipboard.writeText(`curl -s "${testerUrl.value.trim()}"`).catch(() => {});
    e.target.textContent = "Copied!";
    setTimeout(() => { e.target.textContent = "Copy cURL"; }, 1200);
  });

  if (window.goarFirebase) {
    window.goarFirebase.subscribe(() => {
      renderModeTabs();
      if (activeMode === "saved") renderGrid();
    });
  }

  renderModeTabs();
  renderGrid();
})();
