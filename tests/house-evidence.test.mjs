import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {houses} from '../src/atlas/houses.js';
import {citations,houseRows} from '../src/atlas/houseSources.js';
import {greenhousePlants} from '../scripts/house-plants.mjs';
import {softwareView} from '../src/atlas/software.js';
import {sample,days,record,climateRows,readings} from '../src/school/roomData.js';
import {review,dailyGaps,gapRows} from '../scripts/house-review.mjs';

test('Indoor and outdoor records use the same workbook row and hourly time',()=>{
 const rows=climateRows().slice(1);
 assert.equal(rows.length,936);assert.equal(days.length,39);
 assert.equal(days[38],'2022-06-09');
 for(const [i,row] of rows.entries()){
   const day=Math.floor(i/24),hour=i%24;
   assert.equal(row[2],3+12*i);
   const data=sample(day,hour);
   assert.deepEqual(data.measurements,[[row[3],row[5],row[9]],[row[4],row[6],row[10]]]);
   for(const v of data.vents.flat())assert(v===null||v>=0&&v<=100);
   assert.equal(data.vents.flat().includes(null),i===86);
 }
 assert.throws(()=>sample(39,0));assert.throws(()=>sample(1,24));
 assert.deepEqual(sample(3,14).vents,[[null,null],[99.9,100]]);
 assert.deepEqual(sample(3,12).measurements[0],[17.6,23.2,23.9]);
 assert.deepEqual(sample(3,21).measurements[0],[16.6,14.6,20.9]);
 assert.equal(readings(3,0)[1][21].y,14.6);
 assert.match(record(3,21,0),/参考室比室外低 2.0 ℃.*第 1119 行/);
 assert.match(record(3,21,1),/个百分点/);
 assert.equal(rows.filter(r=>r[5]<r[3]).length,19);
 assert.equal(rows.filter(r=>r[9]<r[3]).length,68);
});
test('Legacy fixed offsets and whole-room optical parameters remain uncalibrated',()=>{
 const temp=review('TERRAIN_AGRO','solar_greenhouse','tempBonus');
 assert.match(temp.note,/5.6 ℃.*-2.0 ℃.*不能直接校准/);
 assert.match(temp.url,/21960932/);
 assert.match(review('TERRAIN_METADATA','glass_greenhouse','lightTransmittance').note,/不等于整棚/);
 assert.match(review('TERRAIN_AGRO','greenhouse','moistureBonus').note,/不能验证土壤/);
});
test('Every displayed part points to a source, atlas stage, or a model-only description',()=>{
 assert.equal(houseRows().length,53);
 for(const [id,house] of Object.entries(houses)){
  for(const key of Object.keys(house[5])){
   const list=citations(id,key);
   assert(list.length);
   for(const [title,href] of list){
    if(!href)assert.match(title,/三维结构示意/);
    else assert.match(href,/^https:\/\/|^atlas\.html\?stage=/);
   }
  }
 }
});
test('Both planted houses use the actual atlas meshes and all named organs',async()=>{
 for(const id of ['solar','glass']){
   const bytes=await readFile('public/facilities/'+id+'.json.gz');
   const {plants}=JSON.parse(gunzipSync(bytes));
   const expected=await greenhousePlants(id);
   assert.equal(JSON.stringify(plants)===JSON.stringify(expected),true,'Rebuild with node scripts/house-plants.mjs');
   assert.deepEqual(plants.map(p=>p.stage),id==='solar'?['rosette']:['young','full']);
   for(const p of plants){
    assert.equal(p.xyz.length,p.rgb.length);assert(p.idx.length/3<3000);
    assert(p.organs.some(([name])=>name===(id==='solar'?'心叶':'果实')));
   }
 }
});
test('CPU picking follows the final rendered opaque and dithered pixels',()=>{
 const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(frame){this.image=frame.data}};
 const board={getContext:()=>ctx};
 const panel=(z,color,opacity)=>{
   const g=new T.PlaneGeometry(2,2);
   g.setAttribute('color',new T.Float32BufferAttribute(Array(4).fill(color).flat(),3));
   const m=new T.Mesh(g,new T.MeshStandardMaterial({opacity}));
   m.position.z=z;return m;
 };
 const red=panel(0,[1,0,0],1),green=panel(.25,[0,1,0],.28);
 const viewer=softwareView(board,[red,green],true);
 const cam=new T.OrthographicCamera(-1,1,1,-1,0.01,20);cam.position.z=3;
 viewer.setSize(10,10);viewer.render(null,cam);
 const hits=new Set();
 for(let i=0;i<board.width*board.height;i++){
   const hit=viewer.visibleAt((i%board.width+.5)/board.width,(Math.floor(i/board.width)+.5)/board.height);
   assert.equal(hit,ctx.image[i*4]>0?red:green);
   hits.add(hit);
 }
 assert.equal(hits.size,2);
 red.visible=green.visible=false;viewer.render(null,cam);
 assert.equal(viewer.visibleAt(.5,.5),undefined);
});

test('Daily extrema and simultaneous gaps are different comparisons',()=>{
 const mock=(_,h)=>({row:3+h*12,measurements:[[h,24-h,0]]});
 assert.deepEqual(dailyGaps(0,1,mock).slice(2,11),[3,279,12,24,1,1,1,24,-22]);
 const missing=(_,h)=>h===5?{measurements:[[null,20]]}:mock(0,h);
 assert.deepEqual(dailyGaps(0,1,missing).slice(5,11),[23,'','','','','']);
 for(const sign of [-1,1]){
   const tie=(_,h)=>({row:3+h*12,measurements:[[0,h===0?sign*0.6:0]]});
   assert.equal(dailyGaps(0,1,tie)[6],sign*0.03);
 }
 const rows=gapRows().slice(1);
 assert.equal(rows.length,78);
 assert(rows.every(r=>r[5]===24&&r[9]>=r[10]));
 assert.match(review('TERRAIN_AGRO','greenhouse','tempBonus').use,/autoVent/);
 assert.match(review('TERRAIN_METADATA','greenhouse','tempBonus').use,/通风评分/);
});

import {evidenceTasks} from '../src/atlas/houseSources.js';
import {housePages} from '../src/school/fieldPlan.js';
test('all eight model questions use the reviewed facility claim and a cited part',async()=>{
 const records=JSON.parse(await readFile(new URL('../scripts/terrain-notes.json',import.meta.url)));
 assert.deepEqual(Object.keys(evidenceTasks).sort(),Object.keys(houses).sort());
 const csv=houseRows();
 assert.equal(csv.slice(1).filter(r=>r[6]).length,8);
 for(const [key,id] of Object.entries(housePages)){
  const q=evidenceTasks[id],h=houses[id],part=h[5][q.key];
  assert.equal(q.fact,records[key].note);
  const rec=csv.filter(r=>r[0]===h[0]&&r[1]===part[0]);
  assert.equal(rec.length,1);
  const url=citations(id,q.key)[0][1];
  assert.match(url,/^https:/);
  assert(rec[0][4].includes(url));
  assert.deepEqual(rec[0].slice(6),[q.visible,q.measure,q.fact,q.check]);
  assert.notEqual(q.visible,q.measure);
 }
});
