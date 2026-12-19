import test from 'node:test';
import assert from 'node:assert/strict';
import {checkInputs,checkClassroom,classroomBuild} from '../scripts/classroom-inputs.mjs';
import {build} from 'vite';
import {resolve} from 'node:path';

test('browser graph checks handle Windows paths, resource suffixes and invalid graphs',()=>{
 assert.match(checkInputs(['src/school/data.js','src/engine/cultivars.ts'],'web'),/cultivars/);
 for(const path of ['C:\\project\\src\\engine\\agronomyData.ts?raw','src/engine/bio/diseases.ts','scripts/legacy-audit.mjs','audit/Legacy-fields.csv?url','audit/Plant-group-review.csv','audit/House-gaps.csv','audit/Wheat-scope.csv','audit/AquaCrop-comparison.csv','scripts/gbif-plant-groups.json','scripts/plant-group-review.mjs','scripts/bio-bibliography.json?raw','scripts/bio-bibliography.mjs','scripts/family-paths.json?raw','scripts/family-paths.mjs','scripts/ena-classification.json','scripts/rank-evidence.json','scripts/family-crosscheck.json','scripts/crop-notes.json','audit/Family-paths.csv','audit/Crop-notes.csv']){
   assert.throws(()=>checkInputs(['src/school/main.js',path],'web'),/unreviewed data/);
 }
 assert.throws(()=>checkInputs([],'web'),/missing/);
});
test('every maintenance CSV stays outside student inputs',async()=>{
 const dir=await mkdtemp(resolve(tmpdir(),'field-check-'));
 try{
   execFileSync(process.execPath,['scripts/legacy-audit.mjs',dir]);
   const files=(await readdir(dir)).filter(name=>name.endsWith('.csv'));
   assert.ok(files.length>=22);
   for(const name of files){
     assert.throws(()=>checkInputs(['src/school/main.js','audit/'+name+'?raw'],'web'),/unreviewed data/,name);
   }
 }finally{await rm(dir,{recursive:true,force:true})}
});
test('offline build refuses an actual dynamic legacy import even behind a fallback',async()=>{
 await assert.rejects(classroomBuild({stdin:{contents:"if(!navigator.onLine) import('./src/engine/phenologyEngine.ts').then(console.log)",resolveDir:process.cwd()},bundle:true,minify:true,format:'iife'}),/unreviewed data: .*engine\/phenologyEngine/);
});
test('Vite refuses a fixture which would export old tables from a lazy chunk',async()=>{
 const id=resolve('src/engine/agronomyData.ts');
 const fixture={name:'isolated-old-entry',resolveId:s=>s==='fixture'?s:undefined,load:s=>s==='fixture'?'import('+JSON.stringify(id)+').then(v=>console.log(v.AGRO_PROFILES))':undefined};
 await assert.rejects(build({configFile:false,publicDir:false,logLevel:'silent',plugins:[fixture,checkClassroom],build:{write:false,rollupOptions:{input:'fixture'}}}),/unreviewed data: .*engine\/agronomyData/);
});

import {fieldAssets,checkPublishedFiles,checkClassTables,webAssets,photos} from '../scripts/published-assets.mjs';
import {readFile,mkdtemp,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';

test('published web and offline assets omit legacy tables, unused images and stale models',async()=>{
 const list=await webAssets(process.cwd());
 assert.equal(photos.length,49);
 assert.equal(list.filter(p=>p.startsWith('atlas/crowds/')&&p.endsWith('.glb')).length,224);
 assert(!list.some(p=>/wheat-detail|stone_well|\.csv$/.test(p)));
 checkPublishedFiles(['assets/viewer-abc.js','assets/style.css',...list],list);
 for(const f of ['atlas/Legacy-fields.csv','atlas/photos/extra.webp','public/other.js','assets/old.csv','models/crops/old.glb','assets/nested/old.js']){
   assert.throws(()=>checkPublishedFiles([f],list),/Unexpected student assets/);
 }
 checkClassTables(['Atlas.html','Health-sources.csv'],['Health-sources']);
 for(const f of ['atlas/photos/legacy.CSV','old.csv','other/Health-sources.csv']){
   assert.throws(()=>checkClassTables([f],['Health-sources']),/Unexpected CSV/);
 }
});
test('stale model, source link or additional manifest entry blocks publication',async()=>{
 const m=JSON.parse(await readFile('public/atlas/crowds/manifest.json','utf8'));
 assert.throws(()=>fieldAssets(m,'outdated'),/Atlas changed/);
 const k=Object.keys(m.entries)[0];
 const other=structuredClone(m);
 other.entries[k].reference='about:blank';
 assert.throws(()=>fieldAssets(other,m.digest),/mismatch/);
 m.entries['old.glb']=m.entries[k];
 assert.throws(()=>fieldAssets(m,m.digest),/Unexpected/);
});
