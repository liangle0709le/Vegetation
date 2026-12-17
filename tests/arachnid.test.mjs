import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {healthRows} from '../src/school/healthRows.js';
import {groupInfo,miteSource,legsSource} from '../src/atlas/animalGroups.js';
import {bodyParts} from '../src/atlas/animalModels.js';

test('arachnids are excluded from legacy insect classification and calculations',async()=>{
 const bundle=await build({entryPoints:['src/engine/bio/epidemiology.ts'],bundle:true,platform:'node',format:'esm',write:false});
 const {ALL_INSECTS,stepInsect}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
 const rows=ALL_INSECTS.filter(x=>x.metamorphosis==='arachnid');
 assert.equal(rows.length,12);
 assert.equal(rows.filter(x=>x.order==='蜘蛛目').length,4);
 assert.equal(rows.filter(x=>x.order==='蜱螨目').length,8);
 for(const sp of ALL_INSECTS){
   assert.equal(sp.metamorphosis==='arachnid',['蜘蛛目','蜱螨目'].includes(sp.order));
 }
 for(const sp of rows){
   const sentinel=Object.freeze({});
   assert.deepEqual(stepInsect(sentinel,sp,null),{stageChanged:false,damage:0});
 }
});

test('leg comparison pairs the two spider mite models with their own evidence',()=>{
 const rows=healthRows().filter(r=>r[0]==='叶螨');
 assert(rows.some(r=>r[8]===miteSource&&r[3]==='三对足与四对足'));
 assert(rows.some(r=>r[8]===groupInfo('Trombidiformes','Tetranychidae').url&&r[3]==='蛛形纲'));
 assert(healthRows().some(r=>r[8]===legsSource&&r[3]==='通常三对足'));
 for(const [id,count] of [['mite',4],['larva',3]]){
  const parts=bodyParts(id);
  const legs=parts.filter(g=>g.name.startsWith('足'));
  assert.deepEqual([...new Set(legs.map(g=>g.name))].sort(),Array.from({length:count},(_,i)=>'足'+(i+1)));
  for(const g of parts)g.dispose();
 }
});
