const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const web=process.argv.includes('web');
const root=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
 for(const width of [1280,375,320]){
  const p=await b.newPage({viewport:{width,height:950},hasTouch:width<500,isMobile:width<500});
  p.setDefaultTimeout(15000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400||(!web&&/^https?:/.test(r.url())))errors.push(r.url())});
  const snap=async name=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(process.env.SNAP_DIR)await p.locator('.seedLesson').screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')});
  };
  const tap=s=>width<500?p.locator(s).first().tap():p.locator(s).first().click();
  await p.goto(root+'#seed');await p.waitForSelector('canvas[data-model="tomato:-1"]');
  await p.fill('#guess','土温越高，出苗越早吗？');
  await tap('#seedNext');assert.equal(await p.inputValue('#seedDay'),'6');
  assert.equal(await p.locator('canvas[data-model="tomato:0"]').count(),1);
  assert.match(await p.innerText('#seedProgress'),/C 田/);
  await tap('#seedReveal');assert.match(await p.innerText('#seedSummary'),/35 ℃ 比 25 ℃ 暖，出苗反而晚了 3 天/);
  await snap('tomato');await tap('#takeSeed');
  await tap('.beds button:nth-child(3)');assert.equal(await p.locator('.beds button:visible').count(),1);
  await tap('#allFarm');await tap('#seedPrev');
  assert.equal(await p.locator('canvas[data-model="tomato:0"]').count(),0);
  await p.locator('#seedDay').press('End');
  assert.equal(await p.locator('canvas[data-model="tomato:0"]').count(),4);
  await p.selectOption('#seedCrop','cucumber');
  await p.selectOption('#soilTemp0','10');await p.selectOption('#soilTemp3','40');
  assert(await p.isDisabled('#soilTemp2 option[value="10"]'));
  await tap('#seedNext');await tap('#seedReveal');
  const labels=await p.innerText('#seedBars');
  assert.match(labels,/未试验/);assert.match(labels,/极少或未发芽/);
  assert.equal(await p.locator('.beds [data-seed=missing]').count(),2);
  assert.equal(await p.locator('canvas[data-model="cucumber:0"]').count(),1);
  await snap('missing');
  await tap('#seedQuiz button:first-child');assert.match(await p.innerText('#seedQuiz .answer'),/区别/);
  await tap('#seedQuiz button:last-child');assert.match(await p.innerText('#seedQuiz .answer'),/未知/);
  await tap('#takeSeed');await p.reload();await p.waitForSelector('canvas[data-model="cucumber:0"]');
  assert.equal(await p.inputValue('#seedDay'),'4');assert.equal(await p.locator('.evidence').count(),2);
  assert.equal(await p.getAttribute('#seedPlots','href'),'#plots-cucumber');
  await tap('#seedRefs summary');assert.match(await p.innerText('#seedStage'),/BBCH/);
  await tap('#seedReset');await p.selectOption('#seedCrop','maize');await tap('#seedReveal');
  await tap('#maizeCheck summary');assert.match(await p.innerText('#maizeCheck'),/7 天出苗.*5～6 天出苗/s);
  await snap('maize');await p.selectOption('#soilTemp1','10');await tap('#seedReveal');
  assert(await p.isHidden('#maizeCheck'));
  await p.selectOption('#seedCrop','eggplant');await p.selectOption('#soilTemp0','40');await p.selectOption('#soilTemp1','5');await p.selectOption('#soilTemp2','0');
  assert(await p.isDisabled('#seedDay'));assert(await p.isDisabled('#seedNext'));
  assert.match(await p.innerText('#seedSummary'),/都没有/);
  await tap('#seedReset');assert.equal(await p.inputValue('#seedCrop'),'tomato');
  await p.fill('#finding','在这组记录里，番茄在 35 ℃ 比 25 ℃ 晚了三天。');
  await p.fill('#next','换玉米看看。');await tap('#finish');
  await p.goto(root+'#notes');await p.waitForSelector('.records article');
  const text=await p.innerText('.records article');assert.match(text,/35 ℃ 9 天/);assert.match(text,/未试验/);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','seed timeline, gaps, note, citations');
 }
 if(web){
   const p=await b.newPage();
   await p.route('**/three.module-*.js',r=>r.abort());await p.goto(root+'#seed');
   await p.waitForSelector('#retryLesson');await p.click('#seedNext');await p.click('#seedReveal');
   assert.match(await p.innerText('#seedSummary'),/晚了 3 天/);
   await p.unroute('**/three.module-*.js');await p.click('#retryLesson');
   await p.waitForSelector('canvas[data-model="tomato:0"]');await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1200));process.exitCode=1});
