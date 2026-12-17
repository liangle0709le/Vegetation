const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:920},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   p.setDefaultTimeout(11500);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const download=async s=>{const a=p.waitForEvent('download');await tap(s);return fs.readFileSync(await (await a).path(),'utf8')};
   const see=async(s,re)=>assert.match(await p.innerText(s),re,s);
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url());
   const snap=async(s,n)=>{if(process.env.SNAP_DIR)await p.locator(s).screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   const crop=width===375?'tomato':'maize',other=crop==='maize'?'tomato':'maize';
   await p.goto(home+'#soil');await tap('#showSoil');await p.selectOption('#soilLeft','2');
   await see('#soilPlanIntro',/粉质黏土和粉土/);await tap('a[href="#trial-soil'+crop+'"]');
   await p.waitForSelector('#soilHint');assert.equal(await p.inputValue('#designCrop'),crop);
   assert.equal(await p.inputValue('#designTarget'),'soil');
   for(let i=0;i<4;i++){
    assert.equal(await p.inputValue('#soilPlan'+i),i%2?'粉土':'粉质黏土');
    assert.equal(await p.inputValue('#methodPlan'+i),'土培');
    assert.equal(await p.inputValue('#waterPlan'+i),'');
   }
   await tap('#soilPlanQuiz [data-choice="0"]');await see('#soilPlanQuiz .answer',/对。/);
   await p.fill('#designGuess','两组的株高变化会不同吗？');await p.check('#sameMethod');
   await p.selectOption('#methodPlan0','水培');await see('#designReview',/都要用土培/);
   assert(await p.isDisabled('#startTrial'));await p.selectOption('#methodPlan0','土培');
   await fit();await tap('#startTrial');await p.waitForSelector('#observed');
   await see('.beds button:first-child em',/粉质黏土/);
   await p.waitForSelector('canvas[data-model^="'+crop+':"]');
   await fit();await snap('.beds','soilTrial');
   const enter=async(day,hs)=>{
     await p.fill('#observed',day);
     for(let i=0;i<4;i++)await p.fill('#height'+i,''+hs[i]);
     await tap('#log');
   };
   await enter('2026-04-05',[5,6,6,7]);await tap('#newLog');await enter('2026-04-08',[7,10,10,11]);
   await p.selectOption('#repeatMode','gain');await see('#repeatPlot',/平均 3 厘米/);await see('#repeatPlot',/平均 4 厘米/);
   await tap('#takeGroups');await fit();await snap('#repeatBox','soilGroups');
   await p.goto(home+'#soil');await see('#soilPlanIntro',/草稿/);
   await p.selectOption('#soilLeft','0');await tap('a[href="#trial-soil'+other+'"]');
   await see('#existingTrial',/保留/);await see('.beds button:first-child em',/粉质黏土/);
   await p.fill('#finding','这次两组株高变化不同。');await p.fill('#next','增加重复再试。');await tap('#finish');
   await p.waitForSelector('.fieldReport');await see('.fieldReport',/粉质黏土/);await fit();
   for(const key of ['data-report-csv','data-file','data-picture']){
    const out=await download('['+key+']');assert.match(out,/粉质黏土/);assert.match(out,/土培/);assert.match(out,/粉土/);
   }
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','soil treatments, atlas, comparison, saved draft and reports');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
