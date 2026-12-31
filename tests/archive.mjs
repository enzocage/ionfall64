import {readFileSync as file} from 'node:fs';
import {deflateRawSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {palette} from '../tools/pixels.mjs';
const {loadTiles,collectPaks,decodeTga,checksum,archiveFiles}=new Function('COLORS',
  ['archive','material'].map(n=>file('web/'+n+'.js')).join('\n')+
  ';return {loadTiles,collectPaks,decodeTga,checksum,archiveFiles}')(palette);

function zip(name,data){
  const packed=deflateRawSync(data),crc=checksum(data),label=Buffer.from(name);
  const local=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(8,8);
  local.writeUInt32LE(crc,14);local.writeUInt32LE(packed.length,18);
  local.writeUInt32LE(data.length,22);local.writeUInt16LE(label.length,26);
  central.writeUInt32LE(0x02014b50);local.copy(central,6,4,30);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);
  end.writeUInt32LE(46+label.length,12);end.writeUInt32LE(30+label.length+packed.length,16);
  return Buffer.concat([local,label,packed,central,label,end]);
}
const data=new Uint8Array(30);
data.set([2],2);data.set([2,0,2,0,24,0],12);
data.set([255,0,0,0,0,0,255,255,255,0,255,255],18);
const img=decodeTga(data);
assert.deepEqual([...img.pixels.slice(0,4)],[255,255,255,255]);
const rle=data.slice(0,22);rle[2]=10;rle.set([131,255,255,255],18);
assert.ok(decodeTga(rle).pixels.every(x=>x===255));
rle[18]=133;
assert.throws(()=>decodeTga(rle));
const inner=zip('textures/mine/brick.TGA',data);
const files=await collectPaks([new Blob([zip('pak2.pk3',inner)])]);
assert.equal(files.size,1);
const tiles=await loadTiles(files,['textures/mine/brick']);
const tile=tiles.material.get('textures/mine/brick');
assert.equal(tile.length,4096);assert.equal(tile[0],1);assert.equal(tile.at(-1),0);
await assert.rejects(files.get('textures/mine/brick.tga')(13));
await assert.rejects(archiveFiles(new Blob([data])));
for(const name of ['../textures/bad.tga','vm/qagame.qvm','music/example.wav','cfg/x.cfg']){
  assert.equal((await archiveFiles(new Blob([zip(name,data)]))).size,0);
}
const bad=Buffer.from(inner);
bad.writeUInt32LE(0,bad.indexOf(Buffer.from([0x50,0x4b,1,2]))+16);
const a=await archiveFiles(new Blob([bad]));
await assert.rejects(a.get('textures/mine/brick.tga')());
console.log('PK3 · ZIP wrapper, case folding, TGA orientation, RLE, bounds, CRC and asset allowlist OK');
