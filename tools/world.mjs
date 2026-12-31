import {Art,ramp,random} from './pixels.mjs';

// Each arena has a distinct alloy, light strips, hazards and sky.
const scheme = [
  {dark:11, mid:12, cold:6, rim:14, neon:3, shadow:2, paint:8, lamp:7},
  {dark:6, mid:14, cold:11, rim:15, neon:13, shadow:6, paint:14, lamp:3},
  {dark:11, mid:12, cold:9, rim:8, neon:7, shadow:2, paint:10, lamp:7},
  {dark:11, mid:12, cold:9, rim:8, neon:7, shadow:2, paint:10, lamp:7},
  {dark:11, mid:15, cold:6, rim:14, neon:3, shadow:4, paint:14, lamp:1},
  {dark:11, mid:12, cold:9, rim:8, neon:10, shadow:2, paint:8, lamp:7}
];
export function tiles(theme) {
  const rnd=random(theme+117);
  const {dark,mid,cold,rim,neon,shadow,paint,lamp}=scheme[theme];
  const floor=new Art(64,64,0);
  for (const x of [0,32]) for(const y of [0,32]) {
    floor.bevel(x+1,y+1,31,31,(u,v)=>((u+v)%2&&rnd(13)===1)?0:dark,mid,0);
    for(let i=0;i<5;i++){
      floor.line(x+25+i,y+2,x+29,y+6-i,0);
      floor.line(x+2,y+25+i,x+6-i,y+29,0);
    }
    floor.rect(x+3,y+3,2,2,0);
    floor.rect(x+27,y+27,2,2,0);
    floor.rect(x+6,y+6,10,1,mid);
    if(x===y){
      floor.rect(x+9,y+27,14,4,0);
      floor.rect(x+11,y+28,10,1,rim);
      floor.rect(x+12,y+29,7,1,neon);
    }
  }
  floor.rect(29,29,7,7,0);
  floor.rect(31,31,3,3,mid);

  const wall=new Art(64,64,0);
  wall.bevel(0,0,64,64,dark,mid,0);
  wall.bevel(2,3,60,55,cold,rim,0);
  wall.rect(5,5,54,51,0);
  for(const x of [6,34]){
    wall.bevel(x,6,24,49,dark,mid,0);
    wall.bevel(x+2,9,20,19,mid,15,11);
    for(let j=0;j<4;j++)wall.rect(x+5,12+j*4,14,2,0);
    wall.poly(0,x+1,31,x+23,31,x+23,40,x+10,53,x+1,53);
    wall.poly(cold,x+2,33,x+21,33,x+21,40,x+10,51,x+2,51);
    wall.path(rim,x+3,48,x+3,34,x+19,34);
    wall.rect(x+6,38,7,2,neon);
  }
  wall.rect(29,0,5,64,0);
  wall.rect(30,3,3,52,shadow);
  wall.rect(31,6,1,45,paint);
  wall.rect(2,58,60,3,0);
  wall.rect(8,59,48,1,neon);
  for(let i=0;i<10;i++)wall.rect(i*7,58,2,3,0);

  const column=new Art(64,64,0);
  for(let x=0;x<64;x+=8)column.bevel(x,0,7,64,cold,dark,0);
  column.bevel(7,2,50,59,dark,mid,0);
  column.bevel(12,4,40,55,shadow,paint,0);
  column.rect(16,6,32,51,0);
  column.rect(18,6,28,51,(x,y)=>ramp([shadow,paint,shadow],(x-18)/28,x,y));
  for(let k=0;k<6;k++){
    const y=6+k*9;
    column.poly(0,19,y,32,y+4,45,y,45,y+3,32,y+7,19,y+3);
    column.path(lamp,19,y+1,32,y+5,45,y+1);
    column.path(paint,20,y+4,32,y+8,44,y+4);
  }
  for(const x of [9,53])column.rect(x,7,2,47,neon);
  for(const y of [0,59]) {
    column.bevel(0,y,64,5,dark,mid,0);
    column.rect(21,y+2,22,1,lamp);
  }

  const hazard=new Art(64,64,0);
  hazard.bevel(0,1,64,62,dark,mid,0);
  hazard.rect(0,10,64,44,0);
  hazard.rect(0,14,64,36,(x,y)=>((x+(y>>1))%16)<8?paint:0);
  hazard.rect(0,14,64,4,(x,y)=>((x+(y>>1))%16)<8?lamp:0);
  for(const x of [0,60])hazard.bevel(x,3,4,58,dark,mid,0);
  for(const y of [6,54])hazard.rect(5,y,54,2,mid);

  const grille=new Art(64,64,0);
  for(let y=0;y<64;y+=16) {
    grille.bevel(1,y,62,15,dark,mid,0);
    for(let x=4;x<61;x+=6)grille.rect(x,y+3,4,10,0);
    grille.rect(16,y+2,28,1,rim);
  }
  grille.rect(0,0,3,64,paint);
  grille.rect(60,0,3,64,paint);

  const seal=new Art(64,64,dark);
  seal.bevel(2,1,60,62,shadow,mid,0);
  seal.bevel(6,4,52,56,0,paint,0);
  for(let i=0;i<8;i++){
    seal.rect(10,i*7+6,44,1,cold);
    seal.rect(i*7+8,5,1,52,cold);
  }
  seal.oval(32,32,21,22,shadow);
  seal.oval(32,32,19,20,paint);
  seal.oval(32,32,17,18,0);
  seal.poly(paint,32,7,39,23,53,20,32,55,12,20,25,23);
  seal.poly(0,32,15,36,26,43,24,32,46,21,24,28,26);
  seal.poly(lamp,32,18,35,29,32,38,29,29);
  seal.path(lamp,14,21,32,53,51,21);
  const pad=new Art(64,64,16);
  pad.oval(32,32,31,31,0);
  pad.oval(32,32,30,30,neon);
  pad.oval(32,32,26,26,cold);
  pad.oval(32,32,21,21,0);
  for(const y of [15,25,35]){
    pad.poly(neon,16,y+9,32,y,48,y+9,48,y+13,32,y+4,16,y+13);
    pad.path(1,17,y+9,32,y+1,47,y+9);
  }
  const shade=new Art(64,64,16);
  shade.oval(32,32,31,31,(x,y)=>(x+y)%3===1?16:0);
  return [floor,wall,column,hazard,grille,seal,pad,shade];
}

export function skyline(theme){
  const sky=new Art(512,200);
  const rnd=random(642+theme);
  const gradients=[[0,0,6,4,2,10,8],[0,6,6,14,3,15,14],[0,0,2,4,10,8,2]];
  const sun=[[7,10,2],[1,3,14],[7,10,8]][theme];
  sky.rect(0,0,512,142,(x,y)=>ramp(gradients[theme],(y-12)/119,x,y));
  for(let i=0;i<580;i++){
    const x=rnd(512),y=rnd(91);
    sky.set(x,y,[15,14,1,3][rnd(4)]);
    if(i%27===0){sky.rect(x,y-2,1,5,15);sky.rect(x-1,y,3,1,1);}
  }
  for(const x of [27,314]){
    const y=x===27?70:60;
    const rx=x===27?21:13;
    sky.oval(x,y,rx+2,rx*2+2,sun[2]);
    sky.oval(x,y,rx,rx*2,(px,py)=>ramp(sun,(py-y+rx*2)/(rx*4),px,py));
    if(theme!==1) {
      for(let j=0;j<6;j++){
        const py=y+1+j*6;
        sky.rect(x-rx-1,py,rx*2+3,1+(j>>1),(px,yy)=>ramp(gradients[theme],(yy-12)/119,px,yy));
      }
    } else {
      sky.oval(x+6,y-2,rx-2,rx*2-3,6);
    }
  }
  for(let i=0;i<65;i++) {
    const x=rnd(512), y=68+rnd(41), w=7+rnd(21);
    sky.poly(i%3===0?2:6,x,y,x+w,y-2,x+w+8,y-5,x+w+19,y-4,x+w,y+1);
  }
  for(let l=0;l<3;l++){
    let h=92+l*11;
    for(let x=0;x<512;x++) {
      h=Math.min(114+l*8,Math.max(76+l*10,h+rnd(9)-4));
      const y=h+Math.round(9*Math.cos(x*0.082));
      sky.rect(x,y,1,200-y,[6,11,0][l]);
      if(l===1&&rnd(5)===0)sky.rect(x,y,1,4,12);
    }
  }
  for(let i=0;i<44;i++) {
    const x=rnd(512),y=76+rnd(44),w=4+rnd(9);
    sky.rect(x,y,w,161-y,0);
    sky.rect(x+2,y-6,1,8,0);
    sky.set(x+2,y-7,10);
    for(let j=1;j<12;j++)if(rnd(2))sky.rect(x+1,y+3*j,w-3,1,rnd(2)?14:2);
  }
  return sky;
}
