import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {studies} from '../src/school/fieldStudies.js'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']})
const home=process.env.SCHOOL_URL||pathToFileURL(resolve('classroom','School.html')).href
try{
 const p=await browser.newPage({viewport:{width:1280,height:940}})
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>console.error(e))
 await p.goto(home+'#lab')
 await p.waitForSelector('.beds canvas[data-model]')
 for(const id of ['rose',...Object.keys(studies).filter(k=>k!=='rose')]){
  await p.selectOption('#labCrop',id)
  await p.waitForFunction(k=>location.hash.endsWith('study-'+k)&&document.querySelector('.beds canvas')?.dataset.model?.startsWith(k+':'),id)
  if(id==='rose'){
    await p.click('#saveSim')
    assert.match(await p.innerText('#note'),/10.22161/)
  }
  await p.click('#jumpEnd')
  assert((await p.innerText('#simBars')).includes(studies[id].metric))
  assert.equal(await p.locator('#simCitation a').first().getAttribute('href'),studies[id].url)
  if(id==='rice'||id==='rose')await p.screenshot({path:'checks/lit-'+id+'.png'})
  await p.click('#copyA')
  assert.equal(new Set(await p.locator('#simBars strong').allInnerTexts()).size,1)
  await p.click('#resetLab')
  await p.setViewportSize({width:345,height:880})
  await p.click('#jumpEnd')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id)
  await p.setViewportSize({width:1280,height:940})
 }
 console.log('29 crops OK',home)
}finally{await browser.close()}
