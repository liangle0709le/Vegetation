import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {groupHeader,groupReview} from '../scripts/plant-group-review.mjs';
import {checkName} from '../scripts/plant-names.mjs';
import groups from '../scripts/gbif-plant-groups.json' with {type:'json'};

const result=await build({stdin:{contents:"import {DISEASES} from './src/engine/bio/diseases.ts';export const rows=DISEASES.map(({latin,type})=>({latin,type}));",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {rows}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const checks=rows.map((row,i)=>groupReview(i,row));

test('all historic type fields retain their input and exact rank, independently of other claims',()=>{
 assert.equal(rows.length,122);
 const keys=new Set(),counts={};
 checks.forEach(({row,state,note,url},i)=>{
   assert.equal(row.length,groupHeader.length);
   assert.deepEqual(row.slice(0,3),['DISEASES['+i+'].type',rows[i].type,rows[i].latin]);
   assert.match(note,/不确认中文病名、致病关系或模型参数/);
   counts[state]=(counts[state]||0)+1;
   if(state==='待核'){
     assert.equal(url,'');assert.equal(row[5],'');return;
   }
   const {accepted,taxon}=checkName(rows[i].latin);
   assert.equal(row[3],taxon.key);assert.equal(row[5],accepted.key);
   assert.equal(row[6],accepted.rank);
   assert.equal(url,'https://www.gbif.org/species/'+accepted.key);
   assert.equal(row[17],'https://api.gbif.org/v1/species/'+accepted.key);
   assert.equal(row[6]==='GENUS',state==='属级类群一致');
   if(accepted.key!==taxon.key)assert.match(note,/异名/);
   keys.add(String(accepted.key));
 });
 assert.deepEqual(counts,{'接受名类群一致':78,'待核':38,'属级类群一致':4,'类群冲突待复核':2});
 assert.equal(keys.size,76);assert.deepEqual(new Set(Object.keys(groups.taxa)),keys);
 const conflicts=checks.filter(c=>c.state==='类群冲突待复核');
 assert.deepEqual(conflicts.map(c=>c.row[0]),['DISEASES[46].type','DISEASES[64].type']);
 assert(conflicts.every(c=>c.row[5]===7949999&&c.row[9]==='Cercozoa'&&c.row[1]==='oomycete'));
});
test('incomplete or inconsistent backbone data never validate a type',()=>{
 const idx=checks.findIndex(c=>c.state==='接受名类群一致'&&c.row[3]!==c.row[5]);
 const item=rows[idx],key=checks[idx].row[5];
 for(const patch of [{key:0},{canonicalName:'other'},{rank:'GENUS'},{taxonomicStatus:'DOUBTFUL'},
    {datasetKey:'other'},{kingdomKey:0},{phylumKey:0},{kingdom:'Unknown'},{phylum:'Unknown'},{acceptedKey:1}]){
   const copy=structuredClone(groups);
   Object.assign(copy.taxa[key],patch);
   assert.equal(groupReview(idx,item,copy).state,'待核');
 }
 for(const change of [{date:'other'},{dataset:'other'},{taxa:{}}]){
   assert.equal(groupReview(idx,item,{...groups,...change}).state,'待核');
 }
 for(const change of [{latin:item.latin+' / '+item.latin},{type:'virus'},{latin:item.latin+' var. test'}]){
   assert.equal(groupReview(idx,{...item,...change}).state,'待核');
 }
});
