import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('checks',{recursive:true})
const server=process.env.SCHOOL_URL?null:await preview({preview:{host:'127.0.0.1',port:4577}})
const url=process.env.SCHOOL_URL||server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 p.setDefaultTimeout(13000)
 let errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 for(const width of [1280,375]){
  await p.setViewportSize({width,height:920})
  for(const [hash,selector] of [['#lab-track-peach','.books'],['#topics','.books'],['#health','#forward'],['#health-compare','#leafSides'],['#legs','#animalTabs'],['#ladybird','#ladySlide'],['atlas.html#wheat','#phase'],['atlas.html#tomato','#phase'],['facilities.html','#types button']]){
   const file=url.startsWith('file:')&&!hash.startsWith('#')?hash.replace('atlas.html','Atlas.html').replace('facilities.html','Facilities.html'):hash
   await p.goto(hash.startsWith('#')?url+file:new URL(file,url).href)
   await p.locator(selector).first().waitFor({state:'visible'})
   await p.waitForTimeout(450)
   if(hash==='#topics'){
    assert.deepEqual(await p.locator('.books h3').allTextContents(),['作物图鉴','农业设施','病虫害'])
    await p.screenshot({path:'checks/home-'+width+'.png',fullPage:true})
   }
   if(hash==='#health'){
    await p.click('#forward')
    await p.click('#toCut')
    await p.waitForTimeout(380)
   }
   if(hash==='facilities.html'){
    assert.equal(await p.locator('#types button').count(),11)
    await p.locator('#types button').nth(1).click()
    await p.waitForTimeout(700)
   }
   await p.locator('#how').click()
   await p.waitForSelector('#farmHelp')
   const stale=await p.evaluate(()=>Array.from(document.links).map(a=>a.getAttribute('href')).filter(h=>/classic\.html|terms\.html|#(lab|wheat$|notes|topics|plots|climate|roots|visits|green|trial|density|seasons)/.test(h)&&!/[Aa]tlas\.html.*#wheat/.test(h)))
   assert.deepEqual(stale,[],hash+JSON.stringify(stale))
   assert.doesNotMatch(await p.innerText('body'),/专题对照|自主实验室|四田实验|节气与农事|自由沙盘/)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),hash+' overflow')
   await p.click('#helpDismiss')
  }
  console.log(width,'OK')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();server?.httpServer.close()}