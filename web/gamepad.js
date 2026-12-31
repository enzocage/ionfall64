// Feed a standard gamepad's left stick and fire switch into CIA-1 port 2.
// The right stick provides the extra two axes needed to aim in three dimensions.
class Joypad {
  constructor(){
    this.previous=0;
    this.clear();
  }
  clear(){
    this.bits=0;
    this.pitch=this.turn=0;
    this.jump=this.table=false;
  }
  sample(app,pad){
    this.clear();
    if(!pad){
      this.previous=0;
      return;
    }
    const axis=i=>{
      const v=pad.axes[i]||0;
      return Math.sign(v)*(Math.max(0,Math.abs(v)-.18)/.82)**1.6;
    };
    let buttons=0;
    for(let i=0;i<16;i++)if(pad.buttons[i]?.pressed)buttons|=1<<i;
    if(pad.axes[1]<-.48)buttons|=1<<12;
    if(pad.axes[1]>.48)buttons|=1<<13;
    if(pad.axes[0]<-.48)buttons|=1<<14;
    if(pad.axes[0]>.48)buttons|=1<<15;
    const edge=buttons&~this.previous;
    this.previous=buttons;
    const hit=i=>!!(edge&(1<<i)), down=i=>!!(buttons&(1<<i));
    if(edge)app.audio.open();
    if(app.state==='off'){
      if(hit(0)||hit(9))app.power();
    }else if(app.state==='boot'){
      if(hit(1))app.back();else if(hit(0)||hit(7)||hit(9))app.skip();
    }else if(app.state==='play'||app.state==='replay'){
      if(hit(9)||hit(1)){app.pause();return;}
      this.table=down(8);
      this.bits=(buttons>>12)|(down(7)||down(2)?16:0);
      this.jump=down(0)||down(6);
      this.turn=axis(2)*.028;
      this.pitch=(app.cfg.invert?1:-1)*axis(3)*.020;
      const gun=app.duo?'gun2':'gun';
      if(hit(4))app[gun]=-1;
      if(hit(5)||hit(3))app[gun]=5;
    }else if(hit(1)){
      if(app.state!=='title')app.back();
    }else if(hit(9)&&app.state==='pause')app.resume();
    else if(hit(0)||hit(9))app.activate();
    else if(hit(12))app.row(-1);
    else if(hit(13))app.row(1);
    else if((app.menu.selected?.values||app.menu.selected?.key==='track')&&(hit(14)||hit(15)))app.activate(hit(14)?-1:1);
  }
  poll(app){
    if(this.blocked)return;
    let pad;
    try{
      const pads=navigator.getGamepads?.();
      if(pads)for(const p of pads)if(p?.connected&&p.mapping==='standard'){pad=p;break;}
    }catch{this.blocked=true;}
    this.sample(app,pad);
  }
}
