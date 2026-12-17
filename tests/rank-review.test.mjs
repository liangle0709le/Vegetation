import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rankReview} from '../scripts/rank-review.mjs';
import {traceReview} from '../scripts/animal-names.mjs';
const snapshot=()=>JSON.parse(readFileSync(new URL('../scripts/rank-evidence.json',import.meta.url),'utf8'));

test('an unspecified species or group never becomes a species identification',()=>{
 const db=snapshot();
 assert.equal(Object.keys(db.groups).length,13);
 for(const [latin,{record:r}] of Object.entries(db.groups)){
  assert.equal(traceReview({latin},'latin').state,'待核');
  const review=rankReview({latin},'latin');
  assert.equal(review.state,r.rank==='GENUS'?'仅核到属':'仅核到科');
  assert.match(review.note,latin.endsWith('spp.')?/多个种/:/未确定的一个种/);
  assert.match(review.url,new RegExp('species/'+r.key+' '));
  assert.equal(rankReview({latin,family:'瓢虫科'},'family'),null);
  assert.equal(rankReview({latin},'sizeMm'),null);
 }
 for(const latin of ['Hemerobius spp.','Bombus terrestris/lucorum','Paederus? Philonthus'])
  assert.equal(rankReview({latin},'latin'),null);
 const latin='Hemerobius sp.';
 for(const matchType of ['FUZZY','HIGHERRANK']){
   db.groups[latin].match.matchType=matchType;
   assert.equal(rankReview({latin},'latin',db),null);
 }
});
test('COL requires exact double match, accepted status, author and key agreement',()=>{
 for(const latin of ['Dorcus titanus','Erythroneura sudra']){
  assert.equal(rankReview({latin},'latin').state,'COL 异名链已核');
  assert.equal(rankReview({latin},'latin').url.split(' ').length,2);
  for(const [field,value] of [['key','wrong'],['authorship','unknown'],['rank','GENUS'],['status','PROVISIONALLY_ACCEPTED'],['matchType','FUZZY'],['family','other']]){
    const db=snapshot();db.col[latin].record[field]=value;
    assert.equal(rankReview({latin},'latin',db),null);
  }
 }
});
test('arachnid class is not an order and old mite grouping covers multiple orders',()=>{
 const db=snapshot();
 const orders=new Set();
 for(const [latin,t] of Object.entries(db.arachnids)){
   const spider=t.order==='Araneae',order=spider?'蛛形纲':'蜱螨目';
   const r=rankReview({latin,order},'order');
   assert.equal(r.state,spider?'纲目层级不符':'旧目名需区分');
   assert(r.note.includes(t.order));orders.add(t.order);
   assert.equal(rankReview({latin,order:'未知'},'order'),null);
 }
 assert.deepEqual(orders,new Set(['Araneae','Trombidiformes','Mesostigmata']));
 const row={latin:'Salticidae spp.',order:'蛛形纲',metamorphosis:'incomplete'};
 assert.equal(rankReview(row,'metamorphosis').state,'分类不适用');
 assert.equal(rankReview(row,'order').state,'纲目层级不符');
 db.arachnids['Tetranychus urticae'].key=0;
 assert.equal(rankReview({latin:'Tetranychus cinnabarinus',order:'蜱螨目'},'order',db),null);
});

test('disputed authorship stays pending even with two explicit synonym links and shared ranks',()=>{
 const row={latin:'Latoia consocia',order:'鳞翅目',family:'刺蛾科',metamorphosis:'complete'};
 assert.equal(rankReview(row,'latin').state,'待核');
 assert.match(rankReview(row,'latin').note,/1865.*1863/);
 for(const k of ['order','family'])assert.equal(rankReview(row,k).state,'分类对照一致');
 assert.equal(rankReview(row,'metamorphosis').state,'类群依据支持');
 for(const change of [x=>x.match.key='other',x=>x.record.status='SYNONYM',x=>x.accepted.key='wrong',
    x=>x.ena.otherNames=[],x=>x.ena.lineage='',x=>x.ena.authority='unknown']){
  const db=snapshot();change(db.authorityConflict[row.latin]);
  assert.equal(rankReview(row,'family',db),null);
 }
});
