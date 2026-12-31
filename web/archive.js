// Random access to local ZIP/PK3 archives. Only the data requested by the
// asset compiler gets inflated. Big base archives are never copied whole.
async function expandFile(bytes,format,limit,expected=0){
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader();
  const chunks=[];
  let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>limit)throw Error('ARCHIV ZU GROSS');
      chunks.push(value);
    }
  }finally{await reader.cancel().catch(()=>{});}
  if(expected&&size!==expected)throw Error('ARCHIV LaNGE');
  const data=new Uint8Array(size);
  let p=0;
  for(const a of chunks){data.set(a,p);p+=a.length;}
  return data;
}

const CRC_TABLE=Uint32Array.from({length:256},(_,i)=>{
  let v=i;
  for(let k=0;k<8;k++)v=v&1?(v>>>1)^0xedb88320:v>>>1;
  return v>>>0;
});
function checksum(bytes){
  let sum=-1;
  for(const i of bytes)sum=CRC_TABLE[(sum^i)&255]^(sum>>>8);
  return (sum^-1)>>>0;
}
async function archiveFiles(blob){
  if(blob.size<22||blob.size>1024*1024*1024)throw Error('ARCHIV GRoSSE');
  async function part(begin,len){
    if(begin<0||len<0||begin+len>blob.size)throw Error('ARCHIV BESCHaDIGT');
    return new DataView(await blob.slice(begin,begin+len).arrayBuffer());
  }
  const tail=Math.min(blob.size,22+65535);
  const end=await part(blob.size-tail,tail);
  let e=tail-22;
  while(e>=0&&(end.getUint32(e,true)!==0x06054b50||e+22+end.getUint16(e+20,true)!==tail))e--;
  if(e<0||end.getUint32(e+4,true)!==0)throw Error('KEIN PK3 / ZIP');
  const count=end.getUint16(e+10,true),len=end.getUint32(e+12,true);
  if(len>16*1024*1024||count===65535)throw Error('ARCHIV GRoSSE');
  const index=await part(end.getUint32(e+16,true),len);
  const records=new Map(),decode=new TextDecoder();
  let i=0;
  for(let k=0;k<count;k++){
    if(i+46>len||index.getUint32(i,true)!==0x02014b50)throw Error('ARCHIV INDEX');
    const word=ofs=>index.getUint16(i+ofs,true),uint=ofs=>index.getUint32(i+ofs,true);
    const path=decode.decode(new Uint8Array(index.buffer,i+46,word(28))).toLowerCase().replaceAll('\\','/');
    const offset=uint(42),crc=uint(16),packed=uint(20),size=uint(24),method=word(10),flags=word(8);
    i+=46+word(28)+word(30)+word(32);
    if(!size||path.includes('..')||path.length>256)continue;
    if(!/^(?:(?:.*\/)?pak[0-9]+\.pk3|(?:maps\/[^/]+\.bsp|scripts\/[^/]+\.shader|(?:textures|models)\/.+\.(?:jpg|jpeg|tga|png)))$/.test(path))continue;
    records.set(path,async function readAsset(limit=33554432){
      if(size>limit||packed>limit||flags&1)throw Error('ARCHIV EINTRAG');
      const h=await part(offset,30);
      if(h.getUint32(0,true)!==0x04034b50)throw Error('ARCHIV DATEN');
      const start=offset+30+h.getUint16(26,true)+h.getUint16(28,true);
      const data=new Uint8Array((await part(start,packed)).buffer);
      if(method!==8&&method!==0)throw Error('ARCHIV FORMAT');
      const out=method===8?await expandFile(data,'deflate-raw',limit,size):data;
      if(out.length!==size||checksum(out)!==crc)throw Error('ARCHIV PRuFSUMME');
      return out;
    });
  }
  return records;
}

async function collectPaks(blobs){
  const files=new Map();
  let nested=0;
  for(const blob of blobs){
    const records=await archiveFiles(blob);
    for(const [name,read] of [...records].sort((a,b)=>a[0].localeCompare(b[0],'en',{numeric:true}))){
      if(name.endsWith('.pk3')){
        const bytes=await read(64*1024*1024);
        nested+=bytes.length;
        if(nested>128*1024*1024)throw Error('ARCHIV GRoSSE');
        for(const [key,asset] of await archiveFiles(new Blob([bytes])))if(!key.endsWith('.pk3'))files.set(key,asset);
      }else files.set(name,read);
    }
  }
  return files;
}
