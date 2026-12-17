import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined})
try{
 for(const width of [1360,390,320,840]){
  const p=await b.newPage({viewport:{width,height:980}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(resolve(process.env.SCHOOL_DIR||'classroom','Terms.html')).href+'#2-7')
  await p.waitForSelector('#sequence button')
  assert.match(await p.innerText('#explain'),/6月3日/)
  assert.match(await p.innerText('#following'),/6月15日.*水稻.*12 天/)
  if(process.env.SNAP_DIR&&[1360,390].includes(width))await p.screenshot({path:resolve(process.env.SNAP_DIR,'节气与农事'+(width===390?'手机':'')+'.png'),fullPage:true})
  await p.click('#sequence button:nth-child(2)')
  assert.equal(await p.innerText('#term'),'芒种')
  assert.match(await p.innerText('#explain'),/插秧/)
  await p.click('#sequence button:nth-child(3)')
  assert.equal(await p.innerText('#term'),'小雪')
  assert.match(await p.innerText('#following'),/2011年6月8日/)
  await p.click('.real summary')
  await p.evaluate(()=>{
   for(const field of document.querySelectorAll('#cases button')){
     field.click()
     for(const term of document.querySelectorAll('#terms button')){
       term.click()
       if(document.documentElement.scrollWidth>innerWidth+1||document.querySelector('#termName').textContent!==term.textContent)throw Error(location.hash)
     }
   }
  })
  assert.deepEqual(errors,[])
  console.log('PASS',width,'all terms and crop links')
  await p.close()
 }
}finally{await b.close()}