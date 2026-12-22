// Synchronous CanvasTexture factory — NO async .then() that leaves map: null
window.createTextures = function () {
  function makeCanvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (draw) draw(ctx, w, h);
    return c;
  }

  const tex = {};

  // Concrete floor / walls
  tex.concrete = new THREE.CanvasTexture(makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#2a2a33';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#333340';
    for (let i = 0; i < 40; i++) {
      const x = (Math.sin(i) * 120 + 128) | 0;
      const y = (Math.cos(i) * 120 + 128) | 0;
      ctx.fillRect(x, y, 4, 4);
    }
  }));
  tex.concrete.wrapS = tex.concrete.wrapT = THREE.RepeatWrapping;
  tex.concrete.repeat.set(8, 8);
  tex.concrete.anisotropy = 4;

  // Metal plating
  tex.metal = new THREE.CanvasTexture(makeCanvas(256, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#1a1a22');
    grad.addColorStop(0.5, '#2a2a38');
    grad.addColorStop(1, '#1a1a22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#3a3a48';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32, 256); ctx.stroke();
    }
  }));
  tex.metal.wrapS = tex.metal.wrapT = THREE.RepeatWrapping;
  tex.metal.repeat.set(4, 4);
  tex.metal.anisotropy = 4;

  // Sci-fi grid floor
  tex.grid = new THREE.CanvasTexture(makeCanvas(512, 512, (ctx) => {
    ctx.fillStyle = '#080a12';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 512, 512);
    for (let i = 32; i < 512; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    for (let i = 16; i < 512; i += 16) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
  }));
  tex.grid.wrapS = tex.grid.wrapT = THREE.RepeatWrapping;
  tex.grid.repeat.set(16, 16);
  tex.grid.anisotropy = 4;

  // Crate wood/metal
  tex.crate = new THREE.CanvasTexture(makeCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.strokeRect(40, 40, 176, 176);
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(100, 100, 56, 56);
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.strokeRect(100, 100, 56, 56);
  }));
  tex.crate.wrapS = tex.crate.wrapT = THREE.RepeatWrapping;
  tex.crate.repeat.set(1, 1);
  tex.crate.anisotropy = 4;

  // Glowing visor / energy
  tex.visor = new THREE.CanvasTexture(makeCanvas(64, 64, (ctx) => {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#00ffff');
    grad.addColorStop(0.4, 'rgba(0, 255, 255, 0.6)');
    grad.addColorStop(1, 'rgba(0, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }));
  tex.visor.anisotropy = 4;

  // Medkit / ammo orb glow
  tex.orb = new THREE.CanvasTexture(makeCanvas(64, 64, (ctx) => {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#ff00ff');
    grad.addColorStop(0.3, 'rgba(255, 0, 255, 0.7)');
    grad.addColorStop(1, 'rgba(255, 0, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }));
  tex.orb.anisotropy = 4;

  // Sky gradient (bright sunlit)
  tex.sky = new THREE.CanvasTexture(makeCanvas(512, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#87ceeb');
    grad.addColorStop(0.5, '#e0f7fa');
    grad.addColorStop(1, '#b2ebf2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(120, 60, 24, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(390, 70, 18, 0, Math.PI * 2); ctx.fill();
  }));
  tex.sky.anisotropy = 4;

  return tex;
};