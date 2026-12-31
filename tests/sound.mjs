import {readFileSync as file,writeFileSync as save} from 'node:fs';
import assert from 'node:assert/strict';
const SidRack=new Function(file('web/mixer.js')+';return SidRack')();
const wasm=n=>new WebAssembly.Module(file('build/'+n+'.wasm'));
const driver=file('build/driver.bin'),game=wasm('game'),sound=wasm('sid');
const rate=48000;
const make=()=>new SidRack(game,sound,driver,rate);
const rack=make();
const seconds=process.argv.includes('--long') ? 61.44 : 8;
const n=Math.round(seconds*rate);
const mix=new Float32Array(2*n);
const left=new Float32Array(128),right=new Float32Array(128);
const t=performance.now();
let l2=0,r2=0,peak=0,cross=0;
let from=1;
for(let i=0;i<n;i+=128){
  if(seconds===8 && i/rate>from*.32 && from<=22){
    rack.trigger(from,from%2===0?.8:-.8,.85);from++;
  }
  rack.fill(left,right);
  for(let j=0;j<left.length;j++){
    const l=left[j],r=right[j];
    mix[(i+j)*2]=l;mix[(i+j)*2+1]=r;
    l2+=l*l;r2+=r*r;peak=Math.max(peak,Math.abs(l),Math.abs(r));cross+=l*r;
  }
}
console.log('Audio CPU fraction:', (performance.now()-t)/seconds/1000);
console.log('RMS left/right',Math.sqrt(l2/n),Math.sqrt(r2/n),'peak',peak,'correlation',cross/Math.sqrt(l2*r2));
assert.ok(peak>.03 && peak<.97 && Math.min(l2,r2)/n>.0001 && cross/Math.sqrt(l2*r2)<.97);
for(let i=0;i<4;i++){
  console.log('SID',i+1,'writes',rack.s.events(i),'peak',rack.s.energy(i));
  if(seconds===8)assert.ok(rack.s.energy(i)>.001 && rack.s.events(i)>12000);
}
if(process.argv.includes('--save'))save('build/mix.f32',Buffer.from(mix.buffer));
for(let fx=1;fx<=22;fx++){
  const solo=make();solo.music=0;
  solo.trigger(fx,-.9,1);
  let ll=0,rr=0;
  for(let i=0;i<rate*.6;i+=128) {
    solo.fill(left,right);
    for(let j=0;j<128;j++){ll+=left[j]**2;rr+=right[j]**2;}
  }
  assert.ok(ll>rr*8 && ll>.1,'missing or unpanned effect '+fx);
}
console.log('22 effects passed');

const musicOnly=make();
musicOnly.message({mix:[.5,0],sounds:[8,.9,1]});
for(let i=0;i<rate*2;i+=128)musicOnly.fill(left,right);
assert.ok(musicOnly.s.meter(2)>.001 && musicOnly.s.meter(3)>.001);
musicOnly.message({mix:[0,0]});
for(let i=0;i<rate;i+=128)musicOnly.fill(left,right);
assert.ok(left.every(v=>Math.abs(v)<.00001)&&right.every(v=>Math.abs(v)<.00001));
console.log('Separate music and effects faders OK');
