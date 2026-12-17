import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {plan} from '../src/school/virtual.js'
import {tracks,playTrack} from '../src/school/fieldTracks.js'
import {studies} from '../src/school/fieldStudies.js'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']})
const home=process.env.SCHOOL_URL||pathToFileURL(resolve('classroom','School.html')).href
try{
 const p=await browser.newPage({viewport:{width:1280,height:940}})
 p.setDefaultTimeout(22000)
 p.on('pageerror',e=>console.error(e))
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});await p.goto(home+'#lab')
 await p.waitForSelector('.beds canvas[data-model]')
 for(const id of ['rose',...Object.keys(tracks).filter(k=>k!=='rose')]){
  if(await p.locator('.simTypes a[aria-current]').innerText()==='文献对照'){
     await p.click('.simTypes a[href^="#lab-track"]')
     await p.waitForSelector('#timeStops button')
   }

  await p.selectOption('#labCrop',id)
  if(tracks[id]){
   await p.waitForFunction(k=>location.hash.endsWith('track-'+k)&&document.querySelector('.beds canvas')?.dataset.model?.startsWith(k+':'),id)
   const s=tracks[id]
   for(let t=0;t<s.times.length;t++){
    await p.locator('#timeStops button').nth(t).click()
    const frame=playTrack(id,plan('track',id).values,t)
    assert.deepEqual(await p.locator('#simBars strong').allInnerTexts(),frame.beds.map(b=>b.answer))
    assert.equal(await p.locator('#nowTime').innerText(),frame.time)
    assert.equal(await p.locator('#simCitation a').first().getAttribute('href'),s.url)
   }
   await p.screenshot({path:'checks/track-'+id+'.png'})
   await p.setViewportSize({width:345,height:880})
   await p.click('#rewind')
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id)
   await p.setViewportSize({width:1280,height:940})
   if(!studies[id])continue
   await p.click('.simTypes a[href="#lab-study-'+id+'"]')
  }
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
 console.log('40 tracks and 29 comparisons OK',home)
}finally{await browser.close()}
