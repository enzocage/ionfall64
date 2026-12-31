// Indexed drawing tools for hand-authored game art. Coordinates are native
// multicolor pixels, not browser pixels. All fills are opaque VIC colors.
export const palette = [0x000000,0xffffff,0x813338,0x75cec8,0x8e3c97,0x56ac4d,0x2e2c9b,0xedf171,
                        0x8e5029,0x553800,0xc46c71,0x4a4a4a,0x7b7b7b,0xa9ff9f,0x706deb,0xb2b2b2];
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
export function ramp(list, amount, x, y) {
  const pos=Math.max(0,Math.min(list.length-1,amount*(list.length-1)));
  const base=Math.floor(pos);
  return list[base+((pos-base)*16>bayer[(y&3)*4+(x&3)]+0.5?1:0)];
}
export function random(seed=64) {
  return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*(n/4294967296));};
}
export class Art {
  constructor(w,h,c=0) { this.w=w; this.h=h; this.buf=new Uint8Array(w*h).fill(c); }
  get(x,y) { return x>=0 && x<this.w && y>=0 && y<this.h ? this.buf[y*this.w+x] : 16; }
  set(x,y,c) {
    x=Math.round(x); y=Math.round(y);
    if (x>=0 && x<this.w && y>=0 && y<this.h) this.buf[y*this.w+x]=typeof c==='function'?c(x,y):c;
  }
  rect(x,y,w,h,c) {
    for(let i=0;i<h;i++)for(let j=0;j<w;j++)this.set(x+j,y+i,c);
  }
  line(x,y,x2,y2,c) {
    const n=Math.max(Math.abs(x-x2),Math.abs(y-y2),1);
    for(let i=0;i<=n;i++)this.set(x+i*(x2-x)/n,y+i*(y2-y)/n,c);
  }
  path(c,...pairs) {
    for(let i=2;i<pairs.length;i+=2)this.line(...pairs.slice(i-2,i+2),c);
  }
  poly(c,...p) {
    const ys=p.filter((_,i)=>i&1);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++) {
      const xs=[];
      for(let j=0;j<p.length;j+=2) {
        const k=(j+2)%p.length;
        if ((p[j+1]>y)!==(p[k+1]>y)) xs.push(p[j]+(p[k]-p[j])*(y-p[j+1])/(p[k+1]-p[j+1]));
      }
      xs.sort((a,b)=>a-b);
      for(let n=0;n<xs.length;n+=2)
        for(let x=Math.ceil(xs[n]);x<=Math.floor(xs[n+1]);x++)this.set(x,y,c);
    }
    this.path(c,...p,p[0],p[1]);
  }
  oval(cx,cy,rx,ry,c) {
    for(let y=-ry;y<=ry;y++){
      const n=Math.floor(rx*Math.sqrt(Math.max(0,1-y*y/(ry*ry))));
      this.rect(cx-n,cy+y,n*2+1,1,c);
    }
  }
  edge(c=0) {
    const marked=[];
    for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)if(this.get(x,y)===16 &&
      [this.get(x+1,y),this.get(x-1,y),this.get(x,y-1),this.get(x,y+1)].some(v=>v!==16))marked.push(y*this.w+x);
    for(const i of marked)this.buf[i]=c;
  }
  bevel(x,y,w,h,body,light,shade) {
    this.rect(x,y,w,h,body);
    this.path(light,x,y+h-1,x,y,x+w-1,y);
    this.path(shade,x+1,y+h-1,x+w-1,y+h-1,x+w-1,y+1);
  }
  put(pic,dx,dy) {
    for(let y=0;y<pic.h;y++)for(let x=0;x<pic.w;x++){
      const col=pic.get(x,y);
      if(col<16)this.set(x+dx,y+dy,col);
    }
  }
}
