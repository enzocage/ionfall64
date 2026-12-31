// Intersect each static convex brush with the vertical line through a
// walkable sample. Account for the player's width and clearance above it.
function mapSpatial(scene){
  const pitch=1.15,buckets=new Map();
  const bin=x=>Math.floor(x/pitch);
  const key=(x,z)=>x+z*65536;
  let cells=0;
  for(const hull of scene.hulls){
    const [x0,,z0,x1,,z1,,,,mover]=hull;
    if(mover)continue;
    for(let x=bin(x0-1);x<=bin(x1+1);x++)for(let z=bin(z0-1);z<=bin(z1+1);z++){
      const index=key(x,z);
      qcheck(++cells<=3200000);
      if(!buckets.has(index))buckets.set(index,[]);
      buckets.get(index).push(hull);
    }
  }
  function column(x,z,r=.39,height=1.84,at=null){
    const intervals=[];
    outer: for(const h of buckets.get(key(bin(x),bin(z)))||[]){
      if(x+r<=h[0]||x-r>=h[3]||z+r<=h[2]||z-r>=h[5])continue;
      let min=h[1]-height,max=h[4],slope=1;
      for(let j=h[6]+6;j<h[6]+h[7];j++){
        const [nx,ny,nz,d]=scene.planes[j];
        const dy=d+(Math.abs(nx)+Math.abs(nz))*r-Math.min(0,ny*height)-nx*x-nz*z;
        if(ny>.0001){
          if(dy/ny<max){max=dy/ny;slope=ny;}
        }else if(ny<-.0001){min=Math.max(min,dy/ny);}
        else if(dy<0)continue outer;
        if(min>=max)continue outer;
      }
      if(at!==null){
        if(at>min+.002&&at<max-.002)return false;
      }else intervals.push([min,max,slope]);
    }
    if(at!==null)return true;
    const floors=[];
    for(const [,hi,ny] of intervals){
      if(ny<.63||intervals.some(([lo,top])=>lo<hi-.002&&top>hi+.002))continue;
      if(!floors.some(y=>Math.abs(y-hi)<.01))floors.push(hi);
    }
    return floors;
  }
  function ground([x,y,z],r=.39,h=1.84){
    return Math.max(...column(x,z,r,h).filter(level=>level<y+.5));
  }
  return {column,ground};
}
function compileEntities(scene,bsp){
  const {entities,models}=bsp,{ground}=mapSpatial(scene);
  const starts=[],drops=[],pads=[],gates=[];
  const camera=entities.find(e=>e.classname==='info_player_intermission');
  const target=e=>entities.find(t=>t.targetname&&t.targetname===e.target&&t.origin);
  const classOf={weapon_rocketlauncher:2,weapon_railgun:3,weapon_shotgun:1,weapon_lightning:3,
    weapon_grenadelauncher:2,weapon_plasmagun:1,weapon_bfg:2,item_quad:6,item_health:4,
    item_health_large:4,item_health_mega:4,item_health_small:4,item_armor_combat:5,item_armor_body:5,
    ammo_slugs:3,ammo_rockets:2,ammo_shells:1};
  const spawns=entities.filter(e=>e.classname==='info_player_deathmatch');
  if(spawns.length<6){
    const byTeam=t=>entities.filter(e=>e.classname==='team_CTF_'+t+'player'||e.classname==='team_CTF_'+t+'spawn');
    const blue=byTeam('blue'),red=byTeam('red');
    for(let i=0;i<Math.max(blue.length,red.length);i++){
      if(blue[i])spawns.push(blue[i]);
      if(red[i])spawns.push(red[i]);
    }
    if(blue.length&&red.length)spawns.push(spawns.shift());
  }
  function spawnAt(ent){
    const p=qorigin(ent.origin),y=ground(p);
    if(!Number.isFinite(y))return;
    if(y>=p[1]-2.7)p[1]=y+.003;
    else p[1]-=.72;
    return [...p,heading(ent)];
  }
  for(const e of spawns){
    const start=spawnAt(e);
    if(start)starts.push(start);
  }
  for(const ent of entities){
    const kind=ent.classname;
    if(Object.hasOwn(classOf,kind)&&ent.origin){
      const p=qorigin(ent.origin),y=ground(p,.11,.34);
      if(isFinite(y)&&!(ent.spawnflags&1))p[1]=y+.005;
      else p[1]-=.3;
      // The same origin may hold distinct FFA and team variants.
      const modes=(+ent.notfree?0:1)|(+ent.notteam?0:2);
      const wait=Number(ent.wait)||0;
      const delay=wait<0?-1:Math.round(Math.min(wait,3600)*120);
      if(modes)drops.push([...p,classOf[kind],modes,delay]);
    }
    if(!['trigger_push','trigger_teleport','trigger_hurt'].includes(kind))continue;
    const model=models[Number(ent.model?.slice(1))];
    if(!model)continue;
    const {lo,hi}=model,p=middleOf(lo,hi),end=target(ent);
    if(kind==='trigger_hurt'){
      scene.hazards.push([...lo,...hi,Math.min(4096,Math.max(1,+ent.dmg||5))]);
    }else if(kind==='trigger_teleport'&&end){
      const exit=spawnAt(end);
      if(exit){
        p[1]=lo[1];
        gates.push([...p,...exit,...lo,...hi]);
      }
    }else if(kind==='trigger_push'&&end){
      const dest=qorigin(end.origin),rise=dest[1]-p[1];
      if(rise<.05)continue;
      const t=Math.sqrt(2*rise/25),kick=[(dest[0]-p[0])/t,25*t,(dest[2]-p[2])/t];
      p[1]=lo[1];
      pads.push([...p,...kick,...lo,...hi]);
    }
  }
  qcheck(starts.length>0&&drops.length>0);
  const view=qorigin(camera?.origin||spawns[0].origin),look=camera&&target(camera);
  const ray=look?vecSub(qorigin(look.origin),view):[0,0,1];
  scene.camera=[...view,Math.atan2(ray[0],ray[2]),Math.atan2(ray[1],Math.hypot(ray[0],ray[2]))];
  const bases=[];
  for(const team of ['blue','red']){
    const base=entities.find(e=>e.classname==='team_CTF_'+team+'flag');
    if(!base)continue;
    const at=qorigin(base.origin),floor=ground(at,.14,.4);
    if(isFinite(floor))at[1]=floor+.005;
    bases.push(at);
  }
  Object.assign(scene,{starts,drops,pads,gates,bases});
}

function compileRoutes(scene){
  const {column}=mapSpatial(scene);
  const pts=scene.starts.concat(scene.drops,scene.pads,scene.gates);
  let lo=pts[0].slice(0,3),hi=lo;
  for(const p of pts){lo=vecMin(lo,p);hi=vecMax(hi,p);}
  const x0=Math.floor(lo[0])-6,z0=Math.floor(lo[2])-6;
  const w=Math.ceil(hi[0])-x0+7,h=Math.ceil(hi[2])-z0+7;
  qcheck(w>0&&h>0&&w*h<70000);
  const grid=Array.from({length:w*h},()=>[]),nodes=[];
  for(let i=0;i<grid.length;i++){
    const x=i%w+x0,z=Math.floor(i/w)+z0;
    for(const y of column(x,z,.43)){
      if(y<lo[1]-4||y>hi[1]+3)continue;
      if(scene.hazards.some(q=>x>q[0]&&x<q[3]&&z>q[2]&&z<q[5]&&y+.7>q[1]&&y<q[4]+.08))continue;
      const node={p:[x,y,z],i,id:nodes.length,edges:[]};
      grid[i].push(node);nodes.push(node);
    }
  }
  qcheck(nodes.length>0&&nodes.length<65535);
  function near(p){
    let best=Infinity,index=0;
    for(const n of nodes){
      const d=distsq(n.p,p);
      if(d<best){best=d;index=n.id;}
    }
    return index;
  }
  const inReach=(p,q,k)=>p[0]>q[k]-.18&&p[0]<q[k+3]+.18&&p[2]>q[k+2]-.18&&p[2]<q[k+5]+.18&&p[1]<q[k+4]+.2&&p[1]>q[k+1]-1.68;
  // Project ballistic arcs until the first reachable deck on descent.
  // Connecting the apex to a nearby ledge can link a pad straight back
  // into a second launcher on the wrong side of an orbital arena.
  const touch=new Map();
  function landing(pad){
    const t=pad[4]/25;
    let last=pad[1]+.5*pad[4]*t;
    for(let k=1;k<360;k++){
      const time=t+k/80,x=pad[0]+pad[3]*time,z=pad[2]+pad[5]*time;
      const y=pad[1]+(pad[4]-12.5*time)*time;
      const chained=scene.pads.find(q=>q!==pad&&inReach([x,y,z],q,6));
      if(chained)return near(chained);
      const level=column(x,z).filter(h=>h<=last+.09&&h>=y-.05);
      if(level.length)return near([x,Math.max(...level),z]);
      last=y;
    }
    return near([pad[0]+pad[3]*t*1.95,pad[1],pad[2]+pad[5]*t*1.95]);
  }
  for(const {p,i,edges} of nodes){
    const gate=scene.gates.find(g=>inReach(p,g,7));
    const pad=scene.pads.find(g=>inReach(p,g,6));
    if(gate){edges.push(near(gate.slice(3,6)));continue;}
    if(pad){
      if(!touch.has(pad))touch.set(pad,landing(pad));
      edges.push(touch.get(pad));
      continue;
    }
    for(const k of [-1,1,-w,w,-w-1,-w+1,w-1,w+1]){
      const other=grid[i+k];
      if(!other?.length)continue;
      let best=-1,dy=-Infinity;
      for(const node of other){
        const q=node.p,d=q[1]-p[1];
        if(d>1.3||d< -32||d<=dy||Math.abs(q[0]-p[0])>1.1)continue;
        // Reject routes that cut through a handrail or drop through the
        // solid edge of an overpass into a room on the lower storey.
        const mid=middleOf(p,q),top=Math.max(p[1],q[1]);
        if(!column(mid[0],mid[2],.385,1.84,top+.035))continue;
        if(d<-.55&&!column(q[0],q[2],.39,1.84,p[1]+.01))continue;
        if(d>.55&&!column(p[0],p[2],.39,1.84,q[1]+.01))continue;
        if(Math.abs(k)===w+1||Math.abs(k)===w-1){
          const ground=column(mid[0],mid[2],.37);
          if(!ground.some(v=>v<=top+.57&&v>=Math.min(p[1],q[1])-.6))continue;
        }
        best=node.id;dy=d;
      }
      if(best>=0)edges.push(best);
    }
  }
  scene.nav=nodes.map(n=>[...n.p,n.edges.length,...n.edges,...Array(8-n.edges.length).fill(0)]);
}
