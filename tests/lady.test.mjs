import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ladyModel} from '../src/atlas/ladyModel.js';
import {stages,ladyRows,sources} from '../src/school/ladyData.js';
import {readFileSync} from 'node:fs';
import {traceName,traceReview,synonymRow,checkAnimal} from '../scripts/animal-names.mjs';

test('four documented forms with pickable parts, one shared middle spot and three pairs of legs',()=>{
 const expected=['egg','larva','pupa','adult'];
 assert.deepEqual(stages.map(s=>s.id),expected);
 const material=new T.MeshBasicMaterial({side:T.DoubleSide});
 for(const s of stages){
   const parts=ladyModel(s.id);
   const meshes=parts.map(g=>new T.Mesh(g,material));
   assert.deepEqual(parts.map(g=>g.name).sort(),Object.keys(s.parts).sort());
   assert.equal(parts.filter(g=>g.name.startsWith('足')).length,['larva','adult'].includes(s.id)?3:0);
   assert(parts.reduce((n,g)=>n+g.index.count,0)<90000);
   for(const g of parts){
     for(const attr of ['position','normal','color'])assert(g.attributes[attr].array.every(Number.isFinite),g.name);
     g.computeBoundingBox();
     assert(g.boundingBox.min.x>-1.7&&g.boundingBox.max.x<1.7);
     assert(g.boundingBox.min.y>-1.7&&g.boundingBox.max.y<1.82);
   }
   const pick=(x,y)=>new T.Raycaster(new T.Vector3(x,y,5),new T.Vector3(0,0,-1)).intersectObjects(meshes,false)[0]?.object.geometry.name;
   if(s.id==='egg')assert.equal(pick(.055,-.12),'卵粒');
   if(s.id==='larva')assert.equal(pick(.69,.086),'足3');
   if(s.id==='pupa')assert.equal(pick(0,-1.08),'附着处');
   if(s.id==='adult'){
     assert.equal(pick(0,.37),'中间斑');
     for(const x of [-1,1])for(const [u,v] of [[.738,.348],[.386,-.013],[.528,-.553]]){
       assert.equal(pick(.868*u*x*Math.sqrt(1-v*v)*(1+.12*v),-.25+v*1.02),'侧斑');
     }
   }
   parts.forEach(g=>g.dispose());
 }
 material.dispose();
 assert.throws(()=>ladyModel('unknown'));
});
test('ladybird classroom source rows keep order, family and species evidence distinct',()=>{
 const rows=ladyRows().slice(1);
 assert.equal(rows.length,11);
 for(const s of stages){
   assert(s.parts[s.target]);
   assert(s.refs.some(k=>k==='adw'||k==='seven'));
   for(const key of s.refs){
     const r=rows.shift();
     assert.equal(r[0],s.label);
     assert.equal(r.at(-1),sources[key][3]);
     assert(r[4]&&r[5]&&r[7]&&r.at(-1).startsWith('https://'));
   }
 }
});
test('accepted records do not silently replace old animal labels or unverified parameters',()=>{
 const entries=JSON.parse(readFileSync(new URL('../scripts/gbif-names.json',import.meta.url)));
 const oldNames=Object.keys(entries).filter(k=>entries[k].status==='SYNONYM');
 assert.equal(oldNames.length,14);
 for(const latin of oldNames){
   const {old,current}=traceName(latin);
   assert.equal(old.acceptedKey,current.key);
   assert.equal(current.taxonomicStatus,'ACCEPTED');
   assert.equal(old.canonicalName,latin);
   assert.equal(checkAnimal({latin},'latin').state,'待核');
   assert.equal(traceReview({latin},'latin').state,'异名链已核');
   const row=synonymRow({latin,name:'旧名'});
   assert.equal(row[4],current.canonicalName);
   assert(row[8].endsWith(String(old.key))&&row[9].endsWith(String(current.key)));
 }
 const record={latin:'Menochilus sexmaculatus',family:'瓢虫科',order:'鞘翅目',metamorphosis:'complete'};
 assert.equal(traceReview(record,'family').state,'分类对照一致');
 assert.equal(traceReview({...record,family:'叶蜂科'},'family').state,'待核');
 assert.equal(traceReview(record,'metamorphosis').state,'类群依据支持');
 for(const latin of ['Araneus sp.','unknown','','Coccinella septempunctata'])assert.equal(traceName(latin),null);
});
