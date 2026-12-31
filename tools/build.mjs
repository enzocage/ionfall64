import {readFileSync as file,writeFileSync as write} from 'node:fs';
const personal=process.argv.includes('--private');
const levels=personal?JSON.parse(file('build/private/levels.json','utf8')):null;
const output=personal?'dist/private/index.html':'dist/index.html';
const files={};
for(const name of ['game.wasm','c64.wasm','sid.wasm','sam.bin','driver.bin','boot.rom','chargen.bin','ionfall.prg','atlas.bin','cover.bin']){
  files[name]=file('build/'+name).toString('base64');
}
const scripts=names=>names.split(' ').map(n=>file('web/'+n+'.js','utf8')).join('\n');
const worklet=scripts('voice mixer worklet');
const body=scripts('archive material bsp routes levels library ram hardware engine voice mixer audio psid menu gamepad console controls main');
const js="(function(){'use strict';\nconst FILES="+JSON.stringify(files)+";\nconst LOCAL_LEVELS="+JSON.stringify(levels).replaceAll('<','\\u003c')+";\nconst WORKLET="+JSON.stringify(worklet)+";\n"+body+"\n})();";
const notice='<!-- Software Automatic Mouth (c) 1982 Don\'t Ask Software, Mark Barton, C64 source https://github.com/DLehenbauer/c64-sam\nC64 and SID cores from https://github.com/floooh/chips\n'+file('hardware/vendor/LICENSE','utf8')+'--> ';
const html=file('web/template.html','utf8').replace('<head>','<head>\n'+notice).replace('/*STYLE*/',()=>file('web/monitor.css','utf8')).replace('/*SCRIPTS*/',()=>js);
write(output,html);
console.log(output,Buffer.byteLength(html),'bytes, self-contained');
