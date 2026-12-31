import {readFileSync as file} from 'node:fs';
import {matches} from './matches.mjs';
const {RamBoard,Replay,Engine}=new Function(file('web/ram.js')+'\n'+file('web/engine.js')+
  ';return {RamBoard,Replay,Engine}')();
const game=new Engine(new WebAssembly.Module(file('build/game.wasm')),file('build/atlas.bin'));
const board=new RamBoard(), replay=new Replay(board);

matches(game,board,replay,0,6);
