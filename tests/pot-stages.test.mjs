import test from 'node:test';
import assert from 'node:assert/strict';
import {schedules} from '../src/atlas/stages.js';
import {criterion} from '../src/atlas/criteria.js';
import {potCrops,cropKey,stageAt,stageRecord,stageTable,stagesFor,pairNote,leafCheck} from '../src/school/potStages.js';
import {potSource,attach,outdated,archived,reportText} from '../src/school/labRecords.js';

const example=()=>({crop:'生菜',count:3,factor:0,names:['长','短','中'],same:'同一天',metric:0,
 rows:[{day:'8',values:['3','3',''],stages:['leaf','rosette','']},{day:'1',values:['0','','1']}]});
test('40 exact crop labels and 224 stable keys map to the same observable features and sources',()=>{
 assert.equal(new Set(potCrops).size,40);
 let n=0;
 for(const crop of potCrops){
   const id=cropKey(' '+crop+' ');
   schedules[id].stages.forEach(({key},index)=>{
     assert.deepEqual(stageAt(id,{stages:[key]},0),{...criterion(id,index),id,index});
     n++;
   });
 }
 assert.equal(n,224);
 assert.equal(cropKey('我家的菜'),undefined);
 assert.equal(stageAt('lettuce',{stages:['unknown']},0),null);
});
test('true leaf prompt applies to the specific observation and does not override a choice',()=>{
 const leaf=stageAt('lettuce',{stages:['leaf']},0);
 assert.match(leafCheck('lettuce',1,leaf,0),/子叶/);
 for(const args of [['lettuce',0,leaf,0],['lettuce',1,leaf,null],['lettuce',1,leaf,1],['tomato',1,leaf,0]])
   assert.equal(leafCheck(...args),'');
 assert.equal(leaf.key,'leaf');
});
test('a day, a zero, or a previous selection never predicts a model',()=>{
 const f=example();
 const history=structuredClone(f);
 assert.deepEqual(stagesFor(f,1),[null,null,null]);
 assert.deepEqual(stagesFor(f,2),[null,null,null]);
 const stages=stagesFor(f,8);
 assert.equal(stages[2],null);
 assert.match(pairNote(stages,[3,3,null],0,1),/读数一样/);
 assert.match(pairNote(stages,[3,3,null],1,2),/未记录/);
 assert.match(pairNote([stages[0],stages[0]],[2,3],0,1),/同一形态/);
 assert.deepEqual(f,history);
});
test('only the selected pair on the cited day changes the observation signature',()=>{
 const f=example();
 const d={id:'field',config:f,evidence:[]};
 attach(d,'第八天',potSource(f,[0,1],8));
 f.rows[1].stages=['leaf','',''];f.rows[0].stages[2]='full';
 assert.equal(outdated(d,0),false);
 f.rows[0].stages[0]='sprout';
 assert.equal(outdated(d,0),true);
 delete f.rows[0].stages;
 assert.equal(potSource(f,[0,1],8).revision,JSON.stringify(['生菜',0,'','同一天',3,0,['长','短'],[[8,3,3],[8,3,3]]]));
});
test('chronological archive and source citations survive later edits to an out-of-order draft',()=>{
 const f=example(),rows=[{day:1},{day:8}];
 const record=stageRecord(f,rows);
 assert.deepEqual(record.days,[[1,'未记录','未记录','未记录'],[8,'展叶','莲座','未记录']]);
 assert.equal(record.refs.length,2);
 const csv=stageTable(record,f.names);
 const r=archived({id:'field',evidence:[]},'今天',{kind:'pots',csv});
 delete f.rows[0].stages;
 assert.match(reportText(r),/8 \/ 展叶 \/ 莲座[\s\S]*BBCH 1 · 第 111 页[\s\S]*https/);
 assert.equal(stageRecord(f,rows),null);
 assert.deepEqual(stageTable(null,f.names),[]);
});
