import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,trackRows} from '../src/school/fieldTracks.js'
import {simulate,plan} from '../src/school/virtual.js'
const at=(id,t)=>simulate({...plan('track',id),at:t})
test('seven quantitative timelines use sourced observation nodes only',()=>{
 assert.equal(Object.keys(tracks).length,7)
 for(const [id,s] of Object.entries(tracks)){
  for(let i=0;i<s.times.length;i++){
   const a=at(id,i)
   assert.equal(a.max,s.times.length-1)
   assert.ok(a.evidence.includes(s.url))
   const b=simulate({...plan('track',id),at:i,values:[1,1,2,Math.min(3,s.rows.length-1)]})
   assert.deepEqual(a.beds.slice(1),b.beds.slice(1))
  }
 }
 assert.equal(trackRows().length,1+12+24+9+8+5+8+8)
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
