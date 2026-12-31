// Run only against an explicitly supplied local point-release archive.
import {readFileSync as file} from 'node:fs';
import assert from 'node:assert/strict';
import {matches} from './matches.mjs';

const src=['ram','engine','levels','archive','library'].map(k=>file('web/'+k+'.js')).join('\n');
const {RamBoard,Replay,Engine,installMaps,SCENE_LAYOUT}=new Function(
  'const MAPS=Array(6),MAX={};\n'+src+';return {RamBoard,Replay,Engine,installMaps,SCENE_LAYOUT}')();
const board=new RamBoard(), replay=new Replay(board);
const game=new Engine(new WebAssembly.Module(file('build/game.wasm')),file('build/atlas.bin'));
await installMaps(game,board,JSON.parse(file('build/private/levels.json')));

assert.deepEqual(game.maps.map(m=>m.id),
  ['pro-q3dm6','pro-q3dm13','pro-q3tourney2','pro-q3tourney4','q3dm9','q3tourney6_ctf']);
assert.ok(game.tiles.size>=8);
for(const tile of game.tiles.values()){
  assert.equal(tile.length,4096);
  assert.ok(tile.every(c=>c<=16));
}
const materials=new Set();
for(const m of game.maps){
  const bytes=board.get(m.address,m.size);
  const fields=new Float32Array(bytes.buffer,0,m.n);
  assert.deepEqual([...fields.slice(0,3)],[64,2,m.theme]);
  assert.equal(fields[4],m.names.length);
  assert.equal(fields[5]+4*m.n,bytes.length);
  assert.deepEqual([...fields.slice(11,26)],m.counts);
  assert.ok(fields.every(Number.isFinite));
  assert.ok(m.counts[1]>5000 && m.counts[7]>=10 && m.counts[13]>1500);
  assert.equal(26+Object.values(SCENE_LAYOUT).reduce((s,w,k)=>s+w*m.counts[k],0),m.n);
  for(const name of m.names)materials.add(name);
  if(m.id==='q3tourney6_ctf'){
    assert.equal(m.counts[14],2);
    assert.deepEqual([...fields.slice(-6)].map(n=>Math.round(n*100)),[4000,0,1000,-6200,0,1000]);
    assert.equal(m.counts[9],8);
  }
  console.log(m.id,m.title,m.size,'bytes,',m.counts[1],'faces,',m.counts[13],'waypoints');
}
assert.ok(materials.size>=360);
for(const key of game.tiles.keys())assert.ok(materials.has(key));
console.log(game.tiles.size,'indexed material tiles mounted for',materials.size,'referenced names');
matches(game,board,replay,6,6+game.maps.length);
