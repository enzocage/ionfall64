// Hand-stressed S.A.M. phonemes, scheduling priority and an English caption.
// Match cues 38–69 are selected by Blood. The boot sequence supplies 32–37.
const VOX={
  32:['AY4AXN FAO4L. SIH4KSTIY FOHR.',4,'Ionfall sixty-four'],
  33:['G EH4T REH4DIY.',5,'Get ready'],
  34:['THRIY4.',8,'Three'],
  35:['TUW4.',8,'Two'],
  36:['WAH4N.',8,'One'],
  37:['FAY3T.',9,'Fight!'],
  38:['THRIY4 FRAE4GZ LEHFT.',7,'Three frags left'],
  39:['TUW4 FRAE4GZ LEHFT.',7,'Two frags left'],
  40:['WAH4N FRAE4G LEH4FT.',8,'One frag left'],
  41:['FERS4T STRAY4K.',3,'First strike'],
  42:['YUW4 TEY4K DHAX LIY4D.',4,'You take the lead'],
  43:['LIY4D LAO4ST.',4,'Lead lost'],
  44:['TAY4D FAOR FER4ST.',3,'Tied for first'],
  45:['DAH4BUL STRAY4K.',4,'Double strike'],
  46:['THRIY4 IHN AX ROW4.',4,'Three in a row'],
  47:['AHNSTAA4PAXBUL.',5,'Unstoppable'],
  48:['SHAAR4P SHUW4TER.',3,'Sharpshooter'],
  49:['EH4R STRAY4K.',3,'Air strike'],
  50:['DAYREH4KT /HIH4T.',3,'Direct hit'],
  51:['AY4AXN KAOR. AA4NLAYN.',3,'Ion core online'],
  52:['KAO4R DIH4SCHAA5RJD.',1,'Core discharged'],
  53:['FAY4ND KAH4VER.',1,'Find cover'],
  54:['VIH4KTERIY.',10,'Victory!'],
  55:['AXRIY4NAX LAO4ST.',10,'Arena lost'],
  56:['DRAO4.',10,'Draw'],
  57:['PLEY4ER WAH4N WIH4NZ.',10,'Player one wins'],
  58:['PLEY4ER TUW4 WIH4NZ.',10,'Player two wins'],
  59:['PLEY4ER WAH4N LIY4DZ.',3,'Player one leads'],
  60:['PLEY4ER TUW4 LIY4DZ.',3,'Player two leads'],
  61:['TUW4 MIH4NIHTS.',5,'Two minutes'],
  62:['WAH4N MIH4NIHT.',5,'One minute'],
  63:['THER4TIY SEH4KAXNDZ.',5,'Thirty seconds'],
  64:['TEH4N SEH4KAXNDZ.',6,'Ten seconds'],
  65:['FAY4V.',8,'Five'],
  66:['FAO4R.',8,'Four'],
  67:['AXKYEH4RAXSIY.',3,'Accuracy!'],
  68:['RIY4TAXRN TUW BEY4S.',1,'Return to base'],
  69:['WAA4RP.',1,'Warp']
};
const SAM_GAIN=.20;
const VOICES=[null,[72,64,128,128],[63,88,121,122],[61,58,136,137]];

class Voice {
  constructor(chip,image){
    this.s=chip;
    if(image.length!==0x2820)throw Error('S.A.M. image');
    const mem=new Uint8Array(chip.memory.buffer);
    mem.set(image,chip.sam_image());
    this.line=mem.subarray(chip.sam_line(),chip.sam_line()+256);
    this.style=1;
    this.level=SAM_GAIN;
    this.reset();
  }
  reset(){
    this.s.sam_stop();
    this.current=0;
    this.delay=0;
    this.next=0;
  }
  set(style){
    const gain=style?SAM_GAIN:0;
    if(style!==this.style||!gain)this.reset();
    this.style=style;
    this.level=gain;
  }
  begin(id){
    const text=VOX[id][0];
    for(let i=0;i<text.length;i++)this.line[i]=text.charCodeAt(i);
    const [speed,pitch,throat,mouth]=VOICES[this.style];
    const short=(id>=34&&id<=37)||id===65||id===66;
    this.s.sam_say(text.length,short?Math.min(speed,58):speed,pitch,throat,mouth);
    this.current=id;
    this.delay=short?2:24;
    this.next=0;
  }
  call(id,preview=false){
    if(!this.style||!this.level||!VOX[id])return;
    if(preview)this.reset();
    const priority=VOX[id][1];
    if(!this.s.sam_active()&&!this.delay){this.begin(id);return;}
    const now=VOX[this.current]?.[1]||0;
    if(priority>=8||priority>=now+3){
      this.begin(id);
    }else if(priority>=3&&id!==this.current&&priority>=(VOX[this.next]?.[1]||0)){
      this.next=id;
    }
  }
  poll(){
    if(this.s.sam_active())return;
    if(this.delay>0){this.delay--;return;}
    this.current=0;
    if(this.next)this.begin(this.next);
  }
}
