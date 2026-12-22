console.log('audio.js loaded');
// Web Audio Engine & SFX
const Audio = (() => {
  let ctx, masterGain, engineGain, nitroGain, driftGain;
  let engineOsc, engineFilter, engineLFO;
  let nitroNoise, nitroFilter;
  let driftNoise, driftFilter;
  let initialized = false;
  let currentRPM = 0;
  let targetRPM = 0;

  function init() {
    if (initialized) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      
      // Master gain
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.5;
      masterGain.connect(ctx.destination);

      // Engine audio chain
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineGain.connect(masterGain);

      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 800;
      engineFilter.Q.value = 2;
      engineFilter.connect(engineGain);

      // Engine oscillator (base tone)
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineOsc.connect(engineFilter);
      engineOsc.start();

      // Engine LFO for vibration
      engineLFO = ctx.createOscillator();
      engineLFO.type = 'sine';
      engineLFO.frequency.value = 15;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 20;
      engineLFO.connect(lfoGain);
      lfoGain.connect(engineOsc.frequency);
      engineLFO.start();

      // Nitro audio chain
      nitroGain = ctx.createGain();
      nitroGain.gain.value = 0;
      nitroGain.connect(masterGain);

      nitroFilter = ctx.createBiquadFilter();
      nitroFilter.type = 'highpass';
      nitroFilter.frequency.value = 2000;
      nitroFilter.Q.value = 1;
      nitroFilter.connect(nitroGain);

      nitroNoise = ctx.createBufferSource();
      const noiseBuffer = createNoiseBuffer(2.0);
      nitroNoise.buffer = noiseBuffer;
      nitroNoise.loop = true;
      nitroNoise.connect(nitroFilter);
      nitroNoise.start();

      // Drift audio chain
      driftGain = ctx.createGain();
      driftGain.gain.value = 0;
      driftGain.connect(masterGain);

      driftFilter = ctx.createBiquadFilter();
      driftFilter.type = 'bandpass';
      driftFilter.frequency.value = 1200;
      driftFilter.Q.value = 0.5;
      driftFilter.connect(driftGain);

      driftNoise = ctx.createBufferSource();
      const driftBuffer = createNoiseBuffer(1.0);
      driftNoise.buffer = driftBuffer;
      driftNoise.loop = true;
      driftNoise.connect(driftFilter);
      driftNoise.start();

      initialized = true;
    } catch (e) {
      console.warn('Web Audio not available:', e);
    }
  }

  function createNoiseBuffer(duration) {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * duration;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      // Pink-ish noise
      data[i] = (Math.random() * 2 - 1) * Math.pow(i / length, 0.3);
    }
    return buffer;
  }

  function resume() {
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  function updateEngine(speed, throttle, nitro) {
    if (!initialized) return;
    
    // RPM based on speed and throttle
    const baseRPM = 60 + speed * 1.2;
    const throttleRPM = throttle * 180;
    targetRPM = baseRPM + throttleRPM + (nitro ? 100 : 0);
    
    // Smooth RPM changes
    currentRPM += (targetRPM - currentRPM) * 0.08;
    
    // Engine frequency
    engineOsc.frequency.setTargetAtTime(currentRPM, ctx.currentTime, 0.05);
    
    // Filter opens with RPM
    engineFilter.frequency.setTargetAtTime(400 + currentRPM * 3, ctx.currentTime, 0.05);
    
    // Volume based on throttle
    const targetVol = Math.min(0.6, 0.15 + throttle * 0.5 + (nitro ? 0.3 : 0));
    engineGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.1);
    
    // LFO speed increases with RPM
    engineLFO.frequency.setTargetAtTime(8 + currentRPM * 0.03, ctx.currentTime, 0.1);
  }

  function triggerNitro() {
    if (!initialized) return;
    nitroGain.gain.setTargetAtTime(0.4, ctx.currentTime, 0.05);
    nitroFilter.frequency.setTargetAtTime(1500, ctx.currentTime, 0.1);
  }

  function stopNitro() {
    if (!initialized) return;
    nitroGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
  }

  function triggerDrift() {
    if (!initialized) return;
    driftGain.gain.setTargetAtTime(0.35, ctx.currentTime, 0.05);
    driftFilter.frequency.setTargetAtTime(1000 + Math.random() * 500, ctx.currentTime, 0.05);
  }

  function stopDrift() {
    if (!initialized) return;
    driftGain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  }

  function setMasterVolume(vol) {
    if (masterGain) masterGain.gain.value = vol;
  }

  return { init, resume, updateEngine, triggerNitro, stopNitro, triggerDrift, stopDrift, setMasterVolume };
})();