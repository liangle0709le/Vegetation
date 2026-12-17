const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']})
 try{
 for(const w of [1280,375]){
 const p=await browser.newPage({viewport:{width:w,height:844},hasTouch:w<500,isMobile:w<500})
 p.setDefaultTimeout(10000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const click=sel=>w<500?p.locator(sel).first().tap():p.locator(sel).first().click()
 const text=sel=>p.locator(sel).first().innerText()
 await p.goto(pathToFileURL(require('node:path').join(process.env.SCHOOL_DIR||'classroom','School.html')).href)
 await click('.findRow a')
 await p.waitForSelector('#hunt')
 await click('#clue')
 assert((await text('#hunt p')).includes('穗顶'))
 await click('#parts button:nth-child(3)')
 assert((await text('#hunt p')).includes('这里是'))
 for(const [n,seq] of [[0,[2,6,7]],[1,[2,5,7]],[2,[2,7,6]]]){
   await p.waitForSelector('canvas[data-ready]')
   console.log(w,n,await text('#hunt strong'))
   const selector=n===0||w<500?'#parts button':'#guide button'
   if(n===0){await click('#expand');await p.waitForSelector('#view #hunt')}
   for(let j=0;j<3;j++){
     const btn=p.locator(selector).nth(seq[j]-1)
     if(w<500)await btn.tap()
     else await btn.click()
     assert((await text('#hunt p')).includes('找到了'),await text('#hunt p'))
     if(j!==2)await click('#goNext')
   }
   await click('#visit')
 }
 await p.waitForSelector('#study')
 assert.deepEqual(errors,[])
 console.log('PASS',w,await p.title())
 await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,450));process.exitCode=1})
