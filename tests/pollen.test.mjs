import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/atlas/plantHunt.js'],bundle:true,platform:'node',format:'esm',write:false});
const {pollenTasks,pollenSource,hasPair}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
import {specimen,framePart} from '../src/atlas/plants.js';
import {schedules} from '../src/atlas/stages.js';
import {displayReview,traitReview} from '../scripts/display-review.mjs';

test('pollen lesson separates male and female organs, with a visible ovary only on the female',()=>{
 assert.deepEqual(pollenTasks.map(t=>t[1]),['花药','柱头','子房','果实']);
 assert.deepEqual(Object.keys(schedules).filter(hasPair).sort(),['cucumber','pumpkin']);
 for(const id of ['cucumber','pumpkin']){
  assert.match(pollenSource(id),/extension\.umd\.edu/);
  for(const [i,{key}] of schedules[id].stages.entries())for(const field of [false,true]){
   const {meshes,parts}=specimen(id,i,field);
   try{
    for(const name of ['花药','花丝','柱头','花柱','子房'])assert.equal(name in parts,key==='flower');
    for(const [step,name] of pollenTasks)if(step===key){
     assert(parts[name].info);
     assert(framePart(meshes,name).at.every(Number.isFinite));
    }
    if(key!=='flower')continue;
    const box=name=>meshes.find(m=>m.name===name).geometry.boundingBox;
    assert(box('花药').max.x<0);
    assert(box('柱头').min.x>0&&box('子房').min.x>0);
    const o=box('子房'),ratio=(o.max.y-o.min.y)/(o.max.x-o.min.x);
    assert(id==='cucumber'?ratio>3:ratio<1.6);
   }finally{meshes.forEach(m=>{m.geometry.dispose();m.material.dispose()})}
  }
 }
});
test('only mapped display keys are classified, never as biological evidence',()=>{
 const ref=displayReview({archetype:'bee',name:'未核'},'test',{archetype:'bee',rank:'family'});
 assert.equal(ref.state,'旧版图标键');
 assert.match(ref.row[4],/科级/);
 assert.equal(displayReview({archetype:'unknown'},'test'),null);
 assert.equal(displayReview({archetype:'mite Spider'},'test'),null);
});
test('scope, units and disagreement are preserved for literature comparisons',()=>{
 const r={key:'ladybug-harmonia',latin:'Harmonia axyridis',hosts:['aphids'],sizeMm:7,type:'beneficial'};
 assert.equal(traitReview(r,'sizeMm').state,'体长需复查');
 assert.match(traitReview(r,'hosts').note,/不代表专一/);
 for(const field of ['type','hosts','sizeMm'])assert.equal(traitReview({...r,latin:'other'},field),null);
 assert.equal(traitReview({...r,sizeMm:8},'sizeMm'),null);
 assert.equal(traitReview({...r,hosts:['aphids','other']},'hosts'),null);
 assert.equal(traitReview(r,'detail'),null);
 const b={key:'honeybee-italian',latin:'Apis mellifera',sizeMm:13};
 for(const field of ['sizeMm','hosts','type']){
   assert.equal(traitReview({...b,type:'beneficial',hosts:['flowers-crops']},field).state,'待核');
 }
 assert.match(traitReview(b,'sizeMm').note,/工蜂.*不能确认.*亚种/);
});
