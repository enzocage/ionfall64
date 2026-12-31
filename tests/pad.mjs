import {readFileSync as file} from 'node:fs';
import assert from 'node:assert/strict';
const Joypad=new Function(file('web/gamepad.js')+';return Joypad')();
const pad=new Joypad();
const app={state:'title',count:0,menu:{},audio:{open(){}},cfg:{invert:0},
  row(n){this.count+=n;},activate(){this.state='boot';},
  skip(){this.state='play';},pause(){this.state='pause';},resume(){this.state='play';}};
const sample=(buttons=[],axes=[0,0,0,0])=>pad.sample(app,{axes,buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i)}))});
sample([13]);sample([13]);
assert.equal(app.count,1);
sample([0]);sample([0]);
assert.equal(app.state,'boot');
sample();sample([7]);
assert.equal(app.state,'play');
sample([7,0,5],[-.7,-.9,.2,.6]);
assert.equal(pad.bits,16+1+4);
assert.ok(pad.jump&&pad.turn>0&&pad.pitch<0&&app.gun===5);
sample([],[0,0,.1,.1]);
assert.equal(pad.turn,0);assert.ok(!pad.pitch);
sample([9]);sample([9]);
assert.equal(app.state,'pause');
sample();sample([9]);sample([15,8,2]);
assert.ok(pad.table && pad.bits===24);
pad.sample(app,null);
assert.ok(!pad.table && pad.bits===0);
console.log('Controller OK · menu edges, CIA directions, aim, fire, jump, score and pause');
