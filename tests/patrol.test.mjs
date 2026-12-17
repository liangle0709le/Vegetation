import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sites,fields,patrolRecord} from '../src/school/patrol.js';
import {cases,decisions,references} from '../src/school/healthData.js';
import {orchardReview} from '../scripts/orchard-review.mjs';

test('each tomato observation has one matched part, position, explanation and source',()=>{
 assert.deepEqual(fields,['control','fly','rot','early']);
 assert.deepEqual(sites.map(s=>s.face),['all','front','back','fruit']);
 for(const [i,site] of sites.slice(1).entries()){
   const row=cases.find(s=>s.id===site.id);
   assert.equal(row.crop,'tomato');
   const note=patrolRecord(site);
   assert(note.includes(['D 田','B 田','C 田'][i]+'与 A 田对照'));
   assert(note.includes(site.claims[site.answer]));
   assert(note.includes(site.limit));
   assert(note.includes('可能的解释 · '+row.name));
   assert(row.refs.every(k=>note.includes(references[k][2])));
   assert.equal(new Set(site.claims).size,3);
 }
});

test('the predator and its prey use the same cited example without changing roles',()=>{
 const example=decisions.find(q=>q.ref==='citrus');
 const enemy={key:'ladybug-vedalia',latin:'Rodolia cardinalis',hosts:['scale-insects'],type:'beneficial'};
 const scale={key:'scale-cottony-cushion',latin:'Icerya purchasi',hosts:['citrus','apple'],type:'pest'};
 for(const r of [enemy,scale]){
   assert(orchardReview(r,'type','example').url.split(' ').includes(references[example.ref][0]));
   assert.equal(orchardReview({...r,latin:'unknown'},'type','example'),null);
   assert.equal(orchardReview({...r,hosts:['unknown']},'hosts','example'),null);
   assert.equal(orchardReview(r,'degreeDays','example'),null);
 }
 assert.equal(orchardReview(enemy,'hosts','example').state,'猎物示例');
 assert.match(orchardReview(scale,'hosts','example').note,/未核定苹果/);
 assert.equal(orchardReview({...enemy,type:'pest'},'type','example'),null);
});

test('a shared host and an approximate size are not blanket confirmations',()=>{
 const fly={key:'psyllid-citrus-note',latin:'Dialeurodes citri',hosts:['citrus'],type:'pest'};
 assert.equal(orchardReview(fly,'type','sample').state,'待核');
 assert.equal(orchardReview(fly,'hosts','sample').state,'寄主示例');
 const moth={key:'codling-moth',latin:'Cydia pomonella',hosts:['apple','pear'],type:'pest',sizeMm:9};
 assert.equal(orchardReview(moth,'sizeMm','sample').state,'体长需复查');
 assert.equal(orchardReview({...moth,sizeMm:12},'sizeMm','sample'),null);
});

test('cole crop evidence is species specific and keeps wing span separate from body length',()=>{
 for(const [key,latin,ref,sizeMm] of [['diamondback-moth','Plutella xylostella','windowLeaf',7],['cabbage-butterfly','Pieris rapae','openLeaf',18]]){
   const r={key,latin,type:'pest',hosts:['vegetables','radish','rapeseed'],sizeMm};
   assert.equal(orchardReview(r,'type','test').url,references[ref][0]);
   assert.match(orchardReview(r,'hosts','test').note,/未验证萝卜、油菜/);
   assert.equal(orchardReview(r,'sizeMm','test').state,'待核');
   assert.equal(orchardReview({...r,latin:'Pieris canidia'},'type','test'),null);
   assert.equal(orchardReview({...r,sizeMm:9},'sizeMm','test'),null);
 }
});
