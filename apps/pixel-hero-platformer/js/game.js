// Main Game Loop — Pixel Hero Platformer
window.Game = (() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const Ent = window.Entities;
  const Input = window.Input;
  const Audio = window.AudioSys;

  // DOM HUD
  const scoreEl = document.getElementById('score-val');
  const coinsEl = document.getElementById('coins-val');
  const healthFill = document.getElementById('health-fill');
  const healthVal = document.getElementById('health-val');

  // Overlays
  const overlayStart = document.getElementById('overlay-start');
  const overlayGo = document.getElementById('overlay-gameover');
  const overlayWin = document.getElementById('overlay-win');
  const goScore = document.getElementById('go-score');
  const winScore = document.getElementById('win-score');

  // Game state
  let state = 'MENU'; // MENU | PLAY | GAMEOVER | WIN
  let score = 0;
  let coins = 0;
  let stage = 1;
  let cameraX = 0;
  let shake = 0;
  let particles = [];
  let lastTime = 0;

  // Entities
  let player;
  let platforms = [];
  let enemies = [];
  let coinsList = [];
  let goal = null;

  // Level definitions (x, y, w, h) — y is top-down in canvas coords
  const LEVELS = [
    // Stage 1
    {
      platforms: [
        { x: 195, y: 600, w: 390, h: 40 },   // ground
        { x: 100, y: 480, w: 120, h: 20 },
        { x: 300, y: 420, w: 120, h: 20 },
        { x: 150, y: 340, w: 100, h: 20 },
        { x: 350, y: 280, w: 100, h: 20 },
        { x: 200, y: 200, w: 120, h: 20 }
      ],
      enemies: [
        { x: 160, y: 460, type: 'walker' },
        { x: 360, y: 400, type: 'walker' }
      ],
      coins: [
        { x: 160, y: 440 }, { x: 360, y: 380 }, { x: 200, y: 320 },
        { x: 400, y: 260 }, { x: 260, y: 180 }
      ],
      goal: { x: 260, y: 180 }
    },
    // Stage 2
    {
      platforms: [
        { x: 195, y: 600, w: 390, h: 40 },
        { x: 80, y: 500, w: 100, h: 20 },
        { x: 320, y: 500, w: 100, h: 20 },
        { x: 100, y: 400, w: 100, h: 20 },
        { x: 300, y: 400, w: 100, h: 20 },
        { x: 195, y: 300, w: 100, h: 20 },
        { x: 100, y: 220, w: 100, h: 20 },
        { x: 300, y: 220, w: 100, h: 20 }
      ],
      enemies: [
        { x: 130, y: 480, type: 'walker' },
        { x: 330, y: 480, type: 'walker' },
        { x: 195, y: 280, type: 'walker' }
      ],
      coins: [
        { x: 130, y: 460 }, { x: 330, y: 460 }, { x: 150, y: 380 },
        { x: 350, y: 380 }, { x: 195, y: 280 }, { x: 150, y: 200 }, { x: 350, y: 200 }
      ],
      goal: { x: 195, y: 200 }
    }
  ];

  function initLevel(data) {
    platforms = data.platforms.map(p => Ent.createPlatform(p.x, p.y, p.w, p.h));
    enemies = data.enemies.map(e => Ent.createEnemy(e.x, e.y, e.type));
    coinsList = data.coins.map(c => Ent.createCoin(c.x, c.y));
    goal = data.goal;
    cameraX = 0;
    shake = 0;
    particles = [];
    player.x = 100;
    player.y = 550;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.dead = false;
    player.hp = player.maxHp;
    updateHUD();
  }

  function spawnParticles(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) particles.push(Ent.createParticle(x, y, color));
  }

  function updateHUD() {
    scoreEl.textContent = score;
    coinsEl.textContent = coins;
    const pct = (player.hp / player.maxHp) * 100;
    healthFill.style.width = pct + '%';
    healthVal.textContent = player.hp;
  }

  function addScore(pts) {
    score += pts;
    updateHUD();
  }

  function addCoin() {
    coins++;
    Audio.play('coin');
    addScore(50);
    updateHUD();
  }

  function hurtPlayer() {
    if (player.invuln > 0 || player.dead) return;
    player.hp--;
    player.invuln = 1.5;
    Audio.play('hit');
    spawnParticles(player.x, player.y, '#ff4444', 8);
    shake = 0.3;
    updateHUD();
    if (player.hp <= 0) {
      player.dead = true;
      Audio.play('die');
      setTimeout(() => { state = 'GAMEOVER'; goScore.textContent = 'Score: ' + score; overlayGo.style.display = 'flex'; }, 600);
    }
  }

  function checkGoal() {
    if (!goal) return;
    if (Ent.rectOverlap(player, { x: goal.x, y: goal.y, w: 16, h: 16 })) {
      state = 'WIN';
      winScore.textContent = 'Score: ' + score;
      Audio.play('win');
      overlayWin.style.display = 'flex';
    }
  }

  function resolveCollisions() {
    // Player vs platforms
    player.grounded = false;
    for (const plat of platforms) {
      if (Ent.rectOverlap(player, plat)) {
        // Landing on top
        if (player.vy > 0 && player.y - player.h/2 < plat.y - plat.h/2 + 5) {
          player.y = plat.y - plat.h/2 - player.h/2;
          player.vy = 0;
          player.grounded = true;
          if (Math.abs(player.vx) > 0.5) Audio.play('land');
        }
        // Hit from below
        else if (player.vy < 0 && player.y + player.h/2 > plat.y + plat.h/2 - 5) {
          player.y = plat.y + plat.h/2 + player.h/2;
          player.vy = 0;
        }
        // Side walls
        else if (player.vx > 0) {
          player.x = plat.x - plat.w/2 - player.w/2;
          player.vx = 0;
        } else if (player.vx < 0) {
          player.x = plat.x + plat.w/2 + player.w/2;
          player.vx = 0;
        }
      }
    }

    // Player vs enemies
    for (const e of enemies) {
      if (!e.active) continue;
      if (Ent.rectOverlap(player, e)) {
        // Stomp
        if (player.vy > 0 && player.y - player.h/2 < e.y - e.h/2 + 6) {
          e.active = false;
          player.vy = JUMP_FORCE * 0.6;
          Audio.play('hit');
          addScore(100);
          spawnParticles(e.x, e.y, '#ff4444', 5);
        } else {
          hurtPlayer();
        }
      }
    }

    // Player vs coins
    for (const c of coinsList) {
      if (!c.active) continue;
      if (Ent.rectOverlap(player, { x: c.x, y: c.y, w: 12, h: 12 })) {
        c.active = false;
        addCoin();
        spawnParticles(c.x, c.y, '#ffd700', 4);
      }
    }

    // Fall death
    if (player.y > 700) {
      hurtPlayer();
      player.y = 550;
      player.vx = 0;
      player.vy = 0;
    }
  }

  function update(dt) {
    if (state !== 'PLAY') return;

    Input.update(dt);
    Ent.updatePlayer(player, Input, platforms, dt);

    for (const e of enemies) Ent.updateEnemy(e, platforms, dt);
    for (const c of coinsList) Ent.updateCoin(c, dt);

    resolveCollisions();
    checkGoal();

    // Camera follow
    const targetCamX = player.x - canvas.width / 2;
    cameraX += (targetCamX - cameraX) * 0.1;

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      Ent.updateParticle(particles[i], dt);
      if (particles[i].life <= 0) particles.splice(i, 1);
    }

    if (shake > 0) shake -= dt * 2;
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply camera + shake
    ctx.save();
    ctx.translate(-cameraX, 0);
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 8);
    }

    // Draw platforms
    for (const p of platforms) Ent.drawPlatform(ctx, p);

    // Draw goal
    if (goal) {
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(goal.x - 8, goal.y - 8, 16, 16);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(goal.x - 8, goal.y - 8, 16, 16);
    }

    // Draw coins
    for (const c of coinsList) Ent.drawCoin(ctx, c);

    // Draw enemies
    for (const e of enemies) Ent.drawEnemy(ctx, e);

    // Draw player
    Ent.drawPlayer(ctx, player);

    // Draw particles
    for (const p of particles) Ent.drawParticle(ctx, p);

    ctx.restore();

    // HUD drawn by CSS/DOM, nothing here
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    draw();

    if (state === 'PLAY') requestAnimationFrame(loop);
  }

  // ---- Public ----
  function start() {
    state = 'PLAY';
    overlayStart.style.display = 'none';
    overlayGo.style.display = 'none';
    overlayWin.style.display = 'none';
    score = 0; coins = 0; stage = 1;
    player = Ent.createPlayer(100, 550);
    initLevel(LEVELS[0]);
    updateHUD();
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function restart() {
    state = 'PLAY';
    overlayGo.style.display = 'none';
    score = 0; coins = 0; stage = 1;
    player = Ent.createPlayer(100, 550);
    initLevel(LEVELS[0]);
    updateHUD();
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function nextStage() {
    overlayWin.style.display = 'none';
    stage++;
    if (stage > LEVELS.length) {
      stage = 1;
    }
    initLevel(LEVELS[stage - 1]);
    state = 'PLAY';
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  // Input wiring
  Input.init(canvas);

  // Button wiring
  document.getElementById('btn-start').addEventListener('click', start);
  document.getElementById('btn-restart').addEventListener('click', restart);
  document.getElementById('btn-next').addEventListener('click', nextStage);

  return { start, restart, nextStage };
})();