// Convert a user-selected image tile to a VIC-II texture. Alpha is used
// while combining shader layers. A final index of 16 is a cutout.
function decodeTga(b){
  if(b.length<18)throw Error('TGA KOPF');
  const w=b[12]+256*b[13],h=b[14]+256*b[15],size=b[16]/8;
  const rle=b[2]===10||b[2]===11,gray=b[2]===3||b[2]===11;
  if(b[1]||!w||!h||w*h>4194304||![2,3,10,11].includes(b[2])||
    (gray?size!==1:size!==3&&size!==4))throw Error('TGA FORMAT');
  const pixels=new Uint8Array(w*h*4);
  let i=18+b[0],k=0;
  while(k<w*h){
    const header=rle?b[i++]:0;
    const run=(header&127)+1;
    if(k+run>w*h||i+size*(header&128?1:run)>b.length)throw Error('TGA DATEN');
    for(let j=0;j<run;j++,k++){
      const x=b[17]&16?w-1-k%w:k%w;
      const y=b[17]&32?Math.floor(k/w):h-1-Math.floor(k/w);
      const p=(y*w+x)*4;
      pixels[p]=b[gray?i:i+2];pixels[p+1]=b[gray?i:i+1];pixels[p+2]=b[i];
      pixels[p+3]=size===4?b[i+3]:255;
      if(!(header&128)||j+1===run)i+=size;
    }
  }
  return {w,h,pixels};
}
function shrinkTile({w,h,pixels}){
  const small=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const left=x*w>>6,top=y*h>>6,right=Math.max(left+1,(x+1)*w>>6),bottom=Math.max(top+1,(y+1)*h>>6);
    let r=0,g=0,b=0,a=0;
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
      const o=(j*w+i)*4;
      r+=pixels[o];g+=pixels[o+1];b+=pixels[o+2];a+=pixels[o+3];
    }
    const n=(right-left)*(bottom-top),p=(y*64+x)*4;
    small[p]=r/n;small[p+1]=g/n;small[p+2]=b/n;small[p+3]=a/n;
  }
  return small;
}
async function browserTile(b){
  const pic=await createImageBitmap(new Blob([b]),{resizeWidth:64,resizeHeight:64,resizeQuality:'high'});
  const canvas=document.createElement('canvas');
  canvas.width=64;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(pic,0,0);pic.close();
  return ctx.getImageData(0,0,64,64).data;
}

function indexedTile(img,under=null,glow=null,cutout=false){
  const rgb=COLORS.map(c=>[c>>16,(c>>8)&255,c&255]);
  const out=new Uint8Array(4096);
  const dither=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for(let i=0;i<4096;i++){
    const o=i*4;
    if(cutout&&img[o+3]<92){out[i]=16;continue;}
    const alpha=under?img[o+3]/255:1;
    const offset=(dither[(i&3)+((i>>4)&12)]-7.5)*2.1;
    const channel=k=>Math.min(255,Math.max(0,
      (img[o+k]*alpha+(under?.[o+k]||0)*(1-alpha))*1.28+offset+(glow?.[o+k]||0)*.62));
    const r=channel(0),g=channel(1),b=channel(2);
    let best=Infinity;
    for(let j=0;j<16;j++){
      const p=rgb[j];
      const distance=3*(p[0]-r)**2+5*(p[1]-g)**2+2*(p[2]-b)**2;
      if(distance<best){best=distance;out[i]=j;}
    }
  }
  return out;
}

async function shaderLayers(files){
  const result=new Map();
  let total=0;
  for(const [name,get] of files){
    if(!name.endsWith('.shader'))continue;
    const data=await get(1024*1024);
    if((total+=data.length)>8*1024*1024)throw Error('SHADER GRoSSE');
    const words=new TextDecoder().decode(data).toLowerCase().replace(/\/\/[^\n]*/g,'').match(/[{}]|[^\s{}]+/g)||[];
    let depth=0,shader='',layers=[];
    for(let i=0;i<words.length;i++){
      const part=words[i];
      if(part==='{'){depth++;continue;}
      if(part==='}'){
        if(depth===1&&shader)result.set(shader,layers);
        depth=Math.max(0,depth-1);
      }else if(!depth){shader=part;layers=[];}
      else if(['map','clampmap','qer_editorimage'].includes(part)&&words[i+1]?.startsWith('textures/')){
        layers.push(words[i+1].replace(/\.(tga|png|jpe?g)$/,''));
      }
    }
  }
  return result;
}
async function loadTiles(files,names,decoder=browserTile){
  const material=new Map(),layers=await shaderLayers(files);
  const sources=new Set();
  const read=async n=>{
    for(const ext of ['.tga','.jpg','.png','.jpeg']){
      const get=files.get(n+ext);
      if(!get)continue;
      const data=await get(16*1024*1024);
      const pixels=ext==='.tga'?shrinkTile(decodeTga(data)):await decoder(data);
      sources.add(n+ext);
      return pixels;
    }
    return null;
  };
  for(const name of names){
    let base=await read(name),under=null,glow=null;
    if(name==='textures/tim/blue_flagbase'||name==='textures/tim/red_flagbase'){
      base=await read('textures/tim/flagbase');
      under=await read('textures/tim/swirl_'+(name.includes('blue')?'blue':'red'));
    }else if(name==='textures/tim/rconcrete_ow')under=await read('textures/tim/proto_zzztred');
    else if(name==='textures/tim/redmetalsupport2fline')glow=await read(name+'_glow');
    else if(name==='textures/tim/symbol_redlt1')glow=await read(name+'_mask');
    if(!base)for(const alt of layers.get(name)||[]){
      base=await read(alt);
      if(base)break;
    }
    if(base)material.set(name,indexedTile(base,under,glow,/grate|chain|fence|banner/.test(name)));
  }
  return {material,sources};
}
