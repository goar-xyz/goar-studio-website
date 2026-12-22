export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.ready = true;
  }

  ensure() {
    if (!this.ready) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playGunfire() {
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    // Layer 1: close crack (noise burst)
    const shot = this.ctx.createBufferSource();
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.12, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i * 35);
    }
    shot.buffer = buf;
    shot.connect(this.ctx.destination);
    shot.start(t);

    // Layer 2: mechanical bolt click
    const click = this.ctx.createBufferSource();
    const buf2 = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.045, this.ctx.sampleRate);
    const d2 = buf2.getChannelData(0);
    for (let i = 0; i < d2.length; i++) {
      d2[i] = (Math.random() * 2 - 1) * Math.exp(-i * 120);
    }
    click.buffer = buf2;
    click.connect(this.ctx.destination);
    click.start(t + 0.018);

    // Layer 3: distant echo
    const echo = this.ctx.createBufferSource();
    echo.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.008, t + 0.7);
    echo.connect(gain);
    gain.connect(this.ctx.destination);
    echo.start(t + 0.18);
  }

  playReload() {
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const click = this.ctx.createBufferSource();
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.06, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i * 90);
    click.buffer = buf;
    click.connect(this.ctx.destination);
    click.start(t);
    const clack = this.ctx.createBufferSource();
    clack.buffer = buf;
    clack.connect(this.ctx.destination);
    clack.start(t + 0.18);
  }

  playFootstep() {
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const thud = this.ctx.createBufferSource();
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.08, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i * 70) * 0.5;
    thud.buffer = buf;
    thud.connect(this.ctx.destination);
    thud.start(t);
  }
}
