import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {patch} from '../src/school/leafPatch.js';
import {healthRows} from '../src/school/healthRows.js';
import {orchardReview} from '../scripts/orchard-review.mjs';
import observations from '../scripts/leaf-observations.json' with {type:'json'};

test('leaf cross section retains only the upper skin over a window, never over a hole',()=>{
 for(const cut of [true,false])for(const hole of [true,false]){
   const specimen=patch({cut},hole);
   const ray=x=>new Raycaster(new Vector3(x,.11,2),new Vector3(0,0,-1)).intersectObjects(specimen.meshes);
   assert(ray(.8).length>=2);
   const middle=ray(.04);
   if(hole)assert.equal(middle.length,0);
   else{
     assert.equal(middle.length,1);
     assert.equal(middle[0].object.name,'保留的上表面');
     assert(middle[0].point.z>.1);
   }
   const front=new Raycaster(new Vector3(.8,-.6,2),new Vector3(0,0,-1));
   assert.equal(front.intersectObjects(specimen.meshes).length===0,cut);
   specimen.dispose();
 }
});
test('UC IPM examples require the original name, host list and context',()=>{
 const rows=healthRows();
 assert.equal(observations.length,7);
 for(const [key,latin,list,path] of observations){
   const original={key,latin,hosts:list.split(','),type:'pest'};
   const ex=orchardReview(original,'type','example');
   assert.equal(ex.state,'生态作用示例');
   assert.equal(ex.url,'https://ipm.ucanr.edu/agriculture/'+path+'/');
   assert.equal(orchardReview(original,'hosts','example').state,'寄主示例');
   assert.equal(orchardReview({...original,latin:'unknown'},'type','example'),null);
   assert.equal(orchardReview({...original,hosts:['other']},'hosts','example'),null);
   assert.equal(orchardReview(original,'sizeMm','example'),null);
   if(key==='diamondback-moth'||key==='cabbage-butterfly')assert(rows.some(row=>row.at(-1)===ex.url));
 }
});
