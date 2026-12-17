import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {auditYield} from '../scripts/yield-review.mjs';
import {fields,read,peak,compare,record,exportRows} from '../src/school/harvestData.js';
const js=await build({stdin:{contents:"export {componentEstimate} from './src/engine/yieldArithmetic.ts';export {AGRO_PROFILES} from './src/engine/agronomyData.ts';export {CROP_METADATA} from './src/engine/phenologyEngine.ts';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {componentEstimate,AGRO_PROFILES,CROP_METADATA}=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'));
test('Jimai20, Table 2, D1 to D4. Reported harvest and product of means remain separate',()=>{
 assert.deepEqual(fields.map(r=>r.values),[[75,456,39.41,36.71,719.1],[225,837,35.65,35.03,948.5],[375,933,31.52,32.45,906.9],[525,804,31.35,32.11,787]]);
 assert.deepEqual(fields.map(f=>f.estimate),[659.7,1045.3,954.3,809.3]);
 assert.deepEqual([0,1,2,3,4].map(peak),[3,2,0,0,1]);
 assert.match(compare(1,2,1),/多 96 穗/);
 assert.match(compare(1,2,4),/少 41.6 克/);
 assert.equal(read(3,4),'787.0');
 assert.equal(record(2,2,0),'');assert.equal(record(1,2,-1),'');
 assert.match(record(1,2,2),/先猜C 田.*1045.3.*948.5.*954.3.*906.9.*0155351/);
 for(const row of exportRows().slice(1))assert(row.includes('Jimai20')&&row.includes('https://creativecommons.org/licenses/by/4.0/'));
});
test('the legacy estimate retains 3.75 g until the final calculation',()=>{
 const base=AGRO_PROFILES.rapeseed.yieldBaseComponents;
 const estimate=componentEstimate(base,1,1,1,1);
 assert.equal(estimate.estimatedYield,210);
 assert.equal(estimate.yieldComponents.thousandGrainWeight,3.75);
 assert.equal(componentEstimate(base,1,1,1,.5).estimatedYield,105);
 assert.equal(componentEstimate(base,0,0,0,1).estimatedYield,0);
 assert.deepEqual(auditYield('rapeseed',AGRO_PROFILES.rapeseed,CROP_METADATA.rapeseed).row.slice(8,11),[210,213,3]);
});
test('13 legacy baselines, 10 overlapping keys and three disagreements',()=>{
 const ids=Object.keys(AGRO_PROFILES);
 const rows=ids.map(id=>auditYield(id,AGRO_PROFILES[id],CROP_METADATA[id]).row);
 assert.equal(rows.length,13);assert.equal(rows.filter(r=>r[2]!=='').length,10);
 assert.deepEqual(rows.filter(r=>r[3]).map(r=>[r[0],r[3]]),[['棉花',-30],['大豆',20],['茄子',800]]);
 for(const [i,r] of rows.entries()){
   const profile=AGRO_PROFILES[ids[i]];
   assert.equal(componentEstimate(profile.yieldBaseComponents,1,1,1,1).estimatedYield,r[8]);
 }
});

import {grainLeader,grainRows,grainUrl,grains} from '../src/school/grainStats.js';
test('NBS 2025 Table 1: the total and yield leaders differ, with distinct denominators',()=>{
 assert.deepEqual([0,1,2].map(i=>grainLeader(i).name),['玉米','玉米','稻谷']);
 assert.throws(()=>grainLeader(3));
 assert.deepEqual(grainRows().slice(1).map(row=>row.slice(0,4)),[
  ['稻谷','29012.2','20904.1','7205.3'],['小麦','23581.8','14007.2','5939.8'],['玉米','44960.8','30123.5','6700.0']
 ]);
 for(const {id,values:[area,total,unit]} of grains){
   assert.ok(Math.abs(total*10000/area-unit)<0.1);
   const r=auditYield(id,AGRO_PROFILES[id],CROP_METADATA[id]);
   assert.ok(r.url.includes(grainUrl)&&r.scope.includes(unit.toFixed(1)));
   assert.match(r.scope,/不可验证/);
 }
 assert.match(auditYield('soybean',AGRO_PROFILES.soybean,CROP_METADATA.soybean).scope,/仅列豆类合计/);
});
