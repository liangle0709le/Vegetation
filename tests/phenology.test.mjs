import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {phases,names,source,timeline,results,downloads,stationName,initialPhase,stationOptions,iso,evidence} from '../src/school/phenology.js';
const raw=JSON.parse(readFileSync(new URL('../scripts/dwd-extract.json',import.meta.url),'utf8'));
const siteIds=id=>stationOptions(id).slice(0,4).map(([s])=>s);
test('DWD data for 8 crops and six stations each matches archived quality-controlled observations and phase definitions',()=>{
 assert.equal(Object.keys(names).length,8);assert.equal(Object.keys(source.stations).length,10);
 const [head,...rows]=downloads();
 assert.equal(rows.length,276);
 const uniques=new Set();
 for(const r of rows){
  assert.equal(r.length,head.length);
  const [,station,name,obj,phase,,german,date,,bbch]=r;
  assert.equal(stationName(+station),name);
  assert.equal(raw.files[source.metadata].rows.find(row=>+row[0]===+station)[1],name);
  const readings=raw.files[r[16]].rows.filter(v=>+v[0]===+station&&+v[3]===obj&&+v[4]===phase);
  assert.equal(readings.length,1);
  assert.deepEqual([readings[0][2],readings[0][5],readings[0][6]],['10',date.replaceAll('-',''),'1']);
  const def=raw.files[r[17]].rows.find(v=>+v[0]===obj&&+v[2]===phase);
  assert.equal(def[3],german);assert.equal(def[5],bbch);
  assert.equal(r[14],10);assert.equal(r[15],1);
  uniques.add([station,obj,phase].join('/'));
 }
 assert.equal(uniques.size,276);
});
test('same first date, different headings across a winter, and no assumed pre-observation stage',()=>{
 const t=timeline('wheat',siteIds('wheat'));
 assert.equal(t.fields[0].points[0].date,'2024-09-30');
 assert.equal(t.fields[1].points[0].date,'2024-09-30');
 const rows=results(t,18).observations;
 assert.equal(rows[0].at-rows[1].at,9);
 assert.equal(rows[1].date,'2025-05-17');assert.equal(rows[0].offset,238);
 const both=t.atTime(rows[1].at);
 assert.equal(both[0].event.key,'stem');assert.equal(both[0].onDay,false);
 assert.equal(both[1].event.key,'head');assert.equal(both[1].onDay,true);
 assert.equal(t.atTime(t.steps[0])[3].event,undefined);
 assert.equal(t.atTime(t.steps.at(-1))[3].index,-1);
 assert.match(evidence(t,18),/13005 2025-05-26/);
 assert.throws(()=>timeline('wheat',[13005,13005,13005,13005]));
});
test('all site and time selections respect exact event dates, ties and last observations',()=>{
 for(const id of Object.keys(names))for(const relative of [true,false]){
  const stations=stationOptions(id).map(([s])=>s);
  assert.equal(stations.length,6);
  for(let start=0;start<=2;start++){
    const t=timeline(id,stations.slice(start,start+4),relative);
    assert(t.events.some(e=>e.number===initialPhase[id]));
    for(const day of t.steps){
      const shown=t.atTime(day);
      assert(shown.some(f=>f.onDay));
      for(const f of shown){
        const seen=f.points.filter(p=>p.at<=day);
        assert.equal(f.event,seen.at(-1));
        if(f.onDay)assert.equal(relative?f.event.offset:f.event.date,relative?day:iso(day));
      }
    }
    if(relative)assert.equal(results(t,t.events[0].number).earliest,'A、B、C、D');
  }
 }
});
test('orchard bloom changes use the shared atlas mesh and no premature fruit',async()=>{
 const out=await build({entryPoints:['src/atlas/plants.js'],bundle:true,platform:'node',format:'esm',write:false});
 const {specimen}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
 for(const id of ['apple','pear','cherry','grape']){
  const bloom=phases(id).filter(p=>p.key==='flower');
  assert.deepEqual(bloom.map(p=>p.variant),['opening','','spent']);
  const counts=bloom.map(p=>{
    const {meshes}=specimen(id,p.index,true,null,p.variant);
    const count=meshes.find(m=>m.name===(id==='grape'?'雄蕊':'花瓣'))?.geometry.attributes.position.count||0;
    assert(!meshes.some(m=>m.name==='果实'));
    if(id!=='grape'&&p.variant==='opening')assert(meshes.some(m=>m.name==='花蕾'));
    meshes.forEach(m=>{m.geometry.dispose();m.material.dispose()});
    return count;
  });
  assert(counts[0]>0&&counts[0]<counts[1]&&counts[2]===0,id+' '+counts);
 }
});
