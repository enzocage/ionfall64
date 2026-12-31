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
    for (const byte of data) {
      this.write(Math.floor(address / 256), address & 255, byte);
      address++;
    }
  }
  get(address, length) {
    if (address < 0 || length + address > RamBoard.size) throw RangeError('RAM');
    const data = new Uint8Array(length);
    for (let i=0; i<length; i++, address++) {
      data[i] = this.read(Math.floor(address / 256), address & 255);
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
    this.count=0;
  }
  record(flags,gun,dx,dy,fwd,side) {
    if(this.count>=36000)return;
    this.bytes[0]=flags;
    this.bytes[1]=gun+1;
    this.floats[0]=dx;this.floats[1]=dy;this.floats[2]=fwd;this.floats[3]=side;
    this.ram.put(Replay.base+20*this.count++,this.bytes);
  }
  play(engine,index) {
    this.bytes.set(this.ram.get(Replay.base+20*index,20));
    return engine.tick(this.bytes[0],this.bytes[1]-1,...this.floats);
  }
}
