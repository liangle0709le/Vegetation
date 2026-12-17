import test from 'node:test';
import assert from 'node:assert/strict';
import {fruitIds,compareFrost,frostTable,temp} from '../src/school/frostData.js';
import {frostReview} from '../scripts/frost-review.mjs';

test('eight FAO rows preserve stage, cultivar, 30 minutes, and both endpoints',()=>{
 const [head,...rows]=frostTable();
 assert.equal(rows.length,8);
 assert.deepEqual(rows.map(r=>r.slice(6,8)),[[-2.8,-5.9],[-2.3,-3.9],[-4.3,-9.4],[-3.2,-6.9],[-4.1,-9.2],[-3.3,-5.9],[-2.7,-4.9],[-2.8,-4.1]]);
 rows.forEach((r,i)=>{
   assert.equal(r.length,head.length);assert.equal(r[5],30);assert(r[6]>r[7]);assert.match(r[9],/bm10.8$/);
   assert.equal(r[10],i%2?'开花':'现蕾');assert.match(r[11],i%2?/BBCH 6/:/BBCH 5/);
   assert.equal(r[2],['表中未注明品种','Bartlett','Elberta','Bing'][Math.floor(i/2)]);
 });
});
test('differences compare the same endpoint and count tenths without rounding sign reversals',()=>{
 for(const key of ['t10','t90']){
   const pairs=fruitIds.map(id=>compareFrost(id,key));
   assert.deepEqual(pairs.map(p=>p.delta),key==='t10'?[5,11,8,-1]:[20,25,33,8]);
   for(const p of pairs){
     assert.equal(p.bud.id,p.bloom.id);assert.equal(p.answer,Number(p.bloom[key]>p.bud[key]));
     assert(p.summary.includes(temp(Math.abs(p.delta))));
   }
 }
});
test('legacy frost constants are not validated by unrelated endpoints or duplicates',()=>{
 for(const [id,v,other] of [['maize',2,6],['eggplant',4,4],['apple',-2],['wheat',-12,-12],['strawberry',-2,-2]]){
   const {row,note}=frostReview('AGRO_PROFILES',id,id,v,other);
   assert.equal(row[7],'待核');assert.match(note,/未获验证/);
   assert.equal(row[6],other==null?'没有对应行':other===v?'两表同值，不能互证':'两表不一致');
   if(v>0)assert.match(note,/冷害/);
 }
});
