import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:"export * from './src/engine/agronomyData.ts';export * from './src/engine/fao56.ts';export * from './src/engine/phenologyEngine.ts';",resolveDir:process.cwd()},platform:'node',format:'esm',bundle:true,write:false});
const {TERRAIN_AGRO,TERRAIN_METADATA,CROP_METADATA,AGRO_PROFILES,fao56,fao56URL,ALL_REFERENCES}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));

test('13 legacy Kc examples stay within their named FAO-56 table 12 rows',()=>{
 const table={
   rice:[1.05,1.20,[.60,.90]],wheat:[.40,1.15,[.25,.40]],
   maize:[.30,1.20,[.35,.60]],rapeseed:[.35,[1,1.15],.35],
   cotton:[.35,[1.15,1.20],[.50,.70]],soybean:[.40,1.15,.50],
   tomato:[.60,1.15,[.70,.90]],cucumber:[.60,1,.75],eggplant:[.60,1.05,.90],
   strawberry:[.40,.85,.75],pear:[.45,.95,.70],apple:[.45,.95,.70],peach:[.45,.90,.65]
 };
 assert.equal(ALL_REFERENCES.find(s=>s.key==='fao56').url,fao56URL);
 assert.deepEqual(Object.keys(AGRO_PROFILES).sort(),Object.keys(table).sort());
 for(const [id,columns] of Object.entries(table)){
   const profile=AGRO_PROFILES[id],row=fao56[id];
   assert.ok(row.row&&row.condition&&profile.citeKeys.includes('fao56'));
   assert.deepEqual(profile.kc,row.values);
   for(const [index,expected] of columns.entries()){
     const [min,max]=Array.isArray(expected)?expected:[expected,expected];
     assert.ok(min<=profile.kc[index]&&profile.kc[index]<=max,id+' Kc column '+index);
   }
 }
});

test('both rice profiles use the same values within the CMA ranges',()=>{
  for(const [field,low,high] of [['baseTemp',10,12],['optTemp',30,32],['maxTemp',35,38]]){
    const value=AGRO_PROFILES.rice[field];
    assert.ok(value>=low&&value<=high);
    assert.equal(CROP_METADATA.rice[field],value);
  }
});

import {reviewKc,checkKcCoverage} from '../scripts/kc-review.mjs';
test('Kc audit checks chosen values against independent FAO cells and preserves mismatches',()=>{
 checkKcCoverage(AGRO_PROFILES,fao56);
 for(const [id,crop] of Object.entries(AGRO_PROFILES)){
  const check=(actual,values=crop.kc)=>reviewKc(id,id,actual,{...fao56[id],values},fao56URL);
  assert.equal(check(crop.kc).state,'表值或区间示例');
  assert.equal(check(crop.kc).note.includes('未验证该设施'),['tomato','cucumber','strawberry'].includes(id));
  for(let i=0;i<3;i++){
    const bad=[...crop.kc];bad[i]=9;
    assert.equal(check(bad).state,'需复查');
    assert.equal(check(bad,bad).state,'需复查');
    assert.deepEqual(check(bad).row.slice(1,4),bad);
  }
  assert.equal(check(crop.kc.slice(1)).state,'需复查');
  assert.throws(()=>checkKcCoverage({...AGRO_PROFILES,[id]:{}},fao56),/Missing/);
  assert.throws(()=>reviewKc(id,id,crop.kc,{...fao56[id],row:'other'},fao56URL),/Recheck/);
 }
});
test('FAO table 12 note 11 distinguishes two maize harvest conditions',()=>{
 for(const end of [.35,.45,.60]){
  const values=[.3,1.2,end];
  const check=reviewKc('maize','玉米',values,{...fao56.maize,values},fao56URL);
  assert.equal(check.state,end===.45?'需复查':'表值或区间示例');
  assert.match(check.note,/注 11/);
 }
});

import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
test('ten revised descriptions match the reviewed source extracts and preserve old wording separately',()=>{
 const raw=readFileSync(new URL('../scripts/crop-notes.json',import.meta.url));
 const data=JSON.parse(raw);
 assert.equal(createHash('sha256').update(raw).digest('hex'),'d849e8202e18028703fe55a29f7ec9bd710e883db74f07afde27d57a2c929937','Review the sources before changing summaries');
 assert.deepEqual(Object.keys(data).sort(),Object.keys(CROP_METADATA).sort());
 for(const [id,c] of Object.entries(data)){
   assert.equal(CROP_METADATA[id].summary,c.fact);
   assert.notEqual(c.previous,c.fact);
   assert(c.reason&&c.source&&c.evidence.length&&c.url.startsWith('https://'));
 }
});

import {cards} from '../src/atlas/quizCards.js';
test('quiz contains only approved fields from the ten reviewed crop records',()=>{
 const data=JSON.parse(readFileSync(new URL('../scripts/crop-notes.json',import.meta.url)));
 assert.deepEqual(cards,Object.entries(data).map(([id,{name,prompt,answer,fact,url,source}])=>({id,name,prompt,answer,fact,url,source})));
});

import {review as terrainReview} from '../scripts/house-review.mjs';
test('all 22 land descriptions are evidence-limited and never certify numeric model assumptions',()=>{
 const raw=readFileSync(new URL('../scripts/terrain-notes.json',import.meta.url));
 assert.equal(createHash('sha256').update(raw).digest('hex'),'36e79df3d4ad9459330bb40a8bb1c22e692f50755df3b78724f8677eb24cd794');
 const notes=JSON.parse(raw);
 assert.equal(Object.keys(notes).length,11);
 for(const [table,rows,field] of [['TERRAIN_METADATA',TERRAIN_METADATA,'desc'],['TERRAIN_AGRO',TERRAIN_AGRO,'note']]){
  assert.deepEqual(Object.keys(rows).sort(),Object.keys(notes).sort());
  for(const [id,data] of Object.entries(rows)){
   const r=terrainReview(table,id,field,data[field]);
   assert.equal(r.state,'修订后有据');
   assert.match(r.url,/^https:\/\//);
   assert.notEqual(r.row[2],r.row[3]);
   assert.equal(terrainReview(table,id,field,r.row[2]).state,'待核');
   assert.equal(terrainReview(table,id,field,data[field]+'增温').state,'待核');
   for(const [key,value] of Object.entries(data))if(typeof value==='number')
    assert.notEqual(terrainReview(table,id,key,value).state,'修订后有据');
  }
 }
});
