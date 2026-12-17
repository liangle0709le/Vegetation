const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  for(const w of [1280,375]){
   const page=await browser.newPage({viewport:{width:w,height:830},isMobile:w<500,hasTouch:w<500,acceptDownloads:true});
   page.setDefaultTimeout(12000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>w<500?page.locator(sel).first().tap():page.locator(sel).first().click();
   const see=async(sel,txt)=>assert((await page.locator(sel).first().innerText()).includes(txt),sel+' missing '+txt);
   await page.goto(home+'#plot-lab-maize');
   await page.waitForSelector('#height0');
   await click('#log');await see('#logStatus','观察日期');
   await page.fill('#factor0','=1+2');
   await page.fill('#factor1','窗边');
   for(const [i,day] of [[1,'2025-04-15'],[0,'2025-04-12'],[2,'2025-04-24']]){
    await page.fill('#observed',day);
    await page.selectOption('#phase0',String(i));
    assert.equal(await page.inputValue('#height0'),'');
    assert.equal(await page.inputValue('#leaves0'),'');
    if(i!==1)await page.fill('#height0',i?'12.5':'0');
    await page.fill('#height1',String(5+i));
    await page.fill('#leaves0','2.5');await click('#log');await see('#logStatus','非负整数');
    await page.fill('#leaves0',String(i+1));
    await click('#log');await see('#logStatus',day);
   }
   // Viewing other stages must never pair a real height with a demo stage.
   const persisted=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('digital-field.records.v1')).drafts.plots.config);
   const before=await persisted();
   for(const action of ['#animate','#spread','#prev']){
     await click(action);
     assert(await page.isVisible('#endDemo'));
     assert(await page.isHidden('#height0')&&await page.isDisabled('#log'));
     if(action==='#animate')await page.waitForSelector('canvas[data-model="maize:1"]');
     await page.locator('#phase').press('End');
     assert.deepEqual(await persisted(),before);
     await click('#endDemo');
     assert.equal(await page.inputValue('#phase0'),'2');
     assert.equal(await page.inputValue('#height0'),'12.5');
   }
   await click('#phaseNext');
   await page.reload();await page.waitForSelector('#height0');
   assert.deepEqual(await persisted(),before);
   assert.equal(await page.inputValue('#phase0'),'2');
   await see('#pairFinding','高 5.5 厘米');
   assert.equal(await page.locator('#recordChart circle').count(),5);
   assert.equal(await page.locator('#replay button').count(),3);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
   if(process.env.PLOT_SHOT)await page.screenshot({path:path.join(process.env.PLOT_SHOT,'journal'+w+'.png'),fullPage:true});
   await page.locator('#replayRange').press('Home');
   assert.equal(await page.inputValue('#phase0'),'0');
   assert.equal(await page.inputValue('#height0'),'0');
   await page.waitForSelector('canvas[data-model="maize:0"]');
   await see('#recordDate','04-12');
   await page.locator('#recordChart circle').nth(1).click({force:true});
   await see('#recordDate','04-24');assert.equal(await page.inputValue('#phase0'),'2');
   await page.waitForSelector('canvas[data-model="maize:2"]');
   await click('#take');await see('.evidence','5.5 厘米');await see('.evidence','BBCH');
   await page.selectOption('#plotMeasure','1');
   await see('#pairFinding','不全');
   await click('#replay button[data-date="1"]');
   assert.equal(await page.inputValue('#height0'),'');await see('#recordValues','未测');
   assert.equal(await page.inputValue('#leaves0'),'2');
   await page.fill('#height0','90');
   page.once('dialog',dia=>dia.dismiss());
   await click('#replay button[data-date="0"]');assert.equal(await page.inputValue('#height0'),'90');
   page.once('dialog',dia=>dia.accept());
   await click('#replay button[data-date="0"]');assert.equal(await page.inputValue('#height0'),'0');
   await page.reload();await page.waitForSelector('#replayRange');
   assert.equal(await page.inputValue('#height0'),'0');
   const down=page.waitForEvent('download');
   await click('#measureExport');
   const file=await down;
   const lines=fs.readFileSync(await file.path(),'utf8').trim().split('\r\n');
   assert.equal(lines.length,13);
   assert.match(lines[1],/04-12.*'=1\+2.*BBCH.*#page=.*"0","1"/);
   assert.match(lines[5],/04-15.*"","2"/);
   page.once('dialog',dia=>dia.accept());
   await click('#removeLog');assert.equal(await page.locator('#replay button').count(),2);
   await click('#newLog');assert.equal(await page.inputValue('#leaves0'),'');
   assert.deepEqual(errors,[]);console.log('four plot journal passed',w,web?'web':'offline');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
