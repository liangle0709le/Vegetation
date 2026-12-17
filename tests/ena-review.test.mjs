import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {enaReview} from '../scripts/ena-review.mjs';
import {familyReview} from '../scripts/animal-names.mjs';
import {rankReview} from '../scripts/rank-review.mjs';
const load=()=>JSON.parse(readFileSync(new URL('../scripts/ena-classification.json',import.meta.url)));
test('ENA records support only the exact archive names and rank-limited statements',()=>{
 const cases=[
 ['Eumeta variegata','1368026','鳞翅目','蓑蛾科'],['Parnara guttata','218706','鳞翅目','弄蝶科'],
 ['Colaphellus bowringi','561076','鞘翅目','叶甲科'],['Agriotes fuscicollis','941251','鞘翅目','叩甲科'],
 ['Hoplocampa pyricola','2478355','膜翅目','叶蜂科'],['Dolerus tritici','3375059','膜翅目','叶蜂科'],
 ['Holotrichia oblita','644536','鞘翅目','鳃金龟科']];
 for(const [i,[latin,id,order,family]] of cases.entries()){
  const row={latin,order,family,metamorphosis:'complete'};
  const r=enaReview(row,'latin');
  assert.equal(r.state,'ENA 同名记录');
  assert(r.url.includes('/tax-id/'+id));
  assert.equal(r.note.includes('VARIANT'),i<3);
  assert.equal(enaReview(row,'order').state,'ENA 分类一致');
  assert.equal(enaReview(row,'family').state,i===6?'待核':'ENA 分类一致');
  assert.equal(enaReview(row,'metamorphosis').state,'类群依据支持');
  assert.equal(enaReview({...row,metamorphosis:'incomplete'},'metamorphosis'),null);
  assert.equal(enaReview(row,'baseTemp'),null);
  for(const key of ['lineage','taxId','rank','scientificName','formalName']){
   const db=load();db[latin].record[key]='wrong';
   assert.equal(enaReview(row,'latin',db),null);
  }
 }
});
test('ambiguous legacy entries retain uncertainty even when both candidates share an order',()=>{
 for(const [latin,order,family,candidate] of [['Bombus terrestris/lucorum','膜翅目','蜜蜂科','Bombus lucorum'],['Paederus? Philonthus','鞘翅目','隐翅虫科','Philonthus']]){
  const row={latin,order,family};
  assert.equal(enaReview(row,'latin').state,'待核');
  for(const f of ['order','family']){
   assert.equal(enaReview(row,f).state,'候选共同分类');
   const db=load();delete db[candidate];
   assert.equal(enaReview(row,f,db),null);
  }
 }
});
test('spider order remains distinct from class and never asserts a species identification',()=>{
 const {lookup,record}=load().Araneae;
 assert.deepEqual(lookup,record);assert.equal(record.rank,'order');assert.match(record.lineage,/Arachnida;/);
 for(const latin of ['Pardosa pseudoannulata','Araneus ventricosus','Salticidae spp.','Tetragnatha sp.']){
  assert.equal(rankReview({latin,order:'蜘蛛目'},'order').state,'修订后分类一致');
  assert.equal(rankReview({latin,order:'蛛形纲'},'order').state,'纲目层级不符');
 }
});
test('a missing COL family cannot be reported as disagreement with ENA',()=>{
 const row={name:'中华马蜂',latin:'Polistes chinensis',family:'胡蜂科'};
 assert(familyReview(row));
 for(const family of ['',undefined,' '])
  assert.equal(familyReview(row,{[row.latin]:{status:'ACCEPTED',enaFamily:'Vespidae',family}}),null);
});
