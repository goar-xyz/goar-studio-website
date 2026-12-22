const Entities = (()=>{
  const S = 32; // tile size reference

  // ---------- procedural hero sprite sheet ----------
  function drawHero(ctx, w, h, frame, facing, state, power){
    // clear
    ctx.clearRect(0,0,w,h);
    const cx = w/2;
    const cy = h/2 + 2;
    const skin = '#f5cba7';
    const hair = '#6b4423';
    const hat = '#e53935';
    const shirt = '#1e6f9e';
    const over = '#d32f2f';
    const glove = '#ffffff';
    const shoe = '#6b4423';
    const btn = '#fdd835';

    const walk = state === 'walk';
    const jump = state === 'jump';
    const fall = state === 'fall';
    const dir = facing < 0 ? -1 : 1;

    // leg offset based on frame
    let legL = 0, legR = 0;
    if(walk){
      const f = frame % 4;
      if(f===0){ legL=0; legR=3; }
      else if(f===1){ legL=3; legR=0; }
      else if(f===2){ legL=1; legR=2; }
      else { legL=2; legR=1; }
    } else if(jump){
      legL = 4; legR = -2;
    } else if(fall){
      legL = -2; legR = 4;
    }

    // mirror transform for facing left
    if(dir < 0){
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    // shoes
    ctx.fillStyle = shoe;
    ctx.fillRect(cx-10+legL, cy+10, 8, 6);
    ctx.fillRect(cx+2+legR, cy+10, 8, 6);

    // legs (overalls)
    ctx.fillStyle = over;
    ctx.fillRect(cx-7+legL*0.5, cy-2, 7, 14);
    ctx.fillRect(cx+1+legR*0.5, cy-2, 7, 14);

    // arms
    ctx.fillStyle = shirt;
    const armSwing = walk ? (frame%2===0 ? 2 : -2) : 0;
    ctx.fillRect(cx-11+armSwing*dir, cy-6, 6, 10);
    ctx.fillRect(cx+5-armSwing*dir, cy-6, 6, 10);
    // gloves
    ctx.fillStyle = glove;
    ctx.fillRect(cx-11+armSwing*dir, cy-4, 6, 4);
    ctx.fillRect(cx+5-armSwing*dir, cy-4, 6, 4);

    // body / shirt
    ctx.fillStyle = shirt;
    ctx.fillRect(cx-7, cy-10, 14, 10);
    // overalls bib
    ctx.fillStyle = over;
    ctx.fillRect(cx-5, cy-10, 10, 6);
    ctx.fillStyle = btn;
    ctx.fillRect(cx-1, cy-8, 2, 2);
    ctx.fillRect(cx+1, cy-8, 2, 2);

    // head
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(cx, cy-14, 9, 0, Math.PI*2);
    ctx.fill();
    // hair
    ctx.fillStyle = hair;
    ctx.fillRect(cx-9, cy-18, 18, 7);
    // hat
    ctx.fillStyle = hat;
    ctx.fillRect(cx-9, cy-20, 18, 7);
    ctx.fillRect(cx-10, cy-16, 4, 6);
    // ear
    ctx.fillStyle = skin;
    ctx.fillRect(cx-10, cy-13, 3, 4);
    ctx.fillRect(cx+7, cy-13, 3, 4);
    // eyes
    ctx.fillStyle = '#222';
    ctx.fillRect(cx-3+dir*1, cy-16, 2, 2);
    ctx.fillRect(cx+1+dir*1, cy-16, 2, 2);

    if(dir < 0){
      ctx.setTransform(1,0,0,1,0,0);
    } else {
      ctx.setTransform(1,0,0,1,0,0);
    }
  }

  function buildSpriteSheet(){
    const sheet = new Map();
    const states = ['idle','walk','jump','fall'];
    const frames = {idle:2, walk:4, jump:1, fall:1};
    const w = 40, h = 44;
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const octx = off.getContext('2d');
    for(const st of states){
      for(let f=0; f<frames[st]; f++){
        for(const facing of [1,-1]){
          drawHero(octx, w, h, f, facing, st, 0);
          const key = `${st}:${f}:${facing}`;
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(off, 0, 0);
          sheet.set(key, c);
        }
      }
    }
    return {sheet, w, h};
  }

  const Sprite = buildSpriteSheet();

  class Hero{
    constructor(x,y){
      this.x = x; this.y = y;
      this.w = 26; this.h = 40;
      this.vx = 0; this.vy = 0;
      this.grounded = false;
      this.onPlatform = null;
      this.facing = 1;
      this.state = 'idle';
      this.frame = 0;
      this.frameTimer = 0;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.jumpHeld = false;
      this.jumpReleased = false;
      this.power = 0; // 0 small, 1 big
      this.dead = false;
      this.win = false;
      this.invuln = 0;
    }
    get spriteKey(){
      const st = this.state;
      let f = this.frame;
      if(st==='idle') f = Math.floor(Date.now()/120)%2;
      return `${st}:${f}:${this.facing}`;
    }
    get sprite(){
      return Sprite.sheet.get(this.spriteKey) || Sprite.sheet.get('idle:0:1');
    }
  }

  class Goomba{
    constructor(x,y,dx,startX,range){
      this.x=x; this.y=y; this.w=30; this.h=30;
      this.vx=dx; this.dx=dx; this.startX=startX; this.range=range;
      this.dead=false; this.squash=0; this.type='goomba';
    }
    update(){
      if(this.squash>0){ this.squash--; return; }
      this.x += this.vx;
      if(this.x < this.startX || this.x > this.startX+this.range) this.vx *= -1;
    }
  }

  class MovingPlatform{
    constructor(x,y,w,h,dx,startX,range){
      this.x=x; this.y=y; this.w=w; this.h=h;
      this.vx=dx; this.startX=startX; this.range=range;
      this.type='platform';
    }
    update(){
      this.x += this.vx;
      if(this.x < this.startX || this.x > this.startX+this.range) this.vx *= -1;
    }
  }

  class Flag{
    constructor(x,y,w,h,isFlag){
      this.x=x; this.y=y; this.w=w; this.h=h; this.isFlag=isFlag; this.type='flag';
    }
  }

  return {Hero, Goomba, MovingPlatform, Flag, Sprite, TILE:S};
})();
