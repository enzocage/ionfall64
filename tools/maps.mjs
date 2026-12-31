// Optional local conversion. The output lives in ignored build/ and is
// included only by an explicit private build. The base game has no PK3s.
import {readFileSync as file,writeFileSync as save,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {palette} from './pixels.mjs';
import {openAsBlob} from 'node:fs';
const modules=['archive','material','bsp','routes','levels'].map(n=>file('web/'+n+'.js')).join('\n');
const {collectPaks,loadTiles,buildScene}=new Function('COLORS',modules+
  ';return {collectPaks,loadTiles,buildScene}')(palette);
const sources=process.argv.slice(2);
if(!sources.length)throw Error('Pass one or more local .pk3 or .zip files');
const files=await collectPaks(await Promise.all(sources.map(p=>openAsBlob(p))));
const compress=b=>gzipSync(b,{level:9}).toString('base64');
const out={levels:[],tiles:[]};
const names=new Set();
const order=['pro-q3dm6','pro-q3dm13','pro-q3tourney2','pro-q3tourney4','q3dm9','q3tourney6_ctf'];
for(const id of order){
  const get=files.get('maps/'+id+'.bsp');
  if(!get)continue;
  const {bytes,...meta}=buildScene(await get(),id);
  for(const name of meta.names)names.add(name);
  out.levels.push({...meta,raw:compress(bytes)});
  console.log(id,meta.title,meta.counts[1],'faces,',meta.counts[13],'nav nodes,',bytes.length,'bytes');
}
if(!out.levels.length)throw Error('The selected archives contain no supported point-release levels');
const decode=async bytes=>{
  const px=execFileSync('ffmpeg',['-v','error','-f','image2pipe','-i','pipe:0','-frames:v','1',
    '-vf','scale=64:64:flags=area','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{input:bytes});
  if(px.length!==16384)throw Error('Image size');
  return px;
};
const tiles=await loadTiles(files,names,decode);
for(const [name,tile] of tiles.material)out.tiles.push([name,Buffer.from(tile).toString('base64')]);
mkdirSync('build/private',{recursive:true});
save('build/private/levels.json',JSON.stringify(out));
console.log(out.levels.length,'maps ·',tiles.sources.size,'source images ·',out.tiles.length,
  'textured shaders ·',names.size,'material names');
