import test from 'node:test';
import assert from 'node:assert/strict';
import {period,observation,fields,season,rotations} from '../src/atlas/almanac.js';
import {sites,records,windowFor,stateOn,rotationEvidence,rotationRows,termRows} from '../src/school/rotation.js';
import {stationOptions,timeline,compareClocks} from '../src/school/phenology.js';

test('each dial action identifies the right crop and atlas even for two actions within a term',()=>{
 for(const field of fields){
  const cal=season(field);
  for(const s of cal.steps){
   const page=period(cal,s.term,s.order);
   assert.equal(page.chosen,s);
   assert.equal(page.crop,['wheat',field.summer,field.summer,'wheat'][s.order]);
   assert.equal(observation(page,s.term)[0],s.order%2?'sprout':'full');
  }
 }
 assert.equal(period(season(fields[0]),8,1).crop,'maize');
 assert.equal(period(season(fields[0]),8,3).crop,'wheat');
});
test('four rotation records preserve all 15 dates and only seven known intervals',()=>{
 assert.equal(sites.length,4);
 assert.deepEqual(records(false).map(r=>r.gap),[2,2,12,7]);
 assert.deepEqual(records(true).map(r=>r.gap),[5,9,12,null]);
 assert.equal(rotationRows().length,16);
 assert.equal(termRows().length,73);
 assert.deepEqual(rotations[3].dates,[1124,608,615,1129]);
 assert.match(rotationEvidence(true,true,2,[2,3]),/后茬日期未记录.*不能比较/);
});
test('June 12 versus two days after harvest',()=>{
 const states=(r,n)=>records(false).map(o=>stateOn(o,false,r,n));
 assert.deepEqual(states(false,11).map(s=>s.state),['before','next','between','between']);
 assert.deepEqual(states(true,2).map(s=>s.state),['plant','plant','between','between']);
 assert.deepEqual(states(true,7).map(s=>s.state),['next','next','between','plant']);
});
test('every slider position has a real calendar date, an in-season bound and the correct crop or gap',()=>{
 for(const autumn of [false,true])for(const relative of [false,true]){
  const view=windowFor(autumn,relative);
  for(const r of view.rows){
   for(let j=0;j<=view.last;j++){
    const {term,at,crop,state}=stateOn(r,autumn,relative,j);
    assert(term);
    if(relative)assert.equal(at-r.cut.when,j);
    if(at<r.cut.when)assert.equal(crop,r.cut.crop);
    else if(at===r.cut.when)assert.equal(state,'cut');
    else if(!r.plant)assert.equal(state,'unknown');
    else if(at<r.plant.when)assert.equal(state,'between');
    else assert.equal(crop,r.plant.crop);
   }
   for(const e of [r.cut,r.plant].filter(Boolean))assert.equal(stateOn(r,autumn,relative,view.offset(r,e)).at,e.when);
  }
 }
});
test('two clocks preserve ties, even when the leading station changes',()=>{
 for(const relative of [false,true]){
   const clocks=(id,num)=>compareClocks(timeline(id,stationOptions(id).slice(0,4).map(([k])=>k),relative),num);
   assert.match(clocks('wheat',15),/B 站.*2025-03-29.*D 站.*171 天/);
   assert.match(clocks('sunflower',12),/B 站.*A、C 站.*11 天/);
   assert.equal(clocks('wheat',10),'');
 }
});

test('calendar comparisons use civil labels, not ordinal days, across leap day and the January boundary',()=>{
 const [, ...rows]=termRows();
 const pair=(year,name)=>rows.find(r=>r[1]===year&&r[2]===name);
 assert.deepEqual(pair(2012,'惊蛰').slice(9),['2026-03-05','https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T2026c.txt',0]);
 assert.equal(pair(2011,'芒种').at(-1),-1);
 assert.equal(pair(2012,'冬至').at(-1),1);
 assert.equal(pair(2011,'小寒')[9],'2027-01-05');
 assert.equal(pair(2011,'大寒')[3],'2012-01-21');
 assert.deepEqual(sites.slice(0,2).map(s=>s.events[1]-s.bounds[8]),[9,6]);
 for(const r of rows){
   assert.equal(r[3].slice(5,7),r[9].slice(5,7));
   assert.equal(r[11],Number(r[9].slice(-2))-Number(r[3].slice(-2)));
 }
});
