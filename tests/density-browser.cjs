const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:process.argv.includes('software')?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const w of [1280,375]){
   const page=await browser.newPage({viewport:{width:w,height:830},isMobile:w<500,hasTouch:w<500,acceptDownloads:true});
   page.setDefaultTimeout(18000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>w<500?page.locator(sel).first().tap():page.locator(sel).first().click();
   const see=async(sel,txt)=>assert((await page.locator(sel).first().innerText()).includes(txt),sel+' missing '+txt);
   const model=async index=>{
    const nodes=page.locator('canvas[data-model="maize:'+index+'"]');
    await nodes.nth(3).waitFor();
    const shots=await nodes.evaluateAll(nn=>nn.map(n=>[n.dataset.stand,n.toDataURL().length]));
    assert.deepEqual(shots.map(s=>s[0]),['2','4','6','8']);
    assert.equal(new Set(shots.map(s=>s[1])).size,4);
   };
   await page.goto(home);await click('a[href="#density"]');await model(1);
   await click('#revealCorn');await see('#guessResult','先选一组');
   await click('[data-predict="3"]');await click('#revealCorn');await model(5);
   await see('#guessResult','B 田');await see('#peak','921 克');
   await see('#cornChange','多了 306 克');
   await click('[data-measure="1"]');await see('#peak','308 克');
   await see('#cornChange','少了 78 克');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
   if(process.env.SNAP_DIR)await page.screenshot({path:path.join(process.env.SNAP_DIR,'density'+w+'.png'),fullPage:true});
   await click('#cornQuiz [data-choice="0"]');await see('#cornQuiz .answer','反而');
   await click('#cornEvidence');await see('.evidence','WF9×C103');await see('.evidence','230 克');
   await page.selectOption('#toHill','0');
   assert(await page.isDisabled('#cornEvidence'));
   await page.selectOption('#toHill','3');
   const event=page.waitForEvent('download');await click('#cornCsv');
   const file=await event;const data=fs.readFileSync(await file.path(),'utf8').trim().split('\r\n');
   assert.equal(data.length,5);assert.match(data[2],/2.030.*921.*230.*carmer.density.txt/);
   if(process.env.SNAP_DIR&&w===1280)fs.copyFileSync(await file.path(),path.join(process.env.SNAP_DIR,'Maize-density.csv'));
   await page.locator('#cornStage').press('Home');await model(0);
   for(let i=1;i<=5;i++){await page.locator('#cornStage').press('ArrowRight');await model(i)}
   await click('.beds button');assert.equal(await page.locator('.beds button:visible').count(),1);
   await click('#allFarm');
   await page.reload();await see('#peak','308 克');await see('.evidence','1963');
   for(const id of ['guess','finding','next'])await page.fill('#'+id,'观察 '+id);
   await click('#finish');await page.waitForURL('**#notes');await see('main','230 克');
   await click('a[href="#density-lab"]');await see('#peak','308 克');
   await click('#hideCorn');assert(!await page.isVisible('#yieldBars'));
   assert.deepEqual(errors,[]);console.log('Maize trial passed',w,web?'web':'offline');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
