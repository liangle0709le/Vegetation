import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {groups} from '../src/atlas/directory.js'
import {schedules} from '../src/atlas/stages.js'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']})
const home=process.env.SCHOOL_URL||pathToFileURL(resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href
try{
for(const width of [1330,375,320]){
 const p=await browser.newPage({viewport:{width,height:950}})
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url())
 const models=()=>p.locator('.beds canvas').evaluateAll(nodes=>nodes.map(c=>c.dataset.model))
 const wait=async()=>p.waitForSelector('.beds canvas[data-model]')
 await p.goto(home+'#lab');await wait()
 assert.equal(await p.locator('#labCrop option').count(),40)
 assert.deepEqual(await models(),['maize:0','maize:1','maize:3','maize:5']);await fit()
 if(process.env.SNAP_DIR)await p.screenshot({path:resolve(process.env.SNAP_DIR,'virtual'+width+'.png')})
 await p.click('#copyA');assert.equal(new Set(await models()).size,1)
 await p.selectOption('#treat1','25');assert.deepEqual(await models(),['maize:0','maize:5','maize:0','maize:0'])
 await p.click('#rewind');assert((await models()).every(s=>s.includes('sowing')))
 await p.click('#runTime');await p.waitForFunction(()=>+document.getElementById('labTime').value>0)
 await p.click('#runTime');await p.click('#jumpEnd');await p.click('#saveSim')
 assert.match(await p.innerText('#note'),/25 ℃/)
 await p.click('nav a[href="#notes"]');await p.click('aside a[href="#lab-heat"]');await wait()
 assert.equal(await p.inputValue('#treat1'),'25')
 for(const route of ['sow','seed','density','light','shape']){
   await p.click('.simTypes a[href="#lab-'+route+'"]')
   await p.waitForSelector('.simTypes a[href="#lab-'+route+'"][aria-current]');await wait();await fit()
   await p.click('#jumpEnd');await fit()
 }
 if(width===1330){
   let n=0;
   for(const id of groups.flat()){
     await p.selectOption('#labCrop',id)
     await p.click('#rewind')
     for(let j=0;j<schedules[id].stages.length;j++){
       if(j)await p.locator('#dayNext').evaluate(b=>b.click())
       await p.waitForFunction(([id,j])=>document.querySelector('.beds canvas').dataset.model===id+':'+j,[id,j])
       n++
     }
   }
   console.log('atlas models',n)
 }
 assert.deepEqual(errors,[])
 console.log('PASS',width)
 await p.close()
}
}finally{await browser.close()}
