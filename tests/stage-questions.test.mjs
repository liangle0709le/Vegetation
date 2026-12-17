import {test} from 'node:test';
import assert from 'node:assert/strict';
import {questions} from '../src/school/stageQuestions.js';
import {schedules} from '../src/atlas/stages.js';
import {criterion} from '../src/atlas/criteria.js';
import {reviewStages} from '../scripts/stage-review.mjs';
import {tags} from '../src/school/searchTags.js';
import {groups} from '../src/school/topics.js';

test('all crop stages appear exactly once per practice set with distinct alternatives',()=>{
 let total=0;
 for(const [id,{stages}] of Object.entries(schedules)){
   total+=stages.length;
   for(const seed of [0,.49,.9999]){
     const set=questions(id,()=>seed);
     assert.deepEqual(set.map(q=>q.target.key).sort(),stages.map(s=>s.key).sort());
     for(const {fields,target,answer} of set){
       assert.equal(fields.length,4);
       assert.equal(new Set(fields.map(f=>f.label)).size,4);
       assert.equal(new Set(fields.map(f=>f.note)).size,4);
       assert.equal(fields[answer],target);
       for(const field of fields)assert.deepEqual(field,{id,index:field.index,...criterion(id,field.index)});
     }
   }
 }
 assert.equal(total,224);
});

test('BBCH labels match visible tillers and unfolding true leaves',()=>{
 const tillers=criterion('wheat',1);
 assert.equal(tillers.page,'19');assert.equal(tillers.code,'2');
 for(const id of ['cucumber','pumpkin','bean']){
   const leaf=criterion(id,1);
   assert.equal(leaf.label,'展叶');assert.equal(leaf.code,'1');
   assert.equal(leaf.page,id==='bean'?'137':'125');
 }
});

test('every classroom question has one unique directory entry',()=>{
 const lessons=groups.flatMap(([,items])=>items);
 assert.equal(groups.length,4);
 const expected=['plots','wheat','seasons','year','roots','lettuce','soil','water','climate','seed','frost','thermal','history','density','harvest','canopy','bloom','visits','green'];
 assert.deepEqual(lessons.map(([id])=>id).sort(),expected.sort());
 assert.equal(lessons.find(([id])=>id==='frost')[1],'果树与晚霜');
 assert.equal(lessons.find(([id])=>id==='thermal')[1],'平均气温');
 assert.deepEqual(Object.keys(tags).sort(),expected.sort());
 assert(lessons.every(([id,title,question])=>id&&title&&question.endsWith('？')&&tags[id]));
});

test('legacy progress and scene heat remain distinct from morphological evidence',()=>{
 const profile={gddTotal:1250,stageGddFraction:[.1,.35,.62,.85,1]};
 const audit=reviewStages('wheat',profile,[0,300,800,1400,1850,2150]);
 assert.equal(audit.row[4],'0 / 0.225 / 0.485 / 0.735 / 0.925');
 assert.match(audit.row[6],/分蘖（BBCH 2，第 19 页）/);
 assert.match(audit.note,/原数值待核/);
 assert.match(audit.url,/#page=11$/);
 assert.match(audit.row[9],/#page=18$/);
 assert.throws(()=>reviewStages('wheat',profile,[0,300,299,1400,1850,2150]));
 assert.throws(()=>reviewStages('wheat',{...profile,stageGddFraction:[.1,.35,.62,.85,.99]}));
});
