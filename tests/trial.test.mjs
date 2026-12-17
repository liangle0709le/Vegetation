import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankDesign,checkDesign,initialFields,conditions,soilDesign,tableRows} from '../src/school/design.js';
import {outdated,attach,archived,reportText} from '../src/school/labRecords.js';
import {unsaved} from '../src/school/plotReadings.js';

test('all seven research choices allow only one complete, distinct, confirmed treatment',()=>{
 for(const {key,values} of conditions){
   const plan=blankDesign('tomato');
   plan.target=key;
   const [x,y]=values||['0','1'];
   plan.values[key]=[x,y,x,y];
   assert(!checkDesign(plan).ready);
   plan.confirmed=true;
   assert(checkDesign(plan).ready);
   const fields=initialFields(plan);
   assert.equal(fields[0].id,'tomato');
   assert.equal(fields[0].condition,fields[2].condition);
   assert(!Object.hasOwn(fields[0],'height'));
   const other=key==='light'?'water':'light';
   plan.values[other]=['1','1','1','2'];
   assert.match(checkDesign(plan).problem,/还改变/);
   assert.throws(()=>initialFields(plan));
   plan.values[other]=['1','1','1',''];
   assert.match(checkDesign(plan).problem,/补全 D/);
   plan.values[other]=['1','01','1.0','1.00'];
   assert(checkDesign(plan).ready);
 }
});
test('soil handoff copies labels only, keeps the cultivar fixed and excludes hydroponics',()=>{
 const p=soilDesign('maize',{left:2,right:0,pair:2,mode:1,reveal:true});
 assert.equal(p.confirmed,false);assert.equal(p.stage,0);
 p.confirmed=true;
 assert.deepEqual(p.values.soil,['粉质黏土','壤砂土','粉质黏土','壤砂土']);
 assert.deepEqual(p.values.water,['','','','']);
 assert.ok(initialFields(p).every(f=>f.id==='maize'&&f.height===undefined&&f.index===0));
 p.values.method.fill('水培');assert.match(checkDesign(p).problem,/土培/);
 p.values.method.fill('');assert.deepEqual(tableRows(p).find(r=>r[0]==='栽培方式').slice(1),Array(4).fill('土培'));
 p.values.soil=['土样甲','土样乙','土样甲','土样乙'];assert(checkDesign(p).ready);
 p.values.light=['4','8','4','8'];assert.match(checkDesign(p).problem,/还改变了每日光照/);
});
test('older six-condition trials keep the same controls and columns',()=>{
 const p=blankDesign('tomato');p.values.light=['6','6','8','8'];p.confirmed=true;
 const rows=tableRows(p),fields=initialFields(p);delete p.values.soil;
 assert.equal(rows.length,6);assert.deepEqual(tableRows(p),rows);assert.deepEqual(initialFields(p),fields);
});

test('numeric controls normalize decimal notation, reject invalid limits and keep zeros',()=>{
 const p=blankDesign('wheat');p.confirmed=true;
 p.values.light=['1','1.00','1','01'];assert(!checkDesign(p).ready);
 for(const bad of ['25','-1','','.0001','NaN','∞','2e1']){
   p.values.light[0]=bad;assert(!checkDesign(p).ready);
 }
 p.values.light[0]='0';assert(checkDesign(p).ready);
 p.values.water=['-1','2','2','2'];assert.match(checkDesign(p).problem,/非负/);
});
test('obsolete evidence cannot be silently substituted, revision is isolated from saved reports',()=>{
 const row={day:'2025-05-01',fields:[{height:'0',leaves:'3'}]};
 const d={id:'plots',evidence:[],config:{logs:[row]}};
 attach(d,'first',row);assert.equal(outdated(d,0),false);
 const saved=archived(d,'2026-01-01',d.config);
 row.fields[0].height='15';assert(outdated(d,0));
 assert.equal(saved.report.logs[0].fields[0].height,'0');
 assert.match(reportText(saved),/0 厘米/);
 attach(d,'second',row);assert(!outdated(d,1));
 d.config.logs=[];assert(outdated(d,1));assert(outdated(d,0));
 assert(!outdated({id:'plots',evidence:['图鉴形态对照']},0));
 assert(outdated({id:'plots',evidence:['2025-01-01 · 自填观察']},0));
});
test('erasing all measured values still leaves a change to account for',()=>{
 const day='2025-01-01';
 assert(unsaved({day,fields:[{}],logs:[{day,fields:[{height:'0'}]}]}));
});
