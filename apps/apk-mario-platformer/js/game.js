const Game = (()=>{
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', {alpha:false});
  const stageEl = document.getElementById('stageText');
  const coinEl = document.getElementById('coinText');
  const scoreEl = document.getElementById('scoreText');
  const msgEl = document.getElementById('msg');
  const overlay = document.getElementById('overlay');
  const ovTitle = document.getElementById('ovTitle');
  const ovSub = document.getElementById('ovSub');
  const ovNext = document.getElementById('ovNext');
  const controls = document.getElementById('controls');

  // physics constants
  const GRAVITY = 0.72;
  const MAX_FALL = 15;
  const MOVE_ACC = 1.1;
  const AIR_ACC = 0.55;
  const GROUND_FRICTION = 0.78;
  const AIR_FRICTION = 0.94;
  const MAX_SPEED = 4.2;
  const RUN_SPEED = 6.6;
  const JUMP_IMPULSE = -10.6;
  const JUMP_CUT = 0.38;
  const SUSTAIN_GRAVITY = 0.28;
  const COYOTE_MS = 150;
  const JUMP_BUFFER_MS = 100;
  const BOUNCE = -7.5;

  let W, H;
  let level = null;
  let hero = null;
  let cameraX = 0;
  let stageIndex = 0;
  let coins = 0;
  let score = 0;
  let lastTime = 0;
  let animId = null;
  let started = false;
  let gameOver = false;
  let winTimer = 0;
  let dieTimer = 0;
  const particles = [];

  function resize(){
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W;
    canvas.height = H;
    Render.initClouds(W, 7);
    Render.initHills(W);
    if(level) cameraX = clampCam(hero ? hero.x - W/2 : 0);
  }
  window.addEventListener('resize', resize);

  function clampCam(x){
    if(!level) return 0;
    const max = Math.max(0, level.widthPx - W);
    return Math.max(0, Math.min(x, max));
  }

  function spawnParticles(x,y,color,count){
    for(let i=0;i<count;i++){
      particles.push({x,y, vx:(Math.random()-0.5)*6, vy:(Math.random()-0.5)*6-1, life:1, color});
    }
  }

  function updateParticles(dt){
    for(let i=particles.length-1;i>=0;i--){
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life -= dt*1.5;
      if(p.life<=0) particles.splice(i,1);
    }
  }

  function drawParticles(){
    for(const p of particles){
      ctx.globalAlpha = Math.max(0,p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x-cameraX, p.y, 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- level / hero ----------
  function loadStage(idx){
    stageIndex = idx;
    level = Level.generate(idx);
    hero = new Entities.Hero(level.spawnX, level.spawnY);
    coins = 0; score = 0;
    updateHUD();
    cameraX = clampCam(hero.x - W/2);
    gameOver = false; winTimer = 0; dieTimer = 0;
    overlay.classList.add('hidden');
    msgEl.textContent = '';
    msgEl.classList.remove('show');
    Audio.init();
  }

  function hitBlock(tx, ty){
    const t = Level.getTile(level, tx, ty);
    if(t === Level.T_QUESTION){
      Level.setTile(level, tx, ty, Level.T_USED);
      // spawn coin at block center
      level.entities.push({type:'coin', x:tx*Level.TILE+6, y:ty*Level.TILE-Level.TILE, w:20, h:20, bob:0, collected:false, fx:true});
      Audio.coin();
      addCoin();
      spawnParticles(tx*Level.TILE+16, ty*Level.TILE+16, '#fdd835', 6);
    } else if(t === Level.T_BRICK){
      if(hero.power > 0){
        Level.setTile(level, tx, ty, null);
        spawnParticles(tx*Level.TILE+16, ty*Level.TILE+16, '#a67c52', 8);
        score += 50; updateHUD();
      }
      Audio.blockHit();
    }
  }

  function addCoin(){
    coins++; score += 20; updateHUD();
    Audio.coin();
    msgEl.textContent = '+1 COIN';
    msgEl.classList.add('show');
    setTimeout(()=>msgEl.classList.remove('show'), 700);
  }

  function updateHUD(){
    stageEl.textContent = stageIndex + 1;
    coinEl.textContent = coins;
    scoreEl.textContent = score;
  }

  function resolveTiles(rect, vx, vy){
    // returns list of solid overlapping tiles after applying movement
    const tiles = Level.overlappingTiles(level, rect.left, rect.top, rect.right, rect.bottom);
    return tiles.filter(t=> t.type===Level.T_GROUND || t.type===Level.T_PIPE || t.type===Level.T_QUESTION || t.type===Level.T_BRICK || t.type===Level.T_USED);
  }

  function heroRect(){
    return {left:hero.x, top:hero.y, right:hero.x+hero.w, bottom:hero.y+hero.h};
  }

  function updateHero(dt, input){
    if(hero.dead || hero.win) return;

    const prevY = hero.y;
    const prevGrounded = hero.grounded;

    // coyote time
    if(hero.grounded) hero.coyote = COYOTE_MS;
    else hero.coyote -= dt*1000;

    // jump buffer countdown
    if(hero.jumpBuffer > 0){
      hero.jumpBuffer -= dt*1000;
    }

    const canJump = hero.grounded || hero.coyote > 0;

    // jump press
    if(input.jumpPressed){
      if(canJump){
        performJump();
      } else {
        hero.jumpBuffer = JUMP_BUFFER_MS;
      }
    }

    // jump release cut
    if(input.jumpReleased && hero.vy < 0){
      hero.vy *= JUMP_CUT;
    }

    // execute buffered jump
    if(hero.jumpBuffer > 0 && canJump){
      performJump();
      hero.jumpBuffer = 0;
    }

    function performJump(){
      hero.vy = JUMP_IMPULSE;
      hero.grounded = false;
      hero.coyote = 0;
      hero.jumpBuffer = 0;
      Audio.jump();
      spawnParticles(hero.x+hero.w/2, hero.y+hero.h, '#fff', 4);
    }

    // horizontal movement
    const run = input.run;
    const maxSp = run ? RUN_SPEED : MAX_SPEED;
    let target = 0;
    if(input.left) target = -maxSp;
    if(input.right) target = maxSp;

    const acc = hero.grounded ? MOVE_ACC : AIR_ACC;
    const friction = hero.grounded ? GROUND_FRICTION : AIR_FRICTION;

    if(target !== 0){
      hero.vx += (target - hero.vx) * acc * (dt*60);
      if(Math.abs(hero.vx) > maxSp) hero.vx = maxSp * Math.sign(hero.vx);
      hero.facing = Math.sign(target);
    } else {
      hero.vx *= friction;
      if(Math.abs(hero.vx) < 0.05) hero.vx = 0;
    }

    // variable jump sustain: holding jump while rising weakens gravity
    let gravScale = 1;
    if(input.jump && hero.vy < 0) gravScale = SUSTAIN_GRAVITY;

    // apply gravity
    hero.vy += GRAVITY * gravScale * (dt*60);
    if(hero.vy > MAX_FALL) hero.vy = MAX_FALL;

    // move X
    hero.x += hero.vx * (dt*60);
    const r = heroRect();
    const solidX = resolveTiles(r, hero.vx, 0);
    for(const t of solidX){
      if(hero.vx > 0){ hero.x = t.left - hero.w; hero.vx = 0; }
      else if(hero.vx < 0){ hero.x = t.right; hero.vx = 0; }
    }

    // move Y
    hero.y += hero.vy * (dt*60);
    const r2 = heroRect();
    const solidY = resolveTiles(r2, 0, hero.vy);
    hero.grounded = false;
    let hitHead = false;
    for(const t of solidY){
      if(hero.vy > 0){
        hero.y = t.top - hero.h;
        hero.vy = 0;
        hero.grounded = true;
      } else if(hero.vy < 0){
        hero.y = t.bottom;
        hero.vy = 0;
        hitHead = true;
        // hit block from below
        const tx = Math.floor(t.left/Level.TILE);
        const ty = Math.floor(t.top/Level.TILE);
        hitBlock(tx, ty);
      }
    }

    // state animation
    if(hero.vy < -1) hero.state = 'jump';
    else if(hero.vy > 1) hero.state = 'fall';
    else if(hero.vx !== 0) hero.state = 'walk';
    else hero.state = 'idle';

    // falling death
    if(hero.y > level.heightPx + 40){
      die();
    }

    // moving platform ride
    for(const e of level.entities){
      if(e.type === Entities.E_PLATFORM){
        e.update();
        if(rectsOverlap(heroRect(), e) && hero.vy >= 0 && prevY + hero.h <= e.top + 8){
          hero.y = e.top - hero.h;
          hero.vy = 0;
          hero.grounded = true;
          hero.x += e.vx * (dt*60);
          // keep on platform bounds
          if(hero.x < e.x) hero.x = e.x;
          if(hero.x + hero.w > e.x + e.w) hero.x = e.x + e.w - hero.w;
        }
      }
    }

    // camera
    cameraX = clampCam(hero.x - W/2 + 60);
  }

  function rectsOverlap(a,b){
    return a.left < b.x+b.w && a.right > b.x && a.top < b.y+b.h && a.bottom > b.y;
  }

  function updateEntities(dt, input){
    if(hero.dead || hero.win) return;

    // goombas
    for(const e of level.entities){
      if(e.type === Entities.E_GOOMBA){
        if(e.squash > 0){ e.squash--; if(e.squash<=0) e.dead=true; continue; }
        e.update();
        if(rectsOverlap(heroRect(), e)){
          // stomp?
          const heroBottomPrev = hero.y + hero.h; // approx current bottom; use prevY tracked
          const stomp = hero.vy > 0 && (hero.y + hero.h) <= e.top + 10;
          if(stomp){
            hero.vy = BOUNCE;
            e.squash = 8;
            Audio.stomp();
            score += 100; updateHUD();
            spawnParticles(e.x+e.w/2, e.y+e.h/2, '#8b5a2b', 6);
          } else {
            die();
          }
        }
      }
      if(e.type === 'coin' && !e.collected){
        e.bob += dt*60;
        if(rectsOverlap(heroRect(), e)){
          e.collected = true;
          addCoin();
          spawnParticles(e.x+e.w/2, e.y+e.h/2, '#fdd835', 4);
        }
      }
    }

    // flag
    for(const e of level.entities){
      if(e.type === Entities.E_FLAG && rectsOverlap(heroRect(), e)){
        win();
      }
    }
  }

  function die(){
    if(hero.dead) return;
    hero.dead = true;
    Audio.die();
    dieTimer = 1;
    msgEl.textContent = 'TRY AGAIN';
    msgEl.classList.add('show');
  }

  function win(){
    if(hero.win) return;
    hero.win = true;
    Audio.goal();
    winTimer = 1;
    msgEl.textContent = 'STAGE CLEAR';
    msgEl.classList.add('show');
    setTimeout(()=>{
      ovTitle.textContent = 'STAGE CLEAR';
      ovSub.innerHTML = `Coins <span id="ovCoins">${coins}</span> &bull; Score <span id="ovScore">${score}</span>`;
      overlay.classList.remove('hidden');
    }, 700);
  }

  function restartStage(){
    loadStage(stageIndex);
  }

  function nextStage(){
    const next = stageIndex + 1;
    if(next >= 3){
      ovTitle.textContent = 'ALL STAGES CLEAR';
      ovSub.innerHTML = `Total Coins <span id="ovCoins">${coins}</span> &bull; Total Score <span id="ovScore">${score}</span>`;
      ovNext.textContent = 'PLAY AGAIN';
      overlay.classList.remove('hidden');
      return;
    }
    loadStage(next);
  }

  ovNext.addEventListener('click', ()=>{
    overlay.classList.add('hidden');
    if(stageIndex + 1 >= 3) restartStage();
    else nextStage();
  });

  // ---------- drawing ----------
  function drawTile(tx, ty, type){
    const x = tx*Level.TILE - cameraX;
    const y = ty*Level.TILE;
    const t = Level.TILE;
    if(type === Level.T_GROUND){
      // grass top
      ctx.fillStyle = '#6ab04c';
      ctx.fillRect(x, y, t, 6);
      ctx.fillStyle = '#5a8a3c';
      ctx.fillRect(x, y+6, t, t-6);
      // dirt
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(x, y+t-6, t, 6);
      ctx.fillStyle = '#7a4a21';
      ctx.fillRect(x, y+t-4, t, 4);
      // highlight
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, t, 3);
    } else if(type === Level.T_PIPE){
      ctx.fillStyle = '#2e7d32';
      ctx.fillRect(x, y, t, t);
      ctx.fillStyle = '#1b5e20';
      ctx.fillRect(x, y, 4, t);
      ctx.fillRect(x+t-4, y, 4, t);
      ctx.fillStyle = '#1b5e20';
      ctx.fillRect(x, y, t, 6);
    } else if(type === Level.T_QUESTION){
      ctx.fillStyle = '#fdd835';
      ctx.fillRect(x, y, t, t);
      ctx.fillStyle = '#fbc02d';
      ctx.fillRect(x+2, y+2, t-4, t-4);
      ctx.fillStyle = '#e65100';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('?', x+t/2, y+t/2+1);
      ctx.textAlign='start'; ctx.textBaseline='alphabetic';
    } else if(type === Level.T_BRICK){
      ctx.fillStyle = '#a67c52';
      ctx.fillRect(x, y, t, t);
      ctx.fillStyle = '#8d6e63';
      for(let i=0;i<t;i+=8){ ctx.fillRect(x, y+i, t, 2); }
      for(let j=0;j<t;j+=8){ ctx.fillRect(x+j, y, 2, t); }
    } else if(type === Level.T_USED){
      ctx.fillStyle = '#bdbdbd';
      ctx.fillRect(x, y, t, t);
      ctx.fillStyle = '#9e9e9e';
      ctx.fillRect(x+2, y+2, t-4, t-4);
    } else if(type === Level.T_COIN){
      ctx.fillStyle = '#fdd835';
      ctx.beginPath(); ctx.arc(x+t/2, y+t/2, 6, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fbc02d';
      ctx.beginPath(); ctx.arc(x+t/2, y+t/2, 4, 0, Math.PI*2); ctx.fill();
    }
  }

  function drawEntity(e){
    const x = e.x - cameraX;
    const y = e.y;
    if(e.type === Entities.E_GOOMBA){
      if(e.squash > 0){
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(x+4, y+e.h-8, e.w-8, 6);
        return;
      }
      ctx.fillStyle = '#8b5a2b';
      ctx.beginPath(); ctx.ellipse(x+e.w/2, y+e.h/2, e.w/2, e.h/2, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(x+6, y+6, 6, 6);
      ctx.fillRect(x+e.w-12, y+6, 6, 6);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x+8, y+8, 3, 3);
      ctx.fillRect(x+e.w-11, y+8, 3, 3);
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(x, y+e.h-6, e.w, 6);
    } else if(e.type === Entities.E_PLATFORM){
      ctx.fillStyle = '#90a4ae';
      ctx.fillRect(x, y, e.w, e.h);
      ctx.fillStyle = '#607d8b';
      ctx.fillRect(x, y, e.w, 4);
    } else if(e.type === Entities.E_FLAG){
      if(e.isFlag){
        ctx.fillStyle = '#e53935';
        ctx.fillRect(x, y, e.w, e.h);
      } else {
        ctx.fillStyle = '#444';
        ctx.fillRect(x+e.w/2-2, y, 4, e.h);
      }
    } else if(e.type === 'coin' && !e.collected){
      const bob = Math.sin(e.bob)*6;
      ctx.fillStyle = '#fdd835';
      ctx.beginPath(); ctx.arc(x+e.w/2, y+bob+e.h/2, 7, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fbc02d';
      ctx.beginPath(); ctx.arc(x+e.w/2, y+bob+e.h/2, 4, 0, Math.PI*2); ctx.fill();
    }
  }

  function drawHero(){
    if(hero.dead && dieTimer > 0) return;
    const s = hero.sprite;
    const sx = hero.x - cameraX - (Entities.Sprite.w - hero.w)/2;
    const sy = hero.y - (Entities.Sprite.h - hero.h);
    ctx.drawImage(s, sx, sy);
    if(hero.invuln > 0 && Math.floor(Date.now()/60)%2) return;
  }

  function draw(){
    // sky
    ctx.fillStyle = '#7ec8ff';
    ctx.fillRect(0,0,W,H);
    Render.drawSun(ctx, W, H, cameraX);
    Render.drawHills(ctx, W, H, cameraX);
    Render.drawClouds(ctx, W, H, cameraX);

    // tiles
    const t = Level.TILE;
    const cx0 = Math.floor(cameraX / t);
    const cx1 = Math.ceil((cameraX + W) / t);
    const cy0 = 0;
    const cy1 = Math.ceil(H / t);
    for(let ty=cy0; ty<cy1; ty++){
      for(let tx=cx0; tx<=cx1; tx++){
        const tile = Level.getTile(level, tx, ty);
        if(tile) drawTile(tx, ty, tile);
      }
    }

    // entities
    for(const e of level.entities) drawEntity(e);

    // hero
    drawHero();

    // particles
    drawParticles();

    // ground highlight already in hills
  }

  function loop(ts){
    if(!lastTime) lastTime = ts;
    const dt = Math.min((ts - lastTime) / 1000, 0.1);
    lastTime = ts;

    Input.beginFrame();
    updateHero(dt, Input.state);
    updateEntities(dt, Input.state);
    updateParticles(dt);
    draw();
    Input.endFrame();

    if(hero.dead && dieTimer > 0){
      dieTimer -= dt;
      if(dieTimer <= 0) restartStage();
    }
    if(hero.win && winTimer > 0){
      winTimer -= dt;
    }

    animId = requestAnimationFrame(loop);
  }

  function start(){
    if(started) return;
    started = true;
    resize();
    loadStage(0);
    // init audio on first interaction
    const go = ()=>{ Audio.init(); };
    window.addEventListener('pointerdown', go, {once:true});
    window.addEventListener('touchstart', go, {once:true});
    Input.setupTouch(controls);
    lastTime = 0;
    animId = requestAnimationFrame(loop);
  }

  return {start, resize};
})();

document.addEventListener('DOMContentLoaded', ()=>{
  Game.start();
});
