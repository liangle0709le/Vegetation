import {test} from 'node:test';
import assert from 'node:assert/strict';
import {interval,compareChanges} from '../src/school/changes.js';
import {attach,revisionIssue,outdated,archived,potSource,intervalSource,reportText} from '../src/school/labRecords.js';
import {watchSource,watchSummary} from '../src/school/milestone.js';
import {setupOf,unsaved,validate,asCSV,seriesFor,resetReadings} from '../src/school/plotReadings.js';
import {sample} from '../src/school/maizeWeeks.js';

const logs=()=>['2024-02-28','2024-02-29','2024-03-01'].map((day,j)=>({day,fields:[0,1,2,3].map(i=>({
 id:'wheat',condition:'位置 '+i,index:j,height:String(i===0?9+j:3+j*2),leaves:String(2-j)
}))}));
test('maize challenge compares two equal durations, different dates, source rows and leaders',()=>{
 const pair=[2,3].map(i=>{
   const p=sample(i,9),q=sample(i,10);
   assert.equal(q.day-p.day,7);
   assert.deepEqual([p.row,q.row],i===2?[139,140]:[160,161]);
   return {i,before:p.cm,after:q.cm};
 });
 const res=compareChanges(pair,'厘米');
 assert.deepEqual(res.rows.map(r=>r.gain),[5.8,10.4]);
 assert.match(res.result,/末次.*C 田.*变化量.*D 田/);
});
test('interval retains zeros, signs, actual elapsed time, ties and missing days',()=>{
 const rows=logs();
 const leaves=interval(rows,0,2,'leaves',0,1);
 assert.equal(leaves.days,2);
 assert.match(leaves.result,/读数相同.*变化量相同/);
 assert.equal(leaves.rows[0].after,0);
 assert.equal(leaves.rows[0].gain,-2);
 assert.match(leaves.caution,/负号/);
 rows[1].fields[0].height='';
 assert.match(interval(rows,0,2,'height',0,1).caution,/中途缺测/);
 assert.match(interval(rows,1,2,'height',0,1).problem,/缺少/);
 assert.match(interval(rows,2,1,'height',0,1).problem,/起点/);
 assert.match(interval(rows,0,1,'height',1,1).problem,/两块/);
 rows[1].fields[0].condition='换位置';
 assert.match(interval(rows,0,2,'height',0,1).problem,/缩短/);
 rows[1].fields[0].condition='位置 0';rows[1].fields[0].id='rice';
 assert.match(interval(rows,0,2,'height',0,1).problem,/换过作物/);
 rows[2].fields[1].id='apple';
 assert.match(interval(rows,0,2,'height',0,1).problem,/作物不同/);
});
test('two-date citations track selected endpoints, condition and missingness only',()=>{
 const rows=logs(),d={id:'trial',evidence:[],config:{logs:rows}};
 attach(d,'interval',intervalSource(rows,[0,1],'height'));
 rows[0].fields[2].height='12';rows[2].fields[1].leaves='3';rows[1].fields[0].height='14';
 assert(!outdated(d,0));
 rows[1].fields[0].height='';assert(outdated(d,0));
 rows[1].fields[0].height='10';assert(!outdated(d,0));
 rows[0].fields[0].height='8';assert(outdated(d,0));
 rows[0].fields[0].height='9';assert(!outdated(d,0));
 rows.pop();assert(outdated(d,0));rows.length=0;assert(outdated(d,0));
});
test('stage-only changes survive dirty detection on old and new days',()=>{
 const rows=logs(),fields=structuredClone(rows[0].fields);
 for(const f of fields){delete f.height;delete f.leaves}
 const c={day:'',fields,startSetup:setupOf(fields),logs:[]};
 assert(!unsaved(c));fields[0].index++;assert(unsaved(c));
 c.day=rows[0].day;c.logs=[{day:c.day,fields:structuredClone(fields)}];
 assert(!unsaved(c));fields[1].condition='别处';assert(unsaved(c));
});
test('pot evidence tracks first joint reading and keeps frozen raw data in report',()=>{
 const f={crop:'生菜',factor:1,same:'同品种',count:2,metric:0,names:['大','小'],
 rows:[{day:'1',values:['0','3']},{day:'5',values:['','4']},{day:'8',values:['6','7']}]};
 const d={id:'field',config:f,evidence:[]};
 attach(d,'pots',potSource(f,[0,1],8));assert(!outdated(d,0));
 const archive=archived(d,'2026-01-01',{kind:'pots',csv:[[1,0,3],[5,null,4],[8,6,7]]});
 f.rows.push({day:'9',values:['7','8']});assert(!outdated(d,0));
 f.rows[0].values[0]='1';assert(outdated(d,0));
 f.rows[0].values[0]='0';assert(!outdated(d,0));
 f.names[0]='中';assert(outdated(d,0));
 assert.match(reportText(archive),/1 \/ 0 \/ 3\n5 \/ 未测 \/ 4/);
});

test('new specimens break only their own curve, evidence and first sighting',()=>{
 const records=logs(),first=records[0].fields[0];
 first.seen='yes';
 const prior=intervalSource(records,[0,1],'height',true);
 const sight=watchSource(records,'leaf');
 const other=intervalSource(records,[2,3],'height');
 const d={id:'trial',config:{logs:records,design:{watch:'leaf'}},citations:[prior,sight,other]};
 assert.deepEqual([0,1,2].map(i=>outdated(d,i)),[false,false,false]);
 records[1].fields[0].plantTag='2';
 assert.match(interval(records,0,2,'height',0,1).problem,/换过植株/);
 assert.deepEqual([0,1,2].map(i=>outdated(d,i)),[true,true,false]);
 assert.equal(watchSummary(records).fields[0].first,undefined);
 records[2].fields[0].plantTag='2';
 records[2].fields[0].seen='yes';
 assert.equal(watchSummary(records).fields[0].first,records[2].day);
 assert.equal(interval(records,1,2,'height',0,1).rows[0].gain,1);
 const {series}=seriesFor(records,'leaves');
 assert.deepEqual(series[0].map(v=>v?.y??null),[2,null,1,0]);
 assert.equal(series[1].length,3);
 const csv=asCSV(records,f=>f);
 assert.equal(csv[0].at(-1),'田内植株');
 assert.equal(csv[1].at(-1),'原株');
 assert.equal(csv[5].at(-1),'新株 2 号');
 assert(csv.every(r=>r.length===csv[0].length));
 resetReadings(records[2].fields);
 assert.equal(records[2].fields[0].plantTag,'2');
 for(const plantTag of ['0','01','1.5','-2','1000','A'])assert.match(validate([{plantTag}]),/新株号/);
});

test('review links isolate cited changes and never point to deleted visits',()=>{
 const rows=logs(),d={id:'trial',config:{logs:rows,design:{watch:'leaf'}},evidence:[]};
 attach(d,'water',intervalSource(rows,[3,1],'height',true));
 attach(d,'stage',rows[0]);
 attach(d,'watch',watchSource(rows,'leaf'));
 rows[0].fields[0].stageSeen=true;
 assert.match(revisionIssue(d,1).text,/A 田阶段来源/);
 assert.equal(revisionIssue(d,0),null);
 rows[1].fields[1].poured='0';
 assert.deepEqual(revisionIssue(d,0),{day:'2024-02-29',text:'2024-02-29 · B 田浇水量有变动。'});
 rows[1].fields[3].height='';
 assert.match(revisionIssue(d,0).text,/D 田株高/);
 rows[1].fields[2].seen='yes';
 assert.match(revisionIssue(d,2).text,/C 田特征观察/);
 rows.length=0;
 for(const i of [0,1,2]){
   assert.ok(outdated(d,i));
   assert.deepEqual(revisionIssue(d,i),{text:'2024-02-28 的记录已删除。'});
 }
});
test('a newly inserted observation has its own review link',()=>{
 const rows=logs(),middle=rows.splice(1,1)[0],d={id:'plots',config:{logs:rows},evidence:[]};
 attach(d,'gain',intervalSource(rows,[0,1],'leaves'));
 rows.splice(1,0,middle);
 assert.deepEqual(revisionIssue(d,0),{day:middle.day,text:middle.day+' 新增了观察记录。'});
});
