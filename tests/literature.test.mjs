import test from 'node:test'
import assert from 'node:assert/strict'
import {studies} from '../src/school/fieldStudies.js'
import {groups} from '../src/atlas/directory.js'
import {modes,plan,simulate} from '../src/school/virtual.js'

test('every atlas species has a condition comparison independent of shape',()=>{
 const ids=new Set(Object.entries(modes).flatMap(([k,v])=>k==='shape'?[]:v.ids))
 assert.deepEqual(ids,new Set(groups.flat()))
 for(const [id,s] of Object.entries(studies)){
  const c=plan('study',id)
  const before=simulate({...c,at:999})
  c.values[0]=1
  const after=simulate({...c,at:999})
  assert.deepEqual(before.beds.slice(1),after.beds.slice(1))
  assert.notEqual(before.beds[0].label,after.beds[0].label)
  assert.ok(after.evidence.includes(s.url))
  assert.ok(simulate({...c,at:0}).scores.every(x=>x===null))
  if(!s.unit)assert.ok(before.scores.every(x=>x===null))
 }
})
test('reported events, yield, height and frost endpoints stay distinct',()=>{
 const run=(id,at=999)=>simulate({...plan('study',id),at})
 assert.deepEqual(run('rose',63).beds.map(b=>b.index),[2,2,2,3])
 assert.deepEqual(run('bean',8).scores,[null,null,8,6])
 assert.deepEqual(run('pepper',8).scores,[null,null,8,8])
 assert.deepEqual(run('rice').scores,[100,90,75,50])
 assert.ok(run('rice').beds.every(b=>b.cm==null))
 assert.equal(run('grape').metric,'相对生长量')
 assert.equal(run('marigold').beds[0].cm,58.43)
 assert.deepEqual(run('apple').scores,[10,10,90,90])
 assert.equal(run('pumpkin').beds[0].index,3)
 assert.equal(run('pumpkin').beds[2].index,4)
})
