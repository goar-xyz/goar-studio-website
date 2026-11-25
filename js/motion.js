/* ============================================================================
 * GOAR STUDIO — ARCHITECTURAL MONOCHROME MOTION ENGINE (motion.js)
 * Ultra-refined, GPU-friendly ambient animations respecting prefers-reduced-motion:
 *   1. Subtle Precision Architectural Orbital & Grid Canvas on .cm-hero
 *   2. Linear/Raycast Specular Hairline Spotlight tracking on commercial cards
 *   3. Smooth easeOutExpo KPI number counters ([data-count-to])
 * ============================================================================ */

(function () {
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── 1. Specular Pointer-Tracking Hairline Spotlight on Cards ── */
  function initCardSpotlights() {
    if (prefersReduced) return;
    const selector = ".cm-pillar-card, .cm-spec-card, .cm-media-card, .cm-mode-item";
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest && e.target.closest(selector);
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
      card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
    }, { passive: true });
  }

  /* ── 2. Subtle Monochrome Architectural Ambient Canvas in Hero ── */
  function initHeroCanvas() {
    if (prefersReduced) return;
    const hero = document.querySelector(".cm-hero, .ds-hero");
    if (!hero || hero.querySelector(".cm-hero-canvas")) return;

    const canvas = document.createElement("canvas");
    canvas.className = "cm-hero-canvas";
    canvas.setAttribute("aria-hidden", "true");
    hero.insertBefore(canvas, hero.firstChild);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let running = true;
    const pointer = { x: 0.5, y: 0.35, active: false };

    const nodes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 0.6180339887) % 1,
      y: ((i * 0.381966 + 0.13) % 0.85) + 0.06,
      vx: (((i % 5) - 2) * 0.000035) || 0.000025,
      vy: (((i % 3) - 1) * 0.000025) || -0.00002,
      r: (i % 4 === 0) ? 2.1 : 1.3
    }));

    function resize() {
      const rect = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    hero.addEventListener("pointermove", (e) => {
      const rect = hero.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointer.y = (e.clientY - rect.top) / Math.max(1, rect.height);
      pointer.active = true;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { pointer.active = false; }, { passive: true });

    let t = 0;
    function frame() {
      if (!running) return;
      t += 0.006;
      ctx.clearRect(0, 0, width, height);

      const isLight = document.documentElement.getAttribute("data-theme") !== "dark";
      const ink = isLight ? "116, 79, 44" : "242, 214, 182";
      const accent = isLight ? "243, 104, 27" : "251, 133, 50";

      // Subtle architectural orbital hairline arc
      const cx = width * (pointer.active ? 0.5 + (pointer.x - 0.5) * 0.05 : 0.5);
      const cy = height * 0.44;
      const rx = Math.min(width * 0.46, 520);
      const ry = Math.min(height * 0.36, 175);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.14 + Math.sin(t * 0.45) * 0.025);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${ink}, ${isLight ? 0.06 : 0.055})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Orbiting luminous satellite dot along precision ellipse
      const ang = t * 0.85;
      const sx = Math.cos(ang) * rx;
      const sy = Math.sin(ang) * ry;
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 18);
      grad.addColorStop(0, `rgba(${accent}, ${isLight ? 0.34 : 0.42})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${ink}, ${isLight ? 0.55 : 0.82})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Restrained floating telemetry micro-nodes & sparse hairlines
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0.02 || n.x > 0.98) n.vx *= -1;
        if (n.y < 0.04 || n.y > 0.94) n.vy *= -1;
      }

      const maxDist = 148;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < nodes.length; i++) {
        const ax = nodes[i].x * width;
        const ay = nodes[i].y * height;
        for (let j = i + 1; j < nodes.length; j++) {
          const bx = nodes[j].x * width;
          const by = nodes[j].y * height;
          const dist = Math.hypot(ax - bx, ay - by);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * (isLight ? 0.055 : 0.055);
            ctx.strokeStyle = `rgba(${ink}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${ink}, ${isLight ? 0.16 : 0.22})`;
        ctx.beginPath();
        ctx.arc(ax, ay, nodes[i].r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(frame);
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (!running) { running = true; rafId = requestAnimationFrame(frame); }
          } else {
            running = false;
            if (rafId) cancelAnimationFrame(rafId);
          }
        });
      }, { threshold: 0.01 });
      io.observe(hero);
    }

    rafId = requestAnimationFrame(frame);
  }

  /* ── 3. Smooth Metric Count-Up on Scroll Entry ── */
  function initCountUps() {
    const els = document.querySelectorAll("[data-count-to]");
    if (!els.length || prefersReduced) return;

    const animateEl = (el) => {
      if (el.dataset.counted === "1") return;
      el.dataset.counted = "1";
      const target = Number(el.dataset.countTo || 0);
      const suffix = el.dataset.countSuffix || "";
      const dur = 820;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(2, -10 * p);
        const val = Math.round(target * eased);
        el.textContent = val.toLocaleString() + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if (!("IntersectionObserver" in window)) {
      els.forEach(animateEl);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          animateEl(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.2 });
    els.forEach((el) => io.observe(el));
  }

  function boot() {
    initCardSpotlights();
    initHeroCanvas();
    initCountUps();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
