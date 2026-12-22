export function createProceduralTextures() {
  const THREE = window.THREE;
  const size = 512;

  function makeCanvas() {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  // ---- Concrete: gray base with fine dark speckle noise ----
  {
    const c = makeCanvas();
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8c8c8c';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4000; i++) {
      const r = 20 + Math.random() * 60;
      ctx.fillStyle = `rgba(${r},${r},${r},${0.04 + Math.random() * 0.06})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    ctx.fillStyle = 'rgba(60, 60, 60, 0.12)';
    for (let i = 0; i < 6; i++) {
      const x = Math.random() * size, y = Math.random() * size, rad = 40 + Math.random() * 80;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.name = 'concrete';
    window.__texConcrete = tex;
  }

  // ---- Sandbag: tan burlap weave with stitching ----
  {
    const c = makeCanvas();
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c9b87a';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 26) {
      ctx.beginPath();
      for (let x = 0; x < size; x += 44) {
        const off = (x / 44) % 2 < 1 ? 3 : -3;
        ctx.moveTo(x, y + off);
        ctx.lineTo(x + 22, y - off);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 3;
    for (let y = 44; y < size; y += 88) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.name = 'sandbag';
    window.__texSandbag = tex;
  }

  // ---- Shipping container: weathered red with corrugation and rust ----
  {
    const c = makeCanvas();
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a62b2b';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = 5;
    for (let y = 0; y < size; y += 34) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(139, 69, 19, 0.45)';
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * size, y = Math.random() * size, rad = 24 + Math.random() * 60;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, size - 12, size - 12);
    const tex = new THREE.CanvasTexture(c);
    tex.name = 'container';
    window.__texContainer = tex;
  }

  return {
    concrete: window.__texConcrete,
    sandbag: window.__texSandbag,
    container: window.__texContainer,
  };
}
