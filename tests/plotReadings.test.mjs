import test from 'node:test';
import assert from 'node:assert/strict';
import {value,validate,measured,summary,changePlant,resetReadings,seriesFor,nearest,asCSV,comparePair} from '../src/school/plotReadings.js';
import {criterion} from '../src/atlas/criteria.js';

const record=day=>({day,fields:[0,1,2,3].map(index=>({id:'maize',index,condition:'朝南'}))});
test('distinguish blank, zero and invalid raw observations',()=>{
 const {fields}=record('2024-01-01');
 const f=fields[0];
 assert.equal(measured(fields),false);
 f.height='0';f.leaves='0';
 assert.equal(value(f,'height'),0);
 assert.equal(summary(f),'株高 0 厘米，展开的真叶数 0 片');
 assert.equal(validate(fields),'');
 for(const bad of ['-2','1e3','∞','0.123','100000','x']){
   f.height=bad;assert.match(validate(fields),/A 田株高/);
 }
 f.height='.01';f.leaves='2.5';assert.match(validate(fields),/真叶数/);
 resetReadings(fields);
 assert.equal(measured(fields),false);
 assert.deepEqual(fields,record('').fields);
});
test('actual day intervals including leap day, missing observations and changed trials',()=>{
 const logs=['2024-02-28','2024-03-01','2024-03-08'].map(record);
 for(const [i,row] of logs.entries())row.fields.forEach(f=>f.height=String(i));
 delete logs[1].fields[0].height;
 logs[1].fields[1].condition='另一处';
 logs[2].fields[2].id='lettuce';
 logs[1].fields[3].index=2;
 const {series,days}=seriesFor(logs,'height');
 assert.deepEqual(days,[0,2,9]);assert.equal(nearest(days,5),1);
 assert.deepEqual(series[0],[{x:0,y:0},null,{x:9,y:2}]);
 assert.deepEqual(series.map(line=>line.filter(x=>!x).length),[1,2,1,0]);
 assert.equal(seriesFor([],'height'),null);
});
test('same-day comparison and source-linked raw CSV include only student observations',()=>{
 const r=record('2025-04-01'),[a,b]=r.fields;
 assert.match(comparePair(r,'height',0,1),/不全/);
 a.height='0.30';b.height='0.1';b.leaves='0';
 assert.match(comparePair(r,'height',0,1),/高 0.2 厘米/);
 assert.match(comparePair(r,'height',0,0),/不同的田/);
 b.id='lettuce';assert.match(comparePair(r,'height',0,1),/作物不同/);
 const rows=asCSV([r],f=>({name:f.id,...criterion(f.id,f.index)}));
 assert.equal(rows.length,5);assert.match(rows[1][5],/BBCH/);
 assert.match(rows[1][6],/#page=/);assert.deepEqual(rows[2].slice(-2),[0.1,0]);
 assert.deepEqual(rows[3].slice(-2),['','']);
});

import {observedAny,hasReading,stageSummary} from '../src/school/plotReadings.js';
test('a phase copied from the atlas is separate from measurements and day-specific confirmation',()=>{
 const r=record('2026-04-02'),fields=r.fields;
 assert(!observedAny(fields));
 assert.match(stageSummary(fields[0],'拔节'),/^图鉴示意/);
 fields[0].stageSeen=true;
 assert(observedAny(fields));assert(!hasReading(fields));
 fields[1].height='0';assert(hasReading(fields));
 const rows=asCSV([r],f=>({name:f.id,...criterion(f.id,f.index)}));
 assert.match(rows[1][4],/^对照实物/);
 assert.match(rows[2][4],/^图鉴示意/);
 assert.equal(rows[2][7],0);
 resetReadings(fields);assert(!observedAny(fields));assert(!('stageSeen' in fields[0]));
});

test('replacement clears only plant observations, including explicit zero, not the bed air or saved row',()=>{
 const row=record('2026-03-01');
 const original={...row.fields[0],plantTag:'3',air:{8:'12'}};
 Object.assign(row.fields[0],original,{height:'12',leaves:'3',seen:'no',poured:'0',stageSeen:true});
 const f=structuredClone(row.fields[0]);
 assert.equal(changePlant(f,'3',()=>assert.fail('unchanged')),false);
 assert.equal(changePlant(f,'7',()=>false),false);
 assert.deepEqual(f,row.fields[0]);
 assert.ok(changePlant(f,'7',()=>true));
 assert.deepEqual(f,{...original,plantTag:'7'});
 assert.equal(row.fields[0].height,'12');
 for(const k of ['height','leaves','poured','seen']){
   const sample={...f,[k]:k==='seen'?'no':0};
   assert.equal(changePlant(sample,'',()=>false),false);
   assert.ok(changePlant(sample,'',()=>true));
   assert.ok(!('plantTag' in sample)&&!(k in sample));
 }
});
