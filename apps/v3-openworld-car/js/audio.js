// Web Audio engine + tire screech. Initialized on first user gesture.
const AudioSys = (function () {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let rumbleOsc = null;
  let rumbleGain = null;
  let screechBuf = null;
  let screechSrc = null;
  let screechGain = null;
  let active = false;

  function init() {
    if (ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);

    // Engine tone: sawtooth + sub rumble.
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.setValueAtTime(110, ctx.currentTime);
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start();

    rumbleOsc = ctx.createOscillator();
    rumbleOsc.type = 'sine';
    rumbleOsc.frequency.setValueAtTime(55, ctx.currentTime);
    rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0;
    rumbleOsc.connect(rumbleGain);
    rumbleGain.connect(master);
    rumbleOsc.start();

    // Tire screech: filtered white noise.
    screechBuf = makeNoiseBuffer(2, ctx.sampleRate * 2);
    screechSrc = ctx.createBufferSource();
    screechSrc.buffer = screechBuf;
    screechSrc.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 3500;
    filt.Q.value = 1.2;
    screechGain = ctx.createGain();
    screechGain.gain.value = 0;
    screechSrc.connect(filt);
    filt.connect(screechGain);
    screechGain.connect(master);
    screechSrc.start();

    active = true;
  }

  function makeNoiseBuffer(channels, length) {
    const buf = ctx.createBuffer(channels, length, ctx.sampleRate);
    for (let c = 0; c < channels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < length; i++) d[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function setEngine(speedKmh, slipping) {
    if (!active) return;
    // RPM-ish pitch from speed.
    const rpm = 1.0 + speedKmh * 0.14;
    const freq = 120 * rpm;
    engineOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.06);
    const egain = Math.min(0.5, 0.06 + speedKmh * 0.0035);
    engineGain.gain.setTargetAtTime(egain, ctx.currentTime, 0.08);
    const rgain = Math.min(0.18, 0.02 + speedKmh * 0.0012);
    rumbleGain.gain.setTargetAtTime(rgain, ctx.currentTime, 0.1);
  }

  function setScreech(amount) {
    if (!active || !screechGain) return;
    screechGain.gain.setTargetAtTime(Math.min(0.5, amount), ctx.currentTime, 0.05);
  }

  return { init, setEngine, setScreech, getCtx: () => ctx };
})();
