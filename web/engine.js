class Engine {
  constructor(module, atlas) {
    this.atlas=atlas;this.maps=[];this.tiles=new Map();
    const e=this.e=new WebAssembly.Instance(module).exports;
    e.__wasm_call_ctors?.();
    this.packet=e.blood_alloc(10000,16);
    this.screen=e.blood_alloc(32000,16);
    this.sound=e.blood_alloc(48*3*4,16);
    this.info=e.blood_alloc(38*4,16);
    const ptr=e.blood_alloc(atlas.length,16);
    new Uint8Array(e.memory.buffer,ptr,atlas.length).set(atlas);
    this.handle=e.ion_init(ptr,atlas.length);
    e.blood_free(ptr,atlas.length);
    if (!this.handle) throw Error('Blood: invalid atlas');
  }
  start(map,mode,skill,bots,limit,seed) {
    if(map<6){this.e.ion_start(this.handle,map,mode,skill,bots,limit,seed);return;}
    const pack=this.maps[map-6];
    if(!pack)throw Error('KARTE FEHLT');
    const ink=tileBank(pack,this.atlas,this.tiles);
    const e=this.e,raw=pack.bytes||this.reu.get(pack.address,pack.size);
    const ptr=e.blood_alloc(raw.length,16),tx=e.blood_alloc(ink.length,16);
    try{
      new Uint8Array(e.memory.buffer,ptr,raw.length).set(raw);
      new Uint8Array(e.memory.buffer,tx,ink.length).set(ink);
      if(!e.ion_map(this.handle,ptr,pack.n,ptr+4*pack.n,raw.length-4*pack.n,tx,ink.length,
        mode,skill,bots,limit,seed))throw Error('KARTE UNGuLTIG');
    }finally{
      e.blood_free(tx,ink.length);e.blood_free(ptr,raw.length);
    }
  }
  tick(flags,weapon,turn,tilt,forward,side,other=null) {
    if(other)this.e.ion_second(this.handle,...other);
    return this.e.ion_step(this.handle,flags,weapon,turn,tilt,forward,side);
  }
  stats() {
    this.e.ion_stats(this.handle,this.info,38);
    return new Int32Array(this.e.memory.buffer,this.info,38).slice();
  }
  sounds() {
    const n=this.e.ion_sound(this.handle,this.sound,144);
    return new Float32Array(this.e.memory.buffer,this.sound,n*3).slice();
  }
  draw(flags=0) {
    this.e.ion_frame(this.handle,this.packet,10000,flags);
    return new Uint8Array(this.e.memory.buffer,this.packet,10000);
  }
  vista(source=-1,yaw=0,pitch=0){
    this.e.ion_vista(this.handle,this.screen,32000,source,yaw,pitch);
    return new Uint8Array(this.e.memory.buffer,this.screen,160*176);
  }
  bitmap(pixels) {
    new Uint8Array(this.e.memory.buffer,this.screen,32000).set(pixels);
    this.e.ion_bitmap(this.handle,this.screen,32000,this.packet,10000);
    return new Uint8Array(this.e.memory.buffer,this.packet,10000);
  }
}
