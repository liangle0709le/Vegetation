import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import {readdir,readFile} from 'node:fs/promises';
import {fieldLink,unpack,toDraft,planSummary,CROP_METADATA,TERRAIN_METADATA} from '../src/school/fieldPlan.js';
import {schedules} from '../src/atlas/stages.js';

const result=await build({entryPoints:['src/scene/sandbox.ts'],format:'esm',platform:'node',bundle:true,write:false});
const {initialSandbox,compareRows,compareSettings,changeField,selectTerm,SOLAR_TERMS}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));

test('sandbox controls only set visual scenarios, no legacy predictions',()=>{
 const state=initialSandbox();
 const unique=new Set();
 for(const term of SOLAR_TERMS){
  const next={...state,...selectTerm(term.index)};
  assert.equal(next.plots,state.plots);
  unique.add(next.solarTermName);
 }
 assert.equal(unique.size,24);
 for(const cropType of Object.keys(CROP_METADATA)){
  const src=changeField(state.plots[2],{cropType,atlasPhase:1});
  for(const terrainType of Object.keys(TERRAIN_METADATA)){
   const same=changeField(src,{irrigated:false,fertilizer:100,terrainType});
   assert.equal(same.atlasPhase,1);
   for(const old of ['healthScore','pestRisk','estimatedYield','soilMoisture','accumulatedTemp','growthStage'])
     assert(!(old in same));
   const shapes=compareRows(state.plots,same,'stage');
   const looks=compareRows(state.plots,same,'appearance');
   assert.equal(shapes.at(-1).atlasPhase,schedules[cropType].stages.length-1);
   assert.deepEqual(looks.map(p=>p.display),['plain','spots','visitors','yellow']);
   assert(looks.every(p=>p.atlasPhase===1&&p.cropType===cropType&&p.terrainType===terrainType));
   const data=unpack(new URL(fieldLink(looks),'https://example.org').searchParams.get('plots'));
   assert.deepEqual(planSummary(data).changed,[]);
   assert(data.every(f=>f.level===100&&f.water===false&&f.terrain===terrainType));
   const draft=toDraft(data);assert(draft.every(f=>!('height' in f||'display' in f||'leaves' in f)));
   assert.deepEqual(planSummary(unpack(fieldLink(shapes).split('=')[1].split('#')[0])).changed,['阶段']);
  }
 }
});

test('every sandbox species imports its exact phase and no drawing offsets as measurements',()=>{
 const fields=initialSandbox().plots;
 let count=0;
 for(const [cropType,schedule] of Object.entries(schedules)){
   for(const [atlasPhase] of schedule.stages.entries()){
     const plots=fields.map(plot=>changeField(changeField(plot,{cropType,atlasPhase}),{lifted:true}));
     const transfer=toDraft(unpack(new URL(fieldLink(plots),'https://example.org').searchParams.get('plots')));
     for(const row of transfer){
       assert.equal(row.id,cropType);assert.equal(row.index,atlasPhase);
       assert(!('height' in row||'lifted' in row));
     }
     const group=compareRows(plots,plots[0],'stage');
     assert.equal(new Set(group.map(row=>row.atlasPhase)).size,4);
     assert.equal(group[0].atlasPhase,0);assert.equal(group.at(-1).atlasPhase,schedule.stages.length-1);
     count++;
   }
 }
 assert.equal(count,224);
});
test('four field plans reject malformed inputs and flag confounded comparisons',()=>{
 const raw=fieldLink(initialSandbox().plots).split('=')[1].split('#')[0];
 const plan=unpack(raw);
 assert.equal(plan.length,4);
 assert.match(planSummary(plan).advice,/不同作物/);
 for(const str of [raw+'~'+raw,'',raw.slice(1),raw.replace('maize','constructor'),raw.replace('dryland','__proto__'),
  raw.replace('50','101'),raw.replace('50','-1'),raw.replace(/maize.\d/,'maize.9'),raw+'<img>'])
    assert.equal(unpack(str),null);
 const fields=plan.map(()=>({...plan[0]}));
 fields[0].water=!fields[0].water;
 assert.deepEqual(planSummary(fields).changed,['灌溉']);
 fields[0].level=0;
 assert.match(planSummary(fields).advice,/多项/);
});

test('all published web entry points exclude legacy runtime data dependencies',async()=>{
 const config=await readFile('vite.config.ts','utf8');
 const html=[...config.match(/rollupOptions:\s*\{\s*input:\s*\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
 assert.deepEqual(html.sort(),['atlas.html','facilities.html','index.html']);
 const entries=[];
 for(const name of html){
  const src=(await readFile(name,'utf8')).match(/<script[^>]+src=["']\.?\/?(src\/[^"'?]+)["']/);
  assert(src,name);entries.push(src[1]);
 }
 const graph=await build({entryPoints:entries,loader:{'.webp':'dataurl'},bundle:true,packages:'external',metafile:true,write:false,outdir:'dist/tests',logLevel:'silent'});
 const inputs=Object.keys(graph.metafile.inputs);
 assert(inputs.includes('src/school/health.js'));
 assert(inputs.includes('src/school/observation.js'));
 for(const file of ['scene/sandbox.ts','school/plotJournal.js','school/lab.js','school/directory.js','school/notebook.js','atlas/terms.js']){
  assert(!inputs.includes('src/'+file),file);
 }
 assert.deepEqual(inputs.filter(file=>file.startsWith('src/engine/')),['src/engine/cultivars.ts']);
 assert.deepEqual(inputs.filter(file=>file.startsWith('src/components/teaching/')||file.startsWith('src/components/lab/')),[]);
});

test('all setting combinations exclude visual cues and keep differences symmetric',()=>{
 const a=initialSandbox().plots[0];
 for(let mask=0;mask<16;mask++){
   const b={...a,cropType:mask&1?'rice':a.cropType,terrainType:mask&2?'paddy':a.terrainType,
     irrigated:!!(mask&4),fertilizer:mask&8?0:a.fertilizer,atlasPhase:1,display:'spots'};
   const r=compareSettings(a,b);
   assert.deepEqual(r,compareSettings(b,a));
   assert.deepEqual(r.changed,['作物','田块类型','灌溉','施肥档位'].filter((_,i)=>mask&(1<<i)));
   assert.equal(r.changed.length+r.same.length,4);
   assert.match(r.look,/外观/);
   assert.match(r.stage,mask&1?/作物不同/:/起始阶段/);
 }
 assert.match(compareSettings(a,{...a,irrigated:true}).advice,/水量和时间/);
 assert.match(compareSettings(a,{...a,fertilizer:0}).advice,/实际施肥量/);
});
