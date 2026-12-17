import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--disable-webgl']})
const url=pathToFileURL(resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href
try{
for(const width of [1360,320,390]){
 const page=await browser.newPage({viewport:{width,height:920}})
 page.setDefaultTimeout(9000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url())
 const shot=async name=>{
   await fit()
   if(process.env.SNAP_DIR&&width!==320)await page.screenshot({path:resolve(process.env.SNAP_DIR,name+(width<500?'手机':'')+'.png')})
 }
 await page.goto(url+'#topics')
 await page.waitForSelector('.browse')
 await shot('专题对照')
 await page.click('.startHere')
 await page.waitForSelector('#week')
 await fit()
 await page.goto(url+'#lab')
 await page.waitForSelector('#challenge')
 await shot('自主实验室')
 await page.waitForSelector('#treat0')
 await page.click('#copyA')
 await page.selectOption('#treat1','25')
 assert.equal(await page.inputValue('#treat0'),'12')
 await page.click('#jumpEnd')
 await fit()
 await page.click('#saveSim')
 assert.match(await page.innerText('#note'),/25 ℃/)
 assert.deepEqual(errors,[])
 console.log('PASS',width)
 await page.close()
}
}finally{await browser.close()}