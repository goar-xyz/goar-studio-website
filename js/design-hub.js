/* ============================================================================
 * GOAR STUDIO — FLAGSHIP DESIGN.MD STUDIO CONTROLLER (design.html)
 * 892 real DESIGN.md files: 127 Global Brands + 759 Visual Styles + 6 Google
 * Labs Stitch specs + 37 Guides. Features live interactive UI sandbox,
 * Command-K search, click-to-copy CSS tokens & tailored Agent/Stitch export.
 * ============================================================================ */

(function () {
  window.goarInitTheme && window.goarInitTheme();

  const hub = window.GOAR_DESIGN_HUB;
  const I = window.goarIcon || (() => "");
  if (!hub) return;

  const esc = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  function hexLum(hex) {
    const clean = String(hex || "#111115").replace("#", "");
    if (clean.length !== 6) return 0.12;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function resolveTokens(it) {
    const t = it.tokens || {};
    const list = (it.colors && it.colors.length) ? it.colors : ["#0B0B0E", "#141418", "#F4F4F6", "#3B82F6"];
    const bg = t.bg || list[0];
    const isDark = typeof t.isDark === "boolean" ? t.isDark : hexLum(bg) < 0.45;
    const fg = t.fg || list.find((c) => Math.abs(hexLum(c) - hexLum(bg)) > 0.42) || (isDark ? "#F4F4F6" : "#0B0B0E");
    const accent = t.accent || list.find((c) => c !== bg && c !== fg) || (isDark ? "#F4F4F6" : "#0B0B0E");
    const accentFg = hexLum(accent) > 0.52 ? "#0B0B0E" : "#FFFFFF";
    const surface = t.surface || (isDark ? "#141418" : "#F3F4F6");
    const border = isDark ? "rgba(255,255,255,0.12)" : "rgba(11,11,14,0.12)";
    return { bg, surface, fg, accent, accentFg, border, isDark };
  }

  const mdCache = new Map();
  async function loadMarkdown(path) {
    if (mdCache.has(path)) return mdCache.get(path);
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const txt = await res.text();
    mdCache.set(path, txt);
    return txt;
  }

  const items = hub.items || [];
  const docs = hub.docs || [];

  // Live Hero Stats
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
  setTxt("kpi-design-total", hub.totalSystems || items.length);
  setTxt("kpi-design-brands", hub.coverCount || items.filter((x) => x.coverPath).length);
  setTxt("kpi-design-covers", hub.htmlCount || items.filter((x) => x.htmlPath).length);
  setTxt("kpi-design-docs", hub.totalDocs || docs.length);

  const rootCopyBtn = document.getElementById("design-copy-api-root");
  if (rootCopyBtn) {
    rootCopyBtn.addEventListener("click", () => {
      navigator.clipboard && navigator.clipboard.writeText("https://goarxyz.com/api/v1/design-systems/index.json").catch(() => {});
      rootCopyBtn.textContent = "Copied API URL!";
      setTimeout(() => { rootCopyBtn.textContent = "Copy REST API JSON"; }, 1400);
    });
  }

  const colBar = document.getElementById("design-collection-bar");
  const typeEl = document.getElementById("design-type-filter");
  const modeEl = document.getElementById("design-mode-filter");
  const sortEl = document.getElementById("design-sort");
  const searchEl = document.getElementById("design-search");
  const gridEl = document.getElementById("design-grid");
  const spotlightSection = document.getElementById("ds-spotlight-section");
  const spotlightRail = document.getElementById("ds-spotlight-rail");
  const descEl = document.getElementById("design-cat-desc");
  const countEl = document.getElementById("design-result-count");
  const loadMoreWrap = document.getElementById("design-load-more-wrap");
  const loadMoreBtn = document.getElementById("design-load-more-btn");
  const loadMoreHint = document.getElementById("design-load-more-hint");

  // Modal Elements
  const modalBackdrop = document.getElementById("design-modal-backdrop");
  const modalTitle = document.getElementById("design-modal-title");
  const modalMeta = document.getElementById("design-modal-meta");
  const modalPreview = document.getElementById("design-modal-preview");
  const modalCode = document.getElementById("design-modal-code");
  const modalAgentPane = document.getElementById("design-modal-agent-pane");
  const modalStats = document.getElementById("design-modal-stats");
  const modalTabs = document.getElementById("design-modal-tabs");
  const modalSaveBtn = document.getElementById("design-modal-save");
  const modalCopyBtn = document.getElementById("design-modal-copy");
  const modalCopyApiBtn = document.getElementById("design-modal-copy-api");
  const modalDlBtn = document.getElementById("design-modal-dl");

  let activeCol = "all"; // all | brands | library | google-stitch | docs | saved
  let activeType = "all";
  let activeMode = "all";
  let sortBy = "featured";
  let query = "";
  let pageLimit = 48;
  let density = "comfortable";

  let activeModalItem = null;
  let activeModalMd = "";
  let modalLeftMode = "sandbox"; // sandbox | artwork
  let modalRadius = "12px";
  let modalRightTab = "raw"; // raw | agent

  // Populate style categories dropdown
  if (typeEl && hub.types) {
    typeEl.innerHTML = `<option value="all">All Categories (${hub.types.length})</option>` +
      hub.types.map((t) => `<option value="${esc(t.name)}">${esc(t.name)} (${t.count})</option>`).join("");
  }

  const COLLECTIONS = [
    { id: "all", label: "All Visual Styles", count: () => items.length, desc: "All 759 visual DESIGN.md systems — every style includes its visual cover image, full DESIGN.md specification, and standalone live HTML specimen page." },
    { id: "light-styles", label: "Light Styles", count: () => items.filter((x) => !(x.tokens && x.tokens.isDark)).length, desc: "Crisp light-surface visual design aesthetics with cover previews and live HTML pages." },
    { id: "dark-styles", label: "Dark Styles", count: () => items.filter((x) => Boolean(x.tokens && x.tokens.isDark)).length, desc: "High-contrast dark-surface visual design aesthetics with cover previews and live HTML pages." },
    { id: "saved", label: "Saved", count: () => items.filter((x) => window.goarAccount && window.goarAccount.isSaved("design", x.slug)).length, desc: "Your saved DESIGN.md systems — synced across Web & Android when signed in." },
    { id: "docs", label: "Guides & Docs", count: () => docs.length, desc: "37 practical reference guides and playbooks for authoring and applying DESIGN.md specs." }
  ];

  const SECTION_LABELS = {
    "what-is-design-md": "Specification",
    "guides": "AI Tool Guide",
    "vs": "Comparison",
    "for": "Industry Playbook",
    "developers": "Developers",
    "integrations": "Integrations",
    "faq": "FAQ",
    "blog": "Article"
  };

  function renderBrandPosterHtml(it) {
    const tk = resolveTokens(it);
    const cleanName = it.title.replace(/\s*DESIGN\.md\s*$/i, "").replace(/\s*\(Google Stitch Spec\)\s*$/i, "").trim();
    const fontLabel = (it.fonts && it.fonts[0]) ? it.fonts[0] : (it.collection === "google-stitch" ? "Google Stitch" : "System UI");
    const badge = it.collection === "google-stitch" ? "GOOGLE STITCH" : "DESIGN.MD";
    return `
      <div class="ds-brand-poster" style="background:${esc(tk.bg)};color:${esc(tk.fg)};--bp-accent:${esc(tk.accent)}">
        <div class="ds-bp-nav">
          <span class="ds-bp-dots"><i></i><i></i><i></i></span>
          <span>${esc(fontLabel)}</span>
        </div>
        <div class="ds-bp-center">
          <div class="ds-bp-title">${esc(cleanName)}</div>
          <div class="ds-bp-sub">${esc((it.description || "").slice(0, 56))}</div>
        </div>
        <div class="ds-bp-ui-row">
          <span class="ds-bp-cta" style="background:${esc(tk.accent)};color:${esc(tk.accentFg)}">${badge}</span>
          <span class="ds-bp-mini-card">${esc(tk.bg)} · ${esc(tk.accent)}</span>
        </div>
      </div>
    `;
  }

  function renderCard(it, compactStage) {
        const swatches = (it.colors || []).slice(0, 6);
    const fontTag = (it.fonts && it.fonts.length) ? it.fonts[0] : it.era;
    const tagText = it.type || "Visual Style";
    const visualInner = it.coverPath
      ? `<img src="${esc(it.coverPath)}" alt="${esc(it.title)} visual preview" loading="lazy" decoding="async" />`
      : renderBrandPosterHtml(it);

    return `
      <article class="ds-card">
        <div class="ds-card-stage" data-design-open="${esc(it.slug)}">
          ${visualInner}
          <span class="ds-stage-tag">${esc(tagText)}</span>
          <div class="ds-hover-dock" style="justify-content:space-between">
            <a href="${esc(it.htmlPath || `api/v1/design-systems/html/${it.slug}.html`)}" target="_blank" rel="noopener" class="ds-dock-btn" onclick="event.stopPropagation()">HTML Page ↗</a>
            <div style="display:flex;gap:6px">
              <button type="button" class="ds-dock-btn" data-bookmark-kind="design" data-bookmark-slug="${esc(it.slug)}" data-bookmark-title="${esc(it.title)}" data-bookmark-url="${esc(it.mdUrl)}"><span data-bookmark-label>Save</span></button>
              <button type="button" class="ds-dock-btn" data-design-copy-md="${esc(it.slug)}">${I("copy", 11)} MD</button>
              <button type="button" class="ds-dock-btn primary" data-design-open="${esc(it.slug)}">Inspect →</button>
            </div>
          </div>
        </div>
        <div class="ds-card-body">
          <div class="ds-card-top">
            <h3 class="ds-card-title" title="${esc(it.title)}">${esc(it.title.replace(/\s*DESIGN\.md\s*$/i, ""))}</h3>
            <span class="ds-card-era">${Math.max(1, Math.round((it.bytes || 2000) / 1024))} KB</span>
          </div>
          ${compactStage ? "" : `<p class="ds-card-desc">${esc(it.description)}</p>`}
          <div class="ds-card-bottom">
            <div class="ds-swatches">
              ${swatches.map((hex) => `<span class="ds-swatch" style="background:${esc(hex)}" data-quick-hex="${esc(hex)}" title="Click to copy ${esc(hex)}"></span>`).join("")}
            </div>
            <span class="ds-font-pill" title="${esc(fontTag)}">${esc(fontTag)}</span>
          </div>
        </div>
      </article>
    `;
  }

  function renderSpotlight() {
    if (!spotlightRail) return;
    const featured = items.filter((x) => x.featured).concat(items.filter((x) => !x.featured)).slice(0, 14);
    spotlightRail.innerHTML = featured.map((it) => renderCard(it, true)).join("");
  }

  function renderCollectionTabs() {
    if (!colBar) return;
    colBar.innerHTML = COLLECTIONS.map((c) => `
      <button type="button" class="ds-seg-tab ${activeCol === c.id ? "active" : ""}" data-design-col="${c.id}">
        <span>${esc(c.label)}</span>
        <span class="ds-seg-cnt">${c.count()}</span>
      </button>
    `).join("");
  }

  function getFilteredItems() {
    const q = query.trim().toLowerCase();
    if (activeCol === "docs") {
      return docs.filter((d) => !q || `${d.title} ${d.section} ${d.description} ${d.slug}`.toLowerCase().includes(q));
    }

    let list = items.filter((it) => {
      if (activeCol === "light-styles" && (it.tokens && it.tokens.isDark)) return false;
      if (activeCol === "dark-styles" && !(it.tokens && it.tokens.isDark)) return false;
      if (activeCol === "saved" && !(window.goarAccount && window.goarAccount.isSaved("design", it.slug))) return false;
            if (activeType !== "all" && it.type !== activeType) return false;
      if (activeMode !== "all") {
        const tk = resolveTokens(it);
        const ld = (it.lightDark || "").toLowerCase();
        if (activeMode === "dark" && !tk.isDark && !(ld.split("/")[1] && ld.split("/")[1].includes("✓"))) return false;
        if (activeMode === "light" && tk.isDark && !(ld.split("/")[0] && ld.split("/")[0].includes("✓"))) return false;
        if (activeMode === "both" && ld.split("/").filter((p) => p.includes("✓")).length < 2) return false;
      }
      if (q) {
        const hay = `${it.title} ${it.slug} ${it.type} ${it.era} ${it.description} ${(it.keywords || []).join(" ")} ${(it.fonts || []).join(" ")} ${(it.colors || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "featured") {
      list = list.slice().sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (a.collection === "brands" ? 0 : 1) - (b.collection === "brands" ? 0 : 1) || a.title.localeCompare(b.title));
    } else if (sortBy === "brands-first") {
      list = list.slice().sort((a, b) => (a.collection === "brands" ? 0 : 1) - (b.collection === "brands" ? 0 : 1) || (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.title.localeCompare(b.title));
    } else if (sortBy === "styles-first") {
      list = list.slice().sort((a, b) => (a.coverPath ? 0 : 1) - (b.coverPath ? 0 : 1) || a.title.localeCompare(b.title));
    } else if (sortBy === "size") {
      list = list.slice().sort((a, b) => (b.bytes || 0) - (a.bytes || 0));
    } else {
      list = list.slice().sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }

  function renderGrid() {
    const colMeta = COLLECTIONS.find((c) => c.id === activeCol) || COLLECTIONS[0];
    if (descEl) descEl.textContent = colMeta.desc;

    // Show Spotlight Shelf only on unfiltered All view so search feels crisp and immediate
    if (spotlightSection) {
      spotlightSection.style.display = (activeCol === "all" && !query.trim() && activeType === "all" && activeMode === "all") ? "" : "none";
    }

    const isDocs = activeCol === "docs";
    if (typeEl) typeEl.style.display = isDocs ? "none" : "";
    if (modeEl) modeEl.style.display = isDocs ? "none" : "";
    if (sortEl) sortEl.style.display = isDocs ? "none" : "";

    gridEl.classList.toggle("density-compact", density === "compact");

    const filtered = getFilteredItems();
    const visible = filtered.slice(0, pageLimit);

    if (countEl) {
      countEl.textContent = isDocs
        ? `Showing ${visible.length} of ${filtered.length} guides`
        : `Showing ${visible.length} of ${filtered.length} real DESIGN.md files`;
    }

    if (!filtered.length) {
      gridEl.innerHTML = `
        <div style="grid-column:1/-1;padding:56px 24px;text-align:center;border-radius:20px;background:var(--surface-container);border:1px solid var(--outline-variant)">
          <strong style="font-size:16px;color:var(--on-bg)">No matching DESIGN.md specs found</strong>
          <p style="margin:8px 0 0;color:var(--on-surface-variant);font-size:14px">Clear search or switch collections to explore all ${items.length} real design systems.</p>
        </div>
      `;
      if (loadMoreWrap) loadMoreWrap.hidden = true;
      return;
    }

    if (isDocs) {
      gridEl.innerHTML = visible.map((d) => `
        <article class="skill-card">
          <div class="skill-card-head">
            <span class="skill-repo-badge">${esc(SECTION_LABELS[d.section] || d.section)}</span>
            <span class="api-auth-tag">${Math.max(1, Math.round((d.bytes || 1000) / 1024))} KB MD</span>
          </div>
          <h3 class="skill-card-title">${esc(d.title)}</h3>
          <div class="skill-card-slug">/${esc(d.slug)}.md</div>
          <p class="skill-card-desc">${esc(d.description || "Extracted DESIGN.md guide.")}</p>
          <div class="skill-card-foot">
            <button type="button" class="skill-mini-btn" data-doc-copy-api="${esc(d.mdUrl)}">API URL</button>
            <button type="button" class="skill-mini-btn primary" data-doc-open="${esc(d.slug)}">Read Guide</button>
          </div>
        </article>
      `).join("");
    } else {
      gridEl.innerHTML = visible.map((it) => renderCard(it, false)).join("");
    }

    window.goarAccount && window.goarAccount.refreshButtons();
    if (loadMoreWrap) {
      const remaining = filtered.length - visible.length;
      loadMoreWrap.hidden = remaining <= 0;
      if (remaining > 0) {
        loadMoreBtn.textContent = `Load More (${Math.min(48, remaining)} of ${remaining} remaining)`;
        loadMoreHint.textContent = `Showing ${visible.length} of ${filtered.length} real DESIGN.md specifications`;
      }
    }
  }

  /* ── FLAGSHIP SPLIT-PANE STUDIO INSPECTOR ── */
  function buildCssVars(it) {
    const tk = resolveTokens(it);
    const cols = (it.colors || []).map((c, i) => `  --palette-${i + 1}: ${c};`).join("\n");
    const font = (it.fonts && it.fonts[0]) ? `'${it.fonts[0]}', system-ui, sans-serif` : "system-ui, -apple-system, sans-serif";
    return `:root {\n  /* ${it.title} — Extracted from Goar Studio DESIGN.md API */\n  --bg: ${tk.bg};\n  --surface: ${tk.surface};\n  --ink: ${tk.fg};\n  --accent: ${tk.accent};\n  --on-accent: ${tk.accentFg};\n  --font-display: ${font};\n${cols}\n}`;
  }

  function renderStudioLeftPane(it) {
    const tk = resolveTokens(it);
    const hasArt = Boolean(it.coverPath);
    const cleanName = it.title.replace(/\s*DESIGN\.md\s*$/i, "").trim();
    const fontLabel = (it.fonts && it.fonts[0]) ? it.fonts[0] : "Geometric Sans";

    const modeSwitch = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div class="ds-seg-tabs" style="padding:3px">
          ${hasArt ? `<button type="button" class="ds-seg-tab ${modalLeftMode === "artwork" ? "active" : ""}" data-left-mode="artwork" style="height:28px;font-size:11.5px">Cover Image</button>` : ""}
          <button type="button" class="ds-seg-tab ${modalLeftMode === "html" ? "active" : ""}" data-left-mode="html" style="height:28px;font-size:11.5px">Live HTML Page</button>
          <button type="button" class="ds-seg-tab ${modalLeftMode === "sandbox" ? "active" : ""}" data-left-mode="sandbox" style="height:28px;font-size:11.5px">UI Sandbox</button>
        </div>
        <a href="${esc(it.htmlPath || `api/v1/design-systems/html/${it.slug}.html`)}" target="_blank" rel="noopener" class="skill-mini-btn primary" style="height:30px;padding:0 12px;font-size:11.5px;text-decoration:none;display:inline-flex;align-items:center">Open HTML Page ↗</a>
        ${modalLeftMode === "sandbox" ? `
          <div style="display:flex;align-items:center;gap:5px">
            <span style="font-family:var(--font-mono);font-size:10.5px;color:var(--on-surface-variant)">Radius:</span>
            ${["4px", "12px", "20px"].map((r) => `
              <button type="button" class="ds-density-btn ${modalRadius === r ? "active" : ""}" data-sb-radius="${r}" style="height:26px;border:1px solid var(--outline-variant)">${r}</button>
            `).join("")}
          </div>
        ` : ""}
      </div>
    `;

    const htmlPageUrl = it.htmlPath || `api/v1/design-systems/html/${it.slug}.html`;
    const stageHtml = (modalLeftMode === "html") ? `
      <iframe src="${esc(htmlPageUrl)}" title="${esc(it.title)} live HTML page" style="width:100%;height:380px;border:1px solid var(--cm-hairline);border-radius:14px;background:#fff"></iframe>
    ` : (modalLeftMode === "artwork" && hasArt) ? `
      <img src="${esc(it.coverPath)}" alt="${esc(it.title)}" class="design-modal-hero-img" style="max-height:340px" />
    ` : `
      <div class="ds-sandbox-frame" style="background:${esc(tk.bg)};color:${esc(tk.fg)};--sb-surface:${esc(tk.surface)};--sb-border:${esc(tk.border)};--sb-radius:${modalRadius}">
        <div class="ds-sb-nav">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="width:10px;height:10px;border-radius:50%;background:${esc(tk.accent)};display:inline-block"></span>
            <span>${esc(cleanName)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:12px;opacity:0.75;font-size:11px">
            <span>Product</span><span>Pricing</span>
            <span style="padding:4px 10px;border-radius:${modalRadius};background:${esc(tk.accent)};color:${esc(tk.accentFg)};opacity:1;font-weight:700">Get Started</span>
          </div>
        </div>
        <div class="ds-sb-body">
          <div>
            <span style="display:inline-block;font-family:var(--font-mono);font-size:10px;padding:3px 9px;border-radius:999px;border:1px solid var(--sb-border);opacity:0.82;margin-bottom:8px">${esc(it.type)} · ${esc(it.era)}</span>
            <div style="font-size:24px;font-weight:800;letter-spacing:-0.035em;line-height:1.1;margin-bottom:6px">${esc(cleanName)} Interface System</div>
            <p style="margin:0;font-size:12.5px;line-height:1.55;opacity:0.78">${esc(it.whenToUse || it.description)}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" style="height:34px;padding:0 15px;border:none;border-radius:${modalRadius};background:${esc(tk.accent)};color:${esc(tk.accentFg)};font-size:12px;font-weight:700;cursor:default">Primary Action</button>
            <button type="button" style="height:34px;padding:0 15px;border:1px solid var(--sb-border);border-radius:${modalRadius};background:var(--sb-surface);color:inherit;font-size:12px;font-weight:600;cursor:default">Secondary</button>
          </div>
          <div class="ds-sb-grid">
            <div class="ds-sb-card">
              <div style="font-family:var(--font-mono);font-size:10px;opacity:0.65">TYPEFACE</div>
              <div style="font-size:14px;font-weight:700;margin-top:3px">${esc(fontLabel)}</div>
            </div>
            <div class="ds-sb-card">
              <div style="font-family:var(--font-mono);font-size:10px;opacity:0.65">SURFACE · ACCENT</div>
              <div style="font-family:var(--font-mono);font-size:12px;font-weight:700;margin-top:3px">${esc(tk.bg)} · ${esc(tk.accent)}</div>
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <input type="text" class="ds-sb-input" value="https://api.goarxyz.com/v1/design-systems/md/${esc(it.slug)}.md" readonly />
          </div>
        </div>
      </div>
    `;

    const paletteHtml = (it.colors && it.colors.length) ? `
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <span class="design-token-section-title" style="margin:0">Color Palette (Click Any Hex to Copy)</span>
          <button type="button" class="skill-mini-btn" id="ds-copy-css-vars" style="font-size:11px">Copy :root CSS</button>
        </div>
        <div class="design-palette-grid">
          ${it.colors.map((hex) => `
            <button type="button" class="design-palette-chip" data-copy-hex="${esc(hex)}" title="Copy ${esc(hex)}">
              <span class="design-palette-swatch" style="background:${esc(hex)}"></span>
              <span class="design-palette-hex">${esc(hex)}</span>
            </button>
          `).join("")}
        </div>
      </div>
    ` : "";

    const typoHtml = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;border-radius:14px;background:var(--surface-container);border:1px solid var(--outline-variant)">
        <div>
          <div style="font-family:var(--font-mono);font-size:10px;color:var(--on-surface-variant);text-transform:uppercase;letter-spacing:0.06em">Typography Specimen · ${esc((it.fonts || []).join(" · ") || "System Default")}</div>
          <div style="font-size:22px;font-weight:700;letter-spacing:-0.03em;color:var(--on-bg);margin-top:2px">Aa Bb Cc · 0123456789</div>
        </div>
        ${it.sourceUrl ? `<a href="${esc(it.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="skill-mini-btn">Source ↗</a>` : ""}
      </div>
    `;

    modalPreview.innerHTML = `${modeSwitch}${stageHtml}${paletteHtml}${typoHtml}`;
  }

  function renderStudioAgentPane(it) {
    const url = it.mdUrl || `https://goarxyz.com/api/v1/design-systems/md/${it.slug}.md`;
    const cards = [
      {
        title: "Google Stitch Prompt",
        desc: "Paste into stitch.withgoogle.com to generate consumer screens following this exact DESIGN.md.",
        code: `Design a clean, production-grade responsive web & mobile interface strictly adhering to the "${it.title}" DESIGN.md system.\nReference spec: ${url}\nColors: ${(it.colors || []).slice(0, 6).join(", ") || "See DESIGN.md"}.\nFonts: ${(it.fonts || []).join(", ") || "See DESIGN.md"}. Enforce high contrast, clean spacing rhythm, and zero generic templates.`
      },
      {
        title: "Goar Studio Android (/design)",
        desc: "Run directly inside Main Chat in Goar Studio v2.2.0.",
        code: `/design ${it.slug} Build an interactive consumer web app using these exact tokens`
      },
      {
        title: "Claude Code / Cursor / Codex CLI",
        desc: "Download straight into your repository root as DESIGN.md.",
        code: `curl -sL "${url}" -o DESIGN.md`
      }
    ];
    modalAgentPane.innerHTML = cards.map((c, idx) => `
      <div style="border-radius:14px;background:var(--surface-container);border:1px solid var(--outline-variant);overflow:hidden">
        <div style="padding:11px 14px;border-bottom:1px solid var(--outline-variant);display:flex;align-items:center;justify-content:space-between;gap:8px">
          <div>
            <strong style="font-size:13px;color:var(--on-bg)">${esc(c.title)}</strong>
            <div style="font-size:11px;color:var(--on-surface-variant)">${esc(c.desc)}</div>
          </div>
          <button type="button" class="skill-mini-btn" data-copy-agent-idx="${idx}">Copy</button>
        </div>
        <pre class="open-api-code" style="border:none;border-radius:0;margin:0;padding:12px 14px;background:var(--bg)" data-agent-pre="${idx}">${esc(c.code)}</pre>
      </div>
    `).join("");
  }

  function setRightTab(tab) {
    modalRightTab = tab;
    modalTabs.querySelectorAll("[data-right-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.rightTab === tab);
    });
    modalCode.hidden = tab !== "raw";
    modalAgentPane.hidden = tab !== "agent";
  }

  async function openDesignModal(slug) {
    const it = items.find((x) => x.slug === slug);
    if (!it) return;
    activeModalItem = { kind: "design", data: it };
    activeModalMd = "";
    modalLeftMode = it.coverPath ? "artwork" : "sandbox";
    modalRadius = "12px";

    modalTitle.textContent = it.title.replace(/\s*DESIGN\.md\s*$/i, "");
    modalMeta.textContent = `${it.type} · ${it.era} · ${it.sourceRepo || "designmd.app"} · ${Math.max(1, Math.round((it.bytes || 2000) / 1024))} KB`;
    modalPreview.style.display = "flex";
    document.getElementById("ds-studio-split").style.gridTemplateColumns = "";
    modalTabs.style.display = "flex";
    modalSaveBtn.style.display = "inline-flex";
    modalSaveBtn.dataset.bookmarkKind = "design";
    modalSaveBtn.dataset.bookmarkSlug = it.slug;
    modalSaveBtn.dataset.bookmarkTitle = it.title;
    modalSaveBtn.dataset.bookmarkUrl = it.mdUrl;
    
    renderStudioLeftPane(it);
    renderStudioAgentPane(it);
    setRightTab("raw");
    modalCode.textContent = "Loading full DESIGN.md file…";
    if (modalStats) modalStats.textContent = "";

    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";

    try {
      const md = await loadMarkdown(it.mdPath);
      if (activeModalItem && activeModalItem.data.slug === it.slug) {
        activeModalMd = md;
        modalCode.textContent = md;
        const lines = md.split("\n").length;
        if (modalStats) modalStats.textContent = `${lines} lines · ${(md.length / 1024).toFixed(1)} KB`;
      }
    } catch (err) {
      modalCode.textContent = `Failed to load ${it.mdPath}: ${err.message}`;
    }
  }

  async function openDocModal(slug) {
    const doc = docs.find((d) => d.slug === slug);
    if (!doc) return;
    activeModalItem = { kind: "doc", data: doc };
    activeModalMd = "";

    modalTitle.textContent = doc.title;
    modalMeta.textContent = `${SECTION_LABELS[doc.section] || doc.section} · Extracted Reference Guide`;
    modalPreview.style.display = "none";
    document.getElementById("ds-studio-split").style.gridTemplateColumns = "1fr";
    modalTabs.style.display = "none";
    modalSaveBtn.style.display = "none";
    modalAgentPane.hidden = true;
    modalCode.hidden = false;
    modalCode.textContent = "Loading guide Markdown…";

    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";

    try {
      const md = await loadMarkdown(doc.mdPath);
      if (activeModalItem && activeModalItem.data.slug === doc.slug) {
        activeModalMd = md;
        modalCode.textContent = md;
      }
    } catch (err) {
      modalCode.textContent = `Failed to load ${doc.mdPath}: ${err.message}`;
    }
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  // Command-K / Slash shortcut to focus Hero Omnibox
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      searchEl && searchEl.focus();
      searchEl && searchEl.select();
    } else if (e.key === "Escape" && !modalBackdrop.hidden) {
      closeModal();
    }
  });

  // Quick search chips
  document.getElementById("ds-quick-chips")?.addEventListener("click", (e) => {
    const ch = e.target.closest("[data-quick-q]");
    if (!ch || !searchEl) return;
    searchEl.value = ch.dataset.quickQ;
    query = ch.dataset.quickQ;
    activeCol = "all";
    pageLimit = 48;
    renderCollectionTabs();
    renderGrid();
    document.querySelector(".ds-toolbar")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.getElementById("ds-jump-brands")?.addEventListener("click", () => {
    activeCol = "all";
    pageLimit = 48;
    renderCollectionTabs();
    renderGrid();
    document.querySelector(".ds-toolbar")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // Density toggle
  document.querySelectorAll("[data-density]").forEach((btn) => {
    btn.addEventListener("click", () => {
      density = btn.dataset.density;
      document.querySelectorAll("[data-density]").forEach((b) => b.classList.toggle("active", b.dataset.density === density));
      renderGrid();
    });
  });

  // Collection & filter bindings
  colBar?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-design-col]");
    if (!btn) return;
    activeCol = btn.dataset.designCol;
    pageLimit = 48;
    renderCollectionTabs();
    renderGrid();
  });
  searchEl?.addEventListener("input", () => { query = searchEl.value; pageLimit = 48; renderGrid(); });
  typeEl?.addEventListener("change", () => { activeType = typeEl.value; pageLimit = 48; renderGrid(); });
  modeEl?.addEventListener("change", () => { activeMode = modeEl.value; pageLimit = 48; renderGrid(); });
  sortEl?.addEventListener("change", () => { sortBy = sortEl.value; pageLimit = 48; renderGrid(); });
  loadMoreBtn?.addEventListener("click", () => { pageLimit += 48; renderGrid(); });

  // Unified card click handler (works on BOTH spotlight rail & main gallery!)
  async function handleCardClick(e) {
    const hexDot = e.target.closest("[data-quick-hex]");
    if (hexDot) {
      e.stopPropagation();
      const h = hexDot.dataset.quickHex;
      navigator.clipboard && navigator.clipboard.writeText(h).catch(() => {});
      hexDot.title = `Copied ${h}!`;
      return;
    }
    const docOpen = e.target.closest("[data-doc-open]");
    if (docOpen) { openDocModal(docOpen.dataset.docOpen); return; }
    const docCopyApi = e.target.closest("[data-doc-copy-api]");
    if (docCopyApi) {
      navigator.clipboard && navigator.clipboard.writeText(docCopyApi.dataset.docCopyApi).catch(() => {});
      docCopyApi.textContent = "Copied!";
      setTimeout(() => { docCopyApi.textContent = "API URL"; }, 1200);
      return;
    }
    const copyMdBtn = e.target.closest("[data-design-copy-md]");
    if (copyMdBtn) {
      e.stopPropagation();
      const it = items.find((x) => x.slug === copyMdBtn.dataset.designCopyMd);
      if (!it) return;
      const prev = copyMdBtn.innerHTML;
      copyMdBtn.textContent = "…";
      try {
        const md = await loadMarkdown(it.mdPath);
        await (navigator.clipboard && navigator.clipboard.writeText(md));
        copyMdBtn.innerHTML = `${I("check", 11)} Copied`;
      } catch (_) {
        copyMdBtn.textContent = "Open";
      }
      setTimeout(() => { copyMdBtn.innerHTML = prev; }, 1400);
      return;
    }
    const openEl = e.target.closest("[data-design-open]");
    if (openEl) openDesignModal(openEl.dataset.designOpen);
  }
  gridEl?.addEventListener("click", handleCardClick);
  spotlightRail?.addEventListener("click", handleCardClick);

  // Modal internal interactive handlers
  modalPreview?.addEventListener("click", (e) => {
    if (!activeModalItem || activeModalItem.kind !== "design") return;
    const lm = e.target.closest("[data-left-mode]");
    if (lm) { modalLeftMode = lm.dataset.leftMode; renderStudioLeftPane(activeModalItem.data); return; }
    const rb = e.target.closest("[data-sb-radius]");
    if (rb) { modalRadius = rb.dataset.sbRadius; renderStudioLeftPane(activeModalItem.data); return; }
    const cssBtn = e.target.closest("#ds-copy-css-vars");
    if (cssBtn) {
      navigator.clipboard && navigator.clipboard.writeText(buildCssVars(activeModalItem.data)).catch(() => {});
      cssBtn.textContent = "Copied CSS!";
      setTimeout(() => { cssBtn.textContent = "Copy :root CSS"; }, 1300);
      return;
    }
    const hexBtn = e.target.closest("[data-copy-hex]");
    if (hexBtn) {
      const hex = hexBtn.dataset.copyHex;
      navigator.clipboard && navigator.clipboard.writeText(hex).catch(() => {});
      const lbl = hexBtn.querySelector(".design-palette-hex");
      if (lbl) { lbl.textContent = "Copied!"; setTimeout(() => { lbl.textContent = hex; }, 1000); }
    }
  });

  modalTabs?.addEventListener("click", (e) => {
    const tb = e.target.closest("[data-right-tab]");
    if (tb) setRightTab(tb.dataset.rightTab);
  });

  modalAgentPane?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy-agent-idx]");
    if (!btn) return;
    const pre = modalAgentPane.querySelector(`[data-agent-pre="${btn.dataset.copyAgentIdx}"]`);
    if (pre && navigator.clipboard) navigator.clipboard.writeText(pre.textContent).catch(() => {});
    btn.textContent = "Copied!";
    setTimeout(() => { btn.textContent = "Copy"; }, 1200);
  });

  document.getElementById("design-modal-close")?.addEventListener("click", closeModal);
  modalBackdrop?.addEventListener("click", (e) => { if (e.target === modalBackdrop) closeModal(); });

  modalCopyApiBtn?.addEventListener("click", () => {
    if (!activeModalItem) return;
    navigator.clipboard && navigator.clipboard.writeText(activeModalItem.data.mdUrl).catch(() => {});
    modalCopyApiBtn.textContent = "Copied URL!";
    setTimeout(() => { modalCopyApiBtn.textContent = "Copy API URL"; }, 1300);
  });

  modalCopyBtn?.addEventListener("click", async () => {
    if (!activeModalItem) return;
    const text = activeModalMd || await loadMarkdown(activeModalItem.data.mdPath).catch(() => "");
    if (text && navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    modalCopyBtn.textContent = "Copied!";
    setTimeout(() => { modalCopyBtn.textContent = "Copy DESIGN.md"; }, 1300);
  });

  modalDlBtn?.addEventListener("click", async () => {
    if (!activeModalItem) return;
    const text = activeModalMd || await loadMarkdown(activeModalItem.data.mdPath).catch(() => "");
    if (!text) return;
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeModalItem.kind === "design" ? `${activeModalItem.data.slug}-DESIGN.md` : `${activeModalItem.data.slug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // Bottom Anatomy & Google Stitch / Agent Setup Switcher
  document.getElementById("design-open-spec-doc")?.addEventListener("click", () => openDocModal("what-is-design-md"));

  const AGENT_GUIDES = [
    {
      id: "stitch",
      name: "Google Stitch",
      sub: "Official DESIGN.md creator — paste tokens directly into Stitch UI generation",
      docSlug: "what-is-design-md",
      snippet: `# 1. Pick any of 892 specs above and click "Copy DESIGN.md"\n# 2. Paste into Google Stitch (stitch.withgoogle.com) or Stitch MCP:\nUse the attached DESIGN.md tokens for all surfaces, typography, spacing, and components.\n\n# Or pull Google Labs' own Atmospheric Glass reference via Goar Open API:\ncurl -sL https://goarxyz.com/api/v1/design-systems/md/stitch-atmospheric-glass.md -o DESIGN.md`
    },
    {
      id: "goar",
      name: "Goar Studio",
      sub: "Built-in /design command & zero-key Open Hub REST API",
      docSlug: "what-is-design-md",
      snippet: `# Inside Goar Studio Android (Main Chat)\n/design brand-linear Build an analytics dashboard with dark/light toggle\n\n# Connect all 892 specs + 3,291 skills via API Hub -> Quick Connect:\nhttps://goarxyz.com/api/v1/openapi.json`
    },
    {
      id: "claude",
      name: "Claude Code",
      sub: "Save DESIGN.md at repo root and reference in CLAUDE.md",
      docSlug: "guides-claude-code",
      snippet: `curl -sL https://goarxyz.com/api/v1/design-systems/md/brand-apple.md -o DESIGN.md\n\n# In CLAUDE.md:\nAlways read DESIGN.md before authoring or refactoring any UI component.`
    },
    {
      id: "cursor",
      name: "Cursor",
      sub: "Reference @DESIGN.md inside .cursor/rules/design.mdc",
      docSlug: "guides-cursor",
      snippet: `curl -sL https://goarxyz.com/api/v1/design-systems/md/brand-stripe.md -o DESIGN.md\n\n# .cursor/rules/design.mdc (alwaysApply: true)\nFollow @DESIGN.md strictly for every color hex, font pairing, radius, and Do's/Don'ts.`
    },
    {
      id: "codex",
      name: "OpenAI Codex",
      sub: "Reference DESIGN.md from AGENTS.md",
      docSlug: "guides-codex",
      snippet: `curl -sL https://goarxyz.com/api/v1/design-systems/md/brand-vercel.md -o DESIGN.md\n\n# In AGENTS.md:\nRead DESIGN.md before generating UI and preserve every token verbatim.`
    },
    {
      id: "windsurf",
      name: "Windsurf / Cline",
      sub: "Attach DESIGN.md to .windsurfrules or .clinerules",
      docSlug: "guides-windsurf",
      snippet: `curl -sL https://goarxyz.com/api/v1/design-systems/md/minimalism-swiss-style.md -o DESIGN.md\n# Reference DESIGN.md in .windsurfrules or .clinerules.`
    }
  ];

  const agentTabsEl = document.getElementById("design-agent-tabs");
  const agentTitleEl = document.getElementById("design-agent-title");
  const agentSubEl = document.getElementById("design-agent-sub");
  const agentCodeEl = document.getElementById("design-agent-code");
  const agentCopyBtn = document.getElementById("design-agent-copy");
  const agentGuideBtn = document.getElementById("design-agent-guide-btn");
  let activeAgent = AGENT_GUIDES[0];

  function renderAgentSetup() {
    if (!agentTabsEl) return;
    agentTabsEl.innerHTML = AGENT_GUIDES.map((a) => `
      <button type="button" class="skills-cat-btn ${a.id === activeAgent.id ? "active" : ""}" data-agent-id="${esc(a.id)}">${esc(a.name)}</button>
    `).join("");
    if (agentTitleEl) agentTitleEl.textContent = activeAgent.name;
    if (agentSubEl) agentSubEl.textContent = activeAgent.sub;
    if (agentCodeEl) agentCodeEl.textContent = activeAgent.snippet;
  }

  if (agentTabsEl) {
    agentTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-agent-id]");
      if (!btn) return;
      activeAgent = AGENT_GUIDES.find((a) => a.id === btn.dataset.agentId) || AGENT_GUIDES[0];
      renderAgentSetup();
    });
    agentCopyBtn?.addEventListener("click", () => {
      navigator.clipboard && navigator.clipboard.writeText(activeAgent.snippet).catch(() => {});
      agentCopyBtn.textContent = "Copied!";
      setTimeout(() => { agentCopyBtn.textContent = "Copy Snippet"; }, 1200);
    });
    agentGuideBtn?.addEventListener("click", () => {
      const exists = docs.some((d) => d.slug === activeAgent.docSlug);
      openDocModal(exists ? activeAgent.docSlug : "what-is-design-md");
    });
    renderAgentSetup();
  }

  renderSpotlight();
  renderCollectionTabs();
  renderGrid();
  window.goarAccount && window.goarAccount.subscribe(() => { renderCollectionTabs(); if (activeCol === "saved") renderGrid(); });
})();
