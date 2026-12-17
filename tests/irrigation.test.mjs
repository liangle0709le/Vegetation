import test from 'node:test';
import assert from 'node:assert/strict';
import {poured,waterSpan,pourEvidence,volumeAtDepth,hasPour} from '../src/school/watering.js';
import {matches,soilWater,soilFields,soilRows,soilComparison} from '../src/school/rootWater.js';
import {intervalSource,attach,outdated} from '../src/school/labRecords.js';
import {validate,resetReadings,observedAny,measured,asCSV,unsaved} from '../src/school/plotReadings.js';

test('FAO 56 example 36: all six root zones, soil volumes and published rounding',()=>{
 const table=soilRows();
 assert.equal(table.length,7);
 assert.deepEqual(table.slice(1).map(r=>r.slice(8,10)),[[72,29],[136,54],[96,38],[108,59],[204,112],[144,79]]);
 for(const row of table.slice(1)){
   assert.equal(Math.round((row[4]-row[5])*1000),row[6]);
   assert.equal(row[6]*row[3],row[8]);
   assert.equal(Math.round(row[7]*row[8]),row[9]);
   assert.match(row.at(-1),/fao.org.*x0490e0e/);
 }
 for(const bad of [-1,3,1.5,'0'])assert.throws(()=>soilWater('tomato',bad),RangeError);
 assert.throws(()=>soilWater('potato',0),RangeError);
 assert.throws(()=>soilFields(1,1),RangeError);
});
test('every offered comparison fixes soil or crop and cites the chosen metric',()=>{
 for(let a=0;a<3;a++)for(let b=0;b<3;b++){
   if(a===b)continue;
   const rows=soilFields(a,b);
   for(const [pair,ids] of matches.entries())for(const [mode,key] of ['total','ready'].entries()){
     const [x,y]=ids.map(i=>rows[i]);
     const r=soilComparison(rows,pair,mode);
     assert.equal(x.id===y.id,pair<2);
     assert.equal(x.soil===y.soil,pair>=2);
     assert.match(r.control,pair<2?/只换土壤/:/换了作物/);
     assert.ok(r.result.includes(Math.abs(x[key]-y[key])+' 毫米'));
     assert.ok(r.record.includes(mode?'易利用水量':'总有效水量'));
     assert.match(r.record,/不表示今天应浇/);
   }
 }
});
test('depth to volume, including fractional litres, is area dependent',()=>{
 assert.deepEqual(volumeAtDepth(480,2),{ml:9600,litres:9.6});
 assert.deepEqual(volumeAtDepth(1,1),{ml:10,litres:0.01});
 assert.deepEqual(volumeAtDepth(0,4),{ml:0,litres:0});
 for(const args of [[4.8,2],[480,0],[-1,1]])assert.throws(()=>volumeAtDepth(...args),RangeError);
});
function log(day,amounts){
 return {day,fields:['20','20','40','40'].map((condition,i)=>({id:'bean',condition,poured:amounts[i]}))};
}
const logs=()=>[log('2024-02-28',['0.1',null,'0']),log('2024-02-29',['0.2','4','3.5']),log('2024-03-01',['900','1','200'])];
test('blank is unknown, explicit zero is an observation, watering alone does not measure a plant',()=>{
 for(const v of [undefined,' ','',null])assert.equal(poured({poured:v}),null);
 for(const v of ['-1','1e2','0.001','20mL','10000000','NaN'])assert.match(validate([{}, {poured:v}]),/B 田浇水量/);
 const fields=log('2024-02-28',['0','','.25','9999999.99']).fields;
 assert.equal(validate(fields),'');assert.ok(hasPour(fields)&&observedAny(fields));assert.ok(!measured(fields));
 assert.ok(unsaved({fields,logs:[]}));assert.match(pourEvidence({fields}),/实浇 0 毫升/);
 assert.equal(pourEvidence({fields:fields.slice(0,2)}),null);
 resetReadings(fields);assert.ok(!observedAny(fields));assert.equal(fields[0].condition,'20');
});
test('measure then water: count the leap day, exclude the end date and distinguish blanks from skipped dates',()=>{
 const rows=logs(),pair=[0,2];
 assert.equal(waterSpan(rows.slice(0,1),pair),null);
 const r=waterSpan(rows,pair);
 assert.equal(r.days,2);assert.equal(r.missing,false);
 assert.deepEqual(r.rows.map(v=>v.total),[0.3,3.5]);
 const partial=waterSpan(rows,[0,1]);
 assert.deepEqual(partial.rows.map(v=>v.total),[0.3,null]);
 const gap=waterSpan([rows[0],rows[2]],pair);
 assert.ok(gap.missing);assert.deepEqual(gap.rows.map(v=>v.total),[null,null]);
});
test('revisions track only relevant watering inside the measurement interval',()=>{
 const rows=logs(),d={id:'trial',config:{logs:rows},evidence:[]};
 for(const row of rows)for(const f of row.fields)f.height='9';
 attach(d,'water',intervalSource(rows,[0,2],'height',true));
 attach(d,'plain',intervalSource(rows,[0,2],'height'));
 rows[2].fields[0].poured='0';rows[0].fields[1].poured='75';
 assert.equal(outdated(d,0),false);
 rows[1].fields[2].poured='';
 assert.equal(outdated(d,0),true);assert.equal(outdated(d,1),false);
 rows[1].fields[2].poured='3.50';assert.equal(outdated(d,0),false);
 rows.splice(1,1);assert.equal(outdated(d,0),true);
});
test('watering columns coexist with stage observations and leave old exports unchanged',()=>{
 const rows=logs(),describe=()=>({name:'菜豆',label:'展叶',citation:'source',url:'url'});
 const old=asCSV(rows,describe),sheet=asCSV(rows,describe,{label:'叶',note:'看',citation:'source',url:'url'},null,true);
 assert.equal(old[0].length,9);assert.equal(sheet[0].length,14);
 sheet.forEach((r,i)=>assert.deepEqual(r.slice(0,9),old[i]));
 assert.equal(sheet[2][9],'');assert.equal(sheet[3][9],0);assert.match(sheet[0][9],/毫升\/株/);
});
