import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dates,rooms,group,weighPair} from '../src/school/lettuceData.js';

test('a matching diameter does not imply matching fresh weight',()=>{
 const a=weighPair(304,4,[168,169],2);
 assert.equal(a.correct,false);
 assert.equal(a.result,'L3 比 R4 重 11.61 克。');
 assert.match(a.note,/2022-06-07.*304 室.*一样重.*Image168.*30.00.*311.62.*Image169.*30.00.*300.01.*10.4121\/21960932.v1/);
 assert.match(weighPair(304,4,[166,171],1).inference,/更轻/);
 assert.equal(weighPair(304,4,[169,168],1).correct,true);
 for(const args of [[304,4,[168,168],1],[304,4,[168,160],1],[304,5,[168,169],0],[304,4,[168,169],-1],[304,4,[168,169,170],2]]){
   assert.equal(weighPair(...args),null);
 }
});

test('every within-room pair compares just the two sampled plants on that date',()=>{
 let n=0;
 for(const room of rooms)for(const [week,date] of dates.entries()){
   const {samples}=group(room,week);
   for(const [i,a] of samples.entries())for(const b of samples.slice(i+1)){
     const winner=a[5]>b[5]?0:a[5]<b[5]?1:2;
     for(const prediction of [0,1,2]){
       const pair=weighPair(room,week,[a[0],b[0]],prediction);
       assert.equal(pair.correct,prediction===winner);
       assert(pair.note.includes(date));
       assert(pair.note.includes('Image'+a[0])&&pair.note.includes('Image'+b[0]));
       if(winner!==2)assert(pair.result.includes(Math.abs(a[5]-b[5]).toFixed(2)));
     }
     n++;
   }
 }
 assert.equal(n,495);
});
