import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({
 stdin:{contents:"export * from './src/school/data.js';export * from './src/school/rootModel.js';export * from './src/atlas/plants.js'",resolveDir:process.cwd()},
 platform:'node',format:'esm',bundle:true,write:false
});
const {studies,letterResult,rootModel,rootTip,specimen,rootChallenges}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
test('Li tables 1 and 2, cultivar Dasusheng, means, SE and significance groups',()=>{
 const [shoot,length,roots]=studies[0].metrics;
 const tables=[
  [shoot,1,[[49.2,2.34,'b'],[88.8,9.47,'a'],[37.8,2.67,'b']]],
  [length,2,[[724,126,'b'],[581,113,'b'],[3043,231,'a']]],
  [roots,1,[[6.92,.43,'b'],[8.78,1.24,'a'],[8.67,1.20,'a']]]
 ];
 for(const [m,table,systems] of tables){
   assert.equal(m.table,table);
   assert.deepEqual(m.values.map((v,i)=>[v,m.se[i],m.group[i]]),[[null,null,null],...systems]);
   assert.equal(letterResult(m,0,2),'');
 }
 assert.match(letterResult(roots,2,3),/未检出/);
 assert.match(letterResult(shoot,2,3),/检出了/);
 assert.match(letterResult(length,1,2),/未检出/);
 const second=studies[1].metrics[0];
 assert.equal(letterResult(second,1,2),'');
 assert.deepEqual(second.values,[61.5,45.9,80,null]);
});
test('the two studies use distinct hydroponic systems and the missing methods have no readings',()=>{
 assert.match(rootTip(0,2),/槽底/);
 assert.match(rootTip(1,2),/通气/);
 assert.match(rootTip(0,1),/珍珠岩/);
 assert.doesNotMatch(rootTip(1,1),/珍珠岩/);
 for(const [s,qs] of rootChallenges.entries()){
   assert.equal(qs.length,3);
   for(const [q,i] of qs){
     assert.equal(studies[s].metrics[0].values[i]==null,q.includes('没有测量数据'));
   }
 }
});
test('all 16 views have atlas crowns, identifiable equipment, finite geometry and roots within the vessel',()=>{
 for(const phase of [1,2]){
   const source=specimen('lettuce',phase,true);
   for(const study of [0,1])for(const method of [0,1,2,3]){
     const {meshes,tips}=rootModel(method,study,phase);
     const part=k=>meshes.find(m=>m.name===k);
     for(const m of source.meshes)assert.deepEqual(part(m.name).geometry.attributes.position.array,m.geometry.attributes.position.array);
     for(const m of meshes){
       const g=m.geometry;
       assert.ok(g.attributes.position.array.every(Number.isFinite),m.name);
       assert.equal(g.attributes.color.count,g.attributes.position.count);
       assert.ok(g.index.count>0 && g.index.array.every(i=>i<g.attributes.position.count));
       assert.ok(tips[m.name]);
       g.computeBoundingBox();
     }
     const roots=part('根').geometry.boundingBox;
     assert.ok(roots.max.y>.12 && roots.min.y> (method===2&&!study?-1.69:-2.47));
     assert.equal(!!part('气泡'),method===2&&study===1);
     assert.equal(!!part('流向'),method===2&&study===0);
     assert.equal(!!part('滴灌管'),method===1&&study===0);
     assert.equal(!!part('雾滴'),method===3);
     if(method===2)assert.ok(roots.min.y<part('营养液').geometry.boundingBox.max.y);
     for(const m of meshes){m.geometry.dispose();m.material.dispose()}
   }
 }
});
