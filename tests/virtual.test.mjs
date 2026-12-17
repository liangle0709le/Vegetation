import test from 'node:test'
import assert from 'node:assert/strict'
import {modes,plan,simulate} from '../src/school/virtual.js'
import {schedules} from '../src/atlas/stages.js'
test('a change in one bed leaves the other three alone',()=>{
 const c=plan('heat')
 const a=simulate(c)
 assert.deepEqual(a.scores,[324,972,1620,2430])
 c.values[1]=25
 const b=simulate(c)
 for(const i of [0,2,3])assert.deepEqual(a.beds[i],b.beds[i])
 assert.equal(b.beds[1].stage,'成熟')
 c.at=0
 assert(simulate(c).beds.every(v=>v.index===-1))
})
test('all selectable treatments have matching atlas stages and sources',()=>{
 for(const [k,m] of Object.entries(modes))for(const id of m.ids){
  const c=plan(k,id)
  for(const [v] of m.options(id)){
   c.values.fill(v)
   for(const at of [0,c.at,1000]){
    const s=simulate({...c,at})
    assert.equal(s.beds.length,4)
    assert.ok(s.beds.every(b=>b.index===-1||schedules[id].stages[b.index]))
    assert.ok(s.evidence.includes('https://'))
   }
  }
 }
})
test('only actual emergence data and documented intervals trigger stage changes',()=>{
 const seed=plan('seed')
 assert.deepEqual(simulate(seed).scores,[null,null,6,null])
 const sow=plan('sow','maize')
 assert.deepEqual(simulate(sow).beds.map(v=>v.stage),['出苗','出苗','播种','未播种'])
 assert.deepEqual(simulate({...plan('density'),at:5}).scores,[615,921,852,818])
})
