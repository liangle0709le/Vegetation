import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,trackRows,previousRows,measurement} from '../src/school/fieldTracks.js'
import {simulate,plan} from '../src/school/virtual.js'
const at=(id,t)=>simulate({...plan('track',id),at:t})
test('forty quantitative timelines use sourced observation nodes only',()=>{
 assert.equal(Object.keys(tracks).length,40)
 for(const [id,s] of Object.entries(tracks)){
  for(let i=0;i<s.times.length;i++){
   const a=at(id,i)
   assert.equal(a.max,s.times.length-1)
   assert.ok(a.evidence.includes(s.url))
   const b=simulate({...plan('track',id),at:i,values:[1,...plan('track',id).values.slice(1)]})
   assert.deepEqual(a.beds.slice(1),b.beds.slice(1))
  }
 }
 assert.equal(trackRows().length,566)
})
test('mean time and final percentage never share a scale',()=>{
 assert.deepEqual(at('lotus',1).scores,[null,null,6.4,null])
 assert.deepEqual(at('lotus',5).scores,[22.4,45.2,53.6,39.2])
 assert.deepEqual(at('poppy',3).scores,[2.25,2.5,3.25,null])
 assert.deepEqual(at('poppy',5).scores,[80,84.5,75.75,62])
 assert.deepEqual(at('lemon',2).scores,[null,null,24.8,24.3])
})
test('model quantities follow measured traits',()=>{
 assert.deepEqual(at('zinnia',1).beds.map(x=>x.cm),[19.26,24.66,17.9,22.61])
 assert.deepEqual(at('daisy',1).beds.map(x=>x.stand),[36,24,34,34])
 assert.deepEqual(at('lily',5).beds.map(x=>x.variant),['leaves-8','leaves-15','leaves-15','leaves-14'])
 for(const k of ['cosmos','lily'])assert.ok(at(k,1).beds.every(x=>x.answer.startsWith('约')))
})

test('calendar records never fill in an unobserved date',()=>{
 for(const [id,s] of Object.entries(tracks).filter(([,s])=>s.points)){
  for(let i=0;i<s.rows.length;i++){
   const dates=s.rows[i].slice(1)
   for(let j=0;j<s.iso.length;j++){
    const b=at(id,j).beds[i]
    const p=s.points[dates.findLastIndex(d=>d<=s.iso[j])]
    assert.equal(b.index,p?.index??-1)
    assert.equal(b.record,dates.includes(s.iso[j]))
    assert.equal(b.value,null)
   }
  }
 }
})
test('height, crown, stage and mass keep their own units',()=>{
 assert.deepEqual(at('lettuce',3).beds.map(b=>b.crown),[32.83,30.25,32.33,31.83])
 assert.deepEqual(at('rose',2).beds.map(b=>b.index),[1,1,2,2])
 assert.deepEqual(at('soybean',0).scores,[14.75,14.75,16.75,16.75])
 assert.deepEqual(at('bean',1).beds.map(b=>b.index),[3,3,2,2])
 assert.deepEqual(at('potato',2).scores,[59.04,59.04,55.31,55.31])
 assert.deepEqual(previousRows('potato').slice(1).filter(r=>r[2].endsWith('-12-22')).map(r=>r[4]),[54,48.5,39])
 assert.deepEqual(tracks.carrot.times,['2 周','6 周','8 周'])
})

import {specimen} from '../src/atlas/plants.js'
test('all ten former gauge cases drive visible geometry at every measured node',()=>{
 for(const id of 'hibiscus rice sorghum potato radish citrus peach plum persimmon pumpkin'.split(' ')){
  const trial=tracks[id]
  for(const t of trial.times.keys()){
   const shapes=new Set()
   for(const i of trial.rows.keys()){
    const b=measurement(id,i,t)
    assert.equal(b.gauge,undefined)
    shapes.add(b.cm??b.variant)
    const {meshes}=specimen(id,b.index,true,null,b.variant)
    assert(meshes.length>0)
    for(const mesh of meshes){
     assert(Number.isFinite(mesh.geometry.boundingBox.max.y))
     mesh.geometry.dispose()
     mesh.material.dispose()
    }
   }
   assert(shapes.size>1,id)
  }
 }
 assert.equal(measurement('citrus',2,4).variant,'fruit-74.4-64.4')
 assert.equal(measurement('peach',1,0).variant,'fruit-33.9-45.1')
 assert.equal(measurement('persimmon',0,0).value,5)
 assert.equal(measurement('radish',0,1).variant,'seed-pods')
 assert.equal(measurement('hibiscus',4,1).cm,25.67)
})
