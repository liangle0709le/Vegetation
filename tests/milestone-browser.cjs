const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
 const web=process.argv.includes('web');
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:890},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url());
   const snap=async (s,name)=>{if(process.env.SNAP_DIR)await p.locator(s).screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')})};
   const download=async s=>{const a=p.waitForEvent('download');await tap(s);return fs.readFileSync(await (await a).path(),'utf8')};
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   p.setDefaultTimeout(14000);
   await p.goto(home+'#bloom');
   await tap('#heightQuiz [data-choice="0"]');assert.match(await p.innerText('#heightQuiz .answer'),/没有给出株高/);
   await tap('a[href="#trial-rapeseed"]');
   await tap('#dayHint summary');await tap('#lightQuiz [data-choice="1"]');assert.match(await p.innerText('#lightQuiz .answer'),/不能据此判断/);
   await p.selectOption('#watchKey','flower');await p.selectOption('#designCrop','wheat');assert.equal(await p.inputValue('#watchKey'),'');
   await p.selectOption('#designCrop','rapeseed');await p.selectOption('#watchKey','flower');
   await p.selectOption('#designStage','2');await p.fill('#designGuess','先看哪块田有花。');
   for(let i=0;i<4;i++)await p.fill('#lightPlan'+i,i<2?'12':'10');
   await p.check('#sameMethod');await fit();await tap('#startTrial');await p.waitForSelector('#observed');
   const day=async (date,answers)=>{
     await p.fill('#observed',date);
     for(let i=0;i<4;i++){
       assert.equal(await p.inputValue('#seen'+i),'');
       await p.selectOption('#phase'+i,answers[i]==='yes'?'3':'2');
       assert.equal(await p.inputValue('#seen'+i),'');
       await p.selectOption('#seen'+i,answers[i]);
     }
     await tap('#log');await p.waitForSelector('#watchGrid button');
   };
   await day('2026-04-01',['no','unsure','','']);
   assert.deepEqual(await p.locator('.sightingMarks span').allTextContents(),['A○','B?','C–','D–']);
   assert.match(await p.getAttribute('.logDates button','aria-label'),/A田未见，B田拿不准，C田未观察，D田未观察/);
   assert.match(await p.innerText('#watchGuide'),/共 0 天/);
   await p.selectOption('#seen2','yes');
   p.once('dialog',d=>d.dismiss());
   await p.fill('#observed','2026-04-02');
   assert.equal(await p.inputValue('#observed'),'2026-04-01');
   assert.equal(await p.inputValue('#seen2'),'yes');
   await p.selectOption('#seen2','');
   await tap('#takeWatch');assert.match(await p.innerText('#watchSaved'),/两种/);
   await tap('#newLog');await day('2026-04-05',['yes','no','no','unsure']);
   await tap('#takeWatch');assert.equal(await p.locator('#note .evidence').count(),1);
   await tap('#newLog');await day('2026-04-09',['yes','yes','yes','no']);
   assert.equal(await p.locator('#note .stale').count(),0);
   assert.match(await p.innerText('#watchGuide'),/共 1 天/);
   await fit();await snap('#watchPanel','marks');await snap('#replay','dates');
   await tap('#watchGrid button:first-child');
   assert.equal(await p.inputValue('#observed'),'2026-04-05');
   assert.match(await p.innerText('#watchGuide'),/共 0 天/);
   assert.equal(await p.inputValue('#phase0'),'3');
   assert.equal(await p.inputValue('#seen0'),'yes');
   assert(!(await p.innerText('#watchPanel')).includes('2026-04-09'));
   await tap('#newLog');await day('2026-04-03',['yes','no','no','']);
   await p.waitForSelector('.stale');assert(await p.isDisabled('#finish'));
   assert.match(await p.innerText('.stale'),/2026-04-03.*新增/);
   assert.equal(await p.getAttribute('.evidence [data-review-day]','data-review-day'),'2026-04-03');
   await tap('[data-remove="0"]');await tap('[data-date="3"]');
   await tap('#take');assert.match(await p.innerText('.evidence'),/首次见到 2026-04-03/);
   await p.fill('#finding','记录日比开花日可能更晚。');await p.fill('#next','每天同一时间去看。');
   await p.reload();await p.waitForSelector('#watchPanel');
   assert.match(await p.innerText('#watchPanel'),/拿不准|尚未见到/);
   await snap('#farm','marks-farm');await tap('#finish');await p.waitForSelector('.watchReport');
   assert.match(await p.innerText('.watchReport'),/共 1 天/);
   assert.match(await p.innerText('.watchReport'),/首次见到 2026-04-03/);await fit();
   const csv=await download('[data-report-csv]');
   const svg=await download('[data-picture]');
   const txt=await download('[data-file]');
   for(const value of [csv,svg,txt])for(const word of ['未观察','拿不准','未见','见到','花序下部先开放'])assert(value.includes(word),word);
   assert(csv.includes('BBCH 6')&&csv.includes('#page=34'));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'first sight, independent checks, backfill, replay, archive and exports');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
