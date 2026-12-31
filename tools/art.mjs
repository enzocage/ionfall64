import {writeFileSync as write} from 'node:fs';
import {tiles,skyline} from './world.mjs';
import {materials,horizon,flame} from './architecture.mjs';
import {robot,weapon,pickup,burst,flag} from './sprites.mjs';
import {letters} from './glyphs.mjs';
function join(pictures) {return Buffer.concat(pictures.map(p=>p.buf));}
const themes=[0,1,2,3,4,5], frames=[0,1,2,3];
const robots=[0,1,2,3,4].flatMap(id=>[false,true].flatMap(view=>frames.map(step=>robot(id,view,step))));
const data=Buffer.concat([
  join(themes.flatMap(i=>materials(i,tiles(i)))), join(themes.map(i=>i<3?skyline(i):horizon(i))),
  join(robots),join([0,1,2,3,4,5,6,7].map(pickup)),join(frames.map(weapon)),burst().buf,join(frames.map(flame)),
  join([0,1,2].flatMap(t=>frames.map(step=>flag(t,step)))),letters
]);
write('build/atlas.bin',data);
import {cover} from './cover.mjs';
write('build/cover.bin',cover().buf);
