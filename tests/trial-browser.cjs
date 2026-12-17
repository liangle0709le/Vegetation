const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:soft?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const width of [1280,375]){
   const page=await browser.newPage({viewport:{width,height:840},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   page.setDefaultTimeout(10000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>width<500?page.locator(sel).first().tap():page.locator(sel).first().click();
   const snap=async name=>{if(process.env.SNAP_DIR)await page.screenshot({path:path.join(process.env.SNAP_DIR,'trial-'+width+'-'+name+'.png'),fullPage:true})};
   const see=async(sel,text)=>assert((await page.locator(sel).first().textContent()).includes(text),sel+' expected '+text);
   const narrow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const download=async sel=>{
    const event=page.waitForEvent('download');await click(sel);return fs.readFileSync(await (await event).path(),'utf8');
   };
   await page.goto(home+'#lab');await click('a[href="#trial"]');
   await page.selectOption('#designCrop','strawberry');
   await click('#dayHint summary');await see('#flowerExample','季节性开花');
   await page.selectOption('#designTarget','water');
   assert(await page.isHidden('#dayHint'));
   await page.selectOption('#designTarget','light');
   await page.selectOption('#designCrop','tomato');
   await see('#flowerExample','番茄');assert.equal(await page.locator('#flowerLinks a').count(),2);
   await narrow();await click('#dayHint summary');
   assert.equal(await page.locator('#designCrop option').count(),40);
   await page.fill('#designGuess','光照时间较长的番茄会更高吗？<b>观察</b>');
   await page.check('#sameMethod');
   for(let i=0;i<4;i++)await page.fill('#lightPlan'+i,String(4+2*i));
   assert(await page.isEnabled('#startTrial'));
   await page.fill('#waterPlan0','3');await click('[data-copy="water"]');
   await page.fill('#waterPlan3','5');
   await see('#designReview','浇水');assert(await page.isDisabled('#startTrial'));
   await snap('planner');await narrow();
   await click('[data-copy="water"]');await click('#startTrial');await page.waitForSelector('#observed');
   await see('h1','四田实验');
   assert.equal(await page.locator('#next').count(),1);
   assert(await page.isDisabled('#species0'));
   await click('#editPlan');await click('#startTrial');
   await page.fill('#observed','2025-05-01');await page.fill('#height0','12');
   await click('#how');await see('#helpTitle','四田实验记录');
   await page.selectOption('#farmHelp select','report');await see('#helpTitle','保存实验报告');
   await click('#helpDismiss');assert.equal(await page.inputValue('#height0'),'12');
   page.once('dialog',d=>d.dismiss());await page.fill('#observed','2025-05-02');
   assert.equal(await page.inputValue('#observed'),'2025-05-01');
   assert.equal(await page.inputValue('#height0'),'12');
   page.once('dialog',d=>d.accept());await page.fill('#observed','2025-05-02');
   assert.equal(await page.inputValue('#height0'),'');
   for(let i=0;i<4;i++)await page.fill('#height'+i,String(10+i));
   await click('#log');await click('#take');await see('.evidence','10 厘米');
   await page.fill('#height0','15');page.once('dialog',d=>d.accept());await click('#log');
   await see('.stale','2025-05-02 · A 田株高有变动');assert(await page.isDisabled('#finish'));
   await click('[data-remove]');await click('#take');await see('.evidence','15 厘米');
   await click('#log');await see('#logStatus','没有变化');
   for(let j=1;j<=2;j++){
     await click('#newLog');await page.fill('#observed',j===1?'2025-05-05':'2025-05-12');
     for(let i=0;i<4;i++){
       if(j!==1||i!==1)await page.fill('#height'+i,String(10+i+j*3));
       await page.fill('#leaves'+i,String(i+j-1));
     }
     await click('#log');
   }
   await click('#take');await snap('measured');await narrow();
   await page.fill('#finding','A 田和 B 田同日读数不同，还要看多次测量。');
   await page.fill('#next','下一次多观察几株。');await click('#finish');
   await page.waitForSelector('.fieldReport');
   await see('.fieldReport','逐日记录 · 3 天');await see('.fieldReport','未测');
   assert.equal(await page.locator('.savedGraph svg').count(),2);await narrow();await snap('done');
   await click('[data-clear="trial"]');await click('[data-clear="trial"]');
   await page.reload();await page.waitForSelector('.fieldReport');await see('.records','15 厘米');
   const txt=await download('[data-file]');
   assert(txt.includes('2025-05-05')&&txt.includes('0 片')&&txt.includes('未测'));
   const csv=await download('[data-report-csv]');
   assert.equal(csv.trim().split('\r\n').length,13);
   const svg=await download('[data-picture]');
   assert(!svg.includes('<b>观察</b>'));
   const parsed=await page.evaluate(text=>{
    const xml=new DOMParser().parseFromString(text,'image/svg+xml');
    return [!!xml.querySelector('parsererror'),xml.querySelectorAll('circle').length,xml.documentElement.textContent.includes('2025-05-05')];
   },svg);
   assert.deepEqual(parsed,[false,19,true]);
   if(width===1280&&process.env.SNAP_DIR){
    fs.writeFileSync(path.join(process.env.SNAP_DIR,'test12.svg'),svg);
    await page.pdf({path:path.join(process.env.SNAP_DIR,'test12.pdf'),format:'A4',margin:{top:'10mm',bottom:'10mm',left:'10mm',right:'10mm'}});
   }
   await page.goto(home+'#plot-lab');
   await page.fill('#observed','2025-05-01');await page.fill('#height0','10');await click('#log');await click('#take');
   await page.fill('#guess','猜想');await page.fill('#finding','发现');await page.fill('#next','下一步');
   assert(await page.isEnabled('#finish'));
   page.once('dialog',d=>d.accept());await click('#removeLog');assert(await page.isDisabled('#finish'));
   await see('.stale','删除');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,web?'web':'offline',soft?'CPU':'GPU','multi-variable guard, dates, revisions, frozen charts, SVG, notebook');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
