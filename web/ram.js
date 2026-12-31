// The expansion latch selects a 256-byte IO2 window. Physical storage
// grows in 64 KiB banks so even an 8 GiB machine can run on a small phone.
class RamBoard {
  static size = 2 ** 33;
  banks = new Map();
  read = (page, offset) => {
    const bank = this.banks.get(page >>> 8);
    return bank ? bank[((page & 255) << 8) | offset] : 0;
  };
  write = (page, offset, value) => {
    const number = page >>> 8;
    let bank = this.banks.get(number);
    if (!bank) {
      bank = new Uint8Array(65536);
      this.banks.set(number, bank);
    }
    bank[((page & 255) << 8) | offset] = value;
  };
  put(address, data) {
    if (address < 0 || data.length + address > RamBoard.size) throw RangeError('RAM');
    if(!data.subarray)data=Uint8Array.from(data);
    for(let i=0;i<data.length;){
      const number=Math.floor(address/65536),offset=address&65535;
      let bank=this.banks.get(number);
      if(!bank){bank=new Uint8Array(65536);this.banks.set(number,bank);}
      const n=Math.min(data.length-i,65536-offset);
      bank.set(data.subarray(i,i+n),offset);
      address+=n;i+=n;
    }
  }
  get(address, length) {
    if (address < 0 || length + address > RamBoard.size) throw RangeError('RAM');
    const data = new Uint8Array(length);
    for(let i=0;i<length;){
      const bank=this.banks.get(Math.floor(address/65536)),offset=address&65535;
      const n=Math.min(length-i,65536-offset);
      if(bank)data.set(bank.subarray(offset,offset+n),i);
      address+=n;i+=n;
    }
    return data;
  }
}

// Log 120 Hz inputs in the high half of the 33-bit board. Only a seed and
// player commands are needed. Replays run through Blood's normal physics.
class Replay {
  static base=2**32;
  constructor(ram) {
    this.ram=ram;
    this.bytes=new Uint8Array(20);
    this.floats=new Float32Array(this.bytes.buffer,4,4);
    this.count=0;
  }
  start(options) {
    this.params=options;
    this.stride=options[1]===3?40:20;
    this.count=0;
  }
  record(flags,gun,dx,dy,fwd,side,other=null) {
    if(this.count>=36000)return;
    const ptr=Replay.base+this.stride*this.count++;
    this.pack(ptr,flags,gun,dx,dy,fwd,side);
    if(other)this.pack(ptr+20,...other);
  }
  pack(ptr,flags,gun,dx,dy,fwd,side){
    this.bytes[0]=flags;
    this.bytes[1]=gun+1;
    this.floats[0]=dx;this.floats[1]=dy;this.floats[2]=fwd;this.floats[3]=side;
    this.ram.put(ptr,this.bytes);
  }
  command(ptr){
    this.bytes.set(this.ram.get(ptr,20));
    return [this.bytes[0],this.bytes[1]-1,...this.floats];
  }
  play(engine,index) {
    const ptr=Replay.base+this.stride*index;
    const other=this.stride===40?this.command(ptr+20):null;
    return engine.tick(...this.command(ptr),other);
  }
}
