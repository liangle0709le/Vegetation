import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const result=await build({stdin:{contents:"export * from './healthData.js';export * from './healthModel.js';",resolveDir:fileURLToPath(new URL('../src/school/',import.meta.url))},bundle:true,platform:'node',format:'esm',write:false});
const {healthSpecimen,cases,references,decisions,evidencePairs}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
test('school health cases and follow-up decisions point to named extension sources',()=>{
 assert.equal(cases.length,7);
 assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
 assert.equal(new Set(cases.map(c=>c.group)).size,5);
 for(const row of [...cases,...decisions]){
   for(const k of row.refs||[row.ref]){
     const [url,org,title,section]=references[k];
     assert.match(new URL(url).host,/\.(edu|gov)$/);assert(org&&title&&section);
   }
 }
});
test('cucumber angular patches share a leaf, midrib and veins with the plain model',()=>{
 const item=cases.find(c=>c.id==='downy');
 assert.equal(cases[6].id,'downy');
 assert.equal(cases[1].id,'mildew');
 assert.deepEqual(item.refs,['downyLeaf','downyClass']);
 assert.notEqual(cases[1].group,item.group);
 const a=healthSpecimen(item),b=healthSpecimen(item,true);
 try{
   const ga=a.part.geometry,gb=b.part.geometry;
   assert.deepEqual(ga.attributes.position.array,gb.attributes.position.array);
   assert.deepEqual(ga.index.array,gb.index.array);
   assert.equal(ga.attributes.position.count,129*65,'only the leaf grid, no detached tubes');
   const rgb=(g,i)=>Array.from(g.attributes.color.array.subarray(i*3,i*3+3));
   const diff=(u,w)=>rgb(ga,65*u+w).some((v,k)=>v!==rgb(gb,65*u+w)[k]);
   for(let row=0;row<=128;row++)assert(!diff(row,32),'midrib stays unmarked');
   const target=ga.attributes.position;
   const j=82*65+52;
   assert.deepEqual(a.detail,b.detail);
   assert(a.detail.distanceTo(a.detail.clone().fromBufferAttribute(target,j))<1e-5);
   assert(diff(82,52),'zoomed area contains a visible patch');
   assert(!diff(75,52),'vein remains visible');
 }finally{a.dispose();b.dispose()}
});
for(const item of cases)test('marked atlas specimen and matched control · '+item.name,()=>{
 const marked=healthSpecimen(item),plain=healthSpecimen(item,true);
 try{
   assert.equal(marked.phase,plain.phase);
   assert.equal(marked.part.name,item.id==='rot'?'果实':'观察叶');
   assert.equal(marked.part.geometry.index.count,plain.part.geometry.index.count);
   assert(marked.span>0);assert(Math.abs(marked.normal.length()-1)<1e-6);
   for(const mesh of marked.meshes){
     for(const key of ['position','color','normal'])assert(mesh.geometry.attributes[key].array.every(Number.isFinite));
   }
   assert.equal(plain.extra.length,0);
   if(item.part==='叶背'){
     assert.equal(marked.extra.length,6);
     assert(marked.extra.every(m=>m.position.clone().sub(marked.focus).dot(marked.normal)<.18*marked.span));
   }
   if(!['aphid','fly'].includes(item.id))assert.notDeepEqual(marked.part.geometry.attributes.color.array,plain.part.geometry.attributes.color.array);
   if(item.id==='rot')assert.notDeepEqual(marked.part.geometry.attributes.position.array,plain.part.geometry.attributes.position.array);
 }finally{marked.dispose();plain.dispose()}
});

test('all seven visual evidence checks distinguish observations from sourced interpretation',()=>{
 const cues={early:'纹路',mildew:'白色',aphid:'小管',fly:'白翅',mite:'小点',rot:'果柄对面',downy:'叶脉'};
 assert.deepEqual(Object.keys(evidencePairs).sort(),cases.map(c=>c.id).sort());
 for(const item of cases){
   const [seen,read,reason]=evidencePairs[item.id];
   assert.ok(item.sign.includes(cues[item.id])&&seen.includes(cues[item.id]));
   assert.ok(!seen.includes(item.name)&&!seen.includes('引起'));
   assert.notEqual(seen,read);
   assert.ok(read&&reason&&item.refs.some(key=>references[key]?.[3]));
 }
});

test('two cucumber examples share the leaf mesh and zoom target on each side',()=>{
 for(const [id,front] of [['downy',true],['aphid',false]]){
   const [a,b]=[id,'mite'].map(key=>healthSpecimen({...cases.find(c=>c.id===key),compareVeins:front}));
   try{
     assert(a.detail.distanceTo(b.detail)<1e-8);
     assert.deepEqual(a.part.geometry.attributes.position.array,b.part.geometry.attributes.position.array);
     assert.equal(b.extra.length,6);
     if(front)assert.notDeepEqual(a.part.geometry.attributes.color.array,b.part.geometry.attributes.color.array);
     else assert.equal(a.extra.length,b.extra.length);
   }finally{a.dispose();b.dispose()}
 }
});
