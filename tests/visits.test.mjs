import {test} from 'node:test';
import assert from 'node:assert/strict';
import {counts,rates,visitRows,evidence,leaders} from '../src/school/visitData.js';
import {foodReview} from '../scripts/food-review.mjs';

test('Visits are event counts, not individuals or the separate per-hour net study',()=>{
 assert.deepEqual(counts[2009],[86,85,158,329]);
 assert.deepEqual(counts[2010],[110,429,107,646]);
 assert.deepEqual([leaders(2009),leaders(2010)],[2,1]);
 assert.deepEqual(rates,[[1.29,5.28,2.45],[0,3.49,2.39],[0,0,3.56]]);
 const rows=visitRows().slice(1);
 assert.equal(rows.filter(r=>r[8]==='次').length,6);
 assert.equal(rows.filter(r=>r[8]==='次/小时').length,9);
 for(const r of rows)assert(r.includes('https://doi.org/10.1371/journal.pone.0033803'));
});
test('Evidence keeps both comparisons and the original prediction year',()=>{
 assert.equal(evidence(2010,1,[0]),'');
 assert.equal(evidence(2008,1,[0,1]),'');
 assert.equal(evidence(2010,-1,[0,1]),'');
 assert.match(evidence(2009,0,[0,1]),/2009.*329.*木蜂.*158.*凤蝶类.*2010.*降低了.*没有显示出明确差异/);
 assert.match(evidence(2010,3,[0,1]),/646.*天蛾.*429.*次数还不知道/);
});
test('A feeding record is scoped to a matched taxon and to the observed life stage',()=>{
 const r={key:'hoverfly-black-banded',name:'食蚜蝇',latin:'Episyrphus balteatus',hosts:['aphids'],type:'beneficial'};
 const f=foodReview(r,'hosts','old');
 assert.match(f.note,/幼虫.*蚜虫.*访花/);
 assert.match(f.url,/0072997.*0310572/);
 assert.equal(foodReview(r,'sizeMm'),null);
 assert.equal(foodReview(r,'detail'),null);
 for(const extra of [{key:'other'},{latin:'Syrphidae'},{hosts:['aphids','flies']},{type:'neutral'}]){
   assert.equal(foodReview({...r,...extra},'type'),null);
 }
 const ground={...r,key:'ground-beetle-pterostichus',latin:'Harpalus sp.',hosts:['seeds-small-insects']};
 assert.equal(foodReview(ground,'hosts').state,'待核');assert.equal(foodReview(ground,'type').state,'待核');
 const bee={...r,key:'honeybee-chinese',latin:'Apis cerana',hosts:['flowers-crops']};
 assert.equal(foodReview(bee,'hosts').state,'待核');assert.match(foodReview(bee,'type').note,/兰科植物/);
 const mantis={...r,key:'mantis-chinese',latin:'Tenodera sinensis',hosts:['insects']};
 assert.equal(foodReview(mantis,'type').state,'需区分情境');
});
