const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[soft?'--disable-webgl':'--enable-unsafe-swiftshader']});
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 try{
  for(const width of [1280,320,375]){
   const page=await browser.newPage({viewport:{width,height:860},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   page.setDefaultTimeout(12000);
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   if(!web){
     await page.context().setOffline(true);
     page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   }
   const click=s=>width<500?page.tap(s):page.click(s);
   const choice=i=>click('#stepBody [data-choice="'+i+'"]');
   const fit=async name=>{
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+name);
     if(process.env.SNAP_DIR)await page.screenshot({path:path.join(process.env.SNAP_DIR,'first-'+name+'-'+width+'.png'),fullPage:name!=='home'});
   };
   await page.goto(home+'#notes');await page.waitForSelector('.noteSteps');
   await fit('empty');
   await page.goto(home+'#home');await page.waitForSelector('a[href="#first"]');
   await fit('home');await click('a[href="#first"]');
   await page.waitForSelector('.beds canvas[data-cm]');
   await fit('guess');
   assert(await page.isDisabled('#advance'));
   await choice(1);await choice(0);await click('#advance');
   await click('#back');await page.reload();
   await page.waitForSelector('#stepBody [data-choice="0"]');
   assert.equal(await page.locator('#stepBody button:disabled').count(),4);
   assert.equal(await page.getAttribute('#stepBody [data-choice="0"]','aria-pressed'),'true');
   await click('#advance');
   assert.equal(await page.locator('#stepBody td strong').first().innerText(),'？');
   await click('#before');await page.waitForSelector('canvas[data-cm="177.3"]');
   await click('#after');await page.waitForSelector('canvas[data-cm="183.1"]');
   await choice(0);assert(await page.isDisabled('#advance'));
   await choice(1);assert.match(await page.innerText('#stepBody'),/10\.4/);
   await fit('gain');
   await click('#advance');await page.reload();
   await page.waitForSelector('canvas[data-cm="33.6"]');
   assert.match(await page.textContent('#stepTitle'),/A、B/);
   await choice(1);assert(await page.isDisabled('#advance'));
   await choice(0);await click('#advance');await choice(2);
   assert(await page.isHidden('#reflection'));
   await choice(1);await click('#advance');
   assert.match(await page.textContent('#initial'),/判断是“C 田”/);
   assert.equal(await page.locator('.evidence').count(),2);
   await page.fill('#finding','两组各增加 5.8 和 10.4 厘米，我修正了猜想。');
   await page.fill('#next','想试着给同一株玉米做标记再量。');
   await fit('review');
   await click('#finish');
   await page.waitForSelector('.gainPairs');
   assert.equal(await page.locator('.gainLine').count(),4);
   assert.match(await page.innerText('.gainPairs'),/10.4 厘米/);
   await click('.proofToggle');assert.equal(await page.locator('.proofToggle').first().getAttribute('aria-expanded'),'true');
   await click('.proofToggle');await page.evaluate(()=>scrollTo(0,0));
   await fit('results');
   assert.match(await page.innerText('.discovery'),/修正了猜想/);
   await click('[data-jump="draftTitle"]');
   assert.equal(await page.locator('.progressParts .ready').count(),4);
   await click('[data-jump="resultsTitle"]');
   const download=page.waitForEvent('download');await click('[data-file="0"]');
   const result=fs.readFileSync(await (await download).path(),'utf8');
   for(const s of ['四田第一课','C 田','5.8','10.4','9.7','5.5','修正了猜想','Rdatasets','标记'])assert(result.includes(s),s);
   assert.deepEqual(errors,[]);
   console.log('PASS',width,web?'web':'offline',soft?'CPU':'WebGL','predict, two pairs, restore, limits, download');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
