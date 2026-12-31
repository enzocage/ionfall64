import {Art,ramp,random} from './pixels.mjs';

// Each material is authored at 64x64 directly in the VIC-II palette.
function stone(seed,wall){
  const rnd=random(seed);
  const a=new Art(64,64,0);
  const rows=wall?6:4, columns=wall?3:4;
  for(let j=0;j<rows;j++){
    const y=Math.floor(j*64/rows), h=Math.floor((j+1)*64/rows)-y;
    for(let i=-1;i<columns;i++){
      const left=i+(wall?j%2*.5:0);
      const x=Math.floor(left*64/columns), w=Math.floor((left+1)*64/columns)-x;
      const body=rnd(5)===0?9:11;
      a.bevel(x,y,w,h,body,wall?12:15,0);
      if(!wall)a.path(12,x+1,y+h-2,x+1,y+1,x+w-2,y+1);
      const n=rnd(3);
      if(n===0)a.path(0,x+6,y,x+8,y+3,x+7,y+6,x+12,y+7);
      if(n===1)a.path(12,x+5,y+h-3,x+6,y+h-4,x+11,y+h-4);
      for(let k=0;k<11;k++)a.set(x+1+rnd(w-2),y+1+rnd(h-2),rnd(4)?body:rnd(3)?12:0);
      a.set(x,y,0);
    }
  }
  if(!wall) {
    for(let i=0;i<64;i+=16){
      a.poly(0,i,25,i+5,32,i,39,i-5,32);
      a.poly(9,i,27,i+3,32,i,37,i-3,32);
    }
    a.poly(0,32,15,49,32,32,49,15,32);
    a.path(8,16,32,32,16,48,32,32,48,16,32);
    a.path(10,21,32,32,21,43,32);
    a.path(8,21,32,32,43,43,32);
    a.poly(8,32,24,38,32,32,40,26,32);
    a.poly(9,32,27,36,32,32,37,28,32);
  }
  return a;
}

function stained(){
  const a=stone(412,true);
  for(const [x,w,c] of [[5,54,0],[7,50,12],[9,46,9],[11,42,0]]){
    const y=Math.round((x-5)*.8);
    a.poly(c,x,63,x,22+y,x+6,10+y,32,0+y,x+w-6,10+y,x+w,22+y,x+w,63);
  }
  for(const sign of [-1,1]){
    for(let x=14;x<32;x+=4)for(let y=24;y<58;y+=6){
      const u=32+sign*(x-32);
      const v=y+((x&4)?2:0);
      const color=[4,6,14,2,10,3][(y/6+(x>>2))%6];
      a.poly(color,u,v-3,u+2,v,u,v+3,u-2,v);
    }
    a.path(8,32,5,32+sign*14,13,32+sign*20,24,32+sign*20,58);
    a.rect(32+sign*10,26,2,33,0);
  }
  for(let r=16;r>=1;r-=2)a.oval(32,23,r,r,[7,8,2,0,10,0,8,0][r/2-1]);
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6;
    a.line(32,23,32+14*Math.cos(t),23+14*Math.sin(t),0);
    a.line(32+8*Math.cos(t+.26),23+8*Math.sin(t+.26),32+13*Math.cos(t+.26),23+13*Math.sin(t+.26),i%2?7:10);
  }
  a.oval(32,23,6,6,0);
  a.poly(7,32,16,34,21,39,23,34,25,32,30,30,25,25,23,30,21);
  a.oval(32,23,2,2,1);
  a.poly(0,27,40,32,34,37,40,37,58,27,58);
  a.poly(10,30,42,32,38,34,42,32,53);
  a.bevel(5,57,54,6,11,15,0);
  a.rect(7,60,50,1,8);
  return a;
}

function rib(){
  const a=new Art(64,64);
  for(let i=0;i<5;i++){
    const x=i*13-1;
    a.bevel(x,1,13,62,9,12,0);
    a.rect(x+1,4,2,55,8);
    a.rect(x+4,4,5,55,11);
    a.rect(x+8,4,1,55,12);
    for(let y=8;y<55;y+=11)a.path(0,x+1,y+1,x+6,y+5,x+11,y+1);
  }
  for(const y of [0,56]) {
    a.bevel(0,y,64,8,8,10,0);
    for(let x=7;x<64;x+=11)a.oval(x,y+3,3,2,9);
  }
  a.poly(0,16,9,32,3,48,9,48,41,32,60,16,41);
  a.poly(2,19,10,32,6,45,10,45,40,32,56,19,40);
  a.path(10,19,10,32,6,45,10,45,39,32,55,19,39,19,10);
  a.poly(7,32,11,36,26,43,29,36,32,32,49,28,32,21,29,28,26);
  a.poly(2,32,19,34,28,38,29,34,30,32,39,30,30,26,29,30,28);
  return a;
}

function trim(){
  const a=new Art(64,64);
  for(let x=0;x<64;x+=16) {
    a.bevel(x,0,16,62,11,15,0);
    a.poly(0,x+1,24,x+8,7,x+15,24,x+15,51,x+8,58,x+1,51);
    a.poly(8,x+4,25,x+8,14,x+12,25,x+8,53);
    a.poly(9,x+5,26,x+8,19,x+11,26,x+8,41);
    a.rect(x+7,27,2,5,7);
  }
  for(const y of [0,57])a.bevel(0,y,64,6,9,10,0);
  return a;
}

function portal(){
  const a=new Art(64,64,16);
  a.oval(32,32,31,31,0);
  a.oval(32,32,29,30,14);
  a.oval(32,32,27,28,3);
  a.oval(32,32,25,27,(x,y)=>{
    const dx=x-32,dy=y-32;
    const wave=Math.atan2(dy,dx)*3+Math.sqrt(dx*dx+dy*dy)*.64;
    return [0,6,14,3,1,3,14,6][Math.floor(wave*1.27)&7];
  });
  a.oval(32,32,7,9,0);
  a.oval(32,32,3,5,1);
  for(let i=0;i<14;i++){
    const x=32+Math.round(28*Math.cos(i*.449)),y=32+Math.round(29*Math.sin(i*.449));
    a.oval(x,y,2,2,0);
    a.oval(x,y,1,1,1);
  }
  return a;
}

function liquid(flow){
  const a=new Art(64,64,2),rnd=random(flow?26:243);
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const x=i*Math.PI/32,y=j*Math.PI/32;
    const wave=flow?Math.sin(7*x+1.6*Math.sin(y+Math.sin(3*x)))+.3*Math.cos(3*y)+.72*Math.cos(10*x):
      Math.sin(2*y+Math.cos(3*x))+.6*Math.sin(6*x+Math.sin(4*y))+.44*Math.cos(5*y-2*x)+.39*Math.cos(8*y+x);
    a.set(i,j,ramp([9,2,8,10,7,1],(wave+2.03)/4.3,i,j));
    if(rnd(96)===0)a.set(i,j,7);
  }
  if(flow)for(let i=0;i<64;i+=16)a.rect(i,0,2,64,9);
  return a;
}

function hull(){
  const a=new Art(64,64,6);
  for(let i=0;i<64;i+=32)for(let j=0;j<64;j+=32){
    a.bevel(i,j,32,32,6,14,0);
    a.poly(11,i+3,j+4,i+20,j+4,i+28,j+12,i+28,j+27,i+12,j+27,i+3,j+18);
    a.path(15,i+3,j+17,i+3,j+4,i+20,j+4,i+27,j+11);
    a.path(0,i+12,j+26,i+27,j+26,i+27,j+12);
    a.rect(i+6,j+7,14,2,0);
    a.rect(i+6,j+8,11,1,3);
    for(let n=0;n<3;n++)a.line(i+14+4*n,j+15,i+11+4*n,j+20,0);
    a.rect(i+28,j+2,2,2,1);
  }
  return a;
}

function furnace(){
  const a=new Art(64,64,9);
  a.bevel(0,0,64,64,11,12,0);
  a.bevel(3,3,58,56,8,10,0);
  a.bevel(6,5,52,52,0,9,12);
  for(let y=12;y<54;y+=10)for(let x=10;x<56;x+=7) {
    a.rect(x,y,4,8,2);
    a.rect(x,y+1,2,4,10);
  }
  for(let i=0;i<4;i++)a.oval(32,31,25-3*i,25-3*i,[0,8,7,0][i]);
  for(let i=0;i<8;i++){
    const u=i*.7854, pt=(r,t)=>[32+Math.round(r*Math.sin(t)),31+Math.round(r*Math.cos(t))];
    a.poly(i%2?8:10,...pt(5,u),...pt(15,u+.3),...pt(15,u+.95),...pt(8,u+.67));
  }
  a.oval(32,31,7,7,0);
  a.oval(32,31,4,4,7);
  return a;
}

export function materials(theme,base){
  const t=base.slice();
  if(theme===3) {
    t[0]=stone(32,false);t[1]=stone(105,true);t[2]=rib();t[3]=trim();
    t[4]=stone(12,false);t[5]=rib();
  }
  if(theme===4)t[0]=hull();
  if(theme===5)t[5]=furnace();
  return [...t,portal(),theme===3?stained():furnace(),liquid(false),liquid(true)];
}

export function horizon(theme){
  const a=new Art(512,200),rnd=random(678+theme);
  const orbit=theme===4;
  const storm=theme===3;
  const steps=orbit?[0,0,6,6,14,4,6,0,0]:storm?[0,0,6,4,2,10,8]:[0,2,9,8,2,10,7];
  a.rect(0,0,512,200,(x,y)=>ramp(steps,(y+8*Math.cos(x*.054)+(orbit?25*Math.cos(x*.0245):2))/(orbit?225:112),x,y));
  for(let i=0;i<1160;i++){
    const x=rnd(512),y=rnd(orbit?200:105);
    a.set(x,y,[15,6,14,3,1][rnd(5)]);
    if(i%61===0){
      a.rect(x-1,y,3,1,14);a.rect(x,y-2,1,5,14);a.set(x,y,1);
    }
  }
  if(orbit){
    for(const [u,v,r] of [[37,82,39],[300,51,13],[219,164,43]]){
      const texture=r===39?[1,3,14,6,0]:[7,10,4,6,0];
      const band=(front)=>{
        for(let x=-80;x<80;x++)for(let y=-7;y<8;y++){
          const dx=Math.cos(.43)*x,dy=y-Math.sin(.43)*x;
          const d=Math.hypot(dx/(r*1.72),y/6);
          if(d>.96||d<.69||front!==(y>0))continue;
          a.set(u+dx,v+dy*1.64,d>.9?15:d>.82?14:d>.79?0:3);
        }
      };
      if(r===39)band(false);
      a.oval(u,v,r,r*2,(x,y)=>{
        const dx=(x-u)/r,dy=(y-v)/(r*2);
        const limb=Math.sqrt(Math.max(0,1-dx*dx-dy*dy));
        const wave=.073*Math.sin(22*(dy+.16*dx*dx))+.08*Math.sin(37*dy+dx*3);
        if(limb<.2&&dx+dy<0)return 1;
        return ramp(texture,.61+.43*dx+.39*dy+wave-.14*limb,x,y);
      });
      if(r===39)band(true);
    }
    for(let i=0;i<140;i++){
      const x=rnd(512),y=rnd(200),s=1+rnd(4);
      if(Math.abs(x-37)<52&&y<138)continue;
      a.poly(0,x,y,x+s,y-2*s,x+2*s,y-s,x+s,y+s);
      a.line(x,y,x+s,y-2*s,11);
    }
    return a;
  }
  for(const x of [18,266,404]){
    const y=x===18?54:51, r=storm?15:19;
    a.oval(x,y,r,2*r,(u,v)=>ramp(storm?[15,3,14]:[1,7,10],(v-y+2*r)/(r*4),u,v));
    if(storm)a.oval(x+6,y-6,r-3,2*r-5,6);
  }
  for(let i=0;i<165;i++){
    const x=rnd(512),y=56+rnd(48),w=4+rnd(24);
    a.poly(storm?(i%2?6:2):(i%2?9:2),x,y,x+w/2|0,y-3,x+w,y-2,x+w+10,y-4,x+w,y+1);
  }
  for(let i=0;i<62;i++){
    const x=rnd(512),y=56+rnd(41),w=3+rnd(8);
    a.rect(x,y,w,106,0);
    if(storm)a.poly(0,x-1,y,x+(w>>1),y-23,x+w+1,y);
    else a.rect(x-1,y-3,w+2,4,11);
    a.rect(x+1,y+2,1,4,7);
    a.rect(x+1,y+9,1,3,8);
  }
  return a;
}

export function flame(step){
  const a=new Art(16,32,16);
  const x=[5,8,11,7][step], y=[5,1,3,7][step];
  a.poly(2,2,25,1,17,5,21,4,11,x,y,x+1,12,10,16,13,9,13,19,15,16,14,25,9,28,5,28);
  a.poly(8,3,25,3,21,6,23,6,17,x+1,y+5,9,17,11,21,12,16,12,25,9,27,6,27);
  a.poly(7,4,25,5,22,6,24,7,17,9,21,10,24,11,22,11,26,6,27);
  a.poly(1,6,26,8,22,9,26);
  a.rect(2,27,12,2,0);
  a.rect(3,27,10,1,12);
  a.rect(5,29,6,3,0);
  a.rect(5,29,2,3,11);
  a.set((step*3+12)%13,9-step*2,7);
  a.set((step*5+5)%14,6-step,8);
  return a;
}
