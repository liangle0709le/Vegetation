import {classroomBuild as build} from './classroom-inputs.mjs';
import {readFile,writeFile,readdir} from 'node:fs/promises';
const file=process.argv[2];
if(!file)throw Error('Provide an output path');
const js=await build({entryPoints:['src/atlas/facilities.js'],bundle:true,write:false,format:'iife',charset:'utf8',minify:true,target:'es2020'});
const packed={};
for(const name of await readdir('public/facilities')){
  if(name.endsWith('.json.gz'))packed[name.slice(0,-8)]=(await readFile('public/facilities/'+name)).toString('base64');
}
let html=await readFile('facilities.html','utf8');
for(const css of ['atlas','houses']){
 const content=await readFile('src/atlas/'+css+'.css','utf8');
 html=html.replace('<link rel="stylesheet" href="./src/atlas/'+css+'.css">',()=>'<style>'+content+'</style>');
}
const inline='<script type="application/json" id="packed">'+JSON.stringify(packed)+'</script><script>'+js.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>';
html=html.replace('./index.html','School.html').replace('./terms.html','Terms.html').replace('./atlas.html','Atlas.html').replace('<script type="module" src="./src/atlas/facilities.js"></script>',()=>inline);
await writeFile(file,html);
