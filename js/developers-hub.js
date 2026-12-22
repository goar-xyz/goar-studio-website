/* ============================================================================
 * GOAR STUDIO — PUBLIC CATALOG API & DEVELOPER PORTAL CONTROLLER (developers.html)
 * Powers:
 *   1. Interactive Public Catalog Endpoint Console (cURL / fetch / Python + Run Live)
 *   2. Instant Client-Side Catalog Search Playground (/api/v1/*-endpoint/index.json)
 * ============================================================================ */

(function () {
  window.goarInitTheme && window.goarInitTheme();

  const SITE_ORIGIN = "https://goarxyz.com";

  const esc = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const ENDPOINTS = [
    { group: "Discovery", path: "api/v1/index.json", label: "Root Catalog Manifest", json: true },
    { group: "Discovery", path: "api/v1/openapi.json", label: "OpenAPI 3.1.0 Schema", json: true },
    { group: "Design Systems", path: "api/v1/design-systems/index.json", label: "759 DESIGN.md Index", json: true },
    { group: "Design Systems", path: "api/v1/design-systems/md/minimalism-swiss-style.md", label: "Sample DESIGN.md Spec", json: false },
    { group: "Design Systems", path: "api/v1/design-systems/html/minimalism-swiss-style.html", label: "Sample Live HTML Specimen", json: false },
    { group: "Design Systems", path: "api/v1/design-systems/docs.json", label: "37 Authoring Guides", json: true },
    { group: "Skills", path: "api/v1/skills/index.json", label: "120 Curated SKILL.md Index", json: true },
    { group: "Skills", path: "api/v1/skills/md/pdf.md", label: "Sample SKILL.md Playbook", json: false },
    { group: "Directory", path: "api/v1/apis/index.json", label: "185 Third-Party REST APIs", json: true },
    { group: "Directory", path: "api/v1/mcp/index.json", label: "31 Official MCP Servers", json: true },
    { group: "Discovery", path: "_webmcp/manifest.json", label: "WebMCP Discovery", json: true },
    { group: "Discovery", path: "llms.txt", label: "AI Agent Site Map", json: false }
  ];

  let activeEp = ENDPOINTS[0];
  let activeLang = "curl";

  const epListEl = document.getElementById("dev-endpoints-list");
  const labelEl = document.getElementById("dev-console-label");
  const snippetEl = document.getElementById("dev-console-snippet");
  const metaEl = document.getElementById("dev-console-meta");
  const outputEl = document.getElementById("dev-console-output");
  const copyBtn = document.getElementById("dev-copy-snippet");
  const runBtn = document.getElementById("dev-run-live");

  function fullUrlFor(ep) {
    return `${SITE_ORIGIN}/${ep.path}`;
  }

  function buildSnippet(ep, lang) {
    const url = fullUrlFor(ep);
    if (lang === "js") {
      return `const res = await fetch("${url}");\nconst data = await res.${ep.json ? "json()" : "text()"};\nconsole.log(data);`;
    }
    if (lang === "py") {
      return `import urllib.request${ep.json ? ", json" : ""}\n\nreq = urllib.request.Request("${url}", headers={"User-Agent": "GoarClient/2.0"})\nwith urllib.request.urlopen(req) as r:\n    data = ${ep.json ? "json.loads(r.read())" : "r.read().decode('utf-8')"}\nprint(data)`;
    }
    return `curl -s "${url}"`;
  }

  function renderEndpoints() {
    if (!epListEl) return;
    epListEl.innerHTML = ENDPOINTS.map((ep, idx) => `
      <button type="button" class="open-api-ep-btn ${ep.path === activeEp.path ? "active" : ""}" data-dev-ep="${idx}">
        <span style="display:flex;align-items:center;gap:8px;min-width:0">
          <span class="http-get-badge">GET</span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">/${esc(ep.path)}</span>
        </span>
        <span style="font-family:var(--font-sans);font-size:11px;opacity:0.72;flex-shrink:0">${esc(ep.label)}</span>
      </button>
    `).join("");

    if (labelEl) labelEl.textContent = `GET /${activeEp.path}`;
    if (snippetEl) snippetEl.textContent = buildSnippet(activeEp, activeLang);
  }

  if (epListEl) {
    epListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dev-ep]");
      if (!btn) return;
      activeEp = ENDPOINTS[Number(btn.dataset.devEp)] || ENDPOINTS[0];
      renderEndpoints();
      if (outputEl) outputEl.hidden = true;
      if (metaEl) metaEl.textContent = 'Click “Run Live →” to inspect the real response.';
    });
  }

  document.querySelectorAll("[data-dev-lang]").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeLang = tab.dataset.devLang;
      document.querySelectorAll("[data-dev-lang]").forEach((t) => t.classList.toggle("active", t.dataset.devLang === activeLang));
      if (snippetEl) snippetEl.textContent = buildSnippet(activeEp, activeLang);
    });
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const txt = buildSnippet(activeEp, activeLang);
      navigator.clipboard && navigator.clipboard.writeText(txt).catch(() => {});
      copyBtn.textContent = "Copied!";
      setTimeout(() => { copyBtn.textContent = "Copy Snippet"; }, 1200);
    });
  }

  if (runBtn) {
    runBtn.addEventListener("click", async () => {
      if (!outputEl || !metaEl) return;
      outputEl.hidden = false;
      outputEl.textContent = "Fetching live response…";
      const t0 = performance.now();
      try {
        const res = await fetch(activeEp.path);
        const ms = Math.round(performance.now() - t0);
        const raw = await res.text();
        let pretty = raw;
        if (activeEp.json) {
          try { pretty = JSON.stringify(JSON.parse(raw), null, 2); } catch (_) {}
        }
        const clipped = pretty.length > 4400 ? pretty.slice(0, 4400) + `\n\n… (${pretty.length.toLocaleString()} bytes total)` : pretty;
        metaEl.textContent = `HTTP ${res.status} OK · ${ms} ms · ${(raw.length / 1024).toFixed(1)} KB · CORS *`;
        outputEl.textContent = clipped;
      } catch (err) {
        metaEl.textContent = "Request failed";
        outputEl.textContent = String(err && err.message ? err.message : err);
      }
    });
  }

  /* ── Instant Catalog Search Playground (Pure Public Static JSON Indexes) ── */
  const searchForm = document.getElementById("dev-search-form");
  const searchQ = document.getElementById("dev-search-q");
  const searchType = document.getElementById("dev-search-type");
  const searchMeta = document.getElementById("dev-search-meta");
  const searchOutput = document.getElementById("dev-search-output");
  const catalogCache = {};

  async function loadCatalog(key, path) {
    if (!catalogCache[key]) {
      const res = await fetch(path);
      if (!res.ok) throw new Error(`Failed to fetch /${path} (HTTP ${res.status})`);
      catalogCache[key] = await res.json();
    }
    return catalogCache[key];
  }

  async function runCatalogSearch() {
    if (!searchQ || !searchType || !searchOutput || !searchMeta) return;
    const rawQ = searchQ.value.trim() || "swiss";
    const q = rawQ.toLowerCase();
    const type = searchType.value || "all";
    const limit = 6;
    searchOutput.textContent = "Querying public JSON catalogs…";
    const t0 = performance.now();
    try {
      const results = {};
      if (type === "all" || type === "design") {
        const d = await loadCatalog("design", "api/v1/design-systems/index.json");
        results.designSystems = (d.items || [])
          .filter((x) => `${x.title} ${x.slug} ${x.type || ""} ${x.era || ""} ${x.description || ""} ${(x.keywords || []).join(" ")}`.toLowerCase().includes(q))
          .slice(0, limit)
          .map(({ slug, title, type: t, era, colors, mdUrl, htmlUrl, coverUrl }) => ({ slug, title, type: t, era, colors, mdUrl, htmlUrl, coverUrl }));
      }
      if (type === "all" || type === "skills") {
        const s = await loadCatalog("skills", "api/v1/skills/index.json");
        results.skills = (s.skills || [])
          .filter((x) => `${x.title} ${x.slug} ${x.description || ""} ${x.category || ""} ${x.repo || ""}`.toLowerCase().includes(q))
          .slice(0, limit)
          .map(({ slug, title, category, repo, description, mdUrl }) => ({ slug, title, category, repo, description, mdUrl }));
      }
      if (type === "all" || type === "apis") {
        const a = await loadCatalog("apis", "api/v1/apis/index.json");
        results.apis = (a.apis || [])
          .filter((x) => `${x.name} ${x.id} ${x.category || ""} ${x.description || ""} ${x.baseUrl || ""}`.toLowerCase().includes(q))
          .slice(0, limit)
          .map(({ id, name, category, authType, zeroKey, baseUrl }) => ({ id, name, category, authType, zeroKey, baseUrl }));
      }
      if (type === "all" || type === "mcp") {
        const m = await loadCatalog("mcp", "api/v1/mcp/index.json");
        results.mcpServers = (m.servers || [])
          .filter((x) => `${x.name} ${x.id} ${x.summary || ""} ${x.url || ""}`.toLowerCase().includes(q))
          .slice(0, limit)
          .map(({ id, name, category, transport, url }) => ({ id, name, category, transport, url }));
      }
      const ms = Math.round(performance.now() - t0);
      searchMeta.textContent = `200 OK · ${ms} ms · Filtered public /api/v1/*/index.json for "${rawQ}" (type=${type})`;
      searchOutput.textContent = JSON.stringify({ query: rawQ, type, limit, results }, null, 2);
    } catch (err) {
      searchMeta.textContent = "Catalog query failed";
      searchOutput.textContent = String(err && err.message ? err.message : err);
    }
  }

  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      runCatalogSearch();
    });
  }

  renderEndpoints();
})();
