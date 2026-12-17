import {packWheat} from './wheat-pack.mjs';
import {classroomBuild as build} from './classroom-inputs.mjs';
import {photos as photoFiles} from './published-assets.mjs';
import {readFile,writeFile} from 'node:fs/promises';

const file=process.argv[2];
if(!file)throw new Error('Provide output HTML path');
const js=await build({
  entryPoints:['src/atlas/viewer.js'],bundle:true,write:false,
  format:'iife',charset:'utf8',minify:true,target:'es2020',
});
const data=async path=>(await readFile(path)).toString('base64');
const compact=process.argv.includes('--compact');
let markup=(await readFile('atlas.html','utf8'))
  .replace('<link rel="stylesheet" href="./src/atlas/atlas.css">','<style>'+await readFile('src/atlas/atlas.css','utf8')+'</style>')
  .replace('./index.html','School.html').replace('./terms.html','Terms.html').replace('./facilities.html','Facilities.html')
  .replace('./index.html#wheat','School.html#wheat');
let inline='';
if(compact){
 markup=markup.replace('<html ','<html data-shared-wheat ');
}else{
 markup=markup.replace('./atlas/field.jpg','data:image/jpeg;base64,'+await data('public/atlas/field.jpg'))
  .replace('./atlas/wheat.png','data:image/png;base64,'+await data('public/atlas/wheat.png'));
const photos={};
for(const f of photoFiles){
  photos[f.split('/').at(-1).slice(0,-5)]='data:image/webp;base64,'+await data('public/'+f);
}
inline='<script type="application/json" id="photos">'+JSON.stringify(photos)+'</script><script type="application/octet-stream" id="packed">'+await packWheat().then(data=>data.toString('base64'))+'</script>';
}
inline+='<script>'+js.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>';
await writeFile(file,markup.replace('<script type="module" src="./src/atlas/viewer.js"></script>',()=>inline));
