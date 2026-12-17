import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {checkName,plantNameReview,plantHeader} from '../scripts/plant-names.mjs';
import snapshot from '../scripts/gbif-plant-names.json' with {type:'json'};

const r=await build({stdin:{contents:"import {DISEASES} from './src/engine/bio/diseases.ts';export const labels=DISEASES.map(({name,latin,pathogen})=>({name,latin,pathogen}))",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {labels}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].contents).toString('base64'));

test('122 old labels map to 113 strings; aliases and duplicated input fields are not separate findings',()=>{
 assert.equal(labels.length,122);
 assert.equal(new Set(labels.map(o=>o.latin)).size,113);
 const checks=labels.map((o,i)=>{
   assert.equal(o.pathogen,o.latin);
   const c=plantNameReview(i,o);
   assert.equal(c.row.length,plantHeader.length);
   assert.equal(c.row[0],'DISEASES['+i+'].latin');
   assert.match(c.note,/不证明/);return c;
 });
 assert.equal(checks.filter(c=>c.state==='学名精确命中').length,66);
 assert.equal(checks.filter(c=>c.state==='GBIF 学名异名链已核').length,14);
 assert.equal(checks.filter(c=>c.state==='待核').length,42);
 const known=checks.filter(c=>c.state!=='待核');
 assert.equal(new Set(known.map(c=>c.row[2])).size,72);
 assert.equal(new Set(known.map(c=>c.row[7])).size,72);
 for(const c of known){
   assert.equal(c.row[4],'EXACT');assert.equal(c.row[3],'单一学名');
   assert.match(c.row[12],/^https:\/\/www.gbif.org\/species\/\d+$/);
   assert.match(c.row[13],/^https:\/\/www.gbif.org\/species\/\d+$/);
 }
});
test('coverage of all 90 public name searches and 101 GBIF backbone records',()=>{
 const queries=labels.flatMap(o=>o.latin.split('/').map(s=>checkName(s.trim()).query).filter(Boolean));
 assert.deepEqual([...new Set(queries)].sort(),Object.keys(snapshot.matches).sort());
 assert.equal(Object.keys(snapshot.matches).length,90);
 const keys=Object.values(snapshot.matches).filter(r=>r.matchType==='EXACT').flatMap(r=>[r.usageKey,r.acceptedUsageKey].filter(Boolean));
 assert.deepEqual(new Set(keys.map(String)),new Set(Object.keys(snapshot.taxa)));
 assert.equal(Object.keys(snapshot.taxa).length,101);
 for(const [q,m] of Object.entries(snapshot.matches)){
   const check=checkName(m.rank==='GENUS'?q+' spp.':q);
   if(m.matchType!=='EXACT'||m.status==='DOUBTFUL')assert.ok(!check.accepted);
 }
});
test('no acceptance by genus, multiple names, a broken synonym, changed rank or inconsistent database',()=>{
 const q=Object.keys(snapshot.matches).find(q=>checkName(q).alias);
 const a=checkName(q);
 assert.ok(a.accepted);
 for(const other of [q+' / '+q,q.split(' ')[0]+' spp.',q+' var. extra']){
   assert.equal(plantNameReview(0,{name:'未核',latin:other}).state,'待核');
 }
 for(const patch of [{rank:'GENUS'},{datasetKey:'other'},{taxonomicStatus:'DOUBTFUL'},{key:0}]){
   const data=structuredClone(snapshot);
   Object.assign(data.taxa[a.accepted.key],patch);
   assert.ok(!checkName(q,data).accepted);
 }
 const broken=structuredClone(snapshot);
 delete broken.taxa[a.accepted.key];assert.ok(!checkName(q,broken).accepted);
});
