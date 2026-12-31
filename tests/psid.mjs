import {readFileSync as file} from 'node:fs';
import assert from 'node:assert/strict';
const [SidRack,parseSid]=new Function(file('web/mixer.js')+'\n'+file('web/psid.js')+
  ';return [SidRack,parseSid]')();
const wasm=n=>new WebAssembly.Module(file('build/'+n+'.wasm'));
const song=parseSid(file('dist/null-orbit.sid'));
assert.equal(song.title,'NULL ORBIT');assert.equal(song.load,0x3400);
assert.throws(()=>parseSid(Buffer.alloc(1024)),/PSID/);
const invalid=file('dist/null-orbit.sid');invalid[12]=invalid[13]=0;
assert.throws(()=>parseSid(invalid),/IRQ/);
invalid[12]=1;invalid[8]=invalid[9]=255;
assert.throws(()=>parseSid(invalid),/DATEN/);
for (const rate of [44100,48000]){
  const rack=new SidRack(wasm('game'),wasm('sid'),file('build/driver.bin'),rate);
  let ll=0,rr=0,lr=0,meters=0,error='';
  const left=new Float32Array(128),right=new Float32Array(128);
  rack.report=d=>{
    if(d.error)error=d.error;
    if(d.levels&&d.levels[0]>.01&&d.levels[1]>.01)meters++;
  };
  rack.message({song,probe:true});
  for(let n=0;n<rate*8;n+=128){
    rack.fill(left,right);
    for(let i=0;i<128;i++){ll+=left[i]*left[i];rr+=right[i]*right[i];lr+=left[i]*right[i];}
  }
  assert.equal(error,'');
  assert.equal(rack.s.song_state(),2);
  assert.ok(ll>1&&rr>1&&lr/Math.sqrt(ll*rr)<.985);
  assert.ok(meters>60);
  assert.ok(rack.s.events(0)>4000 && rack.s.events(0)===rack.s.events(1));
  assert.ok(rack.s.energy(2)<.0001 && rack.s.energy(3)<.0001);
  // A non-returning 6502 init cannot hang the game or the audio callback.
  rack.message({song:{...song,memory:Uint8Array.of(0x4c,0x00,0x34)}});
  for(let n=0;n<rate*.35;n+=128)rack.fill(left,right);
  assert.equal(error,'PSID TIMEOUT');
  assert.equal(rack.s.song_state(),0);
  assert.ok(rack.s.meter(1)>0);
  console.log('PSID OK ·',rate,'Hz,',meters,'meter readings, stereo r =',lr/Math.sqrt(ll*rr));
}
