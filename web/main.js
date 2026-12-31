async function startConsole(){
  const data=name=>Uint8Array.from(atob(FILES[name]),c=>c.charCodeAt(0));
  const module=name=>new WebAssembly.Module(data(name));
  const gameModule=module('game.wasm');
  const pc=new Computer(module('c64.wasm'),data('boot.rom'),data('chargen.bin'),data('ionfall.prg'));
  const atlas=data('atlas.bin');
  const game=new Engine(gameModule,atlas);
  await installMaps(game,pc.reu,LOCAL_LEVELS);
  const audio=new Speakers(gameModule,module('sid.wasm'),data('driver.bin'),data('sam.bin'),WORKLET);
  const app=new Console64(game,pc,audio,data('cover.bin'),atlas.subarray(-1024));
  controls(app);
  const requested=location.hash.slice(1).toUpperCase();
  if(requested==='CTF'||requested==='1FLAG'){
    const across=MAPS.indexOf('Q3TOURNEY6_CTF');
    app.cfg.map=across>=0?across:3;
    app.cfg.mode=requested==='CTF'?4:5;
    app.switchTo('setup');
  }else if(MAPS.includes(requested)||requested==='ARENA'){
    if(MAPS.includes(requested))app.cfg.map=MAPS.indexOf(requested);
    app.switchTo('setup');
  }
  if(location.hash==='#intro')app.boot(false);
  if(location.hash==='#boot')app.boot(false,true);
  function paint(now){
    try{
      app.update(now);
      requestAnimationFrame(paint);
    }catch(err){failure(err);}
  }
  paint(performance.now());
}
function failure(err){
  console.error(err);
  const el=document.getElementById('failure');
  el.textContent='?SYSTEM ERROR\n\n'+String(err.message||err)+'\n\nBitte Seite neu laden.';
  el.hidden=false;
}
startConsole().catch(failure);
