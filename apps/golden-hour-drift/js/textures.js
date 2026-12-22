console.log('textures.js loaded');
// Procedural Texture Generation
const Textures = (() => {
  const cache = new Map();

  function get(key, generator) {
    if (cache.has(key)) return cache.get(key);
    const tex = generator();
    tex.needsUpdate = true;
    cache.set(key, tex);
    return tex;
  }

  function makeCanvas(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Window grid texture for buildings
  function buildingWindows() {
    return get('building-windows', () => makeCanvas(512, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, w, h);
      const rows = 32, cols = 16, cw = w / cols, ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const lit = Math.random() < 0.65;
          const hue = lit ? (Math.random() < 0.3 ? 45 : 30) : 0;
          const sat = lit ? 80 : 0;
          const light = lit ? 60 + Math.random() * 30 : 5 + Math.random() * 10;
          ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
          const px = 2, py = 2;
          ctx.fillRect(c * cw + px, r * ch + py, cw - px * 2, ch - py * 2);
        }
      }
      // Window frames
      ctx.strokeStyle = '#1a1a2a';
      ctx.lineWidth = 1;
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath(); ctx.moveTo(0, r * ch); ctx.lineTo(w, r * ch); ctx.stroke();
      }
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath(); ctx.moveTo(c * cw, 0); ctx.lineTo(c * cw, h); ctx.stroke();
      }
    }));
  }

  // Concrete/asphalt road texture
  function roadSurface() {
    return get('road-surface', () => makeCanvas(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#1a1a1e'; ctx.fillRect(0, 0, w, h);
      // Noise
      for (let i = 0; i < 8000; i++) {
        ctx.fillStyle = `rgba(${120 + Math.random() * 40},${110 + Math.random() * 30},${100 + Math.random() * 30},${Math.random() * 0.15})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      }
      // Cracks
      ctx.strokeStyle = 'rgba(60,60,70,0.4)'; ctx.lineWidth = 1;
      for (let i = 0; i < 30; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * w, Math.random() * h);
        for (let s = 0; s < 5; s++) {
          ctx.lineTo(ctx.currentPath ? 0 : 0, 0); // dummy
        }
        ctx.stroke();
      }
    }));
  }

  // Road lane markings
  function laneMarkings() {
    return get('lane-markings', () => makeCanvas(1024, 256, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillRect(0, 0, w, h);
      // Center dashed yellow lines
      ctx.fillStyle = '#ffcc00';
      const dashLen = 40, gap = 30, lineW = 6;
      for (let x = 0; x < w; x += dashLen + gap) {
        ctx.fillRect(x, h/2 - lineW/2, dashLen, lineW);
      }
      // Solid white edges
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 10, w, 4);
      ctx.fillRect(0, h - 14, w, 4);
    }));
  }

  // Sidewalk texture
  function sidewalk() {
    return get('sidewalk', () => makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#3a3a42'; ctx.fillRect(0, 0, w, h);
      const tile = 32;
      ctx.strokeStyle = '#2a2a32'; ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += tile) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += tile) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // Subtle noise
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = `rgba(${180 + Math.random() * 40},${170 + Math.random() * 30},${160 + Math.random() * 30},${Math.random() * 0.08})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      }
    }));
  }

  // Tree bark
  function treeBark() {
    return get('tree-bark', () => makeCanvas(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#2d1a0f'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        const y = (i / 60) * h;
        const wobble = Math.sin(i * 0.7) * 8;
        ctx.strokeStyle = `rgba(60,35,20,${0.3 + Math.random() * 0.3})`;
        ctx.lineWidth = 1 + Math.random() * 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.quadraticCurveTo(w/2 + wobble, y + 4, w, y);
        ctx.stroke();
      }
    }));
  }

  // Tree leaves (billboard)
  function treeLeaves() {
    return get('tree-leaves', () => makeCanvas(256, 256, (ctx, w, h) => {
      const cx = w/2, cy = h/2;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, w/2);
      grad.addColorStop(0, 'rgba(30,60,25,0.95)');
      grad.addColorStop(0.5, 'rgba(25,50,20,0.8)');
      grad.addColorStop(1, 'rgba(15,35,10,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, w/2, 0, Math.PI*2); ctx.fill();
      // Highlights
      for (let i = 0; i < 30; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * w * 0.4;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        const sz = 8 + Math.random() * 16;
        ctx.fillStyle = `rgba(60,100,40,${0.2 + Math.random() * 0.3})`;
        ctx.beginPath(); ctx.arc(x, y, sz, 0, Math.PI*2); ctx.fill();
      }
    }));
  }

  // Stunt ramp stripes
  function rampStripes() {
    return get('ramp-stripes', () => makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#ff4400'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      const stripeW = 16;
      for (let x = 0; x < w; x += stripeW * 2) {
        ctx.fillRect(x, 0, stripeW, h);
      }
    }));
  }

  // Checkpoint ring texture
  function checkpointGlow() {
    return get('checkpoint-glow', () => makeCanvas(256, 256, (ctx, w, h) => {
      const cx = w/2, cy = h/2;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, w/2);
      grad.addColorStop(0, 'rgba(255,215,0,0)');
      grad.addColorStop(0.65, 'rgba(255,215,0,0.15)');
      grad.addColorStop(0.8, 'rgba(255,180,0,0.6)');
      grad.addColorStop(0.9, 'rgba(255,215,0,0.9)');
      grad.addColorStop(1, 'rgba(255,215,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, w/2, 0, Math.PI*2); ctx.fill();
    }));
  }

  // Car paint metallic flakes
  function carPaint() {
    return get('car-paint', () => makeCanvas(256, 256, (ctx, w, h) => {
      const base = ctx.createLinearGradient(0, 0, w, h);
      base.addColorStop(0, '#8b0000');
      base.addColorStop(0.4, '#b30000');
      base.addColorStop(0.6, '#cc0000');
      base.addColorStop(1, '#660000');
      ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
      // Metallic flakes
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = `rgba(255,${180 + Math.random() * 75},${100 + Math.random() * 50},${Math.random() * 0.6})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      }
    }));
  }

  // Tire tread
  function tireTread() {
    return get('tire-tread', () => makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#151515';
      const blockW = 16, blockH = 24, gap = 4;
      for (let y = 0; y < h; y += blockH + gap) {
        for (let x = 0; x < w; x += blockW + gap) {
          if ((Math.floor(y / (blockH + gap)) + Math.floor(x / (blockW + gap))) % 2 === 0) {
            ctx.fillRect(x, y, blockW, blockH);
          }
        }
      }
    }));
  }

  // Brake disc
  function brakeDisc() {
    return get('brake-disc', () => makeCanvas(128, 128, (ctx, w, h) => {
      const cx = w/2, cy = h/2;
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, w/2);
      grad.addColorStop(0, '#3a3a3e');
      grad.addColorStop(0.5, '#2a2a2e');
      grad.addColorStop(1, '#1a1a1e');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, w/2, 0, Math.PI*2); ctx.fill();
      // Holes
      ctx.fillStyle = '#0a0a0c';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32, 4, 0, Math.PI*2); ctx.fill();
      }
      // Slots
      ctx.strokeStyle = '#151518'; ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
        ctx.lineTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
        ctx.stroke();
      }
    }));
  }

  // Headlight lens
  function headlightLens() {
    return get('headlight-lens', () => makeCanvas(128, 64, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0.1)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.4)');
      grad.addColorStop(1, 'rgba(255,255,255,0.1)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      // Prism lines
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 4) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
    }));
  }

  // Taillight lens
  function taillightLens() {
    return get('taillight-lens', () => makeCanvas(128, 64, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(180,0,0,0.3)');
      grad.addColorStop(0.5, 'rgba(255,0,0,0.8)');
      grad.addColorStop(1, 'rgba(180,0,0,0.3)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      // Reflector pattern
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      for (let x = 4; x < w; x += 8) {
        for (let y = 4; y < h; y += 8) {
          ctx.fillRect(x, y, 4, 4);
        }
      }
    }));
  }

  // Nitro flame
  function nitroFlame() {
    return get('nitro-flame', () => makeCanvas(64, 128, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.1, 'rgba(255,220,0,0.9)');
      grad.addColorStop(0.3, 'rgba(255,140,0,0.8)');
      grad.addColorStop(0.6, 'rgba(255,60,0,0.6)');
      grad.addColorStop(1, 'rgba(200,20,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(w/2, h);
      ctx.quadraticCurveTo(w/2 + 10, h * 0.5, w/2, 0);
      ctx.quadraticCurveTo(w/2 - 10, h * 0.5, w/2, h);
      ctx.fill();
    }));
  }

  // Drift smoke particle
  function driftSmoke() {
    return get('drift-smoke', () => makeCanvas(64, 64, (ctx, w, h) => {
      const cx = w/2, cy = h/2;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, w/2);
      grad.addColorStop(0, 'rgba(80,80,90,0.6)');
      grad.addColorStop(0.5, 'rgba(60,60,70,0.3)');
      grad.addColorStop(1, 'rgba(40,40,50,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, w/2, 0, Math.PI*2); ctx.fill();
    }));
  }

  // Sun corona
  function sunCorona() {
    return get('sun-corona', () => makeCanvas(512, 512, (ctx, w, h) => {
      const cx = w/2, cy = h/2;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, w/2);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.15, 'rgba(255,240,180,0.8)');
      grad.addColorStop(0.3, 'rgba(255,200,80,0.5)');
      grad.addColorStop(0.5, 'rgba(255,150,40,0.2)');
      grad.addColorStop(1, 'rgba(255,100,20,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, w/2, 0, Math.PI*2); ctx.fill();
    }));
  }

  // Cloud puff
  function cloudPuff() {
    return get('cloud-puff', () => makeCanvas(256, 256, (ctx, w, h) => {
      const cx = w/2, cy = h/2;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, w/2);
      grad.addColorStop(0, 'rgba(255,250,240,0.7)');
      grad.addColorStop(0.4, 'rgba(255,240,220,0.4)');
      grad.addColorStop(0.7, 'rgba(255,220,180,0.15)');
      grad.addColorStop(1, 'rgba(255,200,150,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, w/2, 0, Math.PI*2); ctx.fill();
    }));
  }

  return {
    buildingWindows, roadSurface, laneMarkings, sidewalk,
    treeBark, treeLeaves, rampStripes, checkpointGlow,
    carPaint, tireTread, brakeDisc, headlightLens, taillightLens,
    nitroFlame, driftSmoke, sunCorona, cloudPuff
  };
})();