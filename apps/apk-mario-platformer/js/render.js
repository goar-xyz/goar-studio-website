const Render = (()=>{
  let clouds = [];
  let hills = [];

  function initClouds(w, count){
    clouds = [];
    for(let i=0; i<count; i++){
      clouds.push({
        x: Math.random()*w,
        y: 40 + Math.random()*120,
        r: 60 + Math.random()*80,
        speed: 0.15 + Math.random()*0.25,
        opacity: 0.55 + Math.random()*0.35,
      });
    }
  }

  function initHills(w){
    hills = [];
    const layers = [
      {color:'#4a9a4a', amp:70, base:0.78, speed:0.25},
      {color:'#5cb85c', amp:45, base:0.86, speed:0.45},
      {color:'#7cb342', amp:25, base:0.92, speed:0.7},
    ];
    for(const L of layers){
      hills.push({...L, points:[]});
    }
  }

  function drawSun(ctx, w, h, camX){
    const sx = (camX * 0.05) % w;
    const sy = 70;
    const grad = ctx.createRadialGradient(sx, sy, 4, sx, sy, 70);
    grad.addColorStop(0, '#ffd166');
    grad.addColorStop(0.45, '#ffb700');
    grad.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, 70, 0, Math.PI*2);
    ctx.fill();
    // sun rays
    ctx.strokeStyle = 'rgba(255,209,102,0.35)';
    ctx.lineWidth = 3;
    for(let a=0; a<Math.PI*2; a+=Math.PI/6){
      const x1 = sx + Math.cos(a)*78;
      const y1 = sy + Math.sin(a)*78;
      const x2 = sx + Math.cos(a)*100;
      const y2 = sy + Math.sin(a)*100;
      ctx.beginPath();
      ctx.moveTo(x1,y1);
      ctx.lineTo(x2,y2);
      ctx.stroke();
    }
  }

  function drawHills(ctx, w, h, camX){
    const groundY = h * 0.82;
    for(const L of hills){
      ctx.fillStyle = L.color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, groundY);
      const step = 40;
      for(let x=-step; x<=w+step; x+=step){
        const worldX = x + camX * L.speed;
        const n = Math.sin(worldX * 0.012) * 0.5 + Math.sin(worldX * 0.023 + 2) * 0.5;
        const y = groundY - L.amp * (0.5 + 0.5*n);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w+step, groundY);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
    // ground line highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(w, groundY);
    ctx.stroke();
  }

  function drawClouds(ctx, w, h, camX){
    for(const c of clouds){
      const wx = (c.x + camX * c.speed) % (w + 200) - 100;
      const wy = c.y;
      const r = c.r;
      ctx.globalAlpha = c.opacity;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(wx, wy, r*0.6, 0, Math.PI*2);
      ctx.arc(wx+r*0.5, wy-r*0.2, r*0.7, 0, Math.PI*2);
      ctx.arc(wx+r, wy, r*0.6, 0, Math.PI*2);
      ctx.arc(wx+r*0.5, wy+r*0.3, r*0.7, 0, Math.PI*2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  return {initClouds, initHills, drawSun, drawHills, drawClouds};
})();
