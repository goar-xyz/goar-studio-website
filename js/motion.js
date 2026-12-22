/* ============================================================================
 * GOAR STUDIO — 60FPS GPU MOTION & INTERACTION ENGINE (motion.js v7.4.0)
 * Ultra-refined, GPU-composited animations respecting prefers-reduced-motion:
 *   1. Damped 3D Hero Phone Tilt & Specular Sheen (Desktop)
 *   2. Demo Launch Button Specular Beacon (Strictly on phone screen)
 *   3. Specular Hairline Pointer Tracking on All Showcase Cards
 *   4. Animated Mini-UI Stages (Audio EQ visualizer, 3D WebGL canvas preview)
 *   5. Architectural Hero Ambient Canvas (Offscreen Auto-Pausing)
 *   6. EaseOutExpo KPI Number Counters ([data-count-to])
 * ============================================================================ */

(function () {
  'use strict';

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1. Specular Pointer-Tracking Hairline Spotlight on Cards ── */
  function initCardSpotlights() {
    if (prefersReduced) return;
    const selector = '.gs-benefit-card, .gs-step-card, .gs-plan-card, .goar-sim-launch-card, .gs-compare-shell, .cm-pillar-card, .cm-spec-card';
    
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest && e.target.closest(selector);
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left).toFixed(1);
      const y = (e.clientY - r.top).toFixed(1);
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
    }, { passive: true });
  }

  /* ── 2. Damped 3D Interactive Hero Phone Tilt (Desktop Only) ── */
  function initHeroPhone3DTilt() {
    if (prefersReduced || window.innerWidth < 960) return;
    
    const simCol = document.querySelector('.b44-sim-col');
    const launchFrame = document.querySelector('.goar-sim-launch-frame');
    if (!simCol || !launchFrame) return;

    let targetRotX = 0;
    let targetRotY = 0;
    let currentRotX = 0;
    let currentRotY = 0;
    let rafId = null;
    let isHovering = false;

    function updateTilt() {
      // Smooth lerp damping
      currentRotX += (targetRotX - currentRotX) * 0.08;
      currentRotY += (targetRotY - currentRotY) * 0.08;

      launchFrame.style.transform = `perspective(1000px) rotateX(${currentRotX.toFixed(2)}deg) rotateY(${currentRotY.toFixed(2)}deg) translateZ(0)`;

      if (isHovering || Math.abs(targetRotX - currentRotX) > 0.02 || Math.abs(targetRotY - currentRotY) > 0.02) {
        rafId = requestAnimationFrame(updateTilt);
      } else {
        launchFrame.style.transform = '';
        rafId = null;
      }
    }

    simCol.addEventListener('pointermove', (e) => {
      isHovering = true;
      const rect = simCol.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      const offsetX = (e.clientX - centerX) / (rect.width / 2);
      const offsetY = (e.clientY - centerY) / (rect.height / 2);

      // Max 4.5 deg tilt on desktop
      targetRotY = Math.max(-5, Math.min(5, offsetX * 4.5));
      targetRotX = Math.max(-5, Math.min(5, -offsetY * 4.5));

      if (!rafId) {
        rafId = requestAnimationFrame(updateTilt);
      }
    }, { passive: true });

    simCol.addEventListener('pointerleave', () => {
      isHovering = false;
      targetRotX = 0;
      targetRotY = 0;
      if (!rafId) {
        rafId = requestAnimationFrame(updateTilt);
      }
    }, { passive: true });
  }

  /* ── 3. Subtle Monochrome Architectural Ambient Canvas in Hero ── */
  function initHeroCanvas() {
    if (prefersReduced) return;
    const hero = document.querySelector('.gs-hero-section, .cm-hero');
    if (!hero || hero.querySelector('.cm-hero-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'cm-hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let running = true;
    const pointer = { x: 0.5, y: 0.35, active: false };

    const nodes = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 0.6180339887) % 1,
      y: ((i * 0.381966 + 0.13) % 0.85) + 0.06,
      vx: (((i % 5) - 2) * 0.00003) || 0.00002,
      vy: (((i % 3) - 1) * 0.00002) || -0.000015,
      r: (i % 4 === 0) ? 2.0 : 1.2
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
    window.addEventListener('resize', resize, { passive: true });
    
    hero.addEventListener('pointermove', (e) => {
      const rect = hero.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointer.y = (e.clientY - rect.top) / Math.max(1, rect.height);
      pointer.active = true;
    }, { passive: true });
    
    hero.addEventListener('pointerleave', () => { pointer.active = false; }, { passive: true });

    let t = 0;
    function frame() {
      if (!running) return;
      t += 0.005;
      ctx.clearRect(0, 0, width, height);

      const isLight = document.documentElement.getAttribute('data-theme') !== 'dark';
      const ink = isLight ? '116, 79, 44' : '242, 214, 182';
      const accent = isLight ? '243, 91, 18' : '255, 110, 38';

      // Subtle architectural orbital hairline arc
      const cx = width * (pointer.active ? 0.5 + (pointer.x - 0.5) * 0.04 : 0.5);
      const cy = height * 0.44;
      const rx = Math.min(width * 0.44, 480);
      const ry = Math.min(height * 0.34, 160);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.12 + Math.sin(t * 0.4) * 0.02);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${ink}, ${isLight ? 0.05 : 0.045})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Orbiting luminous satellite dot along precision ellipse
      const ang = t * 0.75;
      const sx = Math.cos(ang) * rx;
      const sy = Math.sin(ang) * ry;
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 16);
      grad.addColorStop(0, `rgba(${accent}, ${isLight ? 0.3 : 0.4})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${ink}, ${isLight ? 0.5 : 0.8})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Restrained floating telemetry micro-nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0.02 || n.x > 0.98) n.vx *= -1;
        if (n.y < 0.04 || n.y > 0.94) n.vy *= -1;
      }

      const maxDist = 140;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < nodes.length; i++) {
        const ax = nodes[i].x * width;
        const ay = nodes[i].y * height;
        for (let j = i + 1; j < nodes.length; j++) {
          const bx = nodes[j].x * width;
          const by = nodes[j].y * height;
          const dist = Math.hypot(ax - bx, ay - by);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * (isLight ? 0.045 : 0.045);
            ctx.strokeStyle = `rgba(${ink}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${ink}, ${isLight ? 0.14 : 0.2})`;
        ctx.beginPath();
        ctx.arc(ax, ay, nodes[i].r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(frame);
    }

    if ('IntersectionObserver' in window) {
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

  /* ── 4. Live Audio Spectrum Stage Animation ── */
  function initAudioSpectrum() {
    if (prefersReduced) return;
    const stage = document.querySelector('.gs-stage-voice');
    if (!stage) return;

    const bars = stage.querySelectorAll('.gs-eq-bar');
    if (!bars.length) return;

    let active = true;
    let t = 0;

    function renderBars() {
      if (!active) return;
      t += 0.06;
      bars.forEach((bar, idx) => {
        // Multi-frequency wave calculation for realistic vocal jitter
        const h = 20 + Math.sin(t * 1.5 + idx * 0.7) * 25 + Math.cos(t * 2.8 + idx * 1.2) * 18;
        const clamped = Math.max(14, Math.min(88, Math.round(h)));
        bar.style.height = `${clamped}%`;
      });
      requestAnimationFrame(renderBars);
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            if (!active) { active = true; requestAnimationFrame(renderBars); }
          } else {
            active = false;
          }
        });
      }, { threshold: 0.1 });
      io.observe(stage);
    }

    requestAnimationFrame(renderBars);
  }

  /* ── 5. Smooth Metric Count-Up on Scroll Entry ── */
  function initCountUps() {
    const els = document.querySelectorAll('[data-count-to]');
    if (!els.length || prefersReduced) return;

    const animateEl = (el) => {
      if (el.dataset.counted === '1') return;
      el.dataset.counted = '1';
      const target = Number(el.dataset.countTo || 0);
      const suffix = el.dataset.countSuffix || '';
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

    if (!('IntersectionObserver' in window)) {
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
    initHeroPhone3DTilt();
    initHeroCanvas();
    initAudioSpectrum();
    initCountUps();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
