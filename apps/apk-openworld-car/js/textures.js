const Textures = (() => {
  const makeCanvas = (w = 512, h = 512) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  const ctxOf = (c) => c.getContext('2d');

  // Sand/ground texture
  const sand = () => {
    const c = makeCanvas();
    const ctx = ctxOf(c);
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1 + Math.random() * 2;
      ctx.fillStyle = Math.random() > 0.5 ? '#c99a6b' : '#e0b688';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 40);
    return t;
  };

  // Weathered concrete wall
  const concrete = () => {
    const c = makeCanvas();
    const ctx = ctxOf(c);
    ctx.fillStyle = '#e3cfa3';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#c9b28a';
    ctx.lineWidth = 4;
    for (let i = 0; i < 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = 'rgba(0,0,0,' + (0.03 + Math.random() * 0.05) + ')';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    return t;
  };

  // Corrugated metal
  const metal = () => {
    const c = makeCanvas();
    const ctx = ctxOf(c);
    ctx.fillStyle = '#6b7a85';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 18) {
      ctx.strokeStyle = '#4a5d6a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      ctx.strokeStyle = '#8b9aa5';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, y + 9); ctx.lineTo(512, y + 9); ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1);
    return t;
  };

  // Wood crate
  const wood = () => {
    const c = makeCanvas();
    const ctx = ctxOf(c);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 496);
    ctx.strokeRect(64, 64, 384, 384);
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  // Gradient sky dome (desert sunlit)
  const sky = () => {
    const c = makeCanvas(512, 256);
    const ctx = ctxOf(c);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f5e6c8');
    grad.addColorStop(0.55, '#e8dcc8');
    grad.addColorStop(1, '#d8c4a8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    // sun
    ctx.fillStyle = 'rgba(255,220,160,0.35)';
    ctx.beginPath(); ctx.arc(420, 60, 40, 0, Math.PI * 2); ctx.fill();
    const t = new THREE.CanvasTexture(c);
    return t;
  };

  return { sand, concrete, metal, wood, sky };
})();
