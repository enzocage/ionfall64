import {readFileSync as file} from 'node:fs';
import assert from 'node:assert/strict';
const Computer=new Function(file('web/ram.js')+'\n'+file('web/hardware.js')+';return Computer')();
const disk=file('dist/ionfall64.d64');
assert.equal(disk.length,174848);
function sector(t,s){
  let start=s;
  for(let n=1;n<t;n++)start+=n<18?21:n<25?19:n<31?18:17;
  return disk.subarray(start*256,(start+1)*256);
}
const dir=sector(18,1),bam=sector(18,0);
assert.deepEqual([...bam.slice(0,4)],[18,1,65,0]);
assert.equal(dir[2],0x82);
const blocks=[],seen=new Set();
let track=dir[3],index=dir[4];
while(track){
  assert.ok(!seen.has(track*256+index));
  seen.add(track*256+index);
  assert.equal((bam[4*track+1+(index>>3)]>>(index&7))&1,0);
  const bytes=sector(track,index);
  blocks.push(bytes.subarray(2,bytes[0]?256:bytes[1]+1));
  [track,index]=bytes;
}
assert.equal(blocks.length,dir.readUInt16LE(30));
const prg=Buffer.concat(blocks);
assert.deepEqual(prg,file('dist/ionfall64.prg'));
assert.equal(prg.readUInt16LE(0),0x801);
assert.equal(prg.toString('ascii',7,11),'2061');

// The reset stub only performs SYS 2061 on an already loaded program.
// No kernel vectors, expansion RAM, JS DMA or auxiliary processor services.
const rom=new Uint8Array(8192);
rom.set([0x78,0xa9,0x37,0x85,0x01,0xa9,0x2f,0x85,0x00,0x4c,0x0d,0x08]);
rom.set([0,0xe0],0x1ffc);
const pc=new Computer(new WebAssembly.Module(file('build/c64.wasm')),rom,file('build/chargen.bin'),new Uint8Array(2));
pc.reset(0,0);
pc.ram.set(prg.subarray(2),0x801);
const run=(n,fire=0)=>{for(let i=0;i<n;i++)pc.e.frame(fire);};
const pitch=new Set();
for(let k=0;k<2;k++){
  run(20);
  assert.equal(pc.phase,2);
  assert.equal(pc.ram[0x2a2],k);
  assert.deepEqual(pc.ram.slice(0x400,0x400+10*40),pc.ram.slice(0x1000+k*1024,0x1000+k*1024+10*40));
  for(let i=0;i<240;i++){run(1);pitch.add(pc.e.frequency(0));}
  run(5,16);run(20);
  assert.equal(pc.phase,4);
  const title=file('build/classic.koala');
  assert.deepEqual(pc.ram.slice(0x6000,0x6000+8000),new Uint8Array(title.subarray(0,8000)));
  assert.deepEqual(pc.color.slice(0,1000),new Uint8Array(title.subarray(9000)));
  assert.ok(new Set(pc.fb).size>=14);
  pc.e.key(32,1);run(8);pc.e.key(32,0);run(10);
}
assert.ok(pitch.size>=8);
assert.equal(pc.e.reads(),0);
console.log('Native SYS 2061 OK · D64 chain, both intro screens, Space / joy, VIC-II and SID');
