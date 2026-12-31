import {readFileSync as file} from 'node:fs';
import assert from 'node:assert/strict';
const Computer = new Function(file('web/ram.js')+'\n'+file('web/hardware.js')+';return Computer')();
const prg=file('build/ionfall.prg');
const pc = new Computer(new WebAssembly.Module(file('build/c64.wasm')),file('build/boot.rom'),file('build/chargen.bin'),prg);
const e=pc.e;
pc.reu.put(2**33-1,new Uint8Array([0x8c]));
assert.equal(pc.reu.read(0x1ffffff,255),0x8c);
assert.equal(pc.reu.read(0xffffff,255),0);
assert.throws(()=>pc.reu.put(2**33,new Uint8Array(1)));
for (const variant of [0,1]) {
  pc.reset(0,variant);
  for (let i=0; i<140; i++) {
    e.frame(0);
    if (i===45) assert.equal(pc.phase,1);
  }
  assert.equal(e.ticks(),140*312*63);
  assert.equal(pc.phase,2);
  assert.ok(e.reads()>=8192);
  assert.deepEqual(pc.ram.slice(0x801,0x810),new Uint8Array(prg.subarray(2,17)));
  assert.ok(new Set(pc.fb).size>=6);
  assert.ok(pc.fb.filter(c=>c===1).length>600);
  const old=pc.ram[0x2a5];
  for(let i=0;i<5;i++)e.frame(0);
  assert.equal(pc.ram[0x2a5],old+5);
  if(variant) {
    e.key(32,1);
    for(let i=0;i<4;i++)e.frame(0);
    e.key(32,0);
  } else { e.frame(16); }
  assert.equal(pc.phase,3);
}
pc.fastStart();
let packet=new Uint8Array(10000);
packet.fill(0x1b,0,8000);
packet.fill(0x2e,8000,9000);
packet.fill(7,9000);
pc.begin(0,true); pc.dma(packet); e.paint();
e.frame(0);
for (const bits of [1,2,4,8,16,5,11,30,31,0]) {
  assert.equal(e.input(bits),bits);
  e.paint();
}
const line=y=>Array.from(pc.fb.subarray((36+y)*pc.stride+32,(36+y)*pc.stride+40));
assert.deepEqual(line(0),[0,0,2,2,14,14,7,7]);
assert.deepEqual(line(175),line(0));
assert.deepEqual(line(176),[14,14,14,2,2,14,2,2]);
assert.deepEqual(line(199),line(176));
console.log('C64 OK · ROM / IO2 / 6510 / CIA-1 / both Sunriders intros / VIC-II raster split');

// Toggle both real reticle sprites on successive frames. Raster line 176
// must remain hires regardless of how many cycles the sprite DMA steals.
const band=(y,n=1)=>pc.fb.slice((36+y)*pc.stride,(36+y+n)*pc.stride);
for(let i=0;i<80;i++){
  const color=i%3===0?0:1;
  pc.begin(0,true,color);pc.dma(packet);pc.e.paint();
  assert.equal(band(175).filter(x=>x===7).length,80);
  assert.equal(band(176).filter(x=>x===7).length,0);
  assert.equal(band(73,35).includes(1),!!color);
}
// Test the top byte of the expansion through 6510 bus cycles, including
// the 33rd address bit. This tiny reset ROM is deliberately independent
// of the game's loader.
const ramtest=new Uint8Array(8192);
ramtest.set([
  0x78,0xa9,0x37,0x85,0x01,0xa9,0x2f,0x85,0x00, // SEI, enable IO
  0xa9,0xff,0x8d,0x00,0xde,0x8d,0x01,0xde,0x8d,0x02,0xde,
  0xa9,0x01,0x8d,0x03,0xde,                       // final page
  0xa9,0x87,0x8d,0xff,0xdf,                      // STA $dfff
  0xad,0xff,0xdf,0x8d,0xc0,0x02,
  0xa9,0x00,0x8d,0x03,0xde,                       // low 4 GiB
  0xad,0xff,0xdf,0x8d,0xc1,0x02,
  0x4c,0x2f,0xe0
]);
ramtest.set([0,0xe0],0x1ffc);
const probe=new Computer(new WebAssembly.Module(file('build/c64.wasm')),ramtest,file('build/chargen.bin'),prg);
probe.reu.put(2**32-1,[0x45]);
probe.reset(0,0);
probe.e.frame(0);
assert.equal(probe.reu.read(0x1ffffff,255),0x87);
assert.deepEqual([...probe.ram.slice(0x2c0,0x2c2)],[0x87,0x45]);
console.log('6510 OK · sprite DMA / high and low 4 GiB on IO1 and IO2');

for(const [a,b] of [[5,10],[16,8],[0,31],[17,25],[31,31],[0,0]]){
  assert.equal(pc.begin(a,true,1,b,3),a);
  assert.equal(pc.ram[0x2a7],b);
  pc.dma(packet);pc.e.paint();
  assert.ok(band(34,20).includes(1)&&band(122,20).includes(3));
  assert.equal(band(176).filter(x=>x===7).length,0);
}
console.log('CIA-1 OK · simultaneous port 2 / port 1, two sprite pairs');
