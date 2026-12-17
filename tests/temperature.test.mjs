import test from 'node:test';
import assert from 'node:assert/strict';
import {example,daySample,temperaturePair,temperatureNote,temperatureRows} from '../src/school/temperatureData.js';
import {climateRows} from '../src/school/roomData.js';
import {airStats,airReport,airFinding,airHours,airContrast} from '../src/school/airChecks.js';
import {legacyTemperature,contexts} from '../src/school/temperatureSources.js';
import {schedules} from '../src/atlas/stages.js';
import {blankDesign,initialFields,tableRows} from '../src/school/design.js';
import {asCSV,measured,observedAny,resetReadings,unsaved,validate} from '../src/school/plotReadings.js';

test('All 351 combinations reproduce the published hourly classroom extracts',()=>{
 const csv=climateRows().slice(1);
 for(const [room,col] of [3,5,9].entries())for(let day=0;day<39;day++){
  for(const [mode,hours] of [[12],[0,6,12,18],Array.from({length:24},(_,i)=>i)].entries()){
    const r=daySample(room,day,mode);
    const records=hours.map(i=>csv[24*day+i]);
    const values=records.map(row=>row[col]);
    assert.deepEqual(r.points.map(p=>p.row),records.map(row=>row[2]));
    assert.deepEqual(r.points.map(p=>p.y),values);
    const sum=values.reduce((s,v)=>s+Math.round(v*10),0);
    assert.equal(r.mean,Math.floor((2*sum+hours.length)/(2*hours.length))/10);
    assert.equal(r.low.y,Math.min(...values));assert.equal(r.high.y,Math.max(...values));
    if(mode===0)assert.equal(r.spread,null);
  }
 }
 assert.throws(()=>daySample(0,39,2));assert.throws(()=>temperaturePair({...example,a:28}));
});
test('Same full-day displayed mean can conceal different extremes and noon readings',()=>{
 const key={...example,mode:2},[a,b]=temperaturePair(key);
 assert.equal(a.total,b.total);assert.equal(a.mean,19.8);
 assert.deepEqual([a.spread,b.spread],[13.6,10.3]);assert.equal(a.high.x,16);
 assert.deepEqual(temperaturePair(example).map(r=>r.mean),[24.2,22.6]);
 assert.deepEqual(temperaturePair({...example,mode:1}).map(r=>r.mean),[19.8,18.9]);
 assert.match(temperatureNote(key),/19.8.*13.6.*19.8.*10.3.*21960932/);
 assert.equal(temperatureRows(key).length,49);
 assert.deepEqual(temperatureRows(example)[1].slice(5,7),['','']);
});
test('Schedules, incomplete and negative thermometer readings never supply plant readings',()=>{
 const design=blankDesign('lettuce');
 design.target='temperature';design.confirmed=true;design.tempTimes='class';
 design.values.temperature=['18','18','20','20'];
 assert.equal(tableRows(design).at(-1)[1],'8、12、16 时');
 const fields=initialFields(design),log={day:'2026-03-02',fields};
 assert(!observedAny(fields));assert.equal(airFinding(log,'class'),null);
 fields[0].air={8:'-2.22',12:'0',16:'3.2'};
 fields[1].air={8:'1',12:'2',16:'3'};
 fields[2].air={8:'5',16:'-2'};
 const r=airStats(fields[0],'class');
 assert.equal(r.mean,.33);assert.equal(r.spread,5.42);
 assert.equal(airStats(fields[2],'class').mean,null);
 assert(unsaved({day:'',logs:[],fields}));assert(!measured(fields));
 assert.equal(airFinding(log,'class'),null);
 fields[2].air[12]='x';assert.match(validate(fields,'class'),/C 田 12:00/);
 fields[2].air[12]='0';
 assert.match(airFinding(log,'class'),/实测气温.*计划平均气温/);
 assert.match(airReport(log,'class')[0],/-2.22 \/ 0 \/ 3.2/);
 const rows=asCSV([log],()=>({}),null,'class');
 assert.deepEqual(rows[1].slice(-5),[-2.22,0,3.2,.33,5.42]);
 assert.deepEqual(rows[4].slice(-5),['','','','','']);
 resetReadings(fields);assert(!observedAny(fields));
});
test('Full-day and four-point measurements require all scheduled observations',()=>{
 for(const period of ['daily','four']){
   const f={air:Object.fromEntries(airHours(period).map(h=>[h,'0']))};
   assert.equal(airStats(f,period).mean,0);
   delete f.air[0];assert.equal(airStats(f,period).mean,null);
   assert.match(airReport({fields:[f]},period)[0],/缺测/);
 }
});
test('Contextual examples all link to a present stage, no numerical calibration',()=>{
 for(const [id,r] of Object.entries(contexts)){
   assert(schedules[id].stages.some(s=>s.key===r.phase));
   assert.match(r.url,/^https:\/\/(extension.usu.edu|www.agry.purdue.edu)\//);
   assert.equal(legacyTemperature(id,'gddTotal'),null);
 }
 assert.match(legacyTemperature('tomato','maxTemp').note,/不能当作整株/);
 assert.match(legacyTemperature('maize','baseTemp').note,/土温/);
});

test('compare all unequal planned pairs, giving reversed readings priority over ties',()=>{
 const targets=[22,18,20,20];
 const row=(...temps)=>({fields:temps.map((n,i)=>({condition:String(targets[i]),
   air:n==null?{}:{8:n,12:n,16:n}}))});
 const log=row(21,19,21,22);
 assert.match(airContrast(log,'class',targets).text,/A 田计划 22.*D 田.*却更低/);
 assert.match(airContrast(row(21,19,21,20),'class',targets).text,/显示的实测均温相同/);
 assert.match(airContrast(row(21,19,20,20.5),'class',targets).text,/A 田计划 22.*B 田.*也更高/);
 assert.equal(airContrast(row(null,null,18,22),'class',targets).text,'');
 assert.equal(airContrast(log,'class',undefined),null);
 assert.equal(airReport(log,'class').length,4);
});
test('temperature differences are signed and missing readings stay blank in exports',()=>{
 const targets=[-1,0,1,2],log={fields:[-1.11,0,1.22,null].map((n,i)=>({
   condition:String(i),air:n==null?{8:'0'}:{8:n,12:n,16:n}
 }))};
 const {delta,text}=airContrast(log,'class',targets);
 assert.deepEqual(delta,[-.11,0,.22,null]);
 assert.match(text,/测齐的 3 块田/);
 assert.equal(airReport(log,'class',targets).at(-1),text);
 assert(airFinding(log,'class',targets).endsWith(text));
 const rows=asCSV([log],()=>({} ),null,'class',false,targets);
 const column=rows[0].indexOf('所测均温减计划气温（℃）');
 assert.deepEqual(rows.slice(1).map(r=>r[column]),[-.11,0,.22,'']);
 assert(rows.every(r=>r.length===rows[0].length));
 log.fields[0].air[8]='x';
 assert.equal(airContrast(log,'class',targets),null);
});
