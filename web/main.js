function startConsole(){
  const data=name=>Uint8Array.from(atob(FILES[name]),c=>c.charCodeAt(0));
  const module=name=>new WebAssembly.Module(data(name));
  const gameModule=module('game.wasm');
  const pc=new Computer(module('c64.wasm'),data('boot.rom'),data('chargen.bin'),data('ionfall.prg'));
  const atlas=data('atlas.bin');
  const game=new Engine(gameModule,atlas);
  const audio=new Speakers(gameModule,module('sid.wasm'),data('driver.bin'),data('sam.bin'),WORKLET);
  const app=new Console64(game,pc,audio,data('cover.bin'),atlas.subarray(-1024));
  controls(app);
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
try{startConsole();}catch(e){failure(e);}
