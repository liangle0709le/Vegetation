import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--disable-webgl']})
try{
for(const width of [320,390,1280]){
 const p=await b.newPage({viewport:{width,height:880}})
 p.setDefaultTimeout(6500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href+'#notes')
 await p.waitForSelector('.noteSteps')
 await p.evaluate(()=>{
   const draft={id:'history',guess:'<test>',evidence:['读数'.repeat(160)],next:'',finding:'',config:{}}
   const records=['第一次观察','第二次观察'].map(finding=>({...draft,finding,next:'再测一次',date:'测试'}))
   localStorage.setItem('digital-field.records.v1',JSON.stringify({drafts:{history:draft},records}))
 })
 await p.reload()
 await p.waitForSelector('#locateRecord')
 for(const i of [1,0]){
   await p.selectOption('#locateRecord',String(i))
   assert.equal(await p.evaluate(()=>document.activeElement.id),'result-'+i)
 }
 assert.equal(await p.locator('.ready').count(),2)
 assert.equal(await p.locator('.reflections test').count(),0)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 await p.emulateMedia({media:'print'})
 assert(await p.locator('.shortProof').first().evaluate(el=>el.clientHeight>=el.scrollHeight-1))
 await p.emulateMedia({media:'screen'})
 await p.click('[data-delete="0"]')
 assert.equal(await p.locator('.resultCard').count(),2)
 await p.click('[data-delete="0"]')
 assert.equal(await p.locator('.resultCard').count(),1)
 assert.equal(await p.locator('.draftTile').count(),1)
 assert.deepEqual(errors,[])
 console.log('PASS',width,'record selector, progress, long evidence, print and delete')
 await p.close()
}
}finally{await b.close()}