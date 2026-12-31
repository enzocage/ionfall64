const MAPS=['SONNENWERK','RELAIS','GLUTKERN','NACHTDOM','IONENRISS','SCHMELZE'];
const MODES=['DEATHMATCH','DUELL','INSTAGIB','2 SPIELER','CTF','1 FLAGGE'];
const MODE_ORDER=[0,1,2,4,5,3];
const CAPS=[1,3,5,8];
const NAMES=['DU','ROST','VIPER','NOVA','FROST','FUNKE'];
const LIMITS=[5,10,15,20];
const VOICE_NAMES=['AUS','KLASSIK','TIEF','HELL'];
const DEFAULTS={voice:1,map:0,mode:0,team:2,skill:1,bots:3,limit:1,crt:1,muted:0,music:5,effects:8,
  sense:5,boot:0,logo:0,invert:0,assist:0};
const MAX={voice:3,map:5,mode:5,team:3,skill:2,bots:5,limit:3,crt:1,muted:1,music:10,effects:10,
  sense:10,boot:2,logo:1,invert:1,assist:1};
function preferences(){
  const cfg={...DEFAULTS,map:MAPS.length>6?6:0};
  try {
    const saved=JSON.parse(localStorage.getItem('ionfall.64')||'{}');
    for(const k of Object.keys(DEFAULTS)){
      if(k==='map')continue;
      if(Number.isInteger(saved[k]) && saved[k]>=0 && saved[k]<=MAX[k])cfg[k]=saved[k];
    }
    if(saved.level&&MAPS.includes(saved.level))cfg.map=MAPS.indexOf(saved.level);
    else if(MAPS.length===6&&Number.isInteger(saved.map)&&saved.map>=0&&saved.map<=5)cfg.map=saved.map;
    cfg.team=Math.max(1,cfg.team);cfg.bots=Math.max(1,cfg.bots);cfg.sense=Math.max(1,cfg.sense);
  } catch{}
  return cfg;
}
function savePreferences(cfg){
  try{localStorage.setItem('ionfall.64',JSON.stringify({...cfg,level:MAPS[cfg.map]}));}catch{}
}

class DisplayMenu {
  constructor(cover,font){
    this.buf=new Uint8Array(32000);
    this.cover=cover;
    this.font=font;
    this.rows=[];this.index=0;this.back='title';
    this.page='title';this.stars=[];this.hint='';
  }
  rect(x,y,w,h,ink){
    for(let i=0;i<h;i++){
      const n=(y+i)*160+x;
      this.buf.fill(ink,n,n+w);
    }
  }
  text(x,y,text,ink=1,height=1,spacing=1){
    for(const ch of text){
      const offset=ch.charCodeAt(0)*8;
      for(let j=0;j<7;j++){
        const mask=this.font[offset+j];
        for(let i=0;i<5;i++){
          if(mask&(16>>i))this.rect(x+i,y+j*height,1,height,ink);
        }
      }
      x+=5+spacing;
    }
  }
  center(y,text,c=1,height=1) {this.text(81-3*text.length,y,text,c,height);}
  sparkle(x,y,phase){
    if(phase<2)this.rect(x,y,1,1,1);
    if(phase===1){
      this.rect(x-1,y,3,1,3);this.rect(x,y-2,1,5,3);this.rect(x,y,1,1,1);
    }
  }
  arrow(x,y,time){
    x+=Math.round(Math.sin(time*.008));
    for(let k=0;k<6;k++)this.rect(x+k,y+k,1,12-k*2,k===0?1:7);
  }
  goto(name,cfg,returnTo='title',index=0){
    this.page=name;this.back=returnTo;this.index=index;this.previewMap=-1;
    this.rows=[];
    const row=(y,h,label,key,values=null,min=0)=>this.rows.push({y,h,label,key,values,min});
    switch(name){
    case 'title':
      ['SPIELEN','ARENA','OPTIONEN','STEUERUNG','C64-INTRO'].forEach((label,i)=>
        row(89+i*18,18,label,['play','setup','options','help','intro'][i]));
      break;
    case 'setup':
      row(67,14,'KARTE','map',MAPS);
      row(81,14,'MODUS','mode',MODES);
      if(cfg.mode>=4)row(95,14,'TEAMS','team',[0,'1 GEGEN 1','2 GEGEN 2','3 GEGEN 3'],1);
      else if(cfg.mode!==1&&cfg.mode!==3)row(95,14,'BOTS','bots',[0,1,2,3,4,5],1);
      if(cfg.mode!==3)row(109,14,'STUFE','skill',['LEICHT','NORMAL','HART']);
      row(123,14,cfg.mode>=4?'FLAGGEN':'FRAGS','limit',cfg.mode>=4?CAPS:LIMITS);
      row(139,15,'SPIELEN','play');
      row(154,15,'PK3 LADEN','library');
      row(169,15,'ZURuCK','back');
      break;
    case 'library':
      row(131,17,'PK3 / ZIP LADEN','openMap');
      row(148,17,'ARENA','setup');
      row(165,17,'ZURuCK','back');
      break;
    case 'options':{
      const yes=['AUS','EIN'],number=[0,1,2,3,4,5,6,7,8,9,10];
      row(29,14,'MUSIK','music',number);
      row(43,14,'EFFEKTE','effects',number);
      row(57,14,'S.A.M.','voice',VOICE_NAMES);
      row(71,14,'MAUS','sense',number,1);
      row(85,14,'Y UMKEHREN','invert',yes);
      row(99,14,'ZIELHILFE','assist',yes);
      row(113,14,'RoHRE','crt',yes);
      row(127,14,'LOADER','boot',['EINMAL','IMMER','AUS']);
      row(141,14,'SUNRIDERS','logo',['1 ZEILE','2 ZEILEN']);
      row(155,14,'SID-STUDIO','studio');
      row(169,14,'ZURuCK','back');
      break;
    }
    case 'studio':
      row(122,15,'SID LADEN','sid');
      row(137,15,'TITEL','track');
      row(152,15,'NULL ORBIT','resetSong');
      row(167,15,'ZURuCK','back');
      break;
    case 'help': case 'rules':
      row(156,15,name==='help'?'SPIELREGELN':'STEUERUNG',name==='help'?'rules':'help');
      row(171,15,'ZURuCK','back');
      break;
    case 'pause':
      row(52,21,'WEITER','resume');row(73,21,'NEUSTART','restart');
      row(94,21,'OPTIONEN','options');row(115,21,'STEUERUNG','help');
      row(136,21,'HAUPTMENu','title');
      break;
    case 'result':
      row(137,15,'REVANCHE','restart');row(152,15,'REPLAY','replay');
      row(167,15,'HAUPTMENu','title');
      break;
    }
    this.index=Math.max(0,Math.min(index,this.rows.length-1));
  }
  get selected(){return this.rows[this.index];}
  move(d){this.index=(this.index+d+this.rows.length)%this.rows.length;}
  at(x,y){
    if(x<4||x>(this.page==='title'?77:156))return -1;
    return this.rows.findIndex(r=>y>=r.y&&y<r.y+r.h);
  }
  change(cfg,d){
    const row=this.selected;
    if(!row?.values)return;
    const n=row.values.length-row.min;
    if(row.key==='mode')cfg.mode=MODE_ORDER[(MODE_ORDER.indexOf(cfg.mode)+d+n)%n];
    else cfg[row.key]=row.min+((cfg[row.key]-row.min+d+n)%n);
    if(row.key==='mode')this.goto('setup',cfg,'title',1);
  }
  title(time){
    this.buf.set(this.cover);
    let i=0;
    for(const [x,y] of [[15,14],[45,7],[76,12],[105,23],[141,6],[155,38],[73,22],[57,66],[101,70],[36,54],[144,26]]){
      this.sparkle(x,y,(Math.floor(time/135)+i++*13)%43);
    }
    // A single scanner sweeps the face shield.
    const sweep=Math.floor(time/65)%85;
    if(sweep<23){
      const y=70+Math.round(Math.sin(sweep/8)*4);
      this.rect(94+sweep,y,1,2,1);
    }
    for(let j=0;j<this.rows.length;j++){
      const row=this.rows[j],selected=j===this.index;
      if(selected)this.arrow(8,row.y+3,time);
      this.text(18,row.y+2,row.label,selected?7:15,2);
    }
    this.text(9,184,'^v WAHL',3);
    this.text(57,184,'> OK',3);
  }
  header(label){
    this.buf.fill(0);
    for(let j=0;j<160;j+=2){
      const y=6+(j*123%21);
      this.rect(j,y,1,1,(j%3===0)?6:11);
    }
    this.rect(4,4,152,1,6);
    this.rect(4,25,152,1,14);
    const x=77-3*label.length;
    this.rect(x,5,label.length*6+6,19,0);
    this.center(8,label,3,2);
  }
  scenery(state,time){
    const map=state.cfg.map,g=state.game;
    if(this.previewMap!==map){
      g.start(map,0,1,1,10,64);
      this.previewMap=map;
      this.since=time;
    }
    const pack=g.maps[map-6],phase=(time-this.since)*.0004;
    const px=g.vista(-1,Math.sin(phase)*.24,pack?0:.1);
    // A letterboxed pan through the original intermission camera.
    for(let i=0;i<56;i++){
      const row=(Math.floor(i*1.52)+41)*160;
      this.buf.set(px.subarray(row+4,row+156),i*160+4+4*160);
    }
    this.rect(4,3,152,1,6);
    this.rect(4,60,152,1,14);
    const title=pack?.title||MAPS[map];
    this.rect(77-title.length*3,53,6+title.length*6,12,0);
    this.center(56,title,1);
    const ordinal=(map+1)+'/'+MAPS.length;
    this.rect(8,7,ordinal.length*6+5,11,0);
    this.text(11,9,ordinal,3);
  }
  library(state){
    const g=state.game,names=new Set(g.maps.flatMap(m=>m.names));
    let matched=0;
    for(const n of names)if(g.tiles.has(n))matched++;
    this.center(34,'DATEIEN BLEIBEN LOKAL',13);
    this.text(10,52,'KARTEN',15);this.text(104,52,''+g.maps.length+' BSP',3);
    this.text(10,65,'MATERIAL',15);this.text(104,65,matched+'/'+names.size,3);
    this.center(83,'PAK0.PK3 FuR TEXTUREN',1);
    this.center(96,'ODER UPDATE ALS ZIP',1);
    this.center(113,(state.loadNote||'').slice(0,23),state.loadError?10:7);
  }
  paint(state,time){
    const {cfg,summary}=state;
    if(this.page==='title'){
      this.title(time);
      return this.buf;
    }
    this.header(({library:'PK3-DATEN',studio:'SID-STUDIO',options:'OPTIONEN',setup:'ARENA',pause:'PAUSE',help:'STEUERUNG',
      rules:'SPIELREGELN',result:summary?.[1]===6?'UNENTSCHIEDEN':cfg.mode>=4&&summary?(summary[1]?'ROT GEWINNT':'BLAU GEWINNT'):state.duo&&summary?'SIEG  P'+(summary[1]+1):summary?.[1]===0?'SIEG!':'RUNDE VORBEI'})[this.page]);
    if(this.page==='library')this.library(state);
    else if(this.page==='setup')this.scenery(state,time);
    else if(this.page==='studio'){
      const addr=state.pc.e.counter().toString(16).padStart(4,'0').toUpperCase();
      this.text(9,32,'6510  $'+addr,15);
      this.text(100,32,'RAM 8 GIB',15);
      this.text(9,44,'VIC-II',14);
      this.text(68,44,state.fps?'SPIEL  '+state.fps+' FPS':'PAL  /  120 HZ',14);
      for(let i=0;i<4;i++){
        const y=58+i*11;
        this.text(9,y,['$D400','$D420','$D440','$D460'][i],3);
        const n=Math.min(21,Math.round(43*Math.sqrt(state.audio.meters[i])));
        for(let k=0;k<21;k++){
          this.rect(48+k*5,y,4,7,k>=n?11:k<13?5:k<17?13:k<20?7:10);
        }
      }
      const error=state.songError&&time<state.errorUntil;
      this.center(108,error?state.songError:state.song?.title||'NULL ORBIT',error?10:1);
    }else if(this.page==='help'){
      const help=state.duo?[
        ['P1 OBEN','WASD / MAUS'],['P1 FEUER','KLICK'],['P1 SPRUNG','LEERTASTE'],
        ['P2 UNTEN','I J K L'],['ZIELEN','PFEILTASTEN'],['FEUERN','ENTER'],['SPRUNG','SHIFT R'],
        ['WAFFEN','U / O'],['P2 AUCH','GAMEPAD']
      ]:state.mobile?[
        ['BEWEGEN','LINKS ZIEHEN'],['ZIELEN','RECHTS'],['FEUERN','ZIELKREIS'],['SPRUNG','PFEIL'],
        ['WAFFE','PFEILPAAR'],['PAUSE','II'],['TON','SOUND'],['BILD','FULL']
      ]:[
        ['LAUFEN','W A S D'],['ZIELEN','MAUS / ^v<>'],['FEUERN','KLICK / X'],
        ['SPRUNG','LEERTASTE'],['WAFFEN','1-4 / RAD'],['PUNKTE','TAB'],['PAUSE','ESC / P'],
        ['TON / CRT','M / C'],['VOLLBILD','F']
      ];
      help.forEach(([a,b],i)=>{
        this.text(9,34+i*13,a,15);
        this.text(151-b.length*6,34+i*13,b,1);
      });
    }else if(this.page==='rules'){
      (cfg.mode>=4?['DU BIST TEAM BLAU.','5 MINUTEN ODER ZIEL',
        'CTF   ROT STEHLEN UND','NACH HAUSE BRINGEN.','BLAU MUSS ZU HAUSE SEIN.',
        '1 FLAGGE   HOL WEISS','UND LAUF ZU TEAM ROT.',
        'FLAGGE AM BODEN KEHRT','NACH 15 SEK. ZURuCK.']:
        ['5 MINUTEN ODER FRAGZIEL','MEISTE FRAGS GEWINNEN.',
       '1 PULS    UNBEGRENZT','2 SCHROT  NAHKAMPF','3 RAKETE  FLaCHENSCHADEN','4 LANZE   PRaZISION',
       'KERN GIBT 10 S. DOPPELT','INSTAGIB  EIN TREFFER','DUELL     1 GEGEN 1']).forEach((v,i)=>this.text(8,34+i*13,v,i===0||i===6?3:15));
    }else if(this.page==='pause'){
      this.center(34,MAPS[cfg.map]+' '+MODES[cfg.mode],15);
      this.center(169,'ESC  WEITER',3);
    }else if(this.page==='result'&&summary){
      const s=summary;
      this.text(11,34,'NAME     FRAGS    TOT',3);
      const ranked=Array.from({length:s[2]},(_,i)=>i).sort((a,b)=>s[16+2*b]-s[16+2*a]);
      ranked.forEach((id,j)=>{
        const c=id===0?7:cfg.mode>=4?(id%2?10:3):15,y=47+12*j;
        this.text(11,y,state.duo?'P'+(id+1):NAMES[id],c);
        this.text(76,y,''+s[16+2*id],c);
        this.text(127,y,''+s[17+2*id],c);
      });
      this.center(122,cfg.mode>=4?'BLAU  '+s[32]+' / '+s[33]+'  ROT':state.duo?MAPS[cfg.map]:'BESTE SERIE  '+s[6],13);
    }
    for(let i=0;i<this.rows.length;i++){
      const {y,h,label,key,values,min}=this.rows[i], hot=i===this.index;
      const single=this.page==='pause';
      const py=y+Math.floor((h-(single?14:7))/2);
      if(hot)this.arrow(6,y+Math.floor((h-12)/2),time);
      if(key!=='bots'||cfg.mode!==1){
        this.text(16,py,label,hot?7:15,single?2:1);
      }
      if(key==='library')this.text(134,py,'F4',14);
      if(this.page==='setup'&&key==='play'){
        this.rect(16,137,129,1,6);
        for(let t=0;t<3;t++)this.text(122+t*8,py,'>',hot?7:3);
      }
      if(key==='track'){
        const val=state.song?state.song.track+'/'+state.song.count:'1/1';
        this.text(146-6*val.length,py,val,hot?7:3);
        if(hot){
          this.text(138-6*val.length,py,'<',7);this.text(148,py,'>',7);
        }
      }
      if(values){
        const val=''+values[cfg[key]];
        this.text(146-6*val.length,py,val,hot?7:3);
        if(hot){
          this.text(138-6*val.length,py,'<',7);this.text(148,py,'>',7);
        }
      }
    }
    if(this.page==='setup'&&cfg.mode===3){
      this.text(16,98,'P1   WASD / MAUS',3);
      this.text(16,112,'P2   IJKL / GAMEPAD',10);
    }
    if(this.page==='setup'&&cfg.mode===1){
      this.text(16,98,'BOTS',12); this.text(140,98,'1',12);
    }
    this.rect(4,186,152,1,6);
    this.center(190,(this.selected?.values||this.selected?.key==='track')?'<> aNDERN    ESC ZURuCK':'^v WAHL   RETURN OK',14);
    return this.buf;
  }
}
