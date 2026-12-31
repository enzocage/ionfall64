// Q3 IBSP v46 to the Blood renderer's metre-based, Y-up coordinate system.
// Geometry, UVs and lighting come from the selected map. No VM, sound,
// command strings or external file paths are loaded into the game.
const SCALE=32;
const vec3=(x,y,z)=>[-y/SCALE,z/SCALE,x/SCALE];
const qorigin=s=>vec3(...(s||'0 0 0').trim().split(/\s+/).map(Number));
const vecAdd=(a,b)=>a.map((x,k)=>x+b[k]);
const vecSub=(a,b)=>a.map((x,k)=>x-b[k]);
const vecMul=(a,r)=>a.map(x=>x*r);
const middleOf=(lo,hi)=>vecMul(vecAdd(lo,hi),.5);
const vecMin=(a,b)=>a.map((x,k)=>Math.min(x,b[k]));
const vecMax=(a,b)=>a.map((x,k)=>Math.max(x,b[k]));
const distsq=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
const heading=e=>-(+e.angle||0)*Math.PI/180;
function qcheck(ok){if(!ok)throw Error('BSP DATEN');}
function mapFile(raw){
  qcheck(raw.length>=144&&raw.length<=32*1024*1024);
  const a=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
  const int=i=>a.getInt32(i,true),real=i=>a.getFloat32(i,true);
  qcheck(int(0)===0x50534249&&int(4)===46);
  const lumps=Array.from({length:17},(_,i)=>{
    const start=int(8+i*8),n=int(12+i*8);
    qcheck(start>=0&&n>=0&&start+n<=raw.length);
    return raw.subarray(start,start+n);
  });
  const str=new TextDecoder('latin1');
  function table(id,size,max,read){
    const len=lumps[id].length/size;
    qcheck(Number.isInteger(len)&&len<=max);
    return Array.from({length:len},(_,k)=>read(int(8+id*8)+k*size));
  }
  const pos=i=>vec3(real(i),real(i+4),real(i+8));
  const shaders=table(1,72,4096,i=>({name:str.decode(raw.subarray(i,i+64)).split('\0')[0].toLowerCase(),surface:int(i+64),content:int(i+68)}));
  const planes=table(2,16,131072,i=>[-real(i+4),real(i+8),real(i),real(i+12)/SCALE]);
  const models=table(7,40,2048,i=>({
    lo:vecMin(pos(i),pos(i+12)),hi:vecMax(pos(i),pos(i+12)),ff:int(i+24),nf:int(i+28),fb:int(i+32),nb:int(i+36)
  }));
  const brush=table(8,12,65536,i=>[int(i),int(i+4),int(i+8)]);
  const sides=table(9,8,524288,i=>int(i));
  const points=table(10,44,262144,i=>[...pos(i),real(i+12)*64,real(i+16)*64,real(i+20)*128,real(i+24)*128]);
  const indices=table(11,4,1048576,int);
  const faces=table(13,104,65536,i=>({tex:int(i),type:int(i+8),v:int(i+12),n:int(i+16),first:int(i+20),
    ni:int(i+24),light:int(i+28),w:int(i+96),h:int(i+100)}));
  qcheck(models.length&&points.length&&faces.length&&lumps[0].length<=1024*1024);
  const entities=Array.from(str.decode(lumps[0]).matchAll(/\{([^{}]*)\}/g),m=>
    Object.fromEntries(Array.from(m[1].matchAll(/"([^"]+)"\s*"([^"]*)"/g),v=>[v[1],v[2]])));
  const light=lumps[14];
  qcheck(light.length%49152===0);
  const brightness=new Uint8Array(light.length/3);
  for(let i=0;i<brightness.length;i++){
    const r=light[3*i],g=light[3*i+1],b=light[3*i+2];
    brightness[i]=Math.round((r*3+g*5+b*2+Math.max(r,g,b)*4)/14);
  }
  return {shaders,planes,models,brush,sides,points,indices,faces,entities,brightness};
}

// One shared indexing scheme for the render triangle tree and the convex
// collision brush tree. An invisible node can be skipped with a single jump.
function makeTree(items,fanout){
  const tree=[],ordered=[];
  function divide(batch){
    let lo=batch[0].lo,hi=batch[0].hi;
    for(const item of batch){lo=vecMin(lo,item.lo);hi=vecMax(hi,item.hi);}
    const node=[...lo,...hi,0,ordered.length,0];
    tree.push(node);
    if(batch.length<=fanout){
      node[8]=batch.length;
      for(const item of batch)ordered.push(item.record);
    }else{
      const dim=vecSub(hi,lo),axis=dim.indexOf(Math.max(...dim));
      batch.sort((a,b)=>a.lo[axis]+a.hi[axis]-b.lo[axis]-b.hi[axis]);
      const mid=batch.length>>1;
      divide(batch.slice(0,mid));divide(batch.slice(mid));
    }
    node[6]=tree.length;
  }
  qcheck(items.length>0);
  divide(items);
  return {tree,ordered};
}

function patchMesh(face,point,add,emit){
  // Each quadratic patch spans 3x3 controls. Adjacent patches share an edge.
  const {w,h}=face;
  qcheck(w>=3&&h>=3&&(w&1)&&(h&1)&&w*h===face.n&&w*h<=16384);
  const steps=3,curve=t=>[(1-t)**2,2*t*(1-t),t*t];
  for(let y=0;y+2<h;y+=2)for(let x=0;x+2<w;x+=2){
    let last;
    for(let v=0;v<=steps;v++){
      const row=[],fv=curve(v/steps);
      for(let u=0;u<=steps;u++){
        const fu=curve(u/steps),p=[0,0,0,0,0,0,0];
        for(let l=0;l<3;l++)for(let k=0;k<3;k++){
          const src=point(x+k+(y+l)*w),weight=fu[k]*fv[l];
          for(let j=0;j<7;j++)p[j]+=src[j]*weight;
        }
        row.push(add(p));
        if(u&&v){
          emit(last[u-1],row[u-1],last[u]);
          emit(last[u],row[u-1],row[u]);
        }
      }
      last=row;
    }
  }
}

function compileSurface(bsp){
  const {points,indices,faces,shaders,planes,sides,brush,models,entities,brightness}=bsp;
  const vertices=[],faces3d=[],walls=[],convex=[],names=[],hazards=[],torches=[],movers=[];
  const selected=[[models[0],[0,0,0],0,[0,0,0]]];
  for(const ent of entities){
    if(!/^\*\d+$/.test(ent.model)||!['func_door','func_bobbing','func_static','func_button'].includes(ent.classname))continue;
    const model=models[+ent.model.slice(1)];
    qcheck(model);
    const origin=qorigin(ent.origin);
    let id=0,travel=[0,0,0];
    if(ent.classname==='func_door'||ent.classname==='func_bobbing'){
      const lo=vecAdd(model.lo,origin),hi=vecAdd(model.hi,origin);
      const bob=ent.classname==='func_bobbing',angle=+ent.angle||0;
      const axis=bob?(ent.spawnflags&1?2:ent.spawnflags&2?0:1):angle<0?1:angle%180===0?2:0;
      const sign=angle===90||angle===180||angle===-2?-1:1;
      const displacement=bob?(+ent.height||32)/SCALE:sign*Math.max(.1,hi[axis]-lo[axis]-(+ent.lip||8)/SCALE);
      const period=bob?(+ent.speed||4):Math.abs(displacement)*SCALE/(+ent.speed||400);
      travel[axis]=Math.abs(displacement);
      const delta=[0,0,0];delta[axis]=displacement;
      const kind=bob?1:ent.targetname?2:0;
      id=movers.push([...lo,...hi,...delta,kind,Math.max(1,period*120),+ent.phase||0]);
    }
    selected.push([model,origin,id,travel]);
  }
  for(const [model,origin,mover,travel] of selected){
    qcheck(model.ff>=0&&model.ff+model.nf<=faces.length&&model.fb>=0&&model.fb+model.nb<=brush.length);
    for(let j=model.fb;j<model.fb+model.nb;j++){
      const [first,n,shader]=brush[j],mask=shaders[shader]?.content;
      const hazard=mask&24;
      if(!(mask&0x10001)&&!hazard)continue;
      qcheck(first>=0&&n>=6&&n<=256&&first+n<=sides.length);
      const lo=[-Infinity,-Infinity,-Infinity],hi=[Infinity,Infinity,Infinity],start=convex.length;
      for(let k=0;k<n;k++){
        const plane=planes[sides[first+k]];
        qcheck(plane);
        const [x,y,z,offset]=plane,d=offset+x*origin[0]+y*origin[1]+z*origin[2];
        if(k<6)for(let axis=0;axis<3;axis++){
          if(plane[axis]===1)hi[axis]=d;
          if(plane[axis]===-1)lo[axis]=-d;
        }
        if(!hazard)convex.push([x,y,z,d]);
      }
      qcheck([...lo,...hi].every(n=>Math.abs(n)<16384));
      if(hazard){hazards.push([...lo,...hi,mask&8?35:13]);continue;}
      walls.push({lo:vecSub(lo,travel),hi:vecAdd(hi,travel),record:[...lo,...hi,start,n,mask&1?1:0,mover]});
    }
    for(let j=model.ff;j<model.ff+model.nf;j++){
      const f=faces[j],shader=shaders[f.tex],name=shader?.name;
      qcheck(shader&&f.v>=0&&f.v+f.n<=points.length);
      if(f.type===4||shader.surface&0x84||/skies\/|common\/clip|fog|\/beam|\/zap_scroll|\/dust/.test(name))continue;
      const point=k=>points[f.v+k];
      if(name.includes('flame')&&f.n){
        const p=point(0).slice(0,3);
        if(torches.length<200&&!torches.some(q=>distsq(q,p)<1.9))torches.push(p);
        continue;
      }
      let mat=names.indexOf(name);
      if(mat<0)mat=names.push(name)-1;
      const id=f.light>=0&&f.light*16384<brightness.length?f.light:-1;
      const effect=/liquids/.test(name)?1:/_light|lamp|bounce|jumppad|launchpad|flagbase|teleport|light[0-9]/.test(name)?2:0;
      const add=v=>{
        qcheck(vertices.length<500000);
        return vertices.push([v[0]+origin[0],v[1]+origin[1],v[2]+origin[2],v[3],v[4],v[5],v[6]])-1;
      };
      const emit=(a,b,c)=>{
        qcheck(faces3d.length<450000&&vertices[a]&&vertices[b]&&vertices[c]);
        const p=vertices[a].slice(0,3),q=vertices[b],r=vertices[c];
        const lo=vecMin(vecMin(p,q),r),hi=vecMax(vecMax(p,q),r);
        faces3d.push({lo:vecSub(lo,travel),hi:vecAdd(hi,travel),record:[a,b,c,mat,id,effect,mover]});
      };
      if(f.type===2)patchMesh(f,point,add,emit);
      else if(f.type===1||f.type===3){
        qcheck(f.first>=0&&f.ni%3===0&&f.first+f.ni<=indices.length);
        const offset=vertices.length;
        for(let k=0;k<f.n;k++)add(point(k));
        for(let k=f.first;k<f.first+f.ni;k+=3)emit(offset+indices[k],offset+indices[k+1],offset+indices[k+2]);
      }
    }
  }
  const screen=makeTree(faces3d,20),collision=makeTree(walls,6);
  return {vertices,tris:screen.ordered,draw:screen.tree,planes:convex,hulls:collision.ordered,solid:collision.tree,
    movers,names,hazards,torches,brightness};
}
