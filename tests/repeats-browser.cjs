const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320]){
   const p=await browser.newPage({viewport:{width,height:820},hasTouch:width<500,isMobile:width<500});
   p.setDefaultTimeout(10000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
   const click=s=>width<500?p.locator(s).first().tap():p.locator(s).first().click();
   const see=async(s,str)=>assert((await p.innerText(s)).includes(str),s+' missing '+str);
   const shot=async(s,name)=>{
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     if(process.env.SNAP_DIR)await p.locator(s).screenshot({path:path.join(process.env.SNAP_DIR,'groups-'+name+'-'+width+'.png')});
   };
   await p.goto(home+'#trial-tomato');
   await p.fill('#designGuess','只改变每日光照，真叶数会不同吗？');
   await p.check('#sameMethod');await p.fill('#lightPlan0','4');await p.fill('#lightPlan1','8');
   assert(await p.isEnabled('#drawPlots'));await click('#drawPlots');
   const cells=await p.locator('[data-var="light"]').evaluateAll(els=>els.map(el=>el.value));
   assert.deepEqual(cells.sort(),['4','4','8','8']);assert(await p.isDisabled('#drawPlots'));
   await see('#drawHint','记录后可比组平均');
   for(const [i,v] of [4,4,8,8].entries())await p.fill('#lightPlan'+i,''+v);
   await click('#startTrial');await p.waitForSelector('#observed');
   assert.equal(await p.locator('.trialTags .beds em').count(),4);
   await see('.beds button:first-child em','4小时');
   await shot('.beds','plots');
   const enter=async(day,heights)=>{
    await p.fill('#observed',day);
    for(let i=0;i<4;i++){
     if(heights[i]!=null)await p.fill('#height'+i,''+heights[i]);
     await p.fill('#leaves'+i,''+i);
    }
    await click('#log');
   };
   await enter('2025-06-01',[8,16,13,13]);
   assert.equal(await p.inputValue('#fieldB'),'2');
   await see('#repeatText','小于 B（16）');await see('#repeatPlot','平均 12 厘米');
   await shot('#repeatBox','day');await click('#takeGroups');await see('.evidence','平均 12 厘米');
   await click('#newLog');await enter('2025-06-03',[9,null,14,14]);
   await see('#repeatText','B 田缺测');assert(await p.isDisabled('#takeGroups'));
   await shot('#repeatBox','missing');
   await p.selectOption('#plotMeasure','1');await see('#repeatPlot','平均 0.5 片');
   assert(await p.isEnabled('#takeGroups'));
   await p.selectOption('#plotMeasure','0');await click('#newLog');
   await enter('2025-06-04',[12,18,14,15]);
   await p.selectOption('#repeatMode','gain');
   await see('#repeatPlot','平均 3 厘米');await see('#repeatCaution','中途有缺测');
   await p.selectOption('#groupDate','2025-06-03');assert(await p.isDisabled('#takeGroups'));
   assert.equal(await p.inputValue('#startDate'),'2025-06-03');
   await p.selectOption('#startDate','2025-06-01');await shot('#repeatBox','gain');
   await click('#takeGroups');assert.equal(await p.locator('.evidence').count(),2);
   await p.fill('#height3','16');assert(await p.isDisabled('#takeGroups'));
   p.once('dialog',d=>d.accept());await click('#log');
   assert.equal(await p.locator('.stale').count(),1);
   await click('[data-remove="1"]');await click('#takeGroups');
   await p.fill('#finding','比较两次读数，先看每田变化再看两组平均。');
   await p.fill('#next','可以增加田块吗？');
   await click('#finish');await p.waitForSelector('.fieldReport');
   await see('.records','平均 3 厘米');await see('.records','中途有缺测');
   await p.reload();await p.waitForSelector('.fieldReport');await see('.records','平均 3 厘米');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,web?'web':'offline','randomization, grouping, missing, metric, gain, staleness and archive');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
