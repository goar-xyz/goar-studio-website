/* ============================================================================
 * GOAR STUDIO — DESIGN.MD LIBRARY CONTROLLER (design.html)
 * Renders ALL 806 extracted DESIGN.md styles & brands + 759 WebP covers + 37
 * full designmd.app guides, comparisons & blog articles in Goar's site style.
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

  function hexLuminance(hex) {
    const clean = String(hex || "#111115").replace("#", "");
    if (clean.length !== 6) return 0.1;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function pickBrandColors(colors) {
    const list = (colors && colors.length) ? colors : ["#0B0B0E", "#F4F4F6", "#3B82F6", "#10B981"];
    const bg = list[0];
    const isLightBg = hexLuminance(bg) > 0.55;
    const fg = list.find((c) => Math.abs(hexLuminance(c) - hexLuminance(bg)) > 0.42) || (isLightBg ? "#0B0B0E" : "#F4F4F6");
    const accent = list.find((c) => c !== bg && c !== fg) || (isLightBg ? "#111115" : "#F4F4F6");
    const accentFg = hexLuminance(accent) > 0.52 ? "#0B0B0E" : "#FFFFFF";
    return { bg, fg, accent, accentFg };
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

  // KPI counters
  const elTotal = document.getElementById("kpi-design-total");
  const elCovers = document.getElementById("kpi-design-covers");
  const elDocs = document.getElementById("kpi-design-docs");
  if (elTotal) elTotal.textContent = String(hub.totalCount || items.length);
  if (elCovers) elCovers.textContent = String(hub.coverCount || items.filter((x) => x.coverPath).length);
  if (elDocs) elDocs.textContent = String(hub.docCount || docs.length);

  const rootCopyBtn = document.getElementById("design-copy-api-root");
  if (rootCopyBtn) {
    rootCopyBtn.addEventListener("click", () => {
      const url = "https://goar-xyz.github.io/goar-studio-website/api/v1/design-systems/index.json";
      navigator.clipboard && navigator.clipboard.writeText(url).catch(() => {});
      rootCopyBtn.textContent = "Copied!";
      setTimeout(() => { rootCopyBtn.textContent = "Copy JSON URL"; }, 1300);
    });
  }

  const colBar = document.getElementById("design-collection-bar");
  const typeEl = document.getElementById("design-type-filter");
  const modeEl = document.getElementById("design-mode-filter");
  const sortEl = document.getElementById("design-sort");
  const searchEl = document.getElementById("design-search");
  const gridEl = document.getElementById("design-grid");
  const descEl = document.getElementById("design-cat-desc");
  const countEl = document.getElementById("design-result-count");
  const loadMoreWrap = document.getElementById("design-load-more-wrap");
  const loadMoreBtn = document.getElementById("design-load-more-btn");
  const loadMoreHint = document.getElementById("design-load-more-hint");

  // Modal elements
  const modalBackdrop = document.getElementById("design-modal-backdrop");
  const modalTitle = document.getElementById("design-modal-title");
  const modalMeta = document.getElementById("design-modal-meta");
  const modalTabs = document.getElementById("design-modal-tabs");
  const modalPreview = document.getElementById("design-modal-preview");
  const modalCode = document.getElementById("design-modal-code");
  const modalFootUrl = document.getElementById("design-modal-foot-url");
  const modalSaveBtn = document.getElementById("design-modal-save");
  const modalCopyBtn = document.getElementById("design-modal-copy");
  const modalCopyApiBtn = document.getElementById("design-modal-copy-api");
  const modalDlBtn = document.getElementById("design-modal-dl");

  let activeCol = "all"; // all | library | brands | docs | saved
  let activeType = "all";
  let activeMode = "all";
  let sortBy = "styles-first";
  let query = "";
  let pageLimit = 48;

  let activeModalItem = null; // design item or doc item
  let activeModalMd = "";
  let activeModalTab = "preview";

  // Populate style type filter dropdown
  if (typeEl && hub.types) {
    typeEl.innerHTML = `<option value="all">All Style Types (${hub.types.length})</option>` +
      hub.types.map((t) => `<option value="${esc(t.name)}">${esc(t.name)} (${t.count})</option>`).join("");
  }

  const COLLECTIONS = [
    { id: "all", label: "All Systems", count: () => items.length, desc: "All 806 extracted DESIGN.md files from designmd.app — 759 visual styles with WebP previews + 47 real production brand systems." },
    { id: "library", label: "Visual Styles", count: () => hub.styleCount || items.filter((x) => x.collection === "library").length, desc: "759 curated visual UI aesthetics with extracted WebP preview covers, hex color tokens, typography, and copy-ready DESIGN.md files." },
    { id: "brands", label: "Real Brands", count: () => hub.brandCount || items.filter((x) => x.collection === "brands").length, desc: "47 real-world production brand design systems (Vercel, Resend, Clerk, Atlassian, Mintlify, Nuxt, Nubank, Financial Times & more) rendered with live extracted brand tokens." },
    { id: "docs", label: "Guides, Comparisons & Blog", count: () => docs.length, desc: "Complete extracted designmd.app documentation: What is DESIGN.md, 12 AI coding tool guides (Claude Code, Cursor, Codex, Aider, Cline, Windsurf), comparisons, playbooks & articles." },
    { id: "saved", label: "Saved (Firebase)", count: () => (window.goarFirebase ? window.goarFirebase.getState().bookmarks.filter((b) => b.kind === "design").length : 0), desc: "Your personal DESIGN.md library synced locally and via Firebase Cloud Firestore." }
  ];

  function renderCollectionTabs() {
    if (!colBar) return;
    colBar.innerHTML = COLLECTIONS.map((c) => `
      <button type="button" class="skills-cat-btn ${activeCol === c.id ? "active" : ""}" data-design-col="${c.id}">
        <span>${esc(c.label)}</span>
        <span class="skills-cat-count">${c.count()}</span>
      </button>
    `).join("");
  }

  function getFilteredItems() {
    const q = query.trim().toLowerCase();

    if (activeCol === "docs") {
      return docs.filter((d) => {
        if (!q) return true;
        return `${d.title} ${d.section} ${d.description} ${d.slug}`.toLowerCase().includes(q);
      });
    }

    let list = items.filter((it) => {
      if (activeCol === "library" && it.collection !== "library") return false;
      if (activeCol === "brands" && it.collection !== "brands") return false;
      if (activeCol === "saved") {
        if (!window.goarFirebase || !window.goarFirebase.isBookmarked("design", it.slug)) return false;
      }
      if (activeType !== "all" && it.type !== activeType) return false;
      if (activeMode !== "all") {
        const ld = (it.lightDark || "").toLowerCase();
        if (activeMode === "both" && !(ld.includes("✓") && ld.split("/").filter((p) => p.includes("✓")).length >= 2)) return false;
        if (activeMode === "dark" && !(ld.split("/")[1] && ld.split("/")[1].includes("✓"))) return false;
        if (activeMode === "light" && !(ld.split("/")[0] && ld.split("/")[0].includes("✓"))) return false;
      }
      if (q) {
        const hay = `${it.title} ${it.slug} ${it.type} ${it.era} ${it.description} ${(it.keywords || []).join(" ")} ${(it.fonts || []).join(" ")} ${(it.colors || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "styles-first") {
      list = list.slice().sort((a, b) => (a.collection === "library" ? 0 : 1) - (b.collection === "library" ? 0 : 1) || a.title.localeCompare(b.title));
    } else if (sortBy === "brands-first") {
      list = list.slice().sort((a, b) => (a.collection === "brands" ? 0 : 1) - (b.collection === "brands" ? 0 : 1) || a.title.localeCompare(b.title));
    } else if (sortBy === "size") {
      list = list.slice().sort((a, b) => (b.bytes || 0) - (a.bytes || 0));
    } else {
      list = list.slice().sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }

  function renderVisualHeader(it) {
    const swatches = (it.colors || []).slice(0, 5);
    const swatchStrip = swatches.length ? `
      <div class="design-swatch-strip" title="${esc(swatches.join(" · "))}">
        ${swatches.map((hex) => `<span class="design-swatch-dot" style="background:${esc(hex)}"></span>`).join("")}
      </div>
    ` : "";

    const modeBadge = it.collection === "brands"
      ? "Brand Spec"
      : (it.lightDark || "Style").replace(/\s+/g, " ");

    const badges = `
      <div class="design-card-badges">
        <span class="design-glass-pill">${esc(it.type)}</span>
        <span class="design-glass-pill">${esc(modeBadge)}</span>
      </div>
    `;

    if (it.coverPath) {
      return `
        <div class="design-card-visual" data-design-open="${esc(it.slug)}">
          <img src="${esc(it.coverPath)}" alt="${esc(it.title)} visual preview" loading="lazy" decoding="async" />
          ${badges}
          ${swatchStrip}
        </div>
      `;
    }

    // Live token-rendered Brand specimen canvas (for all 47 real production Brands)
    const pal = pickBrandColors(it.colors);
    const cleanBrandName = it.title.replace(/\s*DESIGN\.md\s*$/i, "").trim();
    const fontLabel = (it.fonts && it.fonts[0]) ? it.fonts[0] : "System UI";
    return `
      <div class="design-card-visual" data-design-open="${esc(it.slug)}">
        <div class="design-card-brand-canvas" style="background:${esc(pal.bg)};color:${esc(pal.fg)}">
          <div class="design-brand-mini-bar">
            <div class="design-brand-dots">
              <span style="background:${esc(pal.fg)}"></span>
              <span style="background:${esc(pal.accent)}"></span>
              <span style="background:${esc((it.colors && it.colors[2]) || pal.fg)}"></span>
            </div>
            <span style="font-family:var(--font-mono);font-size:10px;opacity:0.7">${esc(fontLabel)}</span>
          </div>
          <div class="design-brand-headline">${esc(cleanBrandName)}</div>
          <div class="design-brand-sample-row">
            <span class="design-brand-cta-chip" style="background:${esc(pal.accent)};color:${esc(pal.accentFg)}">DESIGN.md</span>
            <span class="design-brand-outline-chip">${esc(pal.bg)}</span>
          </div>
        </div>
        ${swatchStrip}
      </div>
    `;
  }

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

  function renderGrid() {
    const colMeta = COLLECTIONS.find((c) => c.id === activeCol) || COLLECTIONS[0];
    if (descEl) descEl.textContent = colMeta.desc;

    // Toggle style-only selects neatly when viewing docs
    const isDocs = activeCol === "docs";
    if (typeEl) typeEl.style.display = isDocs ? "none" : "";
    if (modeEl) modeEl.style.display = isDocs ? "none" : "";
    if (sortEl) sortEl.style.display = isDocs ? "none" : "";

    const filtered = getFilteredItems();
    const visible = filtered.slice(0, pageLimit);

    if (countEl) {
      countEl.textContent = isDocs
        ? `Showing ${visible.length} of ${filtered.length} guides & docs`
        : `Showing ${visible.length} of ${filtered.length} design systems`;
    }

    if (!filtered.length) {
      gridEl.innerHTML = `
        <div style="grid-column:1/-1;padding:48px 24px;text-align:center;border-radius:20px;background:var(--surface-container);border:1px solid var(--outline-variant)">
          <strong style="font-size:16px;color:var(--on-bg)">No matching DESIGN.md entries found</strong>
          <p style="margin:8px 0 0;color:var(--on-surface-variant);font-size:14px">Try clearing your search, switching collection tabs, or saving favorites first.</p>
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
          <p class="skill-card-desc">${esc(d.description || "Extracted full reference documentation from designmd.app.")}</p>
          <div class="skill-card-foot">
            <button type="button" class="skill-mini-btn" data-doc-copy-api="${esc(d.mdUrl)}">API URL</button>
            <div class="skill-card-actions">
              <button type="button" class="skill-mini-btn primary" data-doc-open="${esc(d.slug)}">Read Guide</button>
            </div>
          </div>
        </article>
      `).join("");
    } else {
      gridEl.innerHTML = visible.map((it) => {
        const saved = window.goarFirebase && window.goarFirebase.isBookmarked("design", it.slug);
        const kws = (it.keywords || []).slice(0, 4);
        const fontTag = (it.fonts && it.fonts.length) ? it.fonts[0] : it.era;
        return `
          <article class="design-card">
            ${renderVisualHeader(it)}
            <div class="design-card-body">
              <div class="design-card-meta">
                <span>${esc(it.era)}</span>
                <span>${esc(fontTag)} · ${Math.max(1, Math.round((it.bytes || 2000) / 1024))} KB</span>
              </div>
              <h3 class="design-card-title">${esc(it.title)}</h3>
              <p class="design-card-desc">${esc(it.description)}</p>
              ${kws.length ? `<div class="design-keyword-row">${kws.map((k) => `<span class="design-kw">${esc(k)}</span>`).join("")}</div>` : ""}
              <div class="skill-card-foot">
                <button type="button" class="skill-mini-btn ${saved ? "is-bookmarked" : ""}"
                  data-bookmark-kind="design"
                  data-bookmark-slug="${esc(it.slug)}"
                  data-bookmark-title="${esc(it.title)}"
                  data-bookmark-url="${esc(it.mdUrl)}">
                  <span data-bm-label>${saved ? "Saved" : "Save"}</span>
                </button>
                <div class="skill-card-actions">
                  <button type="button" class="skill-mini-btn" data-design-copy-md="${esc(it.slug)}">${I("copy", 12)} Copy</button>
                  <button type="button" class="skill-mini-btn primary" data-design-open="${esc(it.slug)}">Inspect</button>
                </div>
              </div>
            </div>
          </article>
        `;
      }).join("");
    }

    if (loadMoreWrap) {
      const remaining = filtered.length - visible.length;
      loadMoreWrap.hidden = remaining <= 0;
      if (remaining > 0) {
        loadMoreBtn.textContent = `Load More (${Math.min(48, remaining)} of ${remaining} remaining)`;
        loadMoreHint.textContent = `Displaying ${visible.length} of ${filtered.length} matching entries`;
      }
    }
  }

  function renderModalPreviewPane(it) {
    const pal = pickBrandColors(it.colors);
    const heroHtml = it.coverPath
      ? `<img src="${esc(it.coverPath)}" alt="${esc(it.title)}" class="design-modal-hero-img" />`
      : `
        <div class="design-live-specimen" style="background:${esc(pal.bg)};color:${esc(pal.fg)};border-color:color-mix(in srgb, ${esc(pal.fg)} 18%, transparent)">
          <div style="font-family:var(--font-mono);font-size:11px;opacity:0.75;text-transform:uppercase;letter-spacing:0.08em">Extracted Production Brand Spec · DESIGN.md</div>
          <div style="font-size:28px;font-weight:800;letter-spacing:-0.04em;line-height:1.08">${esc(it.title)}</div>
          <div style="font-size:14px;opacity:0.84;max-width:580px;line-height:1.55">${esc(it.description)}</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px">
            <span style="padding:8px 16px;border-radius:999px;font-size:12.5px;font-weight:700;background:${esc(pal.accent)};color:${esc(pal.accentFg)}">Primary Action</span>
            <span style="padding:8px 16px;border-radius:999px;font-size:12.5px;font-weight:600;border:1px solid currentColor;opacity:0.86">Secondary Token</span>
          </div>
        </div>
      `;

    const paletteHtml = (it.colors && it.colors.length) ? `
      <div>
        <div class="design-token-section-title">Extracted Color Palette (Click Any Hex to Copy)</div>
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

    const specimenHtml = it.coverPath ? `
      <div>
        <div class="design-token-section-title">Live Token UI Specimen (Generated From Extracted DESIGN.md Hex Palette)</div>
        <div class="design-live-specimen" style="background:${esc(pal.bg)};color:${esc(pal.fg)};border-color:color-mix(in srgb, ${esc(pal.fg)} 18%, transparent)">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <strong style="font-size:18px;letter-spacing:-0.025em">${esc(it.title)}</strong>
            <span style="font-family:var(--font-mono);font-size:11px;padding:3px 9px;border-radius:999px;border:1px solid currentColor;opacity:0.8">${esc(it.era)}</span>
          </div>
          <p style="margin:0;font-size:13.5px;line-height:1.55;opacity:0.84">${esc(it.whenToUse || it.description)}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <span style="padding:7px 15px;border-radius:10px;font-size:12px;font-weight:700;background:${esc(pal.accent)};color:${esc(pal.accentFg)}">Primary CTA · ${esc(pal.accent)}</span>
            <span style="padding:7px 15px;border-radius:10px;font-size:12px;font-weight:600;border:1px solid currentColor;opacity:0.82">Surface · ${esc(pal.bg)}</span>
          </div>
        </div>
      </div>
    ` : "";

    const fontsHtml = (it.fonts && it.fonts.length) ? `
      <div>
        <div class="design-token-section-title">Detected Typefaces &amp; Keywords</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${it.fonts.map((f) => `<span class="skill-repo-badge" style="color:var(--on-bg)">Font: ${esc(f)}</span>`).join("")}
          ${(it.keywords || []).map((k) => `<span class="design-kw">${esc(k)}</span>`).join("")}
        </div>
      </div>
    ` : "";

    modalPreview.innerHTML = `${heroHtml}${paletteHtml}${specimenHtml}${fontsHtml}`;
  }

  function setModalTab(tab) {
    activeModalTab = tab;
    modalTabs.querySelectorAll("[data-design-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.designTab === tab);
    });
    modalPreview.hidden = tab !== "preview";
    modalCode.hidden = tab !== "raw";
  }

  async function openDesignModal(slug) {
    const it = items.find((x) => x.slug === slug);
    if (!it) return;
    activeModalItem = { kind: "design", data: it };
    activeModalMd = "";

    modalTitle.textContent = it.title;
    modalMeta.textContent = `${it.type} · ${it.era} · ${it.lightDark || "Spec"} · ${Math.max(1, Math.round((it.bytes || 2000) / 1024))} KB`;
    modalFootUrl.textContent = it.mdUrl;
    modalTabs.style.display = "flex";

    // Sync bookmark button attributes
    modalSaveBtn.style.display = "inline-flex";
    modalSaveBtn.dataset.bookmarkKind = "design";
    modalSaveBtn.dataset.bookmarkSlug = it.slug;
    modalSaveBtn.dataset.bookmarkTitle = it.title;
    modalSaveBtn.dataset.bookmarkUrl = it.mdUrl;
    window.goarFirebase && window.goarFirebase.refreshButtons();

    renderModalPreviewPane(it);
    modalCode.textContent = "Loading extracted DESIGN.md…";
    setModalTab("preview");

    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";

    try {
      const md = await loadMarkdown(it.mdPath);
      if (activeModalItem && activeModalItem.data.slug === it.slug) {
        activeModalMd = md;
        modalCode.textContent = md;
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
    modalMeta.textContent = `${SECTION_LABELS[doc.section] || doc.section} · Extracted from designmd.app`;
    modalFootUrl.textContent = doc.mdUrl;
    modalTabs.style.display = "none";
    modalSaveBtn.style.display = "none";

    modalPreview.hidden = true;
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

  // Event listeners
  if (colBar) {
    colBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-design-col]");
      if (!btn) return;
      activeCol = btn.dataset.designCol;
      pageLimit = 48;
      renderCollectionTabs();
      renderGrid();
    });
  }
  if (searchEl) searchEl.addEventListener("input", () => { query = searchEl.value; pageLimit = 48; renderGrid(); });
  if (typeEl) typeEl.addEventListener("change", () => { activeType = typeEl.value; pageLimit = 48; renderGrid(); });
  if (modeEl) modeEl.addEventListener("change", () => { activeMode = modeEl.value; pageLimit = 48; renderGrid(); });
  if (sortEl) sortEl.addEventListener("change", () => { sortBy = sortEl.value; pageLimit = 48; renderGrid(); });
  if (loadMoreBtn) loadMoreBtn.addEventListener("click", () => { pageLimit += 48; renderGrid(); });

  gridEl.addEventListener("click", async (e) => {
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
      const it = items.find((x) => x.slug === copyMdBtn.dataset.designCopyMd);
      if (!it) return;
      const prev = copyMdBtn.innerHTML;
      copyMdBtn.textContent = "Fetching…";
      try {
        const md = await loadMarkdown(it.mdPath);
        await (navigator.clipboard && navigator.clipboard.writeText(md));
        copyMdBtn.innerHTML = `${I("check", 12)} Copied`;
      } catch (_) {
        copyMdBtn.textContent = "Open to Copy";
      }
      setTimeout(() => { copyMdBtn.innerHTML = prev; }, 1400);
      return;
    }

    const openEl = e.target.closest("[data-design-open]");
    if (openEl) {
      openDesignModal(openEl.dataset.designOpen);
    }
  });

  modalPreview.addEventListener("click", (e) => {
    const hexBtn = e.target.closest("[data-copy-hex]");
    if (!hexBtn) return;
    const hex = hexBtn.dataset.copyHex;
    navigator.clipboard && navigator.clipboard.writeText(hex).catch(() => {});
    const lbl = hexBtn.querySelector(".design-palette-hex");
    if (lbl) {
      lbl.textContent = "Copied!";
      setTimeout(() => { lbl.textContent = hex; }, 1000);
    }
  });

  modalTabs.addEventListener("click", (e) => {
    const tb = e.target.closest("[data-design-tab]");
    if (tb) setModalTab(tb.dataset.designTab);
  });

  document.getElementById("design-modal-close").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modalBackdrop.hidden) closeModal(); });

  modalCopyApiBtn.addEventListener("click", () => {
    if (!activeModalItem) return;
    navigator.clipboard && navigator.clipboard.writeText(activeModalItem.data.mdUrl).catch(() => {});
    modalCopyApiBtn.textContent = "Copied URL!";
    setTimeout(() => { modalCopyApiBtn.textContent = "Copy API URL"; }, 1300);
  });

  modalCopyBtn.addEventListener("click", async () => {
    if (!activeModalItem) return;
    const text = activeModalMd || await loadMarkdown(activeModalItem.data.mdPath).catch(() => "");
    if (text && navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    modalCopyBtn.textContent = "Copied!";
    setTimeout(() => { modalCopyBtn.textContent = "Copy DESIGN.md"; }, 1300);
  });

  modalDlBtn.addEventListener("click", async () => {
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

  // React to Firebase bookmark changes
  if (window.goarFirebase) {
    window.goarFirebase.subscribe(() => {
      renderCollectionTabs();
      if (activeCol === "saved") renderGrid();
    });
  }

  /* ── Anatomy Spec Button + AI Agent Setup Switcher (designmd.app parity) ── */
  document.getElementById("design-open-spec-doc")?.addEventListener("click", () => {
    openDocModal("what-is-design-md");
  });

  const AGENT_GUIDES = [
    {
      id: "goar",
      name: "Goar Studio",
      sub: "Built-in /design command & zero-key Open Hub REST API",
      docSlug: "what-is-design-md",
      snippet: `# Inside Goar Studio Android (Main Chat)\n/design minimalism-swiss-style Build an analytics dashboard with dark/light toggle\n\n# Or connect the entire 806-spec API via Settings -> API Hub -> Quick Connect:\nhttps://goar-xyz.github.io/goar-studio-website/api/v1/openapi.json`
    },
    {
      id: "claude",
      name: "Claude Code",
      sub: "Place DESIGN.md in repo root and reference in CLAUDE.md",
      docSlug: "guides-claude-code",
      snippet: `# Fetch any DESIGN.md straight into your project root\ncurl -sL https://goar-xyz.github.io/goar-studio-website/api/v1/design-systems/md/brand-vercel.md -o DESIGN.md\n\n# Add to CLAUDE.md:\nRead DESIGN.md before creating or modifying any UI component, CSS token, or layout.`
    },
    {
      id: "cursor",
      name: "Cursor",
      sub: "Add .cursor/rules/design.mdc referencing DESIGN.md",
      docSlug: "guides-cursor",
      snippet: `# 1. Save DESIGN.md at project root\ncurl -sL https://goar-xyz.github.io/goar-studio-website/api/v1/design-systems/md/minimalism-swiss-style.md -o DESIGN.md\n\n# 2. Create .cursor/rules/design.mdc (alwaysApply: true)\nAlways inspect @DESIGN.md and follow its exact hex colors, typography, radii, and Do's/Don'ts.`
    },
    {
      id: "windsurf",
      name: "Windsurf",
      sub: "Wire DESIGN.md into .windsurfrules",
      docSlug: "guides-windsurf",
      snippet: `# .windsurfrules\nBefore writing any frontend HTML, CSS, React, or Compose code, read DESIGN.md at the workspace root and match all tokens strictly.`
    },
    {
      id: "codex",
      name: "OpenAI Codex",
      sub: "Reference DESIGN.md from AGENTS.md",
      docSlug: "guides-codex",
      snippet: `# AGENTS.md\n## Visual System\nRead DESIGN.md before generating UI. Enforce exact hex palette, font families, spacing scale, and component geometry.`
    },
    {
      id: "cline",
      name: "Cline / Aider",
      sub: "Pass --read DESIGN.md or .clinerules",
      docSlug: "guides-cline",
      snippet: `# Aider CLI\naider --read DESIGN.md src/App.tsx\n\n# Cline (.clinerules)\nUse DESIGN.md as the single source of truth for all colors, typography, elevation, and spacing.`
    },
    {
      id: "kiro",
      name: "Kiro & Stitch",
      sub: "Attach DESIGN.md as steering spec",
      docSlug: "guides-kiro",
      snippet: `# .kiro/steering/design.md (or Google Stitch prompt)\nFollow the attached DESIGN.md file for every surface color, contrast ratio, typographic scale, and interactive state.`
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

  renderCollectionTabs();
  renderGrid();
})();
