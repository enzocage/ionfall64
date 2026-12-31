// Fields and strides for the read-only numeric cartridge sent to Blood.
// Inputs are the output of the parser above, never executable map code.
const SCENE_LAYOUT={vertices:7,tris:7,draw:9,planes:4,hulls:10,solid:9,movers:12,
  starts:4,drops:6,pads:12,gates:13,hazards:7,torches:3,nav:12,bases:3};

function buildScene(raw,id){
  const bsp=mapFile(raw);
  const scene=compileSurface(bsp);
  compileEntities(scene,bsp);
  compileRoutes(scene);
  // Pick a real spawn with a long initial sightline for the human slot.
  const first=({'pro-q3dm6':5,'pro-q3tourney2':3,q3dm9:1})[id]||0;
  if(first&&first<scene.starts.length){
    [scene.starts[0],scene.starts[first]]=[scene.starts[first],scene.starts[0]];
  }
  const title=(bsp.entities[0].message||id).replace(/\^[0-9]/g,'').toUpperCase().replace(/[^A-Z0-9 '.-]/g,'').trim().slice(0,23);
  const theme=id.includes('tourney6')?4:id.includes('tourney4')?1:id.includes('dm13')?5:3;
  const counts=Object.keys(SCENE_LAYOUT).map(k=>scene[k].length);
  const header=[64,3,theme,bsp.models[0].lo[1]-1,scene.names.length,scene.brightness.length,...scene.camera,...counts];
  const n=counts.reduce((sum,c,i)=>sum+c*Object.values(SCENE_LAYOUT)[i],header.length);
  qcheck(n<=8*1024*1024);
  const data=new Float32Array(n);
  data.set(header);
  let p=header.length;
  for(const [name,stride] of Object.entries(SCENE_LAYOUT)){
    for(const entry of scene[name]){
      qcheck(entry.length===stride);
      data.set(entry,p);p+=stride;
    }
  }
  qcheck(p===n&&data.every(Number.isFinite));
  const bytes=new Uint8Array(data.byteLength+scene.brightness.length);
  bytes.set(new Uint8Array(data.buffer));bytes.set(scene.brightness,data.byteLength);
  return {bytes,id,title,theme,n,names:scene.names,counts};
}
function tileBank(pack,atlas,materials){
  const out=new Uint8Array(pack.names.length*4096);
  for(let i=0;i<pack.names.length;i++){
    const name=pack.names[i];
    const actual=materials.get(name);
    if(actual){out.set(actual,i*4096);continue;}
    const wide=/gothic|block|rust|cath|skin/.test(name);
    let scheme=wide?3:pack.theme===3?0:pack.theme;
    let type=1;
    if(/lava|slime/.test(name))type=10;
    else if(/jumppad|launchpad|bounce/.test(name))type=6;
    else if(/teleport/.test(name))type=8;
    else if(/light|lamp|glow/.test(name))type=2;
    else if(/door|cath|gargoyle|lion/.test(name))type=5;
    else if(/grate|beam|grill|chain/.test(name))type=4;
    else if(/rust|pewter|border|support|trim|metal|tin$/.test(name))type=3;
    else if(/floor|stair|clang|diamond/.test(name))type=0;
    else if(/column|panel/.test(name))type=2;
    const start=(scheme*12+type)*4096;
    const target=out.subarray(i*4096,(i+1)*4096);
    target.set(atlas.subarray(start,start+4096));
    // Keep an understated seam on narrow metal trim. Repeating a large
    // wall relief on every arch stone makes a distant enemy hard to see.
    if(type===3){
      const cool=/blue|pewter|tin$/.test(name);
      const ink=cool?[11,12,15,0,6]:[9,8,12,0,11];
      for(let y=0;y<64;y++)for(let x=0;x<64;x++){
        const d=Math.min(x%32,31-x%32,y,63-y);
        const noise=(x*727+y*173+((x+44)*(y+8))*57)%97;
        target[y*64+x]=ink[d===0?3:d===1?2:d<4?1:noise<7?1:noise===33?3:noise<35?4:0];
      }
    }else if(type===6){
      for(let k=0;k<4096;k++)if(target[k]===16)target[k]=11;
    }else if(name.includes('slime')){
      for(let k=0;k<4096;k++)target[k]=({2:5,8:5,7:13,10:3,9:11})[target[k]]??target[k];
    }
  }
  return out;
}
