// Parse local PlaySID files. The only payload passed to the emulator is
// the declared RAM image. Text metadata never becomes executable markup.
function parseSid(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<0x77||bytes.length>0x10100)
    throw Error('DATEIGRoSSE');
  if(String.fromCharCode(...bytes.slice(0,4))!=='PSID')throw Error('NUR PSID');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const word=n=>view.getUint16(n);
  const version=word(4);
  let offset=word(6),load=word(8);
  if(version<1||version>4||offset<(version===1?0x76:0x7c)||offset>=bytes.length-1)
    throw Error('PSID KOPF');
  const flags=version===1?0:word(118);
  if(flags&1)throw Error('MUS FORMAT');
  if(!load){
    load=view.getUint16(offset,true);
    offset+=2;
  }
  const memory=bytes.slice(offset),init=word(10)||load,play=word(12);
  const count=word(14);
  if(load<2||!memory.length||load+memory.length>65536||!count||count>256)
    throw Error('PSID DATEN');
  if(!play)throw Error('IRQ PLAYER');
  const second=version>=3&&bytes[122]?0xd000+(bytes[122]<<4):0;
  if(second&&((second&31)||second<0xd420||(second>0xd7e0&&second<0xde00)))throw Error('SID ADRESSE');
  if(version===4&&bytes[123])throw Error('MAX. 2 SIDS');
  const text=[];
  for(const n of bytes.slice(22,54)){
    if(!n)break;
    text.push(n>=32&&n<=126?String.fromCharCode(n):' ');
  }
  const title=text.join('').toUpperCase().replace(/[^A-Z0-9 .+/!?*:-]/g,' ').trim().slice(0,23)||'PSID';
  return {load,init,play,count,second,memory,title,speed:view.getUint32(18),
    track:Math.max(1,Math.min(count,word(16))),ntsc:((flags>>2)&3)===2};
}
