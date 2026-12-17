import test from 'node:test';
import assert from 'node:assert/strict';
import {checkAnimal} from '../scripts/animal-names.mjs';

test('GBIF evidence distinguishes a scientific name from a Chinese identification',()=>{
 const record={latin:'Coccinella septempunctata',order:'鞘翅目',family:'瓢虫科'};
 const r=checkAnimal(record,'latin');
 assert.equal(r.state,'学名精确命中');
 assert.equal(r.url,'https://www.gbif.org/species/4990191');
 assert.match(r.note,/未证明中文名称/);
 for(const field of ['family','order'])assert.equal(checkAnimal(record,field).state,'分类对照一致');
 assert.equal(checkAnimal({...record,family:'粉蝶科'},'family').state,'分类需复查');
 assert.equal(checkAnimal({...record,order:'不明'},'order').state,'待核');
});
test('synonyms, incomplete, fuzzy and higher rank matches stay unverified',()=>{
 for(const latin of ['Menochilus sexmaculatus','Hemerobius sp.','Eumeta variegata','Latoia consocia','Homeogryllus japonicus']){
  for(const field of ['latin','order','family'])assert.equal(checkAnimal({latin},field).state,'待核');
 }
});

test('sandbox visitors reference accepted taxa, with family fallback and no size or risk values',async()=>{
 const {build}=await import('esbuild');
 const {readFileSync}=await import('node:fs');
 const hits=JSON.parse(readFileSync(new URL('../scripts/gbif-names.json',import.meta.url)));
 const {outputFiles}=await build({entryPoints:['src/scene/visitors.ts'],bundle:true,platform:'node',format:'esm',write:false});
 const {visitors}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
 const families={Tetranychidae:6057,Acrididae:9394,Lucanidae:3263244,Cicadellidae:9647};
 assert.equal(Object.keys(visitors).length,32);
 assert.equal(Object.values(visitors).filter(v=>v.rank==='family').length,4);
 for(const v of Object.values(visitors)){
  assert(!('sizeMm' in v||'degreeDays' in v||'type' in v));
  const hit=hits[v.latin];
  const key=v.rank==='family'?families[v.latin]:hit.usageKey;
  assert(key);
  assert.equal(v.url,'https://www.gbif.org/species/'+key);
  if(v.rank==='family'){assert.equal(v.family,v.latin);continue}
  assert.equal(hit.status,'ACCEPTED');
  assert.equal(hit.matchType,'EXACT');
  assert.equal(hit.canonicalName,v.latin);
  assert.equal(hit.order,v.order);assert.equal(hit.family,v.family);
 }
});
