class Speakers {
  constructor(game,board,driver,sam,worklet){
    this.args={game,board,driver,sam};
    this.worklet=worklet;
    this.ctx=null;
    this.failed=false;
    this.pending=[];
    this.meters=[0,0,0,0];
  }
  receive(data){
    if(data.levels)this.meters=data.levels;
    if(data.error)this.onError?.(data.error);
  }
  async open(){
    if(this.failed)return;
    if(this.ctx){
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
      return;
    }
    try{
      const ctx=this.ctx=new AudioContext({latencyHint:'interactive'});
      ctx.resume().catch(()=>{});
      if(ctx.audioWorklet){
        const url=URL.createObjectURL(new Blob([this.worklet],{type:'text/javascript'}));
        try{
          await ctx.audioWorklet.addModule(url);
          this.node=new AudioWorkletNode(ctx,'quad-sid',{numberOfInputs:0,numberOfOutputs:1,
            outputChannelCount:[2],processorOptions:this.args});
          this.node.port.onmessage=e=>this.receive(e.data);
          this.node.onprocessorerror=()=>this.onError?.('SID FEHLER');
          this.send=msg=>this.node.port.postMessage(msg);
        }catch(error){console.warn('AudioWorklet',error);}
        finally{URL.revokeObjectURL(url);}
      }
      if(!this.node){
        const rack=new SidRack(this.args.game,this.args.board,this.args.driver,ctx.sampleRate,this.args.sam);
        rack.report=data=>this.receive(data);
        this.node=ctx.createScriptProcessor(1024,0,2);
        this.node.onaudioprocess=e=>rack.fill(e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1));
        this.send=msg=>rack.message(msg);
      }
      this.node.connect(ctx.destination);
      this.send({mix:this.mix??[.3,.7],style:this.style??1});
      for(const msg of this.pending)this.send(msg);
      this.pending=[];
    } catch (e) {
      this.failed=true;
      console.warn('Kein Audiogerät',e);
    }
  }
  post(data){
    if(this.send)this.send(data);
    else if(this.ctx&&!this.failed&&this.pending.length<12)this.pending.push(data);
  }
  levels(cfg,play,silent=false){
    this.mix=cfg.muted||silent?[0,0]:[cfg.music*(play?.047:.079),cfg.effects*.094];
    this.style=cfg.muted||silent?0:cfg.voice;
    if(this.send)this.send({mix:this.mix,style:this.style});
  }
  event(id,level=.67){
    this.post({sounds:[id,0,level]});
  }
}
