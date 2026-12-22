/* ============================================================================
 * GOAR STUDIO — UNIFIED MCP-FIRST CONNECTORS DIRECTORY CONTROLLER (apis.html)
 * 196 unified connectors compiled 1:1 into Goar Studio Android:
 *   - 60 Official Remote & Local MCP Servers (prioritized ahead of raw REST)
 *   - 61 Zero-Key Instant Connectors (Zero-Key MCPs + Zero-Key Public REST APIs)
 *   - 136 Non-MCP REST & Native Connectors
 * ============================================================================ */

(function () {
  window.goarInitTheme && window.goarInitTheme();

  const hub = window.GOAR_CONNECTORS_HUB || window.GOAR_APIS_HUB;
  const I = window.goarIcon || (() => "");
  const renderIcon = window.goarRenderApiIcon || (() => "");
  const resolveHost = window.goarResolveApiHost || (() => "");
  if (!hub) return;

  const esc = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const connectors = Array.isArray(hub.connectors) && hub.connectors.length
    ? hub.connectors
    : [
        ...(hub.mcps || []).map((m) => ({
          id: m.id,
          name: m.name,
          description: m.summary,
          category: m.category || "Engineering & Cloud",
          domain: m.domain || "",
          kind: "mcp",
          protocol: "MCP",
          url: m.url,
          baseUrl: m.url,
          transport: m.transport || "STREAMABLE_HTTP",
          authType: m.zeroKey ? "Zero-Key MCP" : (m.oauth21 ? "OAuth 2.1 PKCE" : "API Key / Bearer"),
          oauth21: Boolean(m.oauth21),
          zeroKey: Boolean(m.zeroKey),
          inGoarApp: true,
          sampleUrl: "",
          operations: []
        })),
        ...(hub.apis || []).map((a) => ({
          id: a.id,
          name: a.name,
          description: a.description,
          category: a.category || "Data, Finance & Research",
          domain: a.domain || "",
          kind: a.kind || "rest",
          protocol: a.kind === "native" ? "Native" : "REST",
          url: a.baseUrl || `https://${a.domain}`,
          baseUrl: a.baseUrl || "",
          transport: a.kind === "native" ? "NATIVE" : "REST",
          authType: a.zeroKey ? "Zero-Key REST" : (a.authType || "API Key"),
          oauth21: false,
          zeroKey: Boolean(a.zeroKey),
          inGoarApp: true,
          sampleUrl: a.sampleUrl || "",
          operations: a.operations || []
        }))
      ];

  const mcpCount = connectors.filter((c) => c.kind === "mcp").length;
  const zeroKeyCount = connectors.filter((c) => c.zeroKey).length;
  const restCount = connectors.filter((c) => c.kind !== "mcp").length;

  // Live Stat Counters
  const elConnTotal = document.getElementById("kpi-connectors-total");
  const elMcpTotal = document.getElementById("kpi-mcp-total");
  const elZeroKey = document.getElementById("kpi-api-zerokey");
  if (elConnTotal) elConnTotal.textContent = String(connectors.length);
  if (elMcpTotal) elMcpTotal.textContent = String(mcpCount);
  if (elZeroKey) elZeroKey.textContent = String(zeroKeyCount);

  /* ── Unified Connectors Directory Controls ── */
  const modeBar = document.getElementById("apis-mode-bar");
  const catFilterEl = document.getElementById("apis-cat-filter");
  const sortEl = document.getElementById("apis-sort");
  const searchEl = document.getElementById("apis-search");
  const gridEl = document.getElementById("apis-grid");
  const descEl = document.getElementById("apis-cat-desc");
  const countEl = document.getElementById("apis-result-count");
  if (!gridEl) return;

  let activeMode = "all"; // all | mcp | zerokey | rest
  let activeCat = "all";
  let sortBy = "mcp-first";
  let query = "";

  // Populate unified categories across ALL 196 connectors (MCPs + REST)
  if (catFilterEl) {
    const catMap = new Map();
    connectors.forEach((c) => {
      const cat = c.category || "Engineering & Cloud";
      catMap.set(cat, (catMap.get(cat) || 0) + 1);
    });
    const cats = Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    catFilterEl.innerHTML = `<option value="all">All Categories (${cats.length})</option>` +
      cats.map((c) => `<option value="${esc(c.name)}">${esc(c.name)} (${c.count})</option>`).join("");
  }

  const MODES = [
    {
      id: "all",
      label: "All Connectors",
      count: () => connectors.length,
      desc: `All ${connectors.length} unified connectors compiled directly into Goar Studio Android — discovered and managed autonomously by the agent in chat.`
    },
    {
      id: "mcp",
      label: "Official MCPs",
      count: () => mcpCount,
      desc: `${mcpCount} official vendor-hosted Streamable HTTP & SSE Model Context Protocol servers with deep link OAuth 2.1 PKCE and zero manual setup.`
    },
    {
      id: "oauth",
      label: "OAuth 2.1 & Cloud",
      count: () => connectors.filter((c) => c.oauth21 || (c.authType && c.authType.toLowerCase().includes("oauth"))).length,
      desc: `Cloud and developer platforms supporting seamless OAuth 2.1 PKCE authentication intents and automatic custom-tab callback return to Goar chat.`
    },
    {
      id: "rest",
      label: "Developer APIs",
      count: () => restCount,
      desc: `${restCount} high-throughput developer platform APIs integrated natively into the agent's autonomous tool engine.`
    }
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

    let list = connectors.filter((c) => {
      if (activeMode === "mcp" && c.kind !== "mcp") return false;
      if (activeMode === "oauth" && !(c.oauth21 || (c.authType && c.authType.toLowerCase().includes("oauth")))) return false;
      if (activeMode === "rest" && c.kind === "mcp") return false;
      if (activeCat !== "all" && c.category !== activeCat) return false;
      if (q) {
        const hay = `${c.name} ${c.id} ${c.protocol} ${c.kind} ${c.category} ${c.domain} ${c.url} ${c.description} ${c.authType} ${c.transport}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "mcp-first") {
      list = list.slice().sort((a, b) =>
        ((b.kind === "mcp") ? 1 : 0) - ((a.kind === "mcp") ? 1 : 0) ||
        (b.oauth21 ? 1 : 0) - (a.oauth21 ? 1 : 0) ||
        a.name.localeCompare(b.name)
      );
    } else if (sortBy === "oauth-first") {
      list = list.slice().sort((a, b) =>
        (b.oauth21 ? 1 : 0) - (a.oauth21 ? 1 : 0) ||
        ((b.kind === "mcp") ? 1 : 0) - ((a.kind === "mcp") ? 1 : 0) ||
        a.name.localeCompare(b.name)
      );
    } else {
      list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    }

    if (countEl) {
      countEl.textContent = `Showing ${list.length} of ${connectors.length} unified connectors`;
    }

    if (!list.length) {
      gridEl.innerHTML = `
        <div style="grid-column:1/-1;padding:48px 24px;text-align:center;border-radius:18px;background:var(--cm-card-bg);border:1px solid var(--cm-hairline)">
          <strong style="font-size:16px;color:var(--on-bg)">No matching connectors found</strong>
          <p style="margin:8px 0 0;color:var(--on-surface-variant);font-size:14px">Try another search keyword, protocol tab, or category filter.</p>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = list.map((c) => {
      const isMcp = c.kind === "mcp";
      const canTest = !isMcp && Boolean(c.sampleUrl);
      const host = resolveHost(c) || c.domain || "localhost";
      const primaryBadge = isMcp
        ? `<span class="api-mcp-tag">Official MCP — ${esc(c.transport === "STREAMABLE_HTTP" ? "HTTP" : c.transport)}</span>`
        : `<span class="skill-repo-badge" title="${esc(c.category)}">${esc(c.category)}</span>`;
      const authBadge = c.oauth21
        ? `<span class="api-zerokey-tag">OAuth 2.1 PKCE</span>`
        : (c.zeroKey
          ? `<span class="api-zerokey-tag">Pre-Authorized</span>`
          : `<span class="api-auth-tag">${esc(c.authType || "API Key")}</span>`);

      return `
        <article class="skill-card">
          <div class="skill-card-head">
            ${primaryBadge}
            ${authBadge}
          </div>
          <div class="api-card-title-row">
            ${renderIcon(c, isMcp ? "mcp" : "api")}
            <div class="api-card-title-meta">
              <h3 class="skill-card-title">${esc(c.name)}</h3>
              <div class="api-card-host">${esc(host)} — ${esc(c.category)}</div>
            </div>
          </div>
          <div class="api-url-line" title="${esc(c.url || c.domain)}">${esc(c.url || c.domain)}</div>
          <p class="skill-card-desc">${esc(c.description)}</p>
          <div class="skill-card-foot" style="justify-content:space-between;align-items:center">
            <span style="font-family:var(--font-mono);font-size:10.5px;color:var(--on-surface-variant)">In Goar Android</span>
            <div class="skill-card-actions">
              <button type="button" class="skill-mini-btn" data-copy-text="${esc(c.sampleUrl || c.url)}">${I("copy", 12)} Copy URL</button>
              <button type="button" class="skill-mini-btn primary" data-inspect-connector="${esc(c.id)}">${isMcp ? "MCP Specs →" : "Inspect →"}</button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  /* ── Live Connector Inspector & In-Browser GET Tester Modal ── */
  const modalBackdrop = document.getElementById("api-modal-backdrop");
  const modalIcon = document.getElementById("api-modal-icon");
  const modalTitle = document.getElementById("api-modal-title");
  const modalMeta = document.getElementById("api-modal-meta");
  const testerUrl = document.getElementById("api-tester-url");
  const testerSend = document.getElementById("api-tester-send");
  const testerStatus = document.getElementById("api-tester-status");
  const testerOutput = document.getElementById("api-tester-output");
  const opsWrap = document.getElementById("api-modal-ops-wrap");
  const opsList = document.getElementById("api-modal-ops");
  let activeConnector = null;

  async function runTesterGet() {
    if (!testerUrl || !testerStatus || !testerOutput) return;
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
      testerStatus.textContent = `HTTP ${res.status} — ${ms} ms — ${(raw.length / 1024).toFixed(1)} KB`;
      testerOutput.textContent = pretty.length > 6000 ? pretty.slice(0, 6000) + "\n\n… (truncated)" : pretty;
    } catch (err) {
      testerStatus.textContent = "Browser CORS restriction — use cURL or Goar Studio Android (native OkHttp has zero CORS limits).";
      testerOutput.textContent = `curl -s "${url}"\n\n// Browser error: ${err && err.message ? err.message : err}`;
    }
  }

  function openConnectorModal(conn) {
    if (!modalBackdrop) return;
    activeConnector = conn;
    const isMcp = conn.kind === "mcp";
    if (modalIcon) modalIcon.innerHTML = renderIcon(conn, isMcp ? "mcp" : "api", 22);
    modalTitle.textContent = conn.name;
    modalMeta.textContent = `${isMcp ? `Official MCP (${conn.transport})` : conn.protocol} — ${conn.category} — ${conn.authType} — Built into Goar Android`;

    if (isMcp) {
      testerUrl.value = conn.url;
      if (testerSend) testerSend.style.display = "none";
      opsWrap.hidden = true;
      testerStatus.textContent = "Pre-bundled inside Goar Studio Android → Settings → Connectors (auto-detects MCP transport & OAuth 2.1 PKCE).";
      testerOutput.textContent = JSON.stringify({
        mcpServers: {
          [conn.id]: {
            url: conn.url,
            transport: conn.transport,
            auth: conn.zeroKey ? "none" : (conn.oauth21 ? "oauth2.1-pkce" : "bearer")
          }
        }
      }, null, 2);
      modalBackdrop.hidden = false;
      document.body.style.overflow = "hidden";
      return;
    }

    if (testerSend) testerSend.style.display = "";
    const targetUrl = conn.sampleUrl || conn.baseUrl || conn.url || `https://${conn.domain}`;
    testerUrl.value = targetUrl;

    if (conn.operations && conn.operations.length) {
      opsWrap.hidden = false;
      opsList.innerHTML = conn.operations.map((op) => `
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

    if (testerSend) {
      testerSend.textContent = "Copy Endpoint URL";
      testerSend.onclick = () => {
        navigator.clipboard && navigator.clipboard.writeText(targetUrl).catch(() => {});
        testerSend.textContent = "Copied!";
        setTimeout(() => { testerSend.textContent = "Copy Endpoint URL"; }, 1200);
      };
    }
    testerStatus.textContent = conn.oauth21
      ? "Configured with OAuth 2.1 PKCE and Android Intent deep link (goar://oauth/callback)."
      : `Pre-configured in Goar Studio Android. Autonomous agent calls this connector directly in chat.`;
    testerOutput.textContent = JSON.stringify({
      connectorId: conn.id,
      protocol: conn.protocol,
      endpoint: targetUrl,
      authType: conn.authType,
      agentMode: "Autonomous (in-chat discovery)",
      deepLinkRedirect: conn.oauth21 ? "goar://oauth/callback" : null
    }, null, 2);
  }

  function closeModal() {
    if (!modalBackdrop) return;
    modalBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  modeBar && modeBar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-api-mode]");
    if (!btn) return;
    activeMode = btn.dataset.apiMode;
    renderModeTabs();
    renderGrid();
  });
  searchEl && searchEl.addEventListener("input", () => { query = searchEl.value; renderGrid(); });
  catFilterEl && catFilterEl.addEventListener("change", () => { activeCat = catFilterEl.value; renderGrid(); });
  sortEl && sortEl.addEventListener("change", () => { sortBy = sortEl.value; renderGrid(); });

  gridEl.addEventListener("click", (e) => {
    const cpBtn = e.target.closest("[data-copy-text]");
    if (cpBtn) {
      navigator.clipboard && navigator.clipboard.writeText(cpBtn.dataset.copyText).catch(() => {});
      const prev = cpBtn.innerHTML;
      cpBtn.innerHTML = `${I("check", 12)} Copied`;
      setTimeout(() => { cpBtn.innerHTML = prev; }, 1200);
      return;
    }
    const inspectBtn = e.target.closest("[data-inspect-connector]");
    if (inspectBtn) {
      const obj = connectors.find((c) => c.id === inspectBtn.dataset.inspectConnector);
      if (obj) openConnectorModal(obj);
    }
  });

  testerSend && testerSend.addEventListener("click", runTesterGet);
  document.getElementById("api-modal-close")?.addEventListener("click", closeModal);
  modalBackdrop && modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modalBackdrop && !modalBackdrop.hidden) closeModal(); });

  document.getElementById("api-modal-copy-url")?.addEventListener("click", (e) => {
    navigator.clipboard && navigator.clipboard.writeText(testerUrl.value.trim()).catch(() => {});
    e.target.textContent = "Copied!";
    setTimeout(() => { e.target.textContent = "Copy Endpoint"; }, 1200);
  });
  document.getElementById("api-modal-copy-curl")?.addEventListener("click", (e) => {
    const textToCopy = activeConnector && activeConnector.kind === "mcp"
      ? testerOutput.textContent
      : `curl -s "${testerUrl.value.trim()}"`;
    navigator.clipboard && navigator.clipboard.writeText(textToCopy).catch(() => {});
    e.target.textContent = "Copied!";
    setTimeout(() => { e.target.textContent = "Copy Config / cURL"; }, 1200);
  });

  renderModeTabs();
  renderGrid();
})();
