/* ============================================================================
 * GOAR STUDIO — OPEN API & DEVELOPER PORTAL CONTROLLER (developers.html)
 * Powers:
 *   1. Live Cloudflare Edge Health Probe (api.goarxyz.com/v1/health)
 *   2. Interactive Public Endpoint Console (cURL / fetch / Python + Run Live)
 *   3. Real-Time Edge Search Playground (api.goarxyz.com/v1/search)
 * ============================================================================ */

(function () {
  window.goarInitTheme && window.goarInitTheme();

  const API_ORIGIN = "https://api.goarxyz.com";
  const SITE_ORIGIN = "https://goarxyz.com";

  const esc = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const ENDPOINTS = [
    { path: "v1/index.json", localPath: "api/v1/index.json", label: "Root Manifest & Counts", json: true },
    { path: "v1/openapi.json", localPath: "api/v1/openapi.json", label: "OpenAPI 3.1.0 Schema", json: true },
    { path: "v1/health", remoteOnly: true, label: "Live Edge Health & Colo", json: true },
    { path: "v1/search?q=apple&type=all&limit=5", remoteOnly: true, label: "Real-Time Edge Search", json: true },
    { path: "v1/design-systems/index.json", localPath: "api/v1/design-systems/index.json", label: "892 DESIGN.md Index", json: true },
    { path: "v1/design-systems/md/brand-linear-app.md", localPath: "api/v1/design-systems/md/brand-linear-app.md", label: "Sample DESIGN.md (Linear)", json: false },
    { path: "v1/design-systems/docs.json", localPath: "api/v1/design-systems/docs.json", label: "37 Agent Guides Index", json: true },
    { path: "v1/skills/index.json", localPath: "api/v1/skills/index.json", label: "3,291 SKILL.md Index", json: true },
    { path: "v1/apis/index.json", localPath: "api/v1/apis/index.json", label: "186 REST APIs Directory", json: true },
    { path: "v1/mcp/index.json", localPath: "api/v1/mcp/index.json", label: "31 Official MCP Servers", json: true },
    { path: "_webmcp/manifest.json", origin: SITE_ORIGIN, localPath: "_webmcp/manifest.json", label: "WebMCP Discovery", json: true },
    { path: "llms.txt", origin: SITE_ORIGIN, localPath: "llms.txt", label: "AI Agent Discovery", json: false }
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
  const edgeBadge = document.getElementById("dev-edge-badge");

  function fullUrlFor(ep) {
    return `${ep.origin || API_ORIGIN}/${ep.path}`;
  }

  function buildSnippet(ep, lang) {
    const url = fullUrlFor(ep);
    if (lang === "js") {
      return `const res = await fetch("${url}");\nconst data = await res.${ep.json ? "json()" : "text()"};\nconsole.log(data);`;
    }
    if (lang === "py") {
      return `import urllib.request${ep.json ? ", json" : ""}\n\nreq = urllib.request.Request("${url}", headers={"User-Agent": "GoarClient/1.0"})\nwith urllib.request.urlopen(req) as r:\n    data = ${ep.json ? "json.loads(r.read())" : "r.read().decode('utf-8')"}\nprint(data)`;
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
      const fetchTarget = activeEp.remoteOnly ? fullUrlFor(activeEp) : (activeEp.localPath || fullUrlFor(activeEp));
      const t0 = performance.now();
      try {
        const res = await fetch(fetchTarget);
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

  /* ── Live Edge Search Playground ── */
  const searchForm = document.getElementById("dev-search-form");
  const searchQ = document.getElementById("dev-search-q");
  const searchType = document.getElementById("dev-search-type");
  const searchMeta = document.getElementById("dev-search-meta");
  const searchOutput = document.getElementById("dev-search-output");

  async function runEdgeSearch() {
    if (!searchQ || !searchType || !searchOutput || !searchMeta) return;
    const q = searchQ.value.trim() || "linear";
    const type = searchType.value || "all";
    const url = `${API_ORIGIN}/v1/search?q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}&limit=6`;
    searchMeta.textContent = `GET ${url}`;
    searchOutput.textContent = "Querying Cloudflare Workers Edge…";
    const t0 = performance.now();
    try {
      const res = await fetch(url);
      const ms = Math.round(performance.now() - t0);
      const data = await res.json();
      searchMeta.textContent = `HTTP ${res.status} OK · ${ms} ms · Edge Colo: ${data.edgeColo || "EDGE"} · GET ${url}`;
      searchOutput.textContent = JSON.stringify(data, null, 2);
    } catch (err) {
      searchMeta.textContent = `Edge search failed (${url})`;
      searchOutput.textContent = String(err && err.message ? err.message : err);
    }
  }

  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      runEdgeSearch();
    });
  }

  /* ── Live Edge Health Badge Probe ── */
  if (edgeBadge) {
    const t0 = performance.now();
    fetch(`${API_ORIGIN}/v1/health`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data) return;
        const ms = Math.round(performance.now() - t0);
        edgeBadge.textContent = `api.goarxyz.com · Live on Cloudflare Edge (${data.colo || "GLOBAL"} · ${ms} ms) · CORS *`;
      })
      .catch(() => {});
  }

  renderEndpoints();
})();
