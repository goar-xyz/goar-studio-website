/* ============================================================================
 * GOAR STUDIO — UNIFIED COMMERCIAL SHELL CONTROLLER (shell.js)
 * Runs on ALL 11 pages:
 *   1. Responsive Mobile Navigation Drawer (accessible, focus-safe)
 *   2. Global ⌘K Command Palette + Instant Static Catalog Search (/api/v1)
 *   3. Unified Quick-Search Chips ([data-quick-target])
 *   4. Universal Copy-to-Clipboard Helper ([data-copy-value])
 *   5. Smooth IntersectionObserver Scroll Reveals
 * ============================================================================ */

(function () {
  const SITE_PAGES = [
    { title: "Overview & Live Simulator", sub: "Goar Studio homepage with 1:1 interactive Android simulator", href: "index.html", badge: "Home" },
    { title: "Goar Studio for Android", sub: "v2.2.0 app showcase, automatic Alpine 3.21, SSH VNC & BYOK", href: "index.html", badge: "Android App" },
    { title: "1:1 Android Simulator", sub: "Hands-on interactive Goar Studio device directly on the homepage", href: "index.html#simulator", badge: "Live Demo" },
    { title: "DESIGN.md Studio", sub: "759 visual DESIGN.md systems with covers & live HTML specimens", href: "design.html", badge: "759 Styles" },
    { title: "Skills Hub", sub: "120 curated open-source SKILL.md playbooks across 8 balanced categories", href: "skills.html", badge: "120 Skills" },
    { title: "Web App & Cloud Sync", sub: "Unified Goar Studio web chat synced E2EE with Android or paired via LAN PIN", href: "chat.html", badge: "Web App" },
    { title: "Official MCP Directory", sub: "70 verified official MCP servers — 100% pure MCP protocol built into Android", href: "apis.html", badge: "70 MCPs" },
    { title: "Open API & Developers", sub: "Public Catalog API v2 console, OpenAPI 3.1.0, WebMCP & catalog search", href: "developers.html", badge: "REST API" },
    { title: "Privacy & Data Safety", sub: "Google Play Data Safety table & local-first privacy guarantee", href: "privacy.html", badge: "Legal" },
    { title: "Security & Data Deletion", sub: "Android Keystore AES-256-GCM, SSRF defense & 4-way instant wipe", href: "data-protection.html", badge: "Security" },
    { title: "Terms of Service", sub: "100% creator ownership & BYOK workstation license", href: "terms.html", badge: "Legal" },
    { title: "Open Source Licenses", sub: "SPDX notices, native C++ engines & repository attributions", href: "licenses.html", badge: "SPDX" }
  ];

  const esc = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  function currentPageFile() {
    const p = (location.pathname || "").split("/").pop();
    return p && p.includes(".") ? p : (p ? `${p}.html` : "index.html");
  }

  /* ── 1. Inject & Wire Responsive Mobile Navigation Drawer ── */
  function initMobileDrawer() {
    const toggleBtn = document.querySelector('[data-action="toggle-mobile-nav"]');
    if (!toggleBtn) return;

    let backdrop = document.getElementById("goar-mobile-drawer");
    if (!backdrop) {
      const cur = currentPageFile();
      const mkLink = (href, label, count) => {
        const active = cur === href ? " active" : "";
        return `<a href="${href}" class="cm-mobile-link${active}"><span>${label}</span>${count ? `<span class="cm-count">${count}</span>` : ""}</a>`;
      };
      backdrop = document.createElement("div");
      backdrop.id = "goar-mobile-drawer";
      backdrop.className = "cm-mobile-backdrop";
      backdrop.hidden = true;
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-label", "Navigation menu");
      backdrop.innerHTML = `
        <div class="cm-mobile-sheet">
          <div class="cm-mobile-head">
            <a href="index.html" class="site-brand">
              <img src="assets/ic_goar_mark.png?v=4.1.0" alt="Goar Studio" class="goar-mark-img goar-mark-dark-only" />
              <img src="assets/ic_goar_mark_black.png?v=4.1.0" alt="Goar Studio" class="goar-mark-img goar-mark-light-only" />
              <span>Goar Studio</span>
            </a>
            <button type="button" class="site-icon-circle" data-mobile-close aria-label="Close navigation menu">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
            </button>
          </div>

          <button type="button" class="btn-secondary" style="width:100%;justify-content:space-between;padding:0 14px" data-mobile-search>
            <span style="display:inline-flex;align-items:center;gap:8px">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5" stroke-linecap="round"/></svg>
              <span>Search Site &amp; Open API…</span>
            </span>
            <span class="cm-count" style="font-family:var(--font-mono);font-size:11px;opacity:0.7">Edge</span>
          </button>

          <div class="cm-mobile-nav-group">
            <div class="cm-mobile-label">Product</div>
            ${mkLink("index.html", "Overview")}
            ${mkLink("index.html#simulator", "Live Simulator", "1:1")}
            ${mkLink("index.html", "Android App", "v2.2.0")}
            ${mkLink("chat.html", "Web App", "E2EE")}
          </div>

          <div class="cm-mobile-nav-group">
            <div class="cm-mobile-label">Open Ecosystem</div>
            ${mkLink("design.html", "DESIGN.md Studio", "759")}
            ${mkLink("skills.html", "Curated Skills", "120")}
            ${mkLink("apis.html", "MCP Directory", "70")}
            ${mkLink("developers.html", "Open API & Developers", "v1")}
          </div>

          <div class="cm-mobile-nav-group">
            <div class="cm-mobile-label">Trust &amp; Legal</div>
            ${mkLink("privacy.html", "Privacy & Data Safety")}
            ${mkLink("data-protection.html", "Security & Deletion")}
            ${mkLink("terms.html", "Terms of Service")}
            ${mkLink("licenses.html", "Open Source Licenses")}
          </div>

          <div style="margin-top:auto;padding-top:14px;border-top:1px solid var(--cm-hairline);display:flex;flex-direction:column;gap:8px">
            <a href="index.html#simulator" class="btn-primary" style="width:100%">Try 1:1 Simulator →</a>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
    }

    const open = () => {
      backdrop.hidden = false;
      document.body.style.overflow = "hidden";
      toggleBtn.setAttribute("aria-expanded", "true");
    };
    const close = () => {
      if (backdrop.hidden) return;
      backdrop.hidden = true;
      document.body.style.overflow = "";
      toggleBtn.setAttribute("aria-expanded", "false");
    };

    toggleBtn.addEventListener("click", open);
    backdrop.addEventListener("click", (e) => {
      if (e.target.closest("[data-mobile-search]")) {
        close();
        const cmdBtn = document.querySelector('[data-action="open-cmd-palette"]');
        if (cmdBtn) cmdBtn.click();
        return;
      }
      if (e.target === backdrop || e.target.closest("[data-mobile-close]")) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !backdrop.hidden) close();
    });
  }

  /* ── 2. Global Cmd+K Command Palette & Static Catalog Search ── */
  function initCommandPalette() {
    let backdrop = document.getElementById("goar-cmd-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "goar-cmd-backdrop";
      backdrop.className = "cm-cmd-backdrop";
      backdrop.hidden = true;
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-label", "Quick navigation and global edge search");
      backdrop.innerHTML = `
        <div class="cm-cmd-dialog">
          <div class="cm-cmd-input-row">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--on-surface-variant);flex-shrink:0"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5" stroke-linecap="round"/></svg>
            <input id="goar-cmd-input" type="search" placeholder="Jump to any page or search 759 DESIGN.md, 120 skills &amp; 70 official MCPs…" autocomplete="off" />
            <span class="cm-kbd">ESC</span>
          </div>
          <div id="goar-cmd-body" class="cm-cmd-body"></div>
          <div class="cm-cmd-foot">
            <span>Public Static Catalog · goarxyz.com/api/v1</span>
            <span>Enter to open · Esc to close</span>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
    }

    const inputEl = document.getElementById("goar-cmd-input");
    const bodyEl = document.getElementById("goar-cmd-body");
    let debounceTimer = null;
    let reqCounter = 0;

    function renderDefaultPages(filterQ) {
      const q = (filterQ || "").trim().toLowerCase();
      const matched = SITE_PAGES.filter((p) => !q || `${p.title} ${p.sub} ${p.badge}`.toLowerCase().includes(q));
      if (!matched.length) return "";
      return `
        <div>
          <div class="cm-cmd-group-title">Pages</div>
          ${matched.map((p) => `
            <a href="${p.href}" class="cm-cmd-item">
              <div>
                <div style="font-weight:600">${esc(p.title)}</div>
                <div class="cm-cmd-item-sub">${esc(p.sub)}</div>
              </div>
              <span class="cm-cmd-badge">${esc(p.badge)}</span>
            </a>
          `).join("")}
        </div>
      `;
    }

    async function runSearch(rawQ) {
      const q = rawQ.trim();
      const pagesHtml = renderDefaultPages(q);
      if (q.length < 2) {
        bodyEl.innerHTML = pagesHtml;
        return;
      }

      const myReq = ++reqCounter;
      bodyEl.innerHTML = pagesHtml + `
        <div style="padding:14px 12px;font-family:var(--font-mono);font-size:12px;color:var(--on-surface-variant)">
          Searching Public Catalog for “${esc(q)}”…
        </div>
      `;

      try {
        if (!window.__GOAR_CMD_CACHE) {
          const [d, s, a, m] = await Promise.all([
            fetch("api/v1/design-systems/index.json").then((r) => r.ok ? r.json() : {}).catch(() => ({})),
            fetch("api/v1/skills/index.json").then((r) => r.ok ? r.json() : {}).catch(() => ({})),
            fetch("api/v1/apis/index.json").then((r) => r.ok ? r.json() : {}).catch(() => ({})),
            fetch("api/v1/mcp/index.json").then((r) => r.ok ? r.json() : {}).catch(() => ({}))
          ]);
          window.__GOAR_CMD_CACHE = {
            design: d.items || [],
            skills: s.skills || [],
            apis: a.apis || [],
            mcp: m.servers || []
          };
        }
        if (myReq !== reqCounter) return;
        const ql = q.toLowerCase();
        const c = window.__GOAR_CMD_CACHE;
        const r = {
          designSystems: c.design.filter((x) => `${x.title} ${x.slug} ${x.type || ""} ${x.era || ""}`.toLowerCase().includes(ql)).slice(0, 5),
          skills: c.skills.filter((x) => `${x.title} ${x.slug} ${x.category || ""} ${x.repo || ""} ${x.description || ""}`.toLowerCase().includes(ql)).slice(0, 5),
          apis: c.apis.filter((x) => `${x.name} ${x.id} ${x.category || ""} ${x.description || ""}`.toLowerCase().includes(ql)).slice(0, 5),
          mcpServers: c.mcp.filter((x) => `${x.name} ${x.id} ${x.summary || ""} ${x.url || ""}`.toLowerCase().includes(ql)).slice(0, 5)
        };
        const blocks = [];
        if (pagesHtml) blocks.push(pagesHtml);

        if (r.designSystems && r.designSystems.length) {
          blocks.push(`
            <div>
              <div class="cm-cmd-group-title">DESIGN.md Systems (${r.designSystems.length})</div>
              ${r.designSystems.map((d) => `
                <a href="design.html?q=${encodeURIComponent(d.title)}" class="cm-cmd-item">
                  <div>
                    <div style="font-weight:600">${esc(d.title)}</div>
                    <div class="cm-cmd-item-sub">${esc(d.type || "Design System")} · ${esc(d.slug)}</div>
                  </div>
                  <span class="cm-cmd-badge">DESIGN.md</span>
                </a>
              `).join("")}
            </div>
          `);
        }
        if (r.skills && r.skills.length) {
          blocks.push(`
            <div>
              <div class="cm-cmd-group-title">SKILL.md Playbooks (${r.skills.length})</div>
              ${r.skills.map((s) => `
                <a href="skills.html?q=${encodeURIComponent(s.title)}" class="cm-cmd-item">
                  <div>
                    <div style="font-weight:600">${esc(s.title)}</div>
                    <div class="cm-cmd-item-sub">${esc(s.repo || "")} · ${esc((s.description || "").slice(0, 78))}</div>
                  </div>
                  <span class="cm-cmd-badge">SKILL.md</span>
                </a>
              `).join("")}
            </div>
          `);
        }
        if (r.apis && r.apis.length) {
          blocks.push(`
            <div>
              <div class="cm-cmd-group-title">REST APIs (${r.apis.length})</div>
              ${r.apis.map((a) => `
                <a href="apis.html?q=${encodeURIComponent(a.name)}" class="cm-cmd-item">
                  <div>
                    <div style="font-weight:600">${esc(a.name)}</div>
                    <div class="cm-cmd-item-sub">${esc(a.category || "")} · ${esc(a.baseUrl || a.domain || "")}</div>
                  </div>
                  <span class="cm-cmd-badge">${a.zeroKey ? "Zero-Key" : "API"}</span>
                </a>
              `).join("")}
            </div>
          `);
        }
        if (r.mcpServers && r.mcpServers.length) {
          blocks.push(`
            <div>
              <div class="cm-cmd-group-title">Official MCP Servers (${r.mcpServers.length})</div>
              ${r.mcpServers.map((m) => `
                <a href="apis.html?q=${encodeURIComponent(m.name)}" class="cm-cmd-item">
                  <div>
                    <div style="font-weight:600">${esc(m.name)}</div>
                    <div class="cm-cmd-item-sub">${esc(m.url || "")}</div>
                  </div>
                  <span class="cm-cmd-badge">MCP</span>
                </a>
              `).join("")}
            </div>
          `);
        }

        bodyEl.innerHTML = blocks.length
          ? blocks.join("")
          : `<div style="padding:28px 16px;text-align:center;color:var(--on-surface-variant);font-size:13.5px">No results matched “${esc(q)}”.</div>`;
      } catch (_) {
        if (myReq !== reqCounter) return;
        bodyEl.innerHTML = pagesHtml || `<div style="padding:20px 12px;color:var(--on-surface-variant);font-size:13px">Search locally via the Design.md, Skills, or APIs pages.</div>`;
      }
    }

    const open = () => {
      backdrop.hidden = false;
      document.body.style.overflow = "hidden";
      inputEl.value = "";
      bodyEl.innerHTML = renderDefaultPages("");
      setTimeout(() => inputEl.focus(), 20);
    };
    const close = () => {
      if (backdrop.hidden) return;
      backdrop.hidden = true;
      document.body.style.overflow = "";
    };

    document.querySelectorAll('[data-action="open-cmd-palette"]').forEach((btn) => {
      btn.addEventListener("click", open);
    });
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
    inputEl.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => runSearch(inputEl.value), 200);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !backdrop.hidden) {
        close();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        // If current page has a dedicated omnibox search input, focus it; otherwise open Global Palette
        const pageSearch = document.getElementById("design-search") || document.getElementById("skills-search") || document.getElementById("apis-search");
        e.preventDefault();
        if (pageSearch && backdrop.hidden) {
          pageSearch.focus();
          pageSearch.select && pageSearch.select();
        } else {
          if (backdrop.hidden) open();
          else close();
        }
      }
    });
  }

  /* ── 3. Quick-Search Chips & URL ?q= Hydration ── */
  function initQuickChipsAndQueryHydration() {
    document.querySelectorAll("[data-quick-target][data-quick-q]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const target = document.getElementById(chip.dataset.quickTarget);
        if (!target) return;
        target.value = chip.dataset.quickQ;
        target.dispatchEvent(new Event("input", { bubbles: true }));
        target.focus();
      });
    });

    const params = new URLSearchParams(location.search);
    const qParam = params.get("q");
    if (qParam) {
      const target = document.getElementById("design-search") || document.getElementById("skills-search") || document.getElementById("apis-search");
      if (target) {
        setTimeout(() => {
          target.value = qParam;
          target.dispatchEvent(new Event("input", { bubbles: true }));
        }, 60);
      }
    }
  }

  /* ── 4. Universal Copy Helper ([data-copy-value]) ── */
  function initCopyHelpers() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-copy-value]");
      if (!btn) return;
      const val = btn.dataset.copyValue;
      if (!val) return;
      navigator.clipboard && navigator.clipboard.writeText(val).catch(() => {});
      const target = btn.querySelector("[data-copy-label]") || btn;
      const prev = target.textContent;
      target.textContent = "Copied!";
      setTimeout(() => { target.textContent = prev; }, 1300);
    });
  }

  /* ── 5. Universal Scroll Reveals ── */
  function initReveals() {
    const els = document.querySelectorAll(".reveal, .reveal-left, .reveal-right");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in-view"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -24px 0px" });
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.96) el.classList.add("in-view");
      else io.observe(el);
    });
  }

  /* ── 6. Auto-load Goar Profile & 36-Provider OAuth Tokenization Controller ── */
  function initAccountController() {
    if (window.__goarAccountLoaded || document.querySelector('script[src*="js/account.js"]')) return;
    const s = document.createElement("script");
    s.src = "js/account.js?v=8.0.0";
    s.defer = true;
    document.head.appendChild(s);
  }

  function boot() {
    initMobileDrawer();
    initCommandPalette();
    initQuickChipsAndQueryHydration();
    initCopyHelpers();
    initReveals();
    initAccountController();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
