const MAP_BASE=0x20000000,MAP_STRIDE=0x4000000;
const read64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));

function mountScene(game,record){
  const {bytes,...meta}=record;
  let index=game.maps.findIndex(m=>m.id===record.id);
  if(index<0)index=game.maps.length;
  if(index>=48||bytes.length>MAP_STRIDE)throw Error('KARTENSPEICHER VOLL');
  const address=MAP_BASE+index*MAP_STRIDE;
  game.reu.put(address,bytes);
  game.maps[index]={...meta,address,size:bytes.length};
  MAPS[6+index]=meta.id.toUpperCase();
  MAX.map=MAPS.length-1;
  return 6+index;
}
async function installMaps(game,ram,pack){
  game.reu=ram;
  if(!pack)return;
  for(const [name,text] of pack.tiles)game.tiles.set(name,read64(text));
  for(const {raw,...meta} of pack.levels){
    const bytes=await expandFile(read64(raw),'gzip',MAP_STRIDE);
    mountScene(game,{...meta,bytes});
  }
}

async function ingestMaps(game,blobs,progress){
  const files=await collectPaks(blobs),added=[],errors=[];
  const ids=[...files.keys()].filter(k=>/^maps\/[a-z\d_-]{1,14}\.bsp$/.test(k))
    .map(k=>k.slice(5,-4)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  // A base archive may contain older revisions of an already mounted level.
  // Leave the selected point-release geometry in place.
  const fresh=ids.filter(id=>!game.maps.some(s=>s.id===id));
  if(fresh.length+game.maps.length>48)throw Error('ZU VIELE KARTEN');
  let sum=0;
  for(const [i,id] of fresh.entries()){
    progress('KARTE '+(i+1)+' / '+fresh.length);
    await new Promise(r=>requestAnimationFrame(r));
    try{
      const data=await files.get('maps/'+id+'.bsp')();
      const scene=buildScene(data,id);
      sum+=scene.bytes.length;
      if(sum>176*1024*1024)throw Error('KARTENSPEICHER VOLL');
      added.push(scene);
    }catch{errors.push(id);}
  }
  const names=new Set([...game.maps,...added].flatMap(m=>m.names));
  if(!names.size)throw Error('KEINE IBSP-KARTE');
  progress('TEXTUREN IN 16 FARBEN');
  const tiles=await loadTiles(files,names);
  if(!tiles.material.size&&!added.length)throw Error('KEINE NEUEN DATEN');
  const first=game.maps.length+6;
  for(const scene of added)mountScene(game,scene);
  for(const [key,tile] of tiles.material)game.tiles.set(key,tile);
  return {first:added.length?first:null,count:added.length,tiles:tiles.material.size,errors};
}
