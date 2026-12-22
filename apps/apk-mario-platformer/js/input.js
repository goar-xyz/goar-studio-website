const Input = (()=>{
  const state = {
    left:false,
    right:false,
    jump:false,
    run:false,
    jumpPressed:false,   // edge: just pressed this frame
    jumpReleased:false,  // edge: just released this frame
  };

  const keys = {
    ArrowLeft:'left', ArrowRight:'right',
    KeyA:'left', KeyD:'right',
    Space:'jump', KeyW:'jump', ArrowUp:'jump',
    ShiftLeft:'run', ShiftRight:'run', KeyX:'run', KeyZ:'run',
  };

  function onKey(e, down){
    const name = keys[e.code];
    if(!name) return;
    e.preventDefault();
    if(name==='jump'){
      state.jump = down;
      if(down) state.jumpPressed = true;
      else state.jumpReleased = true;
    } else {
      state[name] = down;
    }
  }

  function onBlur(){
    state.left=false; state.right=false; state.jump=false; state.run=false;
    state.jumpPressed=false; state.jumpReleased=false;
  }

  function setupTouch(btnsEl){
    const press = (action, down)=>{
      if(action==='left') state.left = down;
      else if(action==='right') state.right = down;
      else if(action==='jump'){
        state.jump = down;
        if(down) state.jumpPressed = true;
        else state.jumpReleased = true;
      } else if(action==='run') state.run = down;
    };

    btnsEl.querySelectorAll('.btn').forEach(btn=>{
      const action = btn.dataset.action;
      const start = (e)=>{ e.preventDefault(); press(action, true); };
      const end = (e)=>{ e.preventDefault(); press(action, false); };
      btn.addEventListener('touchstart', start, {passive:false});
      btn.addEventListener('touchend', end, {passive:false});
      btn.addEventListener('touchcancel', end, {passive:false});
      // also support mouse for desktop testing
      btn.addEventListener('mousedown', start);
      btn.addEventListener('mouseup', end);
      btn.addEventListener('mouseleave', end);
    });
  }

  function beginFrame(){
    state.jumpPressed = false;
    state.jumpReleased = false;
  }

  function endFrame(){
    state.jumpPressed = false;
    state.jumpReleased = false;
  }

  window.addEventListener('keydown', e=>onKey(e, true));
  window.addEventListener('keyup', e=>onKey(e, false));
  window.addEventListener('blur', onBlur);

  return {state, setupTouch, beginFrame, endFrame};
})();
