import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {checkAnimal,familyReview} from '../scripts/animal-names.mjs';
import {thermalRows,compareThermal} from '../scripts/thermal-review.mjs';
const result=await build({stdin:{contents:`
 export * from './atlas/varieties.js';
 export * from './school/healthModel.js';
 export {AGRO_PROFILES} from './engine/agronomyData.ts';
 export {CROP_METADATA} from './engine/phenologyEngine.ts';`,
 resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,platform:'node',format:'esm',write:false});
const data=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
test('each atlas example has a named reference, scope, plant and stage sources',()=>{
 const [header,...rows]=data.catalogueRows();
 assert.equal(new Set(rows.map(r=>r[0])).size,4);
 assert.equal(new Set(rows.map(r=>r[1])).size,40);
 assert.equal(rows.reduce((s,r)=>s+r[12],0),224);
 for(const row of rows){
   assert.equal(row.length,header.length);
   assert(row.every((v,i)=>i===9||!!v));
   for(const i of [8,10,11])assert.match(row[i],/^https?:\/\//);
 }
 assert.equal(data.example('cosmos').name,'Daydream');
 assert.equal(data.example('wheat').name,'中麦175');
});
test('observation models have distinct left and right legs and stage-specific anatomy',()=>{
 for(const compact of [true,false])for(const type of ['aphid','fly','mite','larva']){
   const parts=data.bodyParts(type,compact);
   try{
    const select=n=>parts.filter(p=>p.name===n);
    const count=type==='mite'?4:3;
    assert.equal(parts.filter(p=>p.name.startsWith('足')).length,count*2);
    for(let n=1;n<=count;n++){
      const pair=select('足'+n);
      assert.equal(pair.length,2);
      pair.forEach(g=>g.computeBoundingBox());
      assert(pair[0].boundingBox.max.x<0&&pair[1].boundingBox.min.x>0);
      if(type!=='mite'&&type!=='larva')assert(Math.abs(pair[0].attributes.position.getY(0)-.23)<.3);
    }
    assert.equal(select('翅').length,type==='fly'?4:0);
    assert.equal(select('腹管').length,type==='aphid'?2:0);
    assert.equal(select('触角').length,type==='mite'||type==='larva'?0:2);
    assert.equal(select('体侧斑').length,type==='mite'?2:0);
   }finally{parts.forEach(g=>g.dispose())}
 }
});
test('taxonomy audit keeps uncertain and inapplicable entries out of insect groups',()=>{
 const state=(latin,metamorphosis='complete')=>checkAnimal({latin,metamorphosis},'metamorphosis').state;
 assert.equal(state('Coccinella septempunctata'),'类群依据支持');
 assert.equal(state('Coccinella septempunctata','incomplete'),'发育分类需复查');
 for(const name of ['Araneus ventricosus','Tetranychus urticae'])assert.equal(state(name),'分类不适用');
 assert.equal(state('Bemisia tabaci'),'发育分类需复查');
 for(const name of ['Araneus sp.',''])assert.equal(state(name),'待核');
});
test('thermal cross-check retains the two distinct legacy maize values and separates temperature limits',()=>{
 const [header,...rows]=thermalRows(data);
 assert.equal(rows.length,6);
 for(const row of rows){
  assert(row.every(v=>v!==undefined&&v!==null&&v!==''));assert.equal(row.length,header.length);
  assert(row[6]<row[7]);
 }
 assert.deepEqual(rows.find(r=>r[0]==='夏玉米').slice(1,9),[9,10,'取值不同，待复查',1550,'MaizeGDD',8,30,1700]);
 assert.match(compareThermal('cotton','baseTemp',12),/数值相同.*不能证明/);
 assert.equal(compareThermal('tomato','maxTemp',28),'');
 assert.equal(compareThermal('maize','optTemp',30),'');
});

test('family review preserves disagreements, provisional names and missing matches',()=>{
 const wasp=familyReview({name:'中华马蜂',latin:'Polistes chinensis',family:'胡蜂科'});
 assert.deepEqual(wasp.row.slice(3,8),['Vespidae','Eumenidae','Vespidae','ACCEPTED','Vespidae']);
 const weevil=familyReview({name:'梨象甲',latin:'Rhynchites foveipennis',family:'象甲科'});
 assert.match(weevil.note,/暂接受名.*未精确命中/);
 assert.equal(familyReview({latin:'Unlisted sp.'}),null);
});

test('whitefly and scale development classifications require explicit caveats and sources',()=>{
 for(const latin of ['Trialeurodes vaporariorum','Bemisia tabaci','Dialeurodes citri','Pseudaulacaspis pentagona','Icerya purchasi','Unaspis yanonensis','Phenacoccus solenopsis']){
  const r=checkAnimal({latin,metamorphosis:'incomplete'},'metamorphosis');
  assert.equal(r.state,'类群依据支持');
  assert.match(r.url,/genent.*homoptera/);
  assert.match(r.note,/仅核类群/);
  if(r.url.includes('whiteflies'))assert.match(r.note,/若虫.*不完全变态/);
  else {assert.match(r.url,/13376/);assert.match(r.note,/雌雄/)}
  if(latin==='Phenacoccus solenopsis')assert.match(r.url,/0231451/);
  if(latin==='Icerya purchasi')assert.match(r.note,/Family-paths/);
  assert.equal(checkAnimal({latin,metamorphosis:'complete'},'metamorphosis').state,'发育分类需复查');
 }
});
