// Procedural canvas textures so nothing relies on external image URLs.
const Tex = (function () {
  function noise(ctx, w, h, density, colorA, colorB) {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = Math.random();
      if (r > density) continue;
      const c = Math.random() > 0.5 ? colorA : colorB;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = c[3];
    }
    ctx.putImageData(img, 0, 0);
  }

  function gradCircle(ctx, w, h, cx, cy, r, inner, outer) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function tex(canvas, repeat = true) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    }
    t.anisotropy = 4;
    return t;
  }

  const api = {};

  // Asphalt: dark base with lighter speckles.
  api.asphalt = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#222831';
    ctx.fillRect(0, 0, 256, 256);
    noise(ctx, 256, 256, 0.35, [60, 66, 78, 60], [90, 98, 112, 40]);
    return tex(c, true);
  };

  // Road marking: white dashed line on transparent.
  api.roadMarking = function () {
    const c = makeCanvas(256, 64);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = '#ffffff';
    for (let x = 0; x < 256; x += 48) {
      ctx.fillRect(x, 20, 28, 24);
    }
    return tex(c, true);
  };

  // Grass: green with noise.
  api.grass = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#5a8a4a';
    ctx.fillRect(0, 0, 256, 256);
    noise(ctx, 256, 256, 0.3, [90, 130, 75, 50], [130, 170, 110, 40]);
    return tex(c, true);
  };

  // Sand: tan with noise.
  api.sand = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e6d5b8';
    ctx.fillRect(0, 0, 256, 256);
    noise(ctx, 256, 256, 0.35, [210, 195, 165, 45], [230, 215, 185, 35]);
    return tex(c, true);
  };

  // Water: deep blue gradient.
  api.water = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#1f5c8a');
    g.addColorStop(1, '#0e2a3a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return tex(c, true);
  };

  // Terracotta roof/wall: warm orange-red.
  api.terracotta = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b55a3c';
    ctx.fillRect(0, 0, 256, 256);
    noise(ctx, 256, 256, 0.4, [160, 75, 50, 50], [190, 110, 80, 40]);
    return tex(c, true);
  };

  // Stucco wall: light cream.
  api.stucco = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f3e9d8';
    ctx.fillRect(0, 0, 256, 256);
    noise(ctx, 256, 256, 0.25, [225, 210, 190, 40], [245, 235, 220, 30]);
    return tex(c, true);
  };

  // Palm leaf: green with alpha falloff.
  api.palmLeaf = function () {
    const c = makeCanvas(128, 256);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 256);
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, 'rgba(34, 120, 40, 0)');
    g.addColorStop(0.15, 'rgba(60, 160, 70, 0.95)');
    g.addColorStop(0.5, 'rgba(40, 130, 50, 0.9)');
    g.addColorStop(0.85, 'rgba(30, 100, 40, 0.7)');
    g.addColorStop(1, 'rgba(20, 70, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.quadraticCurveTo(120, 120, 64, 256);
    ctx.quadraticCurveTo(8, 120, 64, 0);
    ctx.fill();
    const t = tex(c, false);
    t.transparent = true;
    t.alphaTest = 0.05;
    return t;
  };

  return api;
})();
