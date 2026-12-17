const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const web=process.argv.includes('web');
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,375,320]){
   const p=await browser.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(20000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const click=sel=>width<500?p.locator(sel).first().tap():p.locator(sel).first().click();
   const see=async(sel,re)=>assert.match(await p.innerText(sel),re);
   const snap=async name=>{
     if(process.env.SNAP_DIR)await p.locator('.harvest').screenshot({path:path.join(process.env.SNAP_DIR,'ears-'+width+'-'+name+'.png')});
   };
   const symbols=()=>p.locator('.beds canvas').evaluateAll(cs=>cs.map(el=>+el.dataset.symbols));
   const narrow=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.goto(home);await click('a[href="#harvest"]');
   await p.waitForSelector('#earPredict');await narrow();
   assert.deepEqual(await symbols(),[3,9,15,21]);assert(await p.isHidden('[data-trait="4"]'));
   await snap('density');await click('[data-trait="1"]');
   await p.waitForSelector('.beds button:nth-child(4) canvas[data-model="wheat:6"]');
   assert.deepEqual(await symbols(),[18,33,37,32]);await see('#earBars',/933/);
   await click('.beds button:nth-child(2)');assert(await p.isHidden('.beds button:nth-child(4)'));
   await click('#allFarm');await click('[data-forecast="2"]');
   await see('#earVerdict',/C 田.*B 田/);await see('#earContrast',/96 穗.*41.6 克/);
   await see('#earBars',/948.5/);await narrow();
   await click('#earCalc summary');await see('#earEquation',/1045.3.*948.5/s);
   await p.selectOption('#earField','2');await see('#earEquation',/954.3.*906.9/s);
   await snap('result');
   await click('#grainLesson summary');
   await see('#grainBars',/30123.5/);await see('#grainHint',/玉米总产量最多/);
   await click('[data-grain="2"]');await see('#grainHint',/稻谷/);await see('#grainBars',/7205.3/);
   await see('#grainMetric',/公斤.公顷/);
   await click('[data-grain="0"]');await see('#grainBars',/44960.8/);
   await click('#grainQuiz [data-choice="0"]');await see('#grainQuiz .answer',/再切换/);
   await click('#grainQuiz [data-choice="2"]');await see('#grainQuiz .answer',/玉米总产量最多，稻谷单产最高/);
   await narrow();
   if(process.env.GRAIN_SHOT&&width===375)await p.locator('#grainLesson').screenshot({path:process.env.GRAIN_SHOT});
   const download=p.waitForEvent('download');await click('#grainCsv');
   const csv=require('node:fs').readFileSync(await (await download).path(),'utf8');
   assert.equal(csv.trim().split('\r\n').length,4);
   assert.match(csv,/玉米.*44960.8.*30123.5.*6700.0.*1962049/);
   await click('#grainLesson summary');
   await p.selectOption('#earFrom','2');assert(await p.isDisabled('#earSave'));await click('#peakPair');
   await click('[data-trait="2"]');await see('#earBars',/31.52/);
   await click('[data-trait="3"]');await see('#earBars',/32.45/);
   await p.fill('#guess','C 田穗多，收成会更好吗？');
   await click('#earSave');await see('#note',/948.5.*906.9/);
   await click('#earQuiz [data-choice="1"]');await see('#earQuiz .answer',/对/);
   await p.reload();await p.waitForSelector('#earAgain');await see('#note',/0155351/);
   assert.equal(await p.inputValue('#earField'),'2');await narrow();
   await p.fill('#finding','每平方米多 96 穗，实收反倒少 41.6 克。');await p.fill('#next','换品种还一样吗？');
   await click('#finish');await see('.records',/Jimai20/);assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,web?'web':'offline','field counts, prediction, comparison, estimates, archive');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,720));process.exitCode=1});
