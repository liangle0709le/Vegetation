const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   p.setDefaultTimeout(11000);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const snap=async(s,n)=>{if(process.env.SNAP_DIR)await p.locator(s).screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   const see=async(s,re)=>assert.match(await p.innerText(s),re,s);
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url());
   const download=async s=>{const a=p.waitForEvent('download');await tap(s);return fs.readFileSync(await (await a).path(),'utf8')};
   await p.goto(home+'#water');await p.waitForSelector('#showWater');assert(await p.isHidden('#depthLesson'));
   await tap('#showWater');await see('#depthMath',/9.60 升.*9600 毫升/);
   await tap('[data-area="2"]');await see('#depthMath',/19.20 升/);
   await p.selectOption('#depthBed','2');await see('#depthMath',/24.00 升/);
   await p.selectOption('#waterLeft','strawberry');await see('#depthMath',/草莓.*17.00 升/);
   await tap('#waterReset');await tap('#takeVolume');await tap('#takeVolume');await see('#volumeSaved',/已经记下/);
   await tap('#volumeQuiz [data-choice="1"]');await see('#volumeQuiz .answer',/降|雨/);
   await p.reload();await p.waitForSelector('#depthMath');await see('#depthMath',/9600/);
   await fit();await snap('#depthLesson','volume');
   await tap('#waterExperiment');await p.waitForSelector('#pourHint');
   assert.equal(await p.inputValue('#designTarget'),'water');assert.equal(await p.inputValue('#designCrop'),'bean');
   await tap('#pourQuiz [data-choice="0"]');await see('#pourQuiz .answer',/对。/);
   await p.fill('#designGuess','我猜多浇水的田株高增加更多。');
   for(let i=0;i<4;i++)await p.fill('#waterPlan'+i,i<2?'20':'40');
   await p.check('#sameMethod');await fit();await tap('#startTrial');
   await p.waitForSelector('#pour0');await p.fill('#observed','2026-06-01');
   await p.fill('#pour0','-3');await tap('#log');await see('#logStatus',/浇水量.*非负数/);
   await p.fill('#height1','7');await p.fill('#height3','6');
   await p.fill('#pour1','65');await p.fill('#pour3','20');
   await p.fill('#pour0','20');await p.fill('#pour2','35.5');await p.fill('#height0','8');await p.fill('#height2','7');
   await tap('#log');await tap('#takePour');await see('#note',/计划每日每株浇水 40毫升.*实浇 35.5/);
   await snap('.pourBox','pour');await tap('#newLog');assert.equal(await p.inputValue('#pour0'),'');
   await p.fill('#observed','2026-06-03');await p.fill('#height0','11');await p.fill('#height2','9');
   await p.fill('#height1','9');await p.fill('#height3','7');
   await p.fill('#pour0','45');await p.fill('#pour2','80');await tap('#log');
   await see('#repeatCaution',/测量后才浇水/);
   await p.selectOption('#repeatMode','gain');await see('#groupWater',/缺记不等于没浇/);
   await see('#waterSpan',/A 田缺 1 天.*C 田缺 1 天/);await tap('#saveGain');
   await tap('#newLog');await p.fill('#observed','2026-06-02');await p.fill('#pour0','0');await p.fill('#pour2','34.5');await p.fill('#pour1','65');await p.fill('#pour3','20');
   await tap('#log');await p.waitForSelector('.stale');assert(await p.isDisabled('#finish'));
   assert.match(await p.innerText('.stale'),/2026-06-02.*新增/);
   assert.equal(await p.getAttribute('.evidence [data-review-day]','data-review-day'),'2026-06-02');
   await tap('[data-remove="1"]');await tap('[data-date="2"]');
   await see('#waterSpan',/A 田实浇 20 毫升.*C 田实浇 70 毫升/);
   await see('#gainResult',/变化量较大的是 A/);
   await tap('#saveGain');await see('#note',/共 2 天.*70 毫升/s);
   await p.selectOption('#repeatMode','gain');await p.selectOption('#groupDate','2026-06-01');
   await see('#groupWater',/75 毫升.*55 毫升.*实际浇得更少/s);
   await tap('#takeGroups');await see('#note',/实际浇得更少/);
   await fit();await snap('#repeatBox','groups');await snap('#interval','span');
   await p.fill('#pour2','60');p.once('dialog',dlg=>dlg.accept());await tap('#log');
   assert.equal(await p.locator('.stale').count(),0);
   await tap('[data-date="1"]');assert.equal(await p.inputValue('#pour0'),'0');
   await p.fill('#pour2','30');p.once('dialog',dlg=>dlg.dismiss());await tap('#newLog');
   assert.equal(await p.inputValue('#pour2'),'30');
   p.once('dialog',dlg=>dlg.accept());await tap('#log');await p.waitForSelector('.stale');
   assert.equal(await p.locator('.stale').count(),2);
   for(const message of await p.locator('.stale').allInnerTexts())assert.match(message,/2026-06-02.*C 田浇水量/);
   await tap('[data-remove="2"]');
   await tap('[data-remove="1"]');await tap('[data-date="2"]');await see('#waterSpan',/65.5 毫升/);
   await tap('#saveGain');
   await p.selectOption('#repeatMode','gain');await p.selectOption('#groupDate','2026-06-01');
   await see('#groupWater',/52.75 毫升/);await tap('#takeGroups');
   await p.reload();await p.waitForSelector('#waterSpan');await see('#waterSpan',/65.5 毫升/);
   const csv=await download('#measureExport');assert.match(csv,/测量后实际浇水/);
   await p.fill('#finding','A 田浇得少，株高变化更大。');await p.fill('#next','再观察一周。');
   await tap('#finish');await p.waitForSelector('.pourArchive');await fit();
   for(const text of [await p.innerText('.pourArchive'),await download('[data-file]'),await download('[data-picture]')]){
     assert.match(text,/A 田 0 毫升/);assert.match(text,/B 田 未记/);assert.match(text,/C 田 30 毫升/);
   }
   for(const text of [await download('[data-file]'),await download('[data-picture]')]){
     assert.match(text,/52.75/);assert.match(text,/实际浇得更少/);
   }
   const report=await download('[data-report-csv]');assert.match(report,/测量后实际浇水/);
   assert.deepEqual(errors,[]);await p.close();
   console.log('PASS',width,web?'web':'offline','depth, volume, watering gap, zero, revision, growth and exports');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
