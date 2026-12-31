import {Art,ramp} from './pixels.mjs';

export const suits=[[2,10,7],[5,13,1],[4,14,3],[6,3,1],[8,7,10]];
export function robot(id,back,phase){
  const [base,lit,visor]=suits[id], s=new Art(32,56,16);
  const hop=phase%2;
  const foot=[0,3,0,-3][phase];
  for(const k of [-1,1]){
    const x=16+k*5, l=foot*k, h=50-Math.max(0,l);
    s.poly(11,x-4,27,x+4,27,x+3+l,40,x+l+3,h,x+l-4,h,x+l-3,40);
    s.poly(base,x-4,32,x+3,32,x+3+l,40,x+l-3,40);
    s.path(lit,x-3,32,x-2+l,38,x+l+2,38);
    s.bevel(x+l-3,39,7,6,base,lit,0);
    s.bevel(x+l-3,45,7,h-43,11,12,0);
    s.bevel(x+l-4,h,8,4,0,lit,0);
    s.rect(x+l-3,h+1,6,2,11);
  }
  s.bevel(9,24,14,9,11,0,0);
  s.rect(10,28,12,3,0);
  s.rect(14,28,4,3,15);
  s.poly(base,6,14+hop,11,11,21,11,26,14+hop,22,26,17,28,11,26);
  s.path(lit,7,14,13,13,16,16,20,13,25,14);
  s.path(0,8,18,16,21,23,18);
  s.poly(11,10,23,16,25,21,22,21,26,15,28,11,26);
  if(back){
    s.bevel(11,14,10,12,11,12,0);
    s.rect(14,15,4,9,0);
    for(let i=0;i<3;i++)s.rect(14,16+3*i,4,1,lit);
  }else{
    s.rect(15,18,3,2,visor);
    s.rect(13,23,6,1,0);
  }
  for(const k of [-1,1]){
    const x=16+k*10;
    s.bevel(x-3,15,7,13,11,0,0);
    s.bevel(x-3,24+k*foot,7,8,base,lit,0);
    s.rect(x-2,30+k*foot,5,4,0);
    s.poly(base,x-4,15+hop,x-2,12+hop,x+2,12+hop,x+4,15+hop,x+3,20+hop,x-4,20+hop);
    s.path(lit,x-4,17+hop,x-2,13+hop,x+2,13+hop,x+3,14+hop);
    s.rect(x-2,18+hop,5,2,lit);
    s.rect(x-1,15+hop,3,2,1);
  }
  s.bevel(10,3+hop,12,11,base,lit,0);
  s.rect(12,2+hop,8,2,lit);
  s.rect(13,2+hop,4,1,1);
  if (!back) {
    s.rect(11,6+hop,10,6,0);
    s.rect(11,7+hop,10,2,visor);
    s.rect(12,7+hop,5,1,1);
    s.rect(14,10+hop,4,4,11);
    s.rect(15,10+hop,2,2,15);
    s.poly(0,4,23,19,19,23,22,13,28,4,30);
    s.poly(12,5,23,18,20,20,21,10,25,5,25);
    s.bevel(4,21,8,9,11,15,0);
    s.rect(5,22,5,6,0);s.rect(6,23,3,4,visor);
  } else s.bevel(12,6+hop,8,5,11,0,0);
  s.edge();
  return s;
}

export function pickup(id){
  const s=new Art(20,24,16);
  const [cold,hot]=[[6,3],[8,7],[2,10],[6,3],[2,10],[5,13],[4,3],[8,7]][id];
  if(id===4){
    s.bevel(1,6,18,16,cold,1,0);
    s.bevel(6,2,8,5,0,15,0);
    s.rect(2,7,16,13,hot);
    s.rect(8,8,4,11,1);
    s.rect(5,12,10,4,1);
  }else if(id===5){
    s.poly(cold,1,5,9,2,18,5,17,15,10,22,3,16);
    s.path(1,1,5,9,2,18,5);
    s.poly(hot,4,7,10,4,16,7,14,15,10,19,5,14);
    s.poly(cold,9,5,9,17,5,13,5,8);
  }else if(id===6){
    s.poly(1,9,1,18,11,10,22,1,12);
    s.poly(hot,9,3,16,11,10,20,3,12);
    s.poly(cold,10,5,14,11,9,17,5,12);
    s.rect(8,9,3,6,1);
  }else if(id===7){
    s.oval(10,12,9,11,10);s.oval(10,12,7,9,7);s.oval(9,10,4,6,1);
  }else{
    s.bevel(2,4,16,17,cold,15,0);
    s.rect(3,5,14,14,0);
    s.rect(3,5,14,1,hot);
    s.rect(3,18,14,1,hot);
    if(id===2) {
      s.poly(hot,9,7,12,10,12,14,14,17,6,17,7,14,7,10);
      s.rect(8,10,2,5,1);
    }else if(id===3){
      s.poly(hot,12,6,6,12,10,12,8,17,14,10,10,10);
    }else{
      for (let x=5;x<15;x+=4) {
        s.rect(x,9,3,7,hot);s.rect(x+1,7,1,4,1);s.rect(x,14,3,1,8);
      }
    }
  }
  s.edge();
  return s;
}

export function weapon(i){
  const s=new Art(96,72,16);
  const p=(...args)=>s.poly(...args);
  const l=(...args)=>s.path(...args);
  const metal=(x,y)=>ramp([11,12,15,12,11],(x-28)/40,x,y);
  const [ink,shade,light]=[[3,6,14],[7,2,8],[10,2,8],[13,5,3]][i];
  // Gauntlets, knuckles and the two shadowed side rails.
  for(const side of [-1,1]){
    const mirror=(c,...pts)=>p(c,...pts.map((v,k)=>k%2?v:48+v*side));
    mirror(0,13,31,20,35,23,42,23,49,32,55,42,71,10,71);
    mirror(11,14,34,19,37,22,43,21,52,29,55,40,71,12,71);
    mirror(12,18,37,20,40,20,48,17,47);
    mirror(shade,20,52,30,57,38,70,25,68);
    mirror(light,21,54,30,58,33,63,29,61);
    for(let j=0;j<4;j++)mirror(0,18,52+j*4,24,55+j*4,26,58+j*4,19,55+j*4);
  }
  if(i===0){
    p(0,42,3,53,3,57,8,62,34,63,59,32,59,39,9);
    p(12,43,4,52,4,56,8,58,28,38,28,40,8);
    l(1,41,9,44,5,51,5,54,7);
    p(11,43,9,53,9,56,29,40,29);
    s.rect(45,5,6,19,0);
    s.rect(47,6,2,13,3);
    for(let j=0;j<4;j++){
      const y=10+j*5;
      for(const x of [40-(j>>1),52+(j>>1)]){
        s.rect(x,y,5,3,0);s.rect(x+1,y+1,3,1,15);
      }
    }
    p(0,36,23,41,19,54,19,60,24,66,55,30,55);
    p(metal,37,24,41,20,54,20,59,24,61,37,35,37);
    p(0,42,23,53,23,55,38,40,38);
    s.bevel(44,16,8,11,11,15,0);
    s.rect(45,17,6,5,0);s.rect(46,19,4,2,3);
    s.rect(45,26,6,7,6);
    s.rect(47,26,2,7,3);
  }else if(i===1){
    for(const x of [38,57]){
      const dx=x<48?-1:1;
      p(0,x-6,9,x+6,9,x+9+dx*4,40,x-10+dx*4,40);
      p(11,x-5,10,x+5,10,x+8+dx*4,39,x-9+dx*4,39);
      p(12,x-4,10,x+1,10,x+2+dx*4,39,x-7+dx*4,39);
      s.oval(x,10,6,4,0);s.oval(x,10,5,3,12);
      s.rect(x-4,9,6,2,15);
      for(let j=0;j<4;j++){
        const cy=12+j*4;
        s.rect(x-6-j%2+dx*j,cy,13+j,2,0);
        s.rect(x-5+dx*j,cy,5,1,7);
      }
    }
    s.bevel(30,26,36,15,2,10,0);
    s.rect(34,28,28,4,0);
    s.rect(37,29,22,2,8);
    s.bevel(44,21,8,13,11,15,0);
    s.rect(46,22,4,5,7);
  }else if(i===2){
    s.oval(48,22,17,19,0);s.oval(48,22,16,18,12);s.oval(48,23,15,17,11);
    l(1,35,14,39,8,44,6,52,6,55,7);
    p(2,34,14,41,9,55,9,62,14,68,43,28,43);
    for(let j=0;j<3;j++){
      const v=11+j*7;
      l(0,31-j,v+9,38,v+1,42,v,54,v,59,v+1,65+j,v+9);
      l(10,32-j,v+9,39,v+2,42,v+1,54,v+1,59,v+3);
    }
    s.bevel(42,14,12,23,0,11,0);
    s.rect(45,16,6,16,8);s.rect(47,16,3,16,7);
    s.bevel(30,31,36,9,11,12,0);
    for(let j=0;j<5;j++)p(7,32+6*j,37,36+6*j,32,38+6*j,32,34+6*j,37);
  }else{
    for(const side of [-1,1]) {
      const t=(c,...pts)=>p(c,...pts.map((v,k)=>k%2?v:48+v*side));
      t(0,4,3,10,3,21,36,18,49,7,42);
      t(6,5,4,8,4,19,35,13,39);
      t(3,5,5,6,5,14,35,11,35);
      for(let j=0;j<5;j++){
        const y=10+j*5;
        const x=6+j;
        t(11,x,y,x+6,y-2,x+7,y,x,y+3);
        t(15,x,y,x+5,y-2,x+6,y-1,x,y+1);
      }
    }
    s.oval(48,28,9,12,0);s.oval(48,28,8,10,5);
    s.oval(48,28,6,9,13);s.oval(48,27,3,7,1);
  }
  // Armored receiver, deep perspective with a milled-out power gauge.
  const y=i===2?39:33;
  p(0,31,y+5,37,y,59,y,65,y+5,74,71,22,71);
  p(11,32,y+6,38,y+1,58,y+1,64,y+6,71,71,25,71);
  p(12,33,y+5,38,y+1,58,y+1,63,y+5,62,y+8,33,y+8);
  l(15,33,y+6,38,y+2,57,y+2,61,y+5);
  for(const side of [-1,1]){
    const t=(c,...pts)=>p(c,...pts.map((v,k)=>k%2?v:48+v*side));
    t(0,10,y+5,15,y+10,20,70,10,70);
    t(shade,11,y+9,14,y+11,18,69,12,69);
    t(light,12,y+11,13,y+11,16,65,15,64);
    for(let j=0;j<3;j++){
      const py=y+10+6*j;
      t(0,13+j,py,15+j,py+2,16+j,py+4,13+j,py+2);
    }
    t(12,17,y+14,18,y+16,23,70,21,70);
  }
  p(0,38,y+4,58,y+4,59,69,37,69);
  p(11,39,y+6,57,y+6,58,65,38,65);
  s.bevel(40,y+7,16,11,0,12,0);
  for(let n=0;n<5;n++)s.rect(42+n*3,y+9,2,6,ink);
  s.rect(43,y+9,1,6,1);
  for(let n=0;n<3;n++)s.rect(41,y+19+n*3,14,2,0);
  s.edge();
  return s;
}

export function burst() {
  const s = new Art(32,32,16);
  s.poly(8,16,0,18,10,25,4,22,13,31,9,25,20,30,24,21,23,19,31,9,30,10,23,0,24,7,17,2,8,12,12);
  s.poly(7,16,4,18,14,25,9,22,16,28,14,23,21,17,24,11,24,5,20,12,19,7,13,14,15);
  s.oval(16,19,4,8,1);
  return s;
}

export function flag(team,frame){
  const a=new Art(24,44,16);
  const [ink,shade,rim]=[[14,6,3],[10,2,7],[1,12,7]][team];
  a.oval(5,41,4,2,0);
  a.rect(3,3,4,38,0);
  a.rect(4,4,2,37,11);
  a.rect(4,4,1,37,15);
  a.oval(4,3,2,2,rim);
  a.set(4,2,1);
  for(let x=6;x<23;x++){
    const wave=Math.sin((x-6)*.46-frame*1.57),y=6+Math.round(wave*2);
    a.rect(x,y,1,18,0);a.rect(x,y+1,1,16,wave<0?shade:ink);
    a.set(x,y+1,rim);
    a.set(x,y+15,rim);
    const v=Math.floor(Math.abs(14-x)*1.5);
    if(v<=5){a.set(x,y+8-v,1);a.set(x,y+8+v,1);}
  }
  a.edge();
  return a;
}
