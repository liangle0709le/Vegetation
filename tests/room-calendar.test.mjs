import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {climateRows,sameHour,sameHourRecord,days} from '../src/school/roomData.js';
import {review} from '../scripts/house-review.mjs';
import {houses} from '../src/atlas/houses.js';
import {landGuide,housePages,TERRAIN_METADATA} from '../src/school/fieldPlan.js';

test('The 96 calendars match every indoor and outdoor observation in the teacher export',()=>{
 const csv=climateRows().slice(1);
 assert.equal(new Date(days[0]).getUTCDay(),1);
 for(let h=0;h<24;h++)for(const room of [1,2])for(const m of [0,1]){
  const result=sameHour(h,m,room);
  const rows=csv.filter(r=>r[1]===String(h).padStart(2,'0')+':00');
  const inside=room===1?5+m:9+m,outside=3+m;
  assert.equal(result.entries.length,39);
  assert.equal(result.high,rows.filter(r=>r[inside]>r[outside]).length);
  assert.equal(result.low,rows.filter(r=>r[inside]<r[outside]).length);
  assert.equal(result.equal,rows.filter(r=>r[inside]===r[outside]).length);
  for(const [i,r] of rows.entries()){
   assert.deepEqual(result.entries[i],{day:i,date:r[0],row:r[2],inside:r[inside],outside:r[outside],delta:+(r[inside]-r[outside]).toFixed(1)});
   if(i)assert.equal(r[2]-rows[i-1][2],288);
  }
 }
 assert.throws(()=>sameHour(24,0,1));assert.throws(()=>sameHour(12,0,0));
});
test('Night counterexample, reading ties and humidity units use the correct series',()=>{
 const night=sameHour(21,0,1);
 assert.deepEqual(night.entries.filter(e=>e.delta<0).map(e=>e.date),['2022-05-05','2022-05-14','2022-05-16']);
 assert.equal(night.entries[4].delta,3.3);
 assert.equal(sameHour(12,0,1).high,39);
 assert.match(sameHourRecord(21,0,1),/36 天，低 3 天.*reference.*21960932.v1.*CC BY/);
 assert.match(sameHourRecord(21,1,2),/相对湿度.*18 天，低 21 天.*cva/);
 const hours=Array.from({length:24},(_,h)=>sameHour(h,0,1));
 assert.equal(hours.reduce((n,r)=>n+r.equal,0),1);
});
test('Every terrain has a source or its own corresponding structure page',()=>{
 assert.deepEqual(Object.keys(TERRAIN_METADATA).sort(),[...Object.keys(landGuide),...Object.keys(housePages)].sort());
 assert.deepEqual([...Object.values(housePages),'low-tunnel','shade-net','drip','wick-pot','raised-bed','tomato-cage'].sort(),Object.keys(houses).sort());
 for(const [k,page] of Object.entries(housePages)){
  assert.equal(TERRAIN_METADATA[k].label,houses[page][0]);
  assert.match(review('TERRAIN_METADATA',k,'tempBonus').note,/36 天.*低 3 天.*不能直接校准/);
 }
 for(const [k,guide] of Object.entries(landGuide)){
  assert.match(guide.url,/^https:\/\/www\.fao\.org/);
  assert.equal(review('TERRAIN_AGRO',k,'note').url,guide.url);
  assert.match(review('TERRAIN_METADATA',k,'tempBonus').note,/不能.*气温加值/);
 }
});
test('Only the greenhouse branches read legacy ventilation scores',async()=>{
 const engine=await readFile('src/engine/phenologyEngine.ts','utf8');
 assert.equal(engine.match(/terrain\.ventilationScore/g).length,2);
 assert.match(engine,/const isGH = plot\.terrainType\.includes\('greenhouse'\)/);
 assert.match(engine,/effectiveIndoorTemp = isGH && effTemp > 28\s*\? effTemp - \(terrain\.ventilationScore/);
 assert.match(engine,/if \(isGH\) \{\s*\/\/[^\n]*\s*const humidityStagnation = Math\.max\(0, 1 - terrain\.ventilationScore\)/);
 for(const k of Object.keys(TERRAIN_METADATA)){
  const {state}=review('TERRAIN_METADATA',k,'ventilationScore');
  assert.equal(state,landGuide[k]?'露地未使用':undefined);
 }
});
