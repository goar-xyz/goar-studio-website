window.GameEntities = {
  createPlayer(w, h) {
    return {
      x: w * 0.5,
      y: h * 0.88,
      vx: 0,
      radius: window.GAME_CONFIG.playerRadius,
      color: window.GAME_CONFIG.accentColor,
      invulnTimer: 0,
      shootAcc: 0
    };
  },

  createEnemy(w, lvl) {
    const colors = lvl.enemyColors || ["#FF00FF", "#00FFFF"];
    return {
      x: 24 + Math.random() * (w - 48),
      y: -24,
      vx: (Math.random() - 0.5) * 60,
      vy: lvl.enemySpeed + Math.random() * 60,
      radius: lvl.enemyRadius || 16,
      color: colors[Math.floor(Math.random() * colors.length)],
      hp: 1
    };
  },

  createProjectile(x, y) {
    return {
      x,
      y,
      vy: -window.GAME_CONFIG.projectileSpeed,
      radius: window.GAME_CONFIG.projectileRadius,
      color: "#FFFFFF",
      alive: true
    };
  },

  createParticle(x, y, color) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    return {
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.35 + Math.random() * 0.35,
      color
    };
  },

  createStar(w, h) {
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      vy: 20 + Math.random() * 60,
      size: 1 + Math.random() * 2,
      alpha: 0.4 + Math.random() * 0.6
    };
  }
};
