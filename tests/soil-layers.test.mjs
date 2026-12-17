import test from 'node:test';
import assert from 'node:assert/strict';
import {soilFields,soilRows,soilWater} from '../src/school/rootWater.js';
import {layerOf,count,stepCm,layerRecord} from '../src/school/soilLayers.js';
import {soilSection} from '../src/school/soilSection.js';
import {Box3} from 'three';

test('the six uniform layers reproduce every example 36 TAW, with no moisture inference below the root zone',()=>{
 assert.equal(count,6);assert.equal(stepCm,20);
 for(const id of ['tomato','maize'])for(let n=0;n<3;n++){
   const f=soilWater(id,n),layers=Array.from({length:count},(_,i)=>layerOf(f,i));
   assert.equal(layers.reduce((a,s)=>a+s.mm,0),f.total);
   assert.equal(layers.filter(l=>l.inside).length,id==='tomato'?4:6);
   assert.deepEqual(layers.map(l=>l.inside?l.mm:null),layers.map((_,i)=>i>=4&&id==='tomato'?null:[18,34,24][n]));
   for(const invalid of [6,-1,0.25,NaN])assert.throws(()=>layerOf(f,invalid),RangeError);
 }
 assert.equal(soilRows().length,7);
 const note=layerRecord(soilFields(0,2),4);
 assert.match(note,/80–100 厘米.*番茄.*根区外.*玉米.*120 × 0.2 ＝ 24 毫米.*式 82/);
});
test('cross sections use common depth, metric ruler and continuous selection around all sides',()=>{
 const view=soilSection(),resources=new Set();
 for(const limit of [80,120])for(let i=0;i<count;i++){
   const objects=view.parts(limit,i);
   const of=name=>objects.filter(m=>m.name===name);
   assert.equal(of('zone').length,limit/20);assert.equal(of('lower').length,6-limit/20);
   const step=of('zone')[0].position.y-of('zone')[1].position.y;
   for(const name of ['marker','end']){
     const rim=of(name);assert.equal(rim.length,4);
     for(const [j,m] of rim.entries())assert.ok(Math.abs(m.position.y+(i+Math.floor(j/2))*step)<1e-6);
   }
   const rulers=of('ruler');assert.equal(rulers.length,4*limit/20);
   for(const m of objects){
     const b=new Box3().setFromObject(m);
     assert(!b.isEmpty());assert.ok(b.max.y<.04&&b.min.y>-(6*step+.04));
     assert.equal(m.geometry.attributes.color.count,m.geometry.attributes.position.count);
     resources.add(m.geometry);resources.add(m.material);
   }
 }
 assert.equal(resources.size,6);
 let disposed=0;
 for(const r of resources)r.addEventListener('dispose',()=>disposed++);
 view.dispose();assert.equal(disposed,6);
});
