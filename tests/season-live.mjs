import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {tracks} from '../src/school/fieldTracks.js'
mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:940}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 for(const id of ['peach','persimmon','plum','hibiscus','pumpkin']){
   const s=tracks[id]
   await p.goto((process.env.SCHOOL_URL||pathToFileURL('classroom/School.html').href)+'#lab-track-'+id)
   await p.waitForSelector('.beds canvas[data-model^="'+id+':"]')
   const steps=p.locator('#timeStops button')
   assert.equal(await steps.count(),s.times.length)
   const canvases=()=>p.locator('.beds canvas').evaluateAll(a=>a.map(x=>x.toDataURL()))
   const shots=new Set()
   for(let i=0;i<s.times.length;i++){
     await steps.nth(i).click()
     const data=await canvases()
     assert.equal(data.length,4)
     assert(new Set(data).size>=2,id+' '+i)
     shots.add(data.join('|'))
     assert.equal(await p.locator('#simBars>b').innerText(),s.measures?.[i][0]||s.metric)
     if(i===0||i===s.times.length-1)await p.locator('.beds').screenshot({path:'checks/'+id+'-v'+(i?1:0)+'.png'})
   }
   assert.equal(shots.size,s.times.length)
   await p.click('#copyA')
   const same=await canvases()
   assert.equal(new Set(same).size,1)
   await p.selectOption('#treat1','1')
   const diff=await canvases()
   assert(diff[1]!==same[1])
   for(const j of [0,2,3])assert(diff[j]===same[j])
   await p.click('#saveSim')
   assert((await p.innerText('#note')).includes(s.url))
   console.log(id,shots.size,'frames and single-bed change OK')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}