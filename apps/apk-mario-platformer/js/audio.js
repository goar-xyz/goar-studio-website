const Audio = (()=>{
  let ctx;
  let enabled = false;

  function ensure(){
    if(!ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return false;
      ctx = new AC();
    }
    if(ctx.state === 'suspended') ctx.resume();
    enabled = true;
    return true;
  }

  function tone({type='square', freq=440, dur=0.1, vol=0.12, delay=0, fade=true}){
    if(!enabled) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(gain);
    gain.connect(ctx.destination);
    const start = t;
    const end = start + dur;
    gain.gain.setValueAtTime(vol, start);
    if(fade){
      gain.gain.linearRampToValueAtTime(0.001, end);
    }
    osc.start(start);
    osc.stop(end);
  }

  function jump(){
    ensure();
    tone({type:'square', freq:220, dur:0.06, vol:0.14});
    tone({type:'square', freq:330, dur:0.06, vol:0.14, delay:0.06});
    tone({type:'square', freq:440, dur:0.12, vol:0.12, delay:0.12});
  }

  function coin(){
    ensure();
    tone({type:'square', freq:880, dur:0.07, vol:0.1});
    tone({type:'square', freq:1175, dur:0.07, vol:0.1, delay:0.07});
  }

  function blockHit(){
    ensure();
    tone({type:'square', freq:150, dur:0.12, vol:0.12});
  }

  function stomp(){
    ensure();
    tone({type:'square', freq:220, dur:0.08, vol:0.14});
    tone({type:'square', freq:110, dur:0.12, vol:0.12, delay:0.08});
  }

  function powerup(){
    ensure();
    [440, 554, 659, 880].forEach((f,i)=>{
      tone({type:'square', freq:f, dur:0.1, vol:0.12, delay:i*0.07});
    });
  }

  function goal(){
    ensure();
    const seq = [523, 659, 784, 1047];
    seq.forEach((f,i)=>{
      tone({type:'square', freq:f, dur:0.14, vol:0.14, delay:i*0.11});
    });
  }

  function die(){
    ensure();
    tone({type:'sawtooth', freq:220, dur:0.3, vol:0.12});
    tone({type:'sawtooth', freq:110, dur:0.4, vol:0.1, delay:0.15});
  }

  function init(){
    ensure();
  }

  return {init, jump, coin, blockHit, stomp, powerup, goal, die};
})();
