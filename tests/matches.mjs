import assert from 'node:assert/strict';

function script(i) {
  const turn=.017*Math.cos(i/73), pitch=.011*Math.sin(i/61);
  const flags=6+(i%225<13?1:0);
  const weapon=i%273===0 ? [4,2,3,-1,1,5][Math.floor(i/273)%6] : 0;
  return [flags,weapon,turn,pitch,Math.cos(i/430),Math.sin(i/103)];
}
export function matches(game,board,replay,firstMap,lastMap) {
  const time=performance.now();
  let frames=0,ticks=0;
  for(let map=firstMap;map<lastMap;map++)for(let mode=0;mode<6;mode++) {
    const skill=(map+mode)%3;
    const params=[map,mode,skill,5,mode===1?99:5,0xf00dcafe+map*3+mode];
    game.start(...params);
    replay.start(params);
    const first=game.stats();
    assert.equal(first[2],mode===1||mode===3?2:6);
    assert.equal(first[10],mode===2?3:0);
    let winner=-1,soundCount=0;
    for(let i=0;i<36000 && winner<0;i++){
      const cmd=script(i);
      if(mode===3)cmd.push(script(i+820));
      replay.record(...cmd);
      winner=game.tick(...cmd);
      assert.ok(winner>=-1 && (winner<first[2]||winner===6));
      if(i%79===0){
        const s=game.stats();
        assert.equal(s[0],i+1);
        assert.ok(s[8]>=0 && s[8]<=125 && s[9]>=0 && s[9]<=125);
        if(map<6)assert.ok(s[13]>=(map===4?-1000:map===5?-35:0) && s[13]<2400 && Math.max(Math.abs(s[12]),Math.abs(s[14]))<(map===4?2250:1900));
        else {
          for(const v of s.slice(12,15))assert.ok(Math.abs(v)<400000,'outside BSP');
          if(mode>=4){
            assert.ok(s[32]>=0&&s[33]>=0&&s[32]<=params[4]&&s[33]<=params[4]);
            for(const who of s.slice(34,37))assert.ok(who>=0&&who<=6);
          }
        }
        if(mode===2)assert.equal(s[10],3);
        const screen=game.draw((i>>>4)%4);
        assert.equal(screen.byteLength,10000);
        assert.ok(screen.subarray(0,7040).some(x=>x>0));
        assert.ok(screen.subarray(7040,8000).some(x=>x>0));
        assert.ok(screen.subarray(9000).every(x=>x<=15));
        ++frames;
      }
      if(i%3===0){
        const fx=game.sounds();
        soundCount+=fx.length/3;
        for(let j=0;j<fx.length;j+=3) {
          assert.ok(fx[j]>=1 && (fx[j]<=22||fx[j]>=32&&fx[j]<=84));
          assert.ok(Math.abs(fx[j+1])<=1.00001 && fx[j+2]>=0 && fx[j+2]<1.2);
        }
      }
    }
    const end=game.stats(), screen=game.draw().slice();
    assert.ok(winner>=0 && soundCount>0 && end[4]>0);
    assert.ok(end[0]===36000 || (mode>=4?end[32+winner]:end[16+winner*2])>=params[4]);
    assert.equal(end[0],replay.count);
    ticks+=replay.count;
    // Replay deliberately omits all intermediate draws and sound requests.
    // Random effects, positions, state and packed bytes must still agree.
    game.start(...replay.params);
    for(let i=0;i<replay.count;i++){
      assert.equal(replay.play(game,i),i===replay.count-1?winner:-1);
    }
    assert.deepEqual(game.stats(),end);
    assert.deepEqual(game.draw(),screen);
    console.log('Map',map,'mode',mode,'winner',winner,'at tick',end[0],'- replay matches');
  }
  assert.ok(board.banks.has(0x10000) && !board.banks.has(0));
  const banks=[...board.banks.keys()].filter(k=>k>=65536).length;
  assert.ok(banks<=22);
  console.log(2*ticks,'ticks,',frames,'sampled renders,',banks,'high RAM banks,',
              Math.round(performance.now()-time),'ms');
}
