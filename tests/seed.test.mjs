import test from 'node:test';
import assert from 'node:assert/strict';
import {seedIds,soilTemps,seedRows,example,compareSeeds,seedNote,reading} from '../src/school/seedData.js';
import {auditTemperature,cardinal,cmaRice} from '../scripts/cardinal-review.mjs';

test('seed records preserve days, Fahrenheit columns and distinct unmeasured states',()=>{
 const [, ...rows]=seedRows();
 assert.equal(rows.length,72);
 assert.equal(new Set(rows.map(r=>r[1]+r[2])).size,72);
 for(const r of rows){
   assert.equal(r[2],32+r[3]*9/5);
   assert.equal(r[4],.5);
   if(r[6]==='')assert(['极少或未发芽','未试验'].includes(r[7]));
   else assert.equal(r[5],r[6]);
   const unfolded=['番茄','黄瓜','茄子','生菜','萝卜','胡萝卜'].includes(r[0]);
   assert.equal(r[11],unfolded?'子叶':'出苗');
   if(unfolded)assert.match(r[12],/^BBCH 10 ·/);
   assert.match(r[13],/#page=\d+$/);
 }
 assert.equal(reading('cucumber',10).status,'极少或未发芽');
 assert.equal(reading('cucumber',40).status,'未试验');
 assert.throws(()=>reading('tomato',21));
 assert.throws(()=>reading('wheat',20));
 assert.throws(()=>compareSeeds({...example(),temps:[0,10,10,30]}));
});

test('each of 1008 four-temperature selections shows the atlas only on and after the source day',()=>{
 let count=0;
 for(const id of seedIds)for(const a of soilTemps)for(const b of soilTemps.filter(t=>t>a))
 for(const c of soilTemps.filter(t=>t>b))for(const d of soilTemps.filter(t=>t>c)){
   const temps=[d,a,c,b],start={temps,id,day:0};
   const {max,dates}=compareSeeds(start);
   assert(dates.every((v,i)=>v>0&&(i===0||dates[i-1]<v)));
   for(let day=0;day<=max;day++){
     const state=compareSeeds({...start,day});
     for(const [i,bed] of state.beds.entries()){
       const actual=reading(id,temps[i]);
       const visible=typeof actual.raw==='number'&&day>=actual.raw;
       assert.equal(bed.index,visible?0:-1);
       assert.equal(bed.reached,visible);
       if(actual.days===null)assert(bed.label.includes(actual.status));
     }
   }
   assert.throws(()=>compareSeeds({...start,day:max+1}));count++;
 }
 assert.equal(count,1008);
});

test('the lesson compares actual numbers, including equal days, reversals and missing cases',()=>{
 assert.match(compareSeeds(example()).summary,/35 ℃ 比 25 ℃ 暖，出苗反而晚了 3 天/);
 assert.match(seedNote(example()),/15 ℃ 14 天，20 ℃ 8 天，25 ℃ 6 天，35 ℃ 9 天/);
 assert.match(compareSeeds({...example(),temps:[0,5,25,30]}).summary,/25 ℃、30 ℃ 最早.*一样早/);
 assert.match(compareSeeds({...example(),id:'eggplant',temps:[0,5,25,35]}).summary,/不能比较/);
 assert.equal(compareSeeds({...example(),id:'eggplant',temps:[0,5,10,35]}).max,0);
});

test('a general growth range is not interchangeable with a seed germination or cultivar threshold',()=>{
 const check=(id,k,v,other)=>auditTemperature('CROP_METADATA',id,id,k,v,other,{state:'待核',note:'',ref:'',url:''});
 assert.equal(check('maize','optTemp',27,30).state,'待核');
 assert.equal(check('maize','maxTemp',37,40).row[10],'超出范围');
 assert.equal(check('rapeseed','optTemp',17,22).state,'待核');
 assert.equal(check('rapeseed','optTemp',22,17).state,'范围内示例');
 assert.equal(check('tomato','baseTemp',10,10).state,'待核');
 assert.match(check('tomato','baseTemp',10,10).note,/发芽土温/);
 assert.deepEqual(cardinal.rice[3],[36,38]);assert.deepEqual(cmaRice[2],[35,38]);
 assert.equal(check('cotton','baseTemp',12,12).state,'待核');
});
