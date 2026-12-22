// Entities: Player, Enemy, Platform, Coin, Particle
window.Entities = (() => {
  const GRAVITY = 0.6;
  const FRICTION = 0.82;
  const MOVE_ACCEL = 0.9;
  const MAX_SPEED = 4.5;
  const JUMP_FORCE = -11;
  const DASH_SPEED = 12;
  const DASH_DURATION = 0.18;

  // ---- Player ----
  function createPlayer(x, y) {
    return {
      x, y, w: 16, h: 24,
      vx: 0, vy: 0,
      grounded: false,
      facing: 1,
      hp: 3, maxHp: 3,
      invuln: 0,
      dashTimer: 0,
      dashDir: 0,
      canDash: true,
      doubleJump: true,
      dead: false,
      color: '#00ff88',
      onGround: () => false // set by game
    };
  }

  function updatePlayer(p, input, platforms, dt) {
    if (p.dead) return;

    // Dash
    if (input.consumeDash() && p.canDash && p.dashTimer <= 0) {
      p.dashDir = p.facing;
      p.dashTimer = DASH_DURATION;
      p.canDash = false;
      p.vx = p.dashDir * DASH_SPEED;
      p.vy = 0;
      AudioSys.play('dash');
    }

    // Movement (not during dash)
    if (p.dashTimer <= 0) {
      const accel = input.getMoveX() * MOVE_ACCEL;
      p.vx += accel;
      p.vx *= FRICTION;
      if (Math.abs(p.vx) < 0.05) p.vx = 0;

      if (input.getMoveX() > 0) p.facing = 1;
      if (input.getMoveX() < 0) p.facing = -1;

      // Jump
      if (input.consumeJump()) {
        if (p.grounded) {
          p.vy = JUMP_FORCE;
          p.doubleJump = true;
          p.grounded = false;
          AudioSys.play('jump');
        } else if (p.doubleJump) {
          p.vy = JUMP_FORCE * 0.85;
          p.doubleJump = false;
          AudioSys.play('jump');
        }
      }
    }

    // Dash decay
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      if (p.dashTimer <= 0) {
        p.dashTimer = 0;
        p.vx *= 0.4;
      }
    }

    // Reset dash on ground
    if (p.grounded) {
      p.canDash = true;
      p.doubleJump = true;
    }

    // Gravity
    if (!p.grounded) p.vy += GRAVITY;

    // Apply velocity
    p.x += p.vx;
    p.y += p.vy;

    // Invuln decay
    if (p.invuln > 0) p.invuln -= dt;
  }

  function drawPlayer(ctx, p) {
    if (p.dead) return;
    const flash = p.invuln > 0 && Math.floor(Date.now() / 60) % 2 === 0;
    if (flash) return;

    ctx.fillStyle = p.color;
    // Body
    ctx.fillRect(p.x - p.w/2, p.y - p.h/2, p.w, p.h);
    // Eyes
    ctx.fillStyle = '#000';
    const eyeX = p.facing > 0 ? p.x + 2 : p.x - 6;
    ctx.fillRect(eyeX, p.y - p.h/2 + 4, 4, 4);
    ctx.fillStyle = p.color;
  }

  // ---- Enemy ----
  function createEnemy(x, y, type = 'walker') {
    return {
      x, y, w: 18, h: 18,
      vx: type === 'walker' ? 1.5 : 0,
      vy: 0,
      type,
      startX: x,
      range: type === 'walker' ? 60 : 0,
      active: true,
      color: '#ff4444'
    };
  }

  function updateEnemy(e, platforms, dt) {
    if (!e.active) return;
    e.x += e.vx;
    // Patrol range
    if (e.type === 'walker') {
      if (Math.abs(e.x - e.startX) > e.range) e.vx *= -1;
    }
    // Simple gravity
    e.vy += GRAVITY;
    e.y += e.vy;
    // Platform collision (basic)
    for (const plat of platforms) {
      if (rectOverlap(e, plat) && e.vy > 0) {
        e.y = plat.y - e.h/2 - 1;
        e.vy = 0;
      }
    }
  }

  function drawEnemy(ctx, e) {
    if (!e.active) return;
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - e.w/2, e.y - e.h/2, e.w, e.h);
    ctx.fillStyle = '#000';
    ctx.fillRect(e.x - 2, e.y - e.h/2 + 2, 4, 4);
    ctx.fillRect(e.x + e.w/2 - 2, e.y - e.h/2 + 2, 4, 4);
    ctx.fillStyle = e.color;
  }

  // ---- Platform ----
  function createPlatform(x, y, w, h) {
    return { x, y, w, h };
  }

  function drawPlatform(ctx, p) {
    ctx.fillStyle = '#4a4a6a';
    ctx.fillRect(p.x - p.w/2, p.y - p.h/2, p.w, p.h);
    ctx.strokeStyle = '#2a2a4a';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - p.w/2, p.y - p.h/2, p.w, p.h);
  }

  // ---- Coin ----
  function createCoin(x, y) {
    return { x, y, r: 6, active: true, angle: 0 };
  }

  function updateCoin(c, dt) {
    if (!c.active) return;
    c.angle += dt * 5;
  }

  function drawCoin(ctx, c) {
    if (!c.active) return;
    const bob = Math.sin(c.angle) * 4;
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(c.x, c.y + bob, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ---- Particle ----
  function createParticle(x, y, color) {
    return {
      x, y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      life: 1.0,
      color
    };
  }

  function updateParticle(p, dt) {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= dt * 3;
  }

  function drawParticle(ctx, p) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillRect(p.x, p.y, 3, 3);
    ctx.globalAlpha = 1;
  }

  // ---- Helpers ----
  function rectOverlap(a, b) {
    return a.x - a.w/2 < b.x + b.w/2 &&
           a.x + a.w/2 > b.x - b.w/2 &&
           a.y - a.h/2 < b.y + b.h/2 &&
           a.y + a.h/2 > b.y - b.h/2;
  }

  return {
    GRAVITY, createPlayer, updatePlayer, drawPlayer,
    createEnemy, updateEnemy, drawEnemy,
    createPlatform, drawPlatform,
    createCoin, updateCoin, drawCoin,
    createParticle, updateParticle, drawParticle,
    rectOverlap
  };
})();