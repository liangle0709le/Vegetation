import {test} from 'node:test';
import assert from 'node:assert/strict';
import {criterion} from '../src/atlas/criteria.js';
import {schedules} from '../src/atlas/stages.js';
import {watchGuide,watchSummary,watchSource,watchText,sightLabel} from '../src/school/milestone.js';
import {asCSV,measured,observedAny,resetReadings,unsaved} from '../src/school/plotReadings.js';
import {attach,archived,outdated,reportText} from '../src/school/labRecords.js';

const row=(day,status)=>({day,fields:status.map((seen,i)=>({id:'rapeseed',index:2,condition:i<2?'甲':'乙',seen}))});
const records=()=>[row('2026-02-27',['no','unsure','no','']),row('2026-03-04',['yes','','','unsure']),row('2026-03-08',['no','yes','yes',''])];
const watch=criterion('rapeseed',3);

test('replay uses only recorded events through the selected day, including uncertainty',()=>{
 const logs=records();
 assert.equal(watchSummary(logs.slice(0,1)).fields[0].first,undefined);
 const {fields,comparable}=watchSummary(logs);
 assert(comparable);
 assert.equal(fields[0].first,'2026-03-04');
 assert.equal(fields[0].prior,'2026-02-27');
 assert.equal(fields[0].last,'未见');
 assert.equal(fields[1].prior,undefined);
 assert.equal(fields[1].unsure,1);
 assert.equal(fields[3].first,undefined);
 assert.equal(fields[3].seen,'只有不确定记录');
 assert.equal(watchSummary(logs.slice(0,1)).fields[3].seen,'未观察');
 assert(!watchSummary([row('2026-02-27',['no','yes','unsure',''])]).comparable);
 assert.match(watchText(logs,watch,'油菜'),/可能晚于实际发生日/);
});

test('only clear observations count for a same-day comparison',()=>{
 const logs=records();
 assert.match(watchGuide(logs),/B 田拿不准、D 田未观察。四田都有明确记录的共 0 天/);
 const next=row('2026-03-10',['yes','no','yes','no']);
 assert.match(watchGuide([...logs,next]),/共 1 天/);
 assert.doesNotMatch(watchGuide([next]),/未观察|拿不准/);
});
test('model position alone never supplies a reading and new dates clear markers',()=>{
 const fields=records()[0].fields;
 assert(!measured(fields));assert(observedAny(fields));
 assert(unsaved({fields,day:'',logs:[]}));
 resetReadings(fields);
 fields[0].index=3;
 assert(!observedAny(fields));assert.equal(sightLabel(fields[0]),'未观察');
});

test('earlier observations invalidate cited first dates, later dates and height edits do not',()=>{
 const logs=records(),d={id:'trial',config:{logs,design:{watch:watch.key}},evidence:[]};
 attach(d,'观察',watchSource(logs.slice(0,2),watch.key));
 assert(!outdated(d,0));
 logs[0].fields[0].height=15;logs[2].fields[1].seen='no';
 assert(!outdated(d,0));
 logs.splice(1,0,row('2026-03-01',['yes','no','no','no']));
 assert(outdated(d,0));
 logs.splice(1,1);
 assert(!outdated(d,0));
 logs[0].fields[1].seen='no';assert(outdated(d,0));
 logs[0].fields[1].seen='unsure';logs.splice(1,1);
 assert(outdated(d,0));
});

test('all 224 selectable marks cite the atlas, exports preserve blank, unsure, yes and no',()=>{
 const logs=records();
 let count=0;
 for(const [id,{stages}] of Object.entries(schedules)){
   stages.forEach((stage,i)=>{
     const w=criterion(id,i);
     const csv=asCSV(logs,f=>criterion(f.id,f.index),w);
     assert(csv.every(r=>r.length===13));
     assert.equal(csv[1][9],stage.label+' · '+stage.note);
     assert.equal(csv[1].at(-1),w.url);
     assert.deepEqual(csv.slice(1,6).map(r=>r[10]),['未见','拿不准','未见','未观察','见到']);
     count++;
   });
 }
 assert.equal(count,224);
 assert.equal(asCSV(logs,f=>criterion(f.id,f.index))[0].length,9);
 const copy=archived({id:'trial',evidence:[]},'今天',{plan:{watch,rows:[]},logs});
 logs[0].fields[0].seen='yes';
 assert.match(reportText(copy),/未见/);
 assert.match(reportText(copy),/拿不准/);
});
