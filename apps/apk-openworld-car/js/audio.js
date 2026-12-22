const AudioEngine = (() => {
  let ctx;
  const ensure = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    return ctx;
  };

  const playGunshot = () => {
    const c = ensure();
    if (c.state === 'suspended') c.resume();
    const t = c.currentTime;

    // Low thump
    const osc1 = c.createOscillator();
    const gain1 = c.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(140, t);
    osc1.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    gain1.gain.setValueAtTime(0.35, t);
    gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc1.connect(gain1); gain1.connect(c.destination);
    osc1.start(t); osc1.stop(t + 0.12);

    // Crack burst
    const buf = c.createBuffer(1, c.sampleRate * 0.06, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i * 40);
    const noise = c.createBufferSource();
    noise.buffer = buf;
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.5, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    noise.connect(g2); g2.connect(c.destination);
    noise.start(t);

    // Mechanical click
    const osc2 = c.createOscillator();
    const g3 = c.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(800, t);
    osc2.frequency.exponentialRampToValueAtTime(200, t + 0.05);
    g3.gain.setValueAtTime(0.12, t);
    g3.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc2.connect(g3); g3.connect(c.destination);
    osc2.start(t); osc2.stop(t + 0.05);
  };

  const playReload = () => {
    const c = ensure();
    if (c.state === 'suspended') c.resume();
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.linearRampToValueAtTime(700, t + 0.1);
    osc.frequency.linearRampToValueAtTime(500, t + 0.2);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.25);
  };

  const playHit = () => {
    const c = ensure();
    if (c.state === 'suspended') c.resume();
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(900, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.1);
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.1);
  };

  return { playGunshot, playReload, playHit };
})();
