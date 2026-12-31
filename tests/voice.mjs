import {readFileSync as file,writeFileSync as save} from 'node:fs';
import assert from 'node:assert/strict';
const {VOX,Voice,SidRack}=new Function(file('web/voice.js')+'\n'+file('web/mixer.js')+
  ';return {VOX,Voice,SidRack}')();
const wasm=n=>new WebAssembly.Module(file('build/'+n+'.wasm'));
const rack=new SidRack(wasm('game'),wasm('sid'),file('build/driver.bin'),48000,file('build/sam.bin'));
const s=rack.s,voice=rack.voice;
const output=[],line=new Float32Array(512),right=new Float32Array(512);
let writes=0,errors=0;
for(const style of [1,2,3]){
  rack.message({mix:[0,0],style});
  assert.equal(voice.level,.20);
}
rack.message({mix:[0,0],style:1});
for(const label of Object.keys(VOX)){
  const id=Number(label);
  voice.call(id,true);
  let ll=0,len=0;
  let clip=[];
  while(s.sam_active()&&len<48000*6) {
    rack.fill(line,right);
    for(const l of line)ll+=l*l;
    len+=line.length;
    if(process.argv.includes('--save'))clip.push(...line);
  }
  if(s.sam_error()||s.sam_writes()<350||ll/len<.00004||len>=48000*4){
    console.log('Invalid voice',id,VOX[id],s.sam_error(),s.sam_writes(),ll/len,len/48000);
    errors++;
  }
  if(process.argv.includes('--save')){
    console.log(id,VOX[id][2],Math.round(len/48),'ms',s.sam_writes(),'writes');
    if([32,34,35,36,37,48,41,38,39,40,54].includes(id)){
      for(const sample of clip)output.push(sample);output.push(...new Array(5400).fill(0));
    }
    if(id===40)save('build/frag.f32',Buffer.from(Float32Array.from(clip).buffer));
  }
  writes+=s.sam_writes();
}
assert.equal(errors,0);
if(output.length)save('build/speech.f32',Buffer.from(Float32Array.from(output).buffer));
voice.call(40,true);
voice.call(53);
assert.equal(voice.current,40);
voice.call(54);
assert.equal(voice.current,54);
rack.message({style:0});
assert.equal(s.sam_active(),0);
console.log('S.A.M. OK ·',Object.keys(VOX).length,'announcements,',writes,'volume writes');
