// The same class runs in the AudioWorklet, its local fallback and the
// offline tests. It transports register blocks only. The chips make the sound.
class SidRack {
  constructor(game,board,driver,rate) {
    this.b=new WebAssembly.Instance(game).exports;
    this.b.__wasm_call_ctors?.();
    this.ptr=this.b.blood_alloc(128,16);
    this.block=new Uint8Array(this.b.memory.buffer,this.ptr,128);
    const e=this.s=new WebAssembly.Instance(board).exports;
    new Uint8Array(e.memory.buffer,e.driver(),driver.length).set(driver);
    e.init(rate);
    this.regs=new Uint8Array(e.memory.buffer,e.regs(),128);
    this.left=new Float32Array(e.memory.buffer,e.output(0),2048);
    this.right=new Float32Array(e.memory.buffer,e.output(1),2048);
    this.slots=[{id:0,age:201,gain:0},{id:0,age:201,gain:0}];
    this.frame=0; this.remain=0; this.interval=rate/200;
    this.music=.48;
    this.fx=.78;
    this.flip=0;
    this.song=null;
    this.probe=false;
    this.untilMeter=0;
    this.report=null;
    this.rate=rate;
  }
  select(song){
    this.song=song;
    if(song) {
      const mem=new Uint8Array(this.s.memory.buffer,this.s.song_memory(),65536);
      mem.fill(0);
      mem.set(song.memory,song.load);
      const cia=(song.speed>>>Math.min(31,song.track-1))&1;
      this.s.song_start(song.init,song.play,song.track-1,cia?1:song.ntsc?2:0,song.second);
    }else{
      this.frame=0;
      this.s.song_start(0,0,0,0,0);
    }
  }
  message(data) {
    if('probe' in data)this.probe=!!data.probe;
    if('song' in data)this.select(data.song);
    if(data.mix) {
      this.music=data.mix[0];
      this.fx=data.mix[1];
    }
    if(data.start) this.frame=0;
    if(data.sounds) {
      for(let i=0;i<data.sounds.length;i+=3) {
        this.trigger(data.sounds[i],data.sounds[i+1],data.sounds[i+2]);
      }
    }
  }
  trigger(id,pan,gain) {
    if(!id || gain<.06)return;
    const important=[5,9,10,11,12,15,18,19,20,21].includes(id);
    const dual=important && Math.abs(pan)<.5 && gain>.58;
    let preferred=pan<-.09?0:pan>.09?1:this.flip;
    this.flip=1-this.flip;
    if(!dual && Math.abs(pan)<.09 && this.slots[preferred].age<14 &&
       this.slots[1-preferred].age>this.slots[preferred].age) preferred=1-preferred;
    for(let i=0;i<2;i++){
      if(!dual && i!==preferred) continue;
      const slot=this.slots[i];
      if(slot.age<14 && slot.gain>gain*1.35 && !important)continue;
      slot.id=id;
      slot.age=0;
      slot.gain=Math.min(1,gain*(dual ? .76+(i?pan:-pan)*.35 : 1));
    }
  }
  pump() {
    if(!this.song)this.b.ion_score(this.frame,this.ptr,64);

    for(let i=0;i<2;i++){
      const slot=this.slots[i];
      if(slot.age<=200) {
        this.b.ion_effect(slot.id,slot.age,slot.gain,this.ptr+64+32*i,32);
        slot.age++;
      } else if(this.song) {
        this.block.fill(0,64+32*i,96+32*i);
      } else {
        this.b.ion_pad(this.frame,i,this.ptr+64+32*i,32);
        const j=64+32*i+24;
        const level=this.fx>0 ? Math.min(1,this.music/this.fx) : 0;
        this.block[j]=16+Math.round((this.block[j]&15)*level);
      }
    }
    this.frame=(this.frame+1)%12288;
    this.regs.set(this.block);
    this.s.latch();
  }
  fill(left,right) {
    if(this.song&&this.s.song_state()<0){
      this.select(null);
      this.report?.({error:'PSID TIMEOUT'});
    }
    if(this.probe&&(this.untilMeter-=left.length)<=0){
      this.untilMeter=this.rate/18;
      this.report?.({levels:[0,1,2,3].map(i=>this.s.meter(i))});
    }
    let pos=0;
    while(pos<left.length){
      if(this.remain<1) {
        this.pump();
        this.remain+=this.interval;
      }
      const n=Math.min(left.length-pos,Math.floor(this.remain),2048);
      this.s.render(n,this.music,this.fx);
      for(let i=0;i<n;i++) {
        left[pos+i]=this.left[i];
        right[pos+i]=this.right[i];
      }
      this.remain-=n;
      pos+=n;
    }
  }
}
