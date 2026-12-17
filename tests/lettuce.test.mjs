import test from 'node:test';
import assert from 'node:assert/strict';
import {dates,rooms,startRooms,group,swap,evidence,lettuceRows} from '../src/school/lettuceData.js';

test('Lugano sample identities and every 7-day interval match the source extract',()=>{
 const [, ...rows]=lettuceRows();
 assert.equal(rows.length,198);
 assert.deepEqual(rooms,[303,304,305,306,307,308]);
 assert.deepEqual(dates,['2022-05-10','2022-05-17','2022-05-24','2022-05-31','2022-06-07','2022-06-14']);
 assert.equal(new Set(rows.map(row=>row[8])).size,198);
 rows.forEach(([id,variety,day,room,tag,width,weight,height,file],i)=>{
   assert.equal(id,'Image'+(i+16));assert.equal(variety,'Lugano');
   assert.equal(file,day+'_'+room+'_'+tag+'_rgb.png');
   assert.ok(width>0&&weight>0);
   if(day==='2022-05-17')assert.equal(height,'');else assert.ok(height>0);
 });
});
test('Averages retain missingness, sample scope, decimal rounding and unequal coverage',()=>{
 for(const room of rooms)for(let week=0;week<6;week++){
   const {means,samples}=group(room,week);
   if(week===5&&room<306){
    assert.deepEqual(means,[null,null,null]);assert.equal(samples.length,0);continue;
   }
   assert.deepEqual(samples.map(r=>r[3]),['L1','L2','L3','R4','R5','R6']);
   assert.equal(means[2]===null,week===1);
   for(const [i,m] of means.entries())if(m!==null){
    const mean=samples.reduce((s,r)=>s+r[i+4],0)/6;
    assert.ok(Math.abs(mean-m)<0.00500001);
   }
 }
 assert.deepEqual(group(303,4).means,[32.83,265.35,15.92]);
 assert.deepEqual(group(304,4).means,[30.25,307.99,16.33]);
});
test('Room swap cannot duplicate plots or fabricate a comparison from an empty room',()=>{
 const swapped=swap(startRooms,3,303);
 assert.deepEqual(swapped,[307,304,306,303]);assert.deepEqual(startRooms,[303,304,306,307]);
 assert.equal(evidence(startRooms,5,[0,1]),'');
 assert.equal(evidence(startRooms,4,[2,2]),'');
 assert.match(evidence(startRooms,5,[2,3]),/2022-06-14.*Image196–201.*Image202–207/);
 assert.match(evidence(swapped,1,[0,1]),/307 室.*高度缺测.*10\.4121\/21960932.v1/);
});
