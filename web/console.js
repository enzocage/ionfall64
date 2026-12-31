const $=id=>document.getElementById(id);
const COLORS=[0x000000,0xffffff,0x813338,0x75cec8,0x8e3c97,0x56ac4d,0x2e2c9b,0xedf171,
              0x8e5029,0x553800,0xc46c71,0x4a4a4a,0x7b7b7b,0xa9ff9f,0x706deb,0xb2b2b2];
const PALETTE=Uint32Array.from(COLORS,c=>0xff000000|((c&255)<<16)|(c&0xff00)|(c>>>16));
const PAL_TIME=1000*312*63/985248,TICK=1000/120;
const labels={library:'PK3-Daten',studio:'SID-Studio',title:'Ionfall 64',setup:'Arena',play:'Spiel',pause:'Pause',help:'Steuerung',
  rules:'Spielregeln',options:'Optionen',result:'Ergebnis',boot:'C64 wird geladen',replay:'Replay',off:'Aus'};

class Console64 {
  constructor(game,computer,audio,cover,font) {
    this.game=game;this.pc=computer;this.audio=audio;
    this.menu=new DisplayMenu(cover,font);
    this.memory=new Replay(computer.reu);
    this.screen=$('screen');
    this.ctx=this.screen.getContext('2d',{alpha:false,desynchronized:true});
    this.ctx.imageSmoothingEnabled=false;
    this.mobile=matchMedia('(pointer:coarse)').matches;
    this.cfg=preferences();
    this.keys=new Set();this.pad=new Joypad();
    this.last=0;this.lastDraw=0;this.acc=0;
    this.converting=false;this.loadNote='';this.loadError=false;
    this.playedIntro=false;this.song=null;
    this.songError='';this.errorUntil=0;
    this.fps=0;this.samples=0;this.renderTime=0;
    this.audio.onError=error=>{
      this.song=null;
      this.songIssue(error);
    };
    this.summary=null;this.animation=0;
    this.pc.fastStart();
    this.switchTo('title');
    this.apply();
  }
  clear(){
    this.keys.clear();this.pad.clear();
    this.mouseX=0;this.mouseY=0;this.jump=false;this.hop=false;this.fire=false;
    this.tap=false;this.tap2=false;this.hop2=false;this.gun2=0;this.gun=0;this.strafe=0;
    this.drag=null;this.stick=null;this.fwd=0;
    $('stick').firstElementChild.style.transform='';
  }
  switchTo(state,back='title',option=0){
    if(this.state==='studio'||state==='studio')this.audio.post({probe:state==='studio'});
    this.state=state;
    this.acc=0; this.lastDraw=0;
    this.clear();
    const playing=state==='play';
    $('monitor').dataset.state=state;
    $('monitor').classList.toggle('ingame',playing);
    $('monitor').classList.toggle('dark',state==='off');
    $('monitor').classList.toggle('touchplay',playing&&this.mobile);
    if(!playing&&state!=='boot'&&document.pointerLockElement)document.exitPointerLock();
    if(!playing&&state!=='replay'&&state!=='off'&&state!=='boot')this.menu.goto(state,this.cfg,back,option);
    if(['off','title','pause','replay'].includes(state))this.audio.post({silence:true});
    this.audio.levels(this.cfg,playing||state==='replay',state==='off'||document.hidden);
    this.announce();
    this.dirty=true;
  }
  announce(){
    const row=this.menu.selected;
    let message=labels[this.state]+(this.menu.page===this.state&&row?' · '+row.label.replaceAll('a','Ä').replaceAll('u','Ü').replaceAll('o','Ö')+(row.values?' '+row.values[this.cfg[row.key]]:''):'');
    if(this.state==='studio'){
      if(this.songError&&performance.now()<this.errorUntil)message+=' · '+this.songError;
      else message+=' · '+(this.song?this.song.title+' '+this.song.track+' / '+this.song.count:'Null Orbit');
    }
    $('announce').textContent=message;
  }
  studio(){
    if(this.state==='studio'){this.back();return;}
    if(this.state==='replay'||this.state==='play')this.pause();
    this.studioParent=[this.state,this.menu.back,this.menu.index];
    this.switchTo('studio');
  }
  songIssue(error){
    this.songError=error;
    this.errorUntil=performance.now()+3600;
    this.dirty=true;this.announce();
  }
  chooseSong(song){
    this.song=song;
    this.songError='';
    this.audio.post({song});
    this.dirty=true;this.announce();
  }
  async loadPaks(files){
    if(!files.length||this.converting)return;
    this.converting=true;this.loadError=false;
    const progress=msg=>{
      this.loadNote=msg;this.dirty=true;
      if(this.state==='library')$('announce').textContent=msg;
    };
    try{
      progress('LESE ARCHIV');
      const result=await ingestMaps(this.game,files,progress);
      if(result.first!==null)this.cfg.map=result.first;
      this.apply();
      this.menu.previewMap=-1;
      if(this.state==='library')this.menu.index=1;
      const msg=result.errors.length?result.errors.length+' uBERSPRUNGEN':
        result.count+' KARTEN + '+result.tiles+' TEX';
      progress(msg);
    }catch(error){
      this.loadError=true;
      progress(error.message?.length<24?error.message:'ARCHIV NICHT LESBAR');
    }finally{this.converting=false;}
  }
  async openSong(file){
    if(!file)return;
    try{
      if(file.size>0x10100)throw Error('DATEIGRoSSE');
      this.chooseSong(parseSid(new Uint8Array(await file.arrayBuffer())));
    }catch(error){this.songIssue(error.message.length>23?'LESEFEHLER':error.message);}
  }
  apply(){
    savePreferences(this.cfg);
    $('monitor').classList.toggle('clean',!this.cfg.crt);
    $('sound').setAttribute('aria-pressed',String(!this.cfg.muted));
    $('crt').setAttribute('aria-pressed',String(!!this.cfg.crt));
    $('power').setAttribute('aria-pressed',String(this.state!=='off'));
    this.audio.levels(this.cfg,this.state==='play'||this.state==='replay',this.state==='off'||document.hidden);
    this.dirty=true;
    this.announce();
  }
  lock(){
    if(this.mobile||!this.screen.requestPointerLock||document.pointerLockElement)return;
    try{
      this.screen.requestPointerLock()?.catch(()=>{});
    }catch{}
  }
  boot(play,quick=false){
    this.bootToGame=play;
    this.bootAction=0;
    this.loadTime=0;
    this.pc.reset(0,this.cfg.logo);
    this.loopIntro=!play&&!quick;
    this.playedIntro=true;
    this.switchTo('boot');
    this.introFrame=0;
    this.audio.post({start:true,say:play?33:32});
    this.audio.event(22,.6);
  }
  begin(skipBoot=false){
    this.lock();
    this.screen.focus({preventScroll:true});
    if(!skipBoot && (this.cfg.boot===1 || this.cfg.boot===0&&!this.playedIntro)){
      this.boot(true);
    }else{
      this.launch();
    }
  }
  launch(){
    const c=this.cfg;
    const params=[c.map,c.mode,c.skill,c.mode>=4?c.team*2-1:c.bots,(c.mode>=4?CAPS:LIMITS)[c.limit],(Math.random()*4294967296)>>>0];
    this.game.start(...params);
    this.memory.start(params);
    this.switchTo('play');
    this.audio.post({say:37});
    this.audio.event(18);
  }
  finish(){
    this.summary=this.game.stats();
    this.audio.event(this.summary[1]===6?18:this.duo||this.summary[1]===0?20:21,.92);
    this.switchTo('result');
  }
  resume(){
    this.lock();
    this.switchTo('play');
  }
  pause(){
    if(this.state==='play')this.switchTo('pause');
    else if(this.state==='replay')this.switchTo('result');
  }
  power(){
    if(this.state==='off')this.boot(false,true);
    else this.switchTo('off');
    this.apply();
  }
  skip(){
    if(this.state!=='boot')return;
    if(this.bootToGame)this.lock();
    this.bootAction=24;
  }
  back(){
    const page=this.state;
    if(page==='off'||(page==='library'&&this.converting))return;
    if(page==='studio'){this.switchTo(...this.studioParent);return;}
    if(page==='play'||page==='replay'){this.pause();return;}
    if(page==='pause'){this.resume();return;}
    if(page==='boot'){
      this.pc.fastStart();this.switchTo('title');return;
    }
    const to=this.menu.back;
    let item=0;
    if(page==='setup')item=1;
    if(page==='library'&&to==='setup')item=0;
    if(page==='options')item=2;
    if(page==='help'||page==='rules')item=3;
    this.switchTo(to,(to==='pause'||to==='setup')?'title':to,item);
    this.audio.event(19);
  }
  row(offset){
    if(!this.menu.selected)return;
    this.menu.move(offset);
    this.audio.event(17,.52);
    this.announce();
    this.dirty=true;
  }
  activate(dir=1){
    if(this.converting)return;
    const row=this.menu.selected;
    if(!row)return;
    if(row.key==='track'){
      if(this.song)this.song.track=1+(this.song.track-1+dir+this.song.count)%this.song.count;
      this.chooseSong(this.song);
      return;
    }
    if(row.values) {
      this.menu.change(this.cfg,dir);
      this.apply();
      if(row.key==='voice')this.audio.post({say:40});
      else this.audio.event(17,.55);
      return;
    }
    this.audio.event(18);
    switch(row.key){
      case 'library':this.switchTo('library',this.state);break;
      case 'openMap':$('mapFile').click();break;
      case 'sid':$('sidFile').click();break;
      case 'resetSong':this.chooseSong(null);break;
      case 'studio':this.studio();break;
      case 'play':this.begin();break;
      case 'restart':this.begin(true);break;
      case 'resume':this.resume();break;
      case 'intro':this.boot(false);break;
      case 'back':this.back();break;
      case 'replay':
        if(!this.memory.count)break;
        this.game.start(...this.memory.params);this.cursor=0;
        this.switchTo('replay');break;
      case 'rules':case 'help':
        this.switchTo(row.key,['help','rules'].includes(this.state)?this.menu.back:this.state);break;
      case 'options':this.switchTo('options',this.state);break;
      default:this.switchTo(row.key);break;
    }
  }
  get duo(){return this.cfg.mode===3;}
  joystick(){
    const has=key=>this.keys.has(key);
    return (this.duo?0:this.pad.bits)|(has('KeyW')?1:0)|(has('KeyS')?2:0)|(has('KeyA')?4:0)|(has('KeyD')?8:0)|
      (this.tap||this.fire||has('ControlLeft')||has('ControlRight')||has('KeyX')?16:0);
  }
  joystick2(){
    const has=key=>this.keys.has(key);
    return this.pad.bits|(has('KeyI')?1:0)|(has('KeyK')?2:0)|(has('KeyJ')?4:0)|(has('KeyL')?8:0)|
      (this.tap2||has('Enter')||has('NumpadEnter')?16:0);
  }
  step(joy,parts){
    const has=key=>Number(this.keys.has(key));
    const scale=.00052*this.cfg.sense;
    const ax=this.pad.turn+(has('ArrowRight')-has('ArrowLeft'))*.0205;
    const ay=this.pad.pitch+(has('ArrowUp')-has('ArrowDown'))*.014;
    const turn=this.mouseX*scale/parts+(this.duo?0:ax);
    const pitch=(this.cfg.invert?1:-1)*this.mouseY*scale/parts+(this.duo?0:ay);
    const fwd=Number(!!(joy&1))-Number(!!(joy&2))+this.fwd;
    const side=Number(!!(joy&8))-Number(!!(joy&4))+this.strafe;
    const jump=!this.duo&&this.pad.jump||this.hop||this.jump||has('Space');
    const assist=this.cfg.assist||this.mobile||(!this.duo&&(this.pad.bits&16))||has('KeyX')||has('ControlLeft')||has('ControlRight');
    const flags=(jump?1:0)|(joy&16?2:0)|(assist?4:0);
    let other=null;
    if(this.duo){
      const bits=this.pc.ram[0x2a7];
      const jump2=this.pad.jump||this.hop2||has('ShiftRight');
      other=[4|(jump2?1:0)|(bits&16?2:0),this.gun2,ax,ay,
        Number(!!(bits&1))-Number(!!(bits&2)),Number(!!(bits&8))-Number(!!(bits&4))];
    }
    this.memory.record(flags,this.gun,turn,pitch,fwd,side,other);
    const winner=this.game.tick(flags,this.gun,turn,pitch,fwd,side,other);
    this.gun=this.gun2=0;
    this.tap=this.hop=this.tap2=this.hop2=false;
    return winner;
  }
  screenUpdate(border=false){
    const w=border?352:320,h=border?224:200;
    if(!this.frame||this.frame.width!==w){
      this.screen.width=w;this.screen.height=h;
      this.frame=this.ctx.createImageData(w,h);
      this.display=new Uint32Array(this.frame.data.buffer);
    }
    const data=this.pc.fb;
    const left=border?16:32,top=border?24:36;
    for(let j=0;j<h;j++){
      const row=(j+top)*this.pc.stride+left, off=j*w;
      for(let i=0;i<w;i++)this.display[off+i]=PALETTE[data[row+i]&15];
    }
    this.ctx.putImageData(this.frame,0,0);
  }
  load(elapsed){
    this.acc+=elapsed;
    let changed=false;
    while(this.acc>=PAL_TIME&&this.state==='boot'){
      this.acc-=PAL_TIME;
      this.loadTime++;
      if(this.loadTime===19||this.loadTime===56||this.loadTime===64||this.loadTime===73)this.audio.event(22,.34);
      const old=this.pc.phase;
      const phase=this.pc.e.frame(this.bootAction>0?16:0);
      if(this.bootAction>0)this.bootAction--;
      if(phase===2&&old!==2){
        if(this.loopIntro)this.pc.ram[0x2a0]=2;
        this.audio.event(13,.55);
      }
      if(this.bootToGame&&phase===2){
        ++this.introFrame;
        if(this.introFrame===38)this.audio.event(34);
        if(this.introFrame===88)this.audio.event(35);
        if(this.introFrame===138)this.audio.event(36);
      }
      changed=true;
      if(phase===3){
        if(this.bootToGame)this.launch();else this.switchTo('title');
        return;
      }
    }
    if(changed)this.screenUpdate(true);
  }
  run(now,elapsed){
    this.acc+=elapsed;
    const count=Math.floor(this.acc/TICK+1e-6);
    if(count===0&&!this.dirty)return;
    this.acc-=count*TICK;
    const watching=this.state==='replay';
    const stats=this.game.stats();
    const table=this.keys.has('Tab')||this.pad.table;
    const reticle=stats[7]||table?0:stats[28]?7:1;
    const lower=stats[29]||table?0:stats[30]?7:3;
    const joy=this.pc.begin(this.joystick(),true,reticle,this.duo?this.joystick2():null,lower);
    let winner=-1;
    for(let j=0;j<count;j++){
      if(watching){
        if(this.cursor>=this.memory.count)break;
        winner=this.memory.play(this.game,this.cursor++);
      }else winner=this.step(joy,count);
      if(winner>=0)break;
    }
    if(count>0)this.mouseX=this.mouseY=0;
    const events=this.game.sounds();
    if(events.length)this.audio.post({sounds:events});
    this.pc.dma(this.game.draw((table?1:0)|(watching?2:0)));
    this.pc.e.paint();
    this.screenUpdate();
    this.samples++;
    if(this.lastDraw>0)this.renderTime+=now-this.lastDraw;
    if(this.renderTime>=600){
      this.fps=Math.round(1000*(this.samples-1)/this.renderTime);
      this.samples=1;this.renderTime=0;
    }
    this.lastDraw=now;this.dirty=false;
    if(watching&&(winner>=0||this.cursor>=this.memory.count))this.switchTo('result');
    else if(!watching&&winner>=0)this.finish();
  }
  update(now){
    const elapsed=Math.max(0,Math.min(100,now-this.last));
    this.last=now;
    if(document.hidden)return;
    this.pad.poll(this);
    if(this.state==='off')return;
    if(this.state==='boot'){this.load(elapsed);return;}
    if(this.state==='play'||this.state==='replay'){
      this.run(now,elapsed);return;
    }
    if(this.dirty||now-this.lastDraw>50){
      const pixels=this.menu.paint(this,now);
      this.pc.begin(0,false);
      this.pc.dma(this.game.bitmap(pixels));this.pc.e.paint();
      this.screenUpdate();
      this.dirty=false;this.lastDraw=now;
    }
  }
}
