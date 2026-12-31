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
