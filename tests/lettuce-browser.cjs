const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:soft?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const width of [1280,375]){
   const page=await browser.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
   page.setDefaultTimeout(13000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   if(!web)page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>width<500?page.locator(sel).first().tap():page.locator(sel).first().click();
   const snap=async name=>{if(process.env.SNAP_DIR)await page.screenshot({path:path.join(process.env.SNAP_DIR,'leaf-'+width+'-'+name+'.png'),fullPage:true})};
   const see=async(sel,text)=>assert((await page.locator(sel).first().textContent()).includes(text),sel+' expected '+text);
   const narrow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const slide=async(sel,n)=>page.locator(sel).evaluate((box,n)=>{box.value=n;box.dispatchEvent(new Event('input'))},n);
   await page.goto(home);await click('a[href="#lettuce"]');await page.waitForSelector('#lettuceTime');
   await narrow();await snap('first');
   await page.fill('#guess','猜想宽的更重');
   await slide('#lettuceTime',4);
   await see('#pairResult','32.83');await see('#pairResult','307.99');await see('#pairResult','宽 2.58 厘米，却轻 42.64 克');
   assert.equal(await page.locator('[data-model="lettuce:2"]').count(),4);
   assert.equal(await page.locator('.beds canvas').nth(1).getAttribute('data-widths'),'31,28,30,30,30.5,32');
   await click('[data-trait="1"]');await see('#average0','265.35');await snap('compare');
   await click('.beds button');await page.waitForSelector('.beds button:nth-child(2)',{state:'hidden'});
   await click('#allFarm');await click('[data-samples="1"]');await see('#rawLettuce','324.82');await narrow();
   await click('#takeLettuce');await see('#note','Image166–171');await click('#gapWeek');
   await see('#gapNote','高度缺测');await see('#average0','缺测');
   assert.equal(await page.locator('#lettuceChart circle').count(),18);
   assert.equal(await page.locator('#rawLettuce tbody tr').count(),6);
   await click('#lettuceQuiz [data-choice="1"]');await see('#lettuceQuiz .answer','对。');
   await slide('#lettuceTime',5);assert(await page.isDisabled('#takeLettuce'));
   await see('#average0','无样本');await see('#rawLettuce','没有');
   await page.selectOption('#house0','306');assert.equal(await page.inputValue('#house2'),'303');
   await page.selectOption('#house1','308');await see('#average1','16.75');
   await click('#takeLettuce');await see('#note','2022-06-14');
   await page.reload();await see('#average1','16.75');await narrow();await snap('missing');
   await click('#exampleWeek');await see('#average0','32.83');
   await page.fill('#finding','这次宽的平均反而更轻');await page.fill('#next','换几间温室再看');
   await click('#finish');await see('.records','Image166–171');
   await page.goto(home+'#wheat');await click('[data-predict="0"]');await page.waitForSelector('#demoFarm');
   await click('[data-mode="1"]');await slide('#seek',16);await see('#current','2023-10-24');
   await click('[data-mode="0"]');await see('#current','第 7 天');
   await click('[data-mode="1"]');await see('#current','2023-10-24');
   await page.selectOption('#first','2');await page.selectOption('#second','3');
   await see('#check','同一天截止');await click('[data-mode="0"]');await see('#check','C 田和D 田');
   await click('#play');await click('#demoFarm');await see('#play','播放');
   await slide('#demoStage input',4);await click('[data-jump="1"]');
   assert(await page.isVisible('#demoStage'));await see('#demoStage','开花');
   await click('#syncFarm');await see('#farmTime','第 30 天');await narrow();
   assert.deepEqual(errors,[]);console.log('PASS',width,web?'web':'offline',soft?'CPU':'GPU','samples, gaps, swaps, saved comparisons, wheat clocks and demonstration');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
