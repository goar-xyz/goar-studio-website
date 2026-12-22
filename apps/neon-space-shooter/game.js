(function () {
  const cfg = window.GAME_CONFIG;
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const hudScore = document.getElementById('hud-score');
  const hudLevel = document.getElementById('hud-level');
  const hudLives = document.getElementById('hud-lives');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('start-btn');

  let W = window.innerWidth, H = window.innerHeight;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W; canvas.height = H;
  }
  window.addEventListener('resize', resize);
  resize();

  let player, enemies, projectiles, particles, stars;
  let score = 0, lives = cfg.startingLives, levelIdx = 0;
  let running = false, spawnAcc = 0, moveDir = 0, shootHold = false;
  let lastTs = performance.now();

  function initStars() {
    stars = [];
    for (let i = 0; i < cfg.starCount; i++) {
      stars.push(window.GameEntities.createStar(W, H));
      stars[i].y = Math.random() * H;
    }
  }

  function resetGame() {
    player = window.GameEntities.createPlayer(W, H);
    enemies = []; projectiles = []; particles = [];
    score = 0; lives = cfg.startingLives; levelIdx = 0;
    running = true; spawnAcc = 0; moveDir = 0; shootHold = false;
    overlay.style.display = 'none';
    syncHud();
  }

  function syncHud() {
    hudScore.textContent = 'SCORE ' + score;
    hudLevel.textContent = 'LVL ' + (levelIdx + 1);
    hudLives.textContent = '♥ '.repeat(Math.max(0, lives)).trim() || 'GAME OVER';
  }

  function burst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      particles.push(window.GameEntities.createParticle(x, y, color));
    }
  }

  function drawGlowCircle(x, y, radius, color, alpha = 1) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.2);
    grad.addColorStop(0, color + Math.floor(alpha * 255).toString(16).padStart(2, '0'));
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawShip(x, y, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.85);
    // engine glow
    drawGlowCircle(0, 10, 10, '#00FFFF', 0.6);
    // ship body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-10, 10);
    ctx.lineTo(0, 4);
    ctx.lineTo(10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawEnemy(x, y, radius, color) {
    drawGlowCircle(x, y, radius, color, 0.5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') moveDir = -1;
    if (e.key === 'ArrowRight' || e.key === 'd') moveDir = 1;
    if (e.key === ' ') shootHold = true;
  });
  window.addEventListener('keyup', e => {
    if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) moveDir = 0;
    if (e.key === ' ') shootHold = false;
  });
  canvas.addEventListener('pointerdown', e => {
    targetTouchX = e.clientX;
    shootHold = true;
  });
  canvas.addEventListener('pointermove', e => {
    targetTouchX = e.clientX;
  });
  canvas.addEventListener('pointerup', () => {
    targetTouchX = null;
    shootHold = false;
  });
  let targetTouchX = null;
  startBtn.addEventListener('click', resetGame);

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    // deep space background
    ctx.fillStyle = cfg.bgColor;
    ctx.fillRect(0, 0, W, H);

    // parallax starfield
    ctx.fillStyle = '#FFFFFF';
    stars.forEach(s => {
      s.y += s.vy * dt;
      if (s.y > H) { s.y = -4; s.x = Math.random() * W; }
      ctx.globalAlpha = s.alpha;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    });
    ctx.globalAlpha = 1;

    if (running) {
      const lvl = window.GAME_LEVELS[levelIdx] || window.GAME_LEVELS[0];

      // player movement
      if (targetTouchX !== null) {
        const dx = targetTouchX - player.x;
        player.x += Math.max(-cfg.playerSpeed * dt, Math.min(cfg.playerSpeed * dt, dx * 7 * dt));
      } else {
        player.x += moveDir * cfg.playerSpeed * dt;
      }
      player.x = Math.max(player.radius + 8, Math.min(W - player.radius - 8, player.x));

      // shooting
      if (shootHold) {
        player.shootAcc += dt;
        while (player.shootAcc >= cfg.fireRateSec) {
          player.shootAcc -= cfg.fireRateSec;
          projectiles.push(window.GameEntities.createProjectile(player.x, player.y - 14));
        }
      }

      // spawn enemies
      spawnAcc += dt;
      if (spawnAcc >= lvl.spawnEverySec) {
        spawnAcc = 0;
        enemies.push(window.GameEntities.createEnemy(W, lvl));
      }

      // projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.y += p.vy * dt;
        if (p.y < -10) { projectiles.splice(i, 1); continue; }
        ctx.fillStyle = p.color;
        drawGlowCircle(p.x, p.y, p.radius, '#FFFFFF', 0.9);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      }

      // enemies
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.x = Math.max(e.radius, Math.min(W - e.radius, e.x));
        if (e.y > H + 30) { enemies.splice(i, 1); lives--; syncHud(); if (lives <= 0) endGame(); continue; }

        drawEnemy(e.x, e.y, e.radius, e.color);

        // enemy vs player
        if (player.invulnTimer <= 0) {
          const d = Math.hypot(e.x - player.x, e.y - player.y);
          if (d < e.radius + player.radius) {
            burst(e.x, e.y, e.color);
            enemies.splice(i, 1);
            lives--;
            player.invulnTimer = 1.6;
            syncHud();
            if (lives <= 0) endGame();
            continue;
          }
        }

        // projectile vs enemy
        for (let j = projectiles.length - 1; j >= 0; j--) {
          const p = projectiles[j];
          const d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d < p.radius + e.radius) {
            burst(e.x, e.y, e.color);
            enemies.splice(i, 1);
            projectiles.splice(j, 1);
            score += cfg.scorePerEnemy;
            if (score >= lvl.targetScore && levelIdx + 1 < window.GAME_LEVELS.length) levelIdx++;
            syncHud();
            break;
          }
        }
      }

      if (player.invulnTimer > 0) player.invulnTimer -= dt;

      // draw player
      if (Math.floor(player.invulnTimer * 20) % 2 === 0) {
        drawShip(player.x, player.y, player.color);
      }
    }

    // particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, p.life);
      drawGlowCircle(p.x, p.y, 3, p.color, p.life);
    }
    ctx.globalAlpha = 1;
  }

  function endGame() {
    running = false;
    overlay.style.display = 'flex';
    startBtn.textContent = 'Play Again (' + score + ')';
  }

  initStars();
  syncHud();
  requestAnimationFrame(frame);
})();
