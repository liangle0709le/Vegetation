import { test } from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';

const bundle=await build({entryPoints:['src/school/data.js'],write:false,bundle:true,format:'esm',platform:'node'});
const {zeroBase,headingStudy,emergenceDetails,emergence,wheatThermal,base,standard,dates,endIndex,readings,readDay,studies,studyRows,contrast,observations,growth}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const weather=JSON.parse(await readFile('src/components/nanjing.json','utf8'));

test('the four solar terms, the actual day counts and the leap day line up',()=>{
 assert.deepEqual(standard.map(i=>dates[i]),['2023-10-08','2023-10-24','2023-11-08','2023-11-22']);
 assert.equal(dates.at(-1),'2024-02-29');
 assert.equal(dates.length,145);
 assert.equal(weather.temperature_2m_mean.length,dates.length);
 assert.equal(endIndex(standard,true),99);
 assert.equal(endIndex(standard,false),144);
 dates.forEach((d,i)=>assert.equal((Date.parse(d)-Date.parse(dates[0]))/86400000,i));
});
test('heat readings agree with independent daily sums for every selectable sowing',()=>{
 assert.equal(base,3.1);
 for(let s=0;s<=45;s++){
   assert.equal(readDay(s,false,s-1),null);
   let sum=0;
   for(let i=s;i<dates.length;i++){
     const t=weather.temperature_2m_mean[i];
     sum+=Math.max(0,t-3.1);
     const value=readDay(s,false,i);
     assert.equal(value.heat,Number(sum.toFixed(1)));
     assert.equal(value.count,i-s+1);
     assert.deepEqual(readDay(s,true,i-s),value);
   }
   assert.equal(readDay(s,true,dates.length-s),null);
 }
});
test('leading field changes when comparing the first week with the first month',()=>{
 assert.deepEqual(readings(standard,true,6).map(v=>v.heat),[109.6,113.2,51.1,51.1]);
 assert.deepEqual(readings(standard,true,29).map(v=>v.heat),[470.3,346.3,190.5,139.2]);
 assert.deepEqual(readings(standard,false,144).map(v=>v.heat),[855.5,611.2,376.2,276.5]);
 assert.match(contrast('A','B',109.6,113.2,'℃·天'),/^B比A多 3.6/);
 assert.match(contrast('C','D',51.1,51.1,'℃·天'),/相同/);
});
test('missing treatment is never a zero or a fourth experimental group',()=>{
 assert.deepEqual(studyRows(0,0),[1,2,3]);
 assert.deepEqual(studyRows(1,0),[0,1,2]);
 assert.deepEqual(studies[0].metrics.map(m=>m.values),[[null,49.2,88.8,37.8],[null,724,581,3043],[null,6.92,8.78,8.67]]);
 assert.deepEqual(studies[1].metrics[0].values,[61.5,45.9,80.0,null]);
});
const row=(day,...values)=>({day,values});
test('observations keep zero distinct from missing, reject invalid days and readings',()=>{
 const records=observations([row('4','0',''),row('','',''),row('2','1','0')],2);
 assert.deepEqual(records,{rows:[{day:2,values:[1,0]},{day:4,values:[0,null]}],errors:[]});
 for (const bad of [row('0','1','1'),row('','1',''),row('2','2','2'),row('3','-1','0'),row('3','3','x')]){
   assert.ok(observations([row('2','0','1'),bad],2).errors.length);
 }
});
test('the taller plant need not have grown more; use the first shared measurement',()=>{
 const {rows}=observations([row('1','','3'),row('7','9','7'),row('2','8','4')],2);
 assert.deepEqual(growth(rows,7,0,1).gains,[1,3]);
 assert.equal(growth(rows,7,0,1).start.day,2);
 assert.equal(growth(rows,1,0,1),null);
 assert.equal(growth(rows,2,1,0),null);
 assert.equal(growth(rows,7,0,0),null);
});

test('APSIM-Wheat eqs. 4 and 7 use a separate thermal clock for emergence',()=>{
 assert.deepEqual([-5,0,10,26,30,34,40].map(wheatThermal),[0,0,10,26,13,0,0]);
 for(const sow of standard){
   let total=0;
   assert(!emergence(sow,sow-1));
   for(let i=sow;i<dates.length;i++){
     const t=weather.temperature_2m_mean[i];
     assert(t<=26);
     total+=Math.round(Math.max(0,t)*10);
     assert.equal(emergence(sow,i),total>=1000);
   }
 }
});

test('all 46 sow dates keep crop emergence separate from the AGS2020 curve',()=>{
 for(let sow=0;sow<=45;sow++){
   let first=null,thermal=0,heat=0;
   assert.equal(emergenceDetails(sow,sow-1),null);
   for(let at=sow;at<dates.length;at++){
     const t=weather.temperature_2m_mean[at];
     assert.ok(t<=26);
     heat+=Math.max(0,Math.round(t*10)-31);
     if(first===null)thermal+=Math.max(0,Math.round(t*10));
     if(first===null&&thermal>=1000)first=at;
     const e=emergenceDetails(sow,at);
     assert.equal(e.first,first);
     assert.equal(+e.total.toFixed(1),thermal/10);
     assert.equal(emergence(sow,at),first!==null);
     assert.equal(readDay(sow,true,at-sow).heat,heat/10);
   }
   assert.notEqual(first,null);
 }
});

import {inWinterWindow,windowDays} from '../src/school/winterWindow.js';
test('weather window includes both endpoints without inferring completion',()=>{
 assert.deepEqual([-0.1,0,3.1,5,5.1,NaN,null].map(inWinterWindow),[false,true,true,true,false,false,false]);
 for(let sow=0;sow<=45;sow++){
   assert.equal(windowDays(readDay,sow,sow-1),null);
   let days=0;
   for(let at=sow;at<dates.length;at++){
     const t=weather.temperature_2m_mean[at];
     if(t>=0&&t<=5)days++;
     assert.equal(windowDays(readDay,sow,at),days);
   }
 }
});

import {validateSources} from '../scripts/source-lock.mjs';
import {kp,cma} from '../scripts/cardinal-review.mjs';
test('legacy audit fails closed on missing, changed or ambiguous sources',async()=>{
 const src=await build({entryPoints:['src/engine/agronomyData.ts'],write:false,bundle:true,format:'esm',platform:'node'});
 const {ALL_REFERENCES:refs}=await import('data:text/javascript;base64,'+Buffer.from(src.outputFiles[0].contents).toString('base64'));
 validateSources(refs,kp,cma);
 for(const id of [1,2,5,14]){
   const paper=refs.find(r=>r.id===id);
   for(const changed of [refs.filter(r=>r!==paper),[...refs,paper],
     refs.map(r=>r===paper?{...paper,url:'https://example.org'}:r),
     refs.map(r=>r===paper?{...paper,key:'other'}:r)])
      assert.throws(()=>validateSources(changed,kp,cma),new RegExp('Recheck source '+id+' '));
 }
});

test('two starting temperatures use the same weather for every allowed sowing date',()=>{
 assert.deepEqual(headingStudy,{base:3.1,zeroHeat:1553,estimatedHeat:1131,days:142});
 assert.equal(headingStudy.base,base);
 for(let s=0;s<=45;s++){
  let sum=0;
  for(let i=0;i<dates.length;i++){
   const z=zeroBase(s,i);
   if(i<s){assert.equal(z,null);continue}
   const added=Math.max(0,weather.temperature_2m_mean[i]);
   sum+=added;
   assert.equal(z.added,added);
   assert.equal(z.heat,+sum.toFixed(1));
   const v=readDay(s,false,i);
   assert.equal(+(z.added-v.added).toFixed(1),Math.min(base,added));
  }
 }
 assert.equal(zeroBase(0,dates.length),null);
});
