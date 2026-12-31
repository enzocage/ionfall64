function controls(app){
  const screen=app.screen;
  const on=(target,name,fn,opts)=>target.addEventListener(name,fn,opts);
  const enable=()=>app.audio.open();
  const audible=()=>{app.cfg.muted^=1;app.apply();app.audio.event(17);};
  const scan=()=>{app.cfg.crt^=1;app.apply();app.audio.event(17);};
  function wide(v){
    document.body.classList.toggle('wide',v);
    $('full').setAttribute('aria-pressed',String(v));
  }
  async function fullscreen(){
    const expand=!document.body.classList.contains('wide');
    wide(expand);
    try{
      if(expand && !document.fullscreenElement)await document.documentElement.requestFullscreen?.();
      else if(!expand && document.fullscreenElement)await document.exitFullscreen();
    }catch{}
  }
  on(document,'fullscreenchange',()=>wide(!!document.fullscreenElement));
  on(document,'pointerlockchange',()=>{
    if(!document.pointerLockElement&&app.state==='play')app.pause();
  });
  const click=(id,fn)=>on($(id),'click',()=>{
    enable();
    fn();
    screen.focus({preventScroll:true});
  });
  click('leave',fullscreen);click('power',()=>app.power());click('sound',audible);click('crt',scan);click('full',fullscreen);
  click('menu',()=>app.state==='title'?app.switchTo('options'):app.back());
  on($('mapFile'),'change',e=>{
    app.loadPaks(Array.from(e.target.files));
    e.target.value='';
  });
  on($('sidFile'),'change',e=>{
    app.openSong(e.target.files[0]);
    e.target.value='';
  });
  on(window,'blur',()=>{app.clear();app.pause();});
  on(document,'visibilitychange',()=>{
    if(document.hidden){app.clear();app.pause();app.audio.levels(app.cfg,false,true);}
    else {app.last=performance.now();app.apply();}
  });
  on(window,'keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey&&app.state!=='play'&&!e.code.startsWith('Control'))return;
    if(document.activeElement?.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return;
    const k=e.code;
    if(k==='Tab'&&app.state!=='play'&&app.state!=='replay')return;
    if(!/^(Key[WASDPCFMXQEIJKLUOV]|ShiftRight|NumpadEnter|ControlLeft|ControlRight|Digit[1-4]|Numpad[1-4]|F1|F3|F4|Arrow\w+|Enter|Space|Escape|Tab|Backspace)$/.test(k))return;
    e.preventDefault();
    if(e.repeat)return;
    enable();
    if(k==='KeyF'){fullscreen();return;}
    if(app.state==='off'){if(k==='Space'||k==='Enter')app.power();return;}
    if(k==='KeyM'){audible();return;}
    if(k==='KeyC'){scan();return;}
    if(k==='KeyV'){
      app.cfg.voice=(app.cfg.voice+1)%VOICE_NAMES.length;
      app.apply();app.audio.post({say:40});
      return;
    }
    if(k==='Escape'||k==='Backspace'){
      if(document.body.classList.contains('wide')&&!document.fullscreenElement&&app.state==='title')wide(false);
      else app.back();
      return;
    }
    if(app.state==='boot'){if(k==='Space'||k==='Enter')app.skip();return;}
    if(k==='F4'&&(app.state==='title'||app.state==='setup'||app.state==='library')){
      if(app.state!=='library')app.switchTo('library',app.state);
      else if(!app.converting)$('mapFile').click();
      return;
    }
    if(k==='F3'){app.studio();return;}
    if(k==='KeyP'&&(app.state==='play'||app.state==='pause'||app.state==='replay')){
      app.back();return;
    }
    if(k==='F1'&&app.state!=='replay'){
      if(app.state==='help'||app.state==='rules')app.back();
      else app.switchTo('help',app.state==='play'||app.state==='pause'?'pause':'title');
      return;
    }
    if(app.state==='play'||app.state==='replay'){
      app.keys.add(k);
      if(k==='ControlLeft'||k==='ControlRight'||k==='KeyX')app.tap=true;
      if(k==='Space')app.hop=true;
      if(k==='Enter'||k==='NumpadEnter')app.tap2=true;
      if(k==='ShiftRight')app.hop2=true;
      if(k==='KeyU')app.gun2=-1;
      if(k==='KeyO')app.gun2=5;
      if(k==='KeyQ')app.gun=-1;
      if(k==='KeyE')app.gun=5;
      if(k.startsWith('Digit')||/^Numpad[1-4]$/.test(k))app.gun=Number(k.at(-1));
      return;
    }
    if(['ArrowDown','KeyS'].includes(k))app.row(1);
    else if(['ArrowUp','KeyW'].includes(k))app.row(-1);
    else if(k==='Enter'||k==='Space')app.activate();
    else if(app.menu.selected?.values||app.menu.selected?.key==='track'){
      if(k==='ArrowRight'||k==='KeyD')app.activate(1);
      if(k==='ArrowLeft'||k==='KeyA')app.activate(-1);
    }
  });
  on(window,'keyup',e=>app.keys.delete(e.code));
  on(screen,'contextmenu',e=>e.preventDefault());
  on(screen,'wheel',e=>{
    e.preventDefault();
    if(app.state==='play')app.gun=e.deltaY>0?5:-1;
    else if(!['boot','replay','off'].includes(app.state))app.row(e.deltaY>0?1:-1);
  },{passive:false});
  function local(e){
    const rect=screen.getBoundingClientRect();
    return [(e.clientX-rect.x)*160/rect.width,(e.clientY-rect.y)*200/rect.height];
  }
  on(screen,'pointerdown',e=>{
    e.preventDefault();
    enable();
    screen.focus({preventScroll:true});
    const touch=e.pointerType==='touch';
    if(touch)app.mobile=true;
    if(app.state==='off'){app.power();return;}
    if(app.state==='boot'){app.skip();return;}
    if(app.state==='replay'){app.pause();return;}
    if(app.state==='play'){
      if(!touch) {
        app.lock();
        if(e.button===0){app.fire=true;app.tap=true;}
        if(e.button===2)app.hop=app.jump=true;
      }
      if(!document.pointerLockElement) {
        app.drag={x:e.clientX,y:e.clientY,id:e.pointerId};
        if(touch)screen.setPointerCapture(e.pointerId);
      }
      return;
    }
    const [x,y]=local(e),i=app.menu.at(x,y);
    if(i<0){
      if(app.state==='setup'&&y<75){
        app.menu.index=0;app.activate(x<80?-1:1);return;
      }
      if(y>184){
        if(app.state==='title')app.activate();
        else app.back();
      }
      return;
    }
    app.menu.index=i;
    app.activate(x<102&&(app.menu.selected.values||app.menu.selected.key==='track')?-1:1);
  });
  on(window,'pointerdown',e=>{
    if(e.pointerType!=='touch'||app.state!=='play'||e.target===screen||
       e.target.closest('#touch,button')||app.drag)return;
    app.drag={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  on(window,'pointermove',e=>{
    if(document.pointerLockElement)return;
    if(app.state==='play'){
      const d=app.drag;
      if(d&&d.id===e.pointerId){
        const scale=e.pointerType==='touch'?2.8:1;
        app.mouseX+=(e.clientX-d.x)*scale;app.mouseY+=(e.clientY-d.y)*scale;
        d.x=e.clientX;d.y=e.clientY;
      }
      return;
    }
    if(e.target!==screen||['replay','boot','off'].includes(app.state)||e.pointerType==='touch')return;
    const i=app.menu.at(...local(e));
    if(i>=0&&i!==app.menu.index){
      app.menu.index=i;app.dirty=true;app.announce();
    }
  });
  on(document,'mousemove',e=>{
    if(document.pointerLockElement===screen&&app.state==='play'){
      app.mouseX+=e.movementX;app.mouseY+=e.movementY;
    }
  });
  const release=e=>{
    if(app.drag?.id===e.pointerId)app.drag=null;
    if(e.pointerType!=='touch'){
      if(!e.button)app.fire=false;
      if(e.button===2)app.jump=false;
    }
  };
  on(window,'pointerup',release);on(window,'pointercancel',release);
  const stick=$('stick');
  const moveStick=e=>{
    if(e.pointerId!==app.stick)return;
    const box=stick.getBoundingClientRect();
    const x=e.clientX-box.x-box.width*.5,y=e.clientY-box.y-box.height*.5;
    const r=box.width*.3,scale=Math.max(r,Math.hypot(x,y));
    app.fwd=-y/scale;
    app.strafe=x/scale;
    stick.firstElementChild.style.transform='translate('+app.strafe*r+'px,'+(-app.fwd*r)+'px)';
  };
  on(stick,'pointerdown',e=>{
    app.stick=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);
  });
  on(stick,'pointermove',moveStick);
  on(stick,'lostpointercapture',()=>{app.fwd=0;app.strafe=0;app.stick=null;stick.firstElementChild.style.transform='';});
  for(const id of ['fire','jump','swap','hold']){
    const b=$(id);
    on(b,'pointerdown',e=>{
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      if(id==='hold')app.pause();
      else if(id==='swap')app.gun=5;
      else {app[id]=true;if(id==='fire')app.tap=true;else app.hop=true;}
    });
    on(b,'lostpointercapture',()=>{if(id==='jump'||id==='fire')app[id]=false;});
  }
}
