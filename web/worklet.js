class QuadSid extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const {game,board,driver,sam}=options.processorOptions;
    this.rack=new SidRack(game,board,driver,sampleRate,sam);
    this.rack.report=data=>this.port.postMessage(data);
    this.port.onmessage=e=>this.rack.message(e.data);
  }
  process(inputs,outputs){
    this.rack.fill(outputs[0][0],outputs[0][1]);
    return true;
  }
}
registerProcessor('quad-sid',QuadSid);
