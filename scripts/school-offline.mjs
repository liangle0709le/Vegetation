import {packWheat} from './wheat-pack.mjs';
import {gzipSync} from 'node:zlib';
import {classroomBuild as build} from './classroom-inputs.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const file=process.argv[2];
if(!file)throw Error('Provide an output path');
const out=await build({entryPoints:['src/school/main.js'],loader:{'.webp':'dataurl'},bundle:true,write:false,outdir:'dist',charset:'utf8',minify:true,format:'iife',target:'es2020'});
const code=ext=>out.outputFiles.find(f=>f.path.endsWith(ext)).text;
let html=await readFile('index.html','utf8');
html=html.replace('<html lang','<html data-offline lang')
 .replace('</head>',()=>'<style>'+code('.css')+'</style></head>')
 .replace('<script type="module" src="./src/school/main.js"></script>',()=>'<script>'+code('.js').replaceAll('</script','<\\/script')+'</script>');
if(process.argv.includes('--compact')){
 html=html.replace('<html ','<html data-shared-wheat ');
}else{
const marker=gzipSync(await readFile('public/atlas/crowds/wheat-full.glb')).toString('base64');
html=html.replace('</body>','<script id="markerPacked" type="application/octet-stream">'+marker+'</script></body>');
const plant=await packWheat();
html=html.replace('</body>','<script id="farmPacked" type="application/octet-stream">'+plant.toString('base64')+'</script></body>');
}
await writeFile(file,html);

