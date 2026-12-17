import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';

const result=await build({stdin:{contents:"export * from './waterData.js';export * from '../atlas/criteria.js';",
 resolveDir:fileURLToPath(new URL('../src/school/',import.meta.url))},platform:'node',format:'esm',bundle:true,write:false});
const {ids,fields,compare,waterRows,description,bean,criterion}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));

test('FAO-56 table 12: middle-season coefficients, examples and cited shapes',()=>{
 const refs={rice:1.20,wheat:1.15,maize:1.20,soybean:1.15,cotton:[1.15,1.2],rapeseed:[1,1.15],eggplant:1.05,tomato:1.15,
   strawberry:.85,cucumber:1,pear:.95,apple:.95,peach:.9};
 assert.deepEqual([...ids].sort(),Object.keys(refs).sort());
 assert.equal(waterRows().length,14);
 for(const id of ids){
   const crop=description(id),expected=refs[id];
   if(Array.isArray(expected))assert(crop.kc>=expected[0]&&crop.kc<=expected[1]);
   else assert.equal(crop.kc,expected);
   assert.equal(crop.paddy,id==='rice');
   assert(crop.url.startsWith('https://')&&crop.ref&&crop.row&&crop.condition);
   assert.equal(criterion(id,crop.index).key,crop.stage.key);
   const row=waterRows().find(r=>r[0]===crop.name);
   assert.equal(row[10],crop.url);
   assert.equal(+row[4],Math.round(crop.kc*400)/100);
   assert.equal(+row[5],Math.round(crop.kc*500)/100);
 }
});
test('four beds isolate crop vs demand, including ties and order reversals',()=>{
 const rows=fields('rice','maize');
 assert.deepEqual(rows.map(f=>f.mm),['4.80','4.80','6.00','6.00']);
 assert.match(compare(rows,0).difference,/一样/);
 assert.match(compare(rows,2).difference,/C 田多 1.20/);
 assert.match(compare(fields('strawberry','maize'),1).difference,/D 田多 1.75/);
 assert.match(compare(fields('maize','strawberry'),1).difference,/C 田多 1.75/);
 for(const left of ids)for(const right of ids){
   const f=fields(left,right);
   assert.deepEqual(f.map(r=>r.id),[left,right,left,right]);
   assert.deepEqual(f.map(r=>r.et0),[4,4,5,5]);
   assert(f.every(r=>r.hundredths<=600&&r.hundredths>0));
   assert.match(compare(f,2).difference,new RegExp('C 田多 '+f[0].kc.toFixed(2)));
 }
});
test('FAO-56 example 28: 100-day curve follows equation 66 at every boundary',()=>{
 for(const [day,value] of [[1,.15],[20,.15],[25,.15],[40,.77],[50,1.19],[70,1.19],[80,1.19],[95,.56],[100,.35]]){
   assert.equal(+bean(day).kc.toFixed(2),value);
 }
 for(let i=2;i<=100;i++){
   const diff=bean(i).kc-bean(i-1).kc;
   assert(Math.abs(diff-(i<=25?0:i<=50?1.04/25:i<=80?0:-.84/20))<1e-9);
 }
 for(const bad of [-1,0,NaN,2.5,101])assert.throws(()=>bean(bad));
});
