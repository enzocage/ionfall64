// Build the stock PAL C64 companion disk from the same artwork and Blood
// composition. The disk version fits below $8000 and only needs one SID.
import {readFileSync as file,writeFileSync as save} from 'node:fs';
const [Engine,DisplayMenu]=new Function(file('web/engine.js')+'\n'+file('web/menu.js')+
                                      ';return [Engine, DisplayMenu]')();
const atlas=file('build/atlas.bin');
const engine=new Engine(new WebAssembly.Module(file('build/game.wasm')),atlas);
const m=new DisplayMenu(file('build/cover.bin'),atlas.subarray(-1024));
m.buf.set(m.cover);
m.text(11,95,'NULL ORBIT',7,2);
m.text(11,115,'PAL SID MIX',15);
m.text(11,145,'SPACE',3,2);
m.text(11,165,'SUNRIDERS',1);
m.text(11,177,'INTRO 1 / 2',1);
const title=engine.bitmap(m.buf);
save('build/classic.koala',title);

// 32 bars of 16 sixteenths with six PAL frames each. Fold the two
// percussion tracks together. The 6510 plays the packed score, opens the
// gates, performs the PWM sweep and updates the low-pass filter live.
const e=engine.e,ptr=e.blood_alloc(64,16);
function regs(t){
  e.ion_score(t,ptr,64);
  return new Uint8Array(e.memory.buffer,ptr,64).slice();
}
const mask=(frames,offset)=>frames.reduce((m,b,i)=>m|((b[offset]&1)<<i),0);
const data=[];
for(let row=0;row<512;row++){
  const t=row*24;
  const frames=Array.from({length:6},(_,i)=>regs(t+4*i));
  const b=frames[0],d=b[50]&1 ? (b[51]===3 ? 2 : 1) : 0;
  const drum=d===2?2:(b[18]&1)?3:d;
  data.push(b[0],b[1],mask(frames,4),b[4]&254,b[7],b[8],mask(frames,11),drum*6);
}
save('build/classic.rows',Uint8Array.from(data));
const kit=[];
for(const [row,offset] of [[1,46],[2,46],[4,46],[0,14]]){
  for(let i=0;i<6;i++)kit.push(regs(row*24+i*4).slice(offset,offset+7));
}
const tables=[];
for(const offset of [0,1,4,5,6])for(const frame of kit)tables.push(frame[offset]);
for(const offset of [21,22])for(let i=0;i<6;i++)tables.push(regs(i*4)[offset]);
for(const offset of [2,3,9,10]){
  for(let i=0;i<128;i++)tables.push(regs(Math.round(i*4*Math.PI/.035/128))[offset]);
}
save('build/classic.tables',Uint8Array.from(tables));
