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
