import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3,Triangle} from 'three';
import {specimen,framePart} from '../src/atlas/plants.js';
import {seedlingRefs,vegetableIds,fieldIds} from '../src/atlas/seedlingRefs.js';
import {criterion} from '../src/atlas/criteria.js';
import {sign} from '../src/school/sproutData.js';

const point=(pos,i)=>new Vector3().fromBufferAttribute(pos,i);
function checkBlades(g){
 const pos=g.attributes.position,idx=g.index.array,edges=new Map(),tri=new Triangle();
 // Each cotyledon has two closed surfaces sharing the same rim.
 for(let j=0;j<idx.length;j+=3){
   const face=Array.from(idx.slice(j,j+3));
   tri.set(...face.map(i=>point(pos,i)));
   assert(tri.getArea()>1e-10);
   for(let n=0;n<3;n++){
     const a=face[n],b=face[(n+1)%3],key=Math.min(a,b)+':'+Math.max(a,b);
     edges.set(key,(edges.get(key)||0)+1);
   }
 }
 assert([...edges.values()].every(n=>n===2));
 const split=pos.count/2;
 assert.equal(split,Math.floor(split));
 const tips=[0,split].map(k=>point(pos,k+split-1));
 assert(Math.abs(point(pos,0).y-point(pos,split).y)<1e-6);
 assert(tips[0].x<-1&&tips[1].x>1);
 const base=point(pos,split);
 const samples=Array.from({length:split},(_,i)=>point(pos,i+split).sub(base));
 const reach=Math.max(...samples.map(v=>v.x+.17*v.z));
 const widths=t=>Math.max(...samples.filter(v=>Math.abs((v.x+.17*v.z)/reach-t)<.06).map(v=>Math.abs(v.z-.17*v.x)));
 const tip=samples.at(-1),proj=v=>v.x+.17*v.z;
 const mid=samples.filter(v=>Math.abs(proj(v)/reach-.5)<.062&&Math.abs(v.z-.17*v.x)<.09);
 const ys=mid.map(v=>v.y);
 assert(mid.length>=2);
 return {aspect:widths(.5)/reach,outer:widths(.75)/widths(.25),
   notch:reach-proj(tip),base:Math.min(...samples.map(proj)),thick:Math.max(...ys)-Math.min(...ys)};
}
for(const field of [false,true])test('eight distinct, closed, pickable seedling models, field='+field,()=>{
 const shapes={};
 for(const id of [...vegetableIds,...fieldIds]){
   const {parts,meshes}=specimen(id,0,field);
   const stalk=['cotton','rapeseed','sunflower'].includes(id);
   assert.deepEqual(Object.keys(parts),stalk?['茎','叶柄','子叶','嫩芽']:['茎','子叶','嫩芽']);
   shapes[id]=checkBlades(meshes.find(m=>m.name==='子叶').geometry);
   for(const name of Object.keys(parts)){
     const {at,direction}=framePart(meshes,name);
     const dir=new Vector3(...direction).normalize();
     const ray=new Raycaster(new Vector3(...at).addScaledVector(dir,52),dir.negate());
     assert.equal(ray.intersectObjects(meshes,false)[0].object.name,name);
   }
 }
 assert(shapes.rapeseed.notch>.23);
 assert(shapes.cotton.base<-.09);
 for(const id of fieldIds){
   if(id!=='rapeseed')assert(shapes[id].notch<.04);
   if(id!=='soybean')assert(shapes.soybean.thick>2*shapes[id].thick);
 }
 assert(shapes.lettuce.outer>1.65);
 assert(shapes.cucumber.aspect>shapes.eggplant.aspect);
 assert(shapes.eggplant.aspect>shapes.tomato.aspect);
});
test('emergence and expanded cotyledons use separate observations',()=>{
 assert.deepEqual(vegetableIds,['cucumber','eggplant','lettuce','tomato']);
 for(const [i,id] of vegetableIds.entries()){
   const row=criterion(id,0),diary=sign(id);
   assert.equal(row.code,'10');assert.match(row.note,/子叶完全展开/);
   assert.equal(+row.page,[125,129,111,129][i]);
   assert.match(diary.cite,/BBCH 09/);assert.equal(diary.url,row.url);
   assert.match(diary.feature,/破土/);
   assert.match(seedlingRefs[id].url,/^https:\/\/(plants.ces.ncsu.edu|plantuse.plantnet.org)\//);
 }
 assert.deepEqual(fieldIds,['soybean','rapeseed','cotton','sunflower']);
 assert.deepEqual(Object.keys(seedlingRefs).sort(),[...vegetableIds,...fieldIds].sort());
 for(const [i,id] of fieldIds.entries()){
   const row=criterion(id,0);
   assert.equal(row.code,'10');assert.equal(+row.page,[58,32,63,42][i]);
   assert.match(row.note,/子叶完全展开/);
   assert(['plantuse.plantnet.org','cotton.ces.ncsu.edu','cals.cornell.edu'].includes(new URL(seedlingRefs[id].url).hostname));
 }
 for(const [id,page] of Object.entries({pumpkin:125,pepper:129,radish:107,carrot:107})){
   const row=criterion(id,0);
   assert.equal(+row.page,page);
   assert.equal(row.code,'10');
   assert.equal(row.label,'子叶');
   assert.match(row.note,/两片子叶完全展开/);
   assert.match(row.check.text,/破土.*出苗.*完全展开/);
   if(id==='pumpkin')assert.match(row.ref,/借用/);
 }
});
