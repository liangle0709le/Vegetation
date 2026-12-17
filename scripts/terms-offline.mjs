import {classroomBuild as build} from './classroom-inputs.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const file=process.argv[2];
if(!file)throw Error('Provide an output path');
const js=await build({entryPoints:['src/atlas/terms.js'],bundle:true,write:false,format:'iife',charset:'utf8',minify:true,target:'es2020'});
let html=await readFile('terms.html','utf8');
for(const name of ['atlas','terms']){
 let css=await readFile('src/atlas/'+name+'.css','utf8');
 if(name==='terms')css=css.replace('./cereals.webp','data:image/webp;base64,'+(await readFile('src/atlas/cereals.webp')).toString('base64'));
 html=html.replace('<link rel="stylesheet" href="./src/atlas/'+name+'.css">',()=>'<style>'+css+'</style>');
}
html=html.replaceAll('./atlas.html','Atlas.html').replaceAll('./index.html','School.html').replace('./facilities.html','Facilities.html');
await writeFile(file,html.replace('<script type="module" src="./src/atlas/terms.js"></script>',()=>'<script>'+js.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>'));

