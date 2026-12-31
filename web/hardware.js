class Computer {
  constructor(module, rom, font, prg) {
    this.reu = new RamBoard();
    this.reu.put(1, prg.subarray(2));
    const e = this.e = new WebAssembly.Instance(module,{reu:this.reu}).exports;
    const memory = new Uint8Array(e.memory.buffer);
    memory.set(rom,e.rom());
    memory.set(font,e.font());
    this.ram = memory.subarray(e.ram(),e.ram()+65536);
    this.color = memory.subarray(e.color(),e.color()+1024);
    this.fb = memory.subarray(e.video(),e.video()+e.stride()*272);
    this.stride = e.stride();
  }
  get phase() { return this.ram[0x2a1]; }
  reset(quick, variant) { this.e.reset(quick,variant); }
  fastStart() {
    this.reset(1,0);
    for (let i=0; i<24 && this.phase!==3; ++i) this.e.frame(0);
    if (this.phase!==3) throw Error('6510 boot failed');
  }
  begin(joystick, hud, reticle=1, second=null, lower=1) {
    this.ram[0x2a4]=hud ? reticle : 0;
    this.ram[0x2a3]=hud ? second===null?1:2 : 0;
    this.ram[0x2a8]=lower;
    return this.e.input(joystick|(second<<8));
  }
  dma(packet) {
    this.ram.set(packet.subarray(0,8000),0x6000);
    this.ram.set(packet.subarray(8000,9000),0x4400);
    this.color.set(packet.subarray(9000,10000));
  }
}
