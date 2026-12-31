import {writeFileSync as write} from 'node:fs';
import {tiles,skyline} from './world.mjs';
import {robot,weapon,pickup,burst} from './sprites.mjs';
import {letters} from './glyphs.mjs';
function join(pictures) {return Buffer.concat(pictures.map(p=>p.buf));}
const themes=[0,1,2], frames=[0,1,2,3];
const robots=[0,1,2,3,4].flatMap(id=>[false,true].flatMap(view=>frames.map(step=>robot(id,view,step))));
const data=Buffer.concat([
  join(themes.flatMap(tiles)), join(themes.map(skyline)),
  join(robots),join([0,1,2,3,4,5,6,7].map(pickup)),join(frames.map(weapon)),burst().buf,letters
]);
write('build/atlas.bin',data);
import {cover} from './cover.mjs';
write('build/cover.bin',cover().buf);
