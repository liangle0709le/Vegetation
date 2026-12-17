const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const sw=process.argv.includes('software'),web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[sw?'--disable-webgl':'--enable-unsafe-swiftshader']});
 try{
  const start=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
  for(const w of [1280,sw?320:375]){
   const p=await browser.newPage({viewport:{width:w,height:w>600?960:824},hasTouch:w<600,isMobile:w<600});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!web&&/^https?:/.test(r.url()))errors.push(r.url())});
   p.setDefaultTimeout(12000);
   const click=sel=>w<600?p.locator(sel).first().tap():p.locator(sel).first().click();
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.goto(start);await click('a[href="#water"]');
   await p.waitForSelector('#waterLeft');
   assert(await p.isHidden('#waterResult'));
   await p.fill('#guess','我猜水稻散失的水更多。');
   await click('#showWater');
   await p.waitForSelector('canvas[data-model="rice:3"]');
   assert.deepEqual(await p.locator('.waterBar b').allTextContents(),['4.80','4.80','6.00','6.00']);
   assert.match(await p.innerText('#waterDiff'),/一样多/);
   await fit();
   if(process.env.WATER_SHOT){
     await p.locator('.waterLesson').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-10));
     await p.waitForTimeout(420);
     await p.screenshot({path:path.join(process.env.WATER_SHOT,'water'+w+'.png')});
   }
   await click('#takeWater');await click('[data-pair="2"]');
   assert.deepEqual(await p.locator('.compareBed output').allTextContents(),['4.80 毫米/天','6.00 毫米/天']);
   assert.match(await p.innerText('#waterDiff'),/C 田多 1.20/);
   await click('#takeWater');
   await click('.beds button');
   assert.equal(await p.locator('.beds button:visible').count(),1);
   await click('#allFarm');
   await click('#waterSources summary');
   const ids=await p.locator('#waterLeft option').evaluateAll(els=>els.map(x=>x.value));
   assert.equal(ids.length,13);
   for(const id of ids){
     await p.selectOption('#waterLeft',id);
     await p.waitForSelector('.beds button:first-child canvas[data-model^="'+id+':"]');
     assert.equal(await p.locator('#waterFacts>div').count(),id==='maize'?1:2);
     assert((await p.getAttribute('#waterFacts a[href*="stage="]','href')).endsWith('#'+id));
     await fit();
   }
   await p.selectOption('#waterRight','strawberry');
   await click('[data-pair="0"]');
   assert.match(await p.innerText('#waterDiff'),/A 田多 0.20/);
   assert.match(await p.locator('.evidence').first().innerText(),/水稻/);
   await click('#waterReset');
   await click('#waterQuiz [data-choice="1"]');
   assert.match(await p.innerText('#waterQuiz .answer'),/雨水/);
   for(const [n,v] of ['0.15','0.77','1.19','0.56'].entries()){
     await click('[data-bean="'+n+'"]');assert((await p.innerText('#beanAnswer')).endsWith(v));
   }
   await p.locator('#beanDay').press('End');assert.match(await p.innerText('#beanAnswer'),/100 天.*0.35/);
   await p.reload();await p.waitForSelector('#waterDiff');
   assert.equal(await p.locator('.evidence').count(),2);
   assert.equal(await p.inputValue('#beanDay'),'100');
   await p.fill('#finding','参考量相同，水稻和玉米在本例中都是每天 4.80 毫米。');
   await p.fill('#next','如果换成草莓呢？');
   await click('#finish');
   await click('nav a[href="#notes"]');
   await p.waitForSelector('main');
   await p.getByText('农田蒸散',{exact:false}).first().waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS',w,web?'web':'offline',sw?'software':'GPU',ids.length,'crops, comparisons, curve and journal');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,640));process.exitCode=1})
