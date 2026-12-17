const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const web=process.argv.includes('web');
const root=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
 for(const width of [1280,375,320]){
  const p=await b.newPage({viewport:{width,height:932},hasTouch:width<500,isMobile:width<500,acceptDownloads:true});
  p.setDefaultTimeout(14000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400||(!web&&/^https?:/.test(r.url())))errors.push(r.url())});
  const snap=async(name,selector='.diary')=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+name);
   if(process.env.SNAP_DIR)await p.locator(selector).screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')});
  };
  const tap=s=>width<500?p.locator(s).first().tap():p.locator(s).first().click();
  const date=async day=>{await p.fill('#visitDay',day);await tap('#openVisit')};
  const status=(n,v)=>p.selectOption('#seenSeed'+n,v);
  const temp=(n,v)=>p.fill('#soilRead'+n,v);
  const file=async s=>{
   const [download]=await Promise.all([p.waitForEvent('download'),tap(s)]);
   return fs.readFileSync(await download.path(),'utf8');
  };
  await p.goto(root+'#seed');await p.selectOption('#seedCrop','cucumber');await p.selectOption('#soilTemp0','40');
  await p.fill('#guess','我猜 A 田先出苗。');await tap('#seedNext');await tap('#seedJournal');
  await p.waitForSelector('#sown');
  assert.equal(await p.inputValue('#diaryCrop'),'cucumber');assert.match(await p.inputValue('#guess'),/A 田先/);
  assert.match(await p.innerText('#sproutSign'),/子叶.*BBCH 09.*125/);
  await p.fill('#sproutSame','品种、播深和浇水量相同');
  await p.fill('#sown','2024-02-27');await date('2024-02-26');
  assert.match(await p.innerText('#entryHint'),/不能早于/);
  await date('2024-03-01');await p.waitForSelector('#farm:not(.pendingBeds)');
  assert.equal(await p.inputValue('#soilRead0'),'');assert.equal(await p.inputValue('#seenSeed0'),'');
  assert.equal(await p.inputValue('[data-ref-bed="0"]'),'40');
  assert.equal(await p.locator('[data-seed=missing]').count(),4);
  assert(await p.isDisabled('#diaryCrop'));
  await status(0,'no');await temp(0,'22.75');await temp(1,'0');
  await p.fill('#visitDay','2024-03-02');assert(await p.locator('#diaryContent').evaluate(el=>el.inert));await tap('#openVisit');
  await status(0,'unsure');await status(1,'no');
  await date('2024-03-04');await status(0,'yes');await temp(0,'23.1');await status(1,'yes');await temp(1,'25');
  assert.equal(await p.locator('canvas[data-model="cucumber:0"]').count(),2);
  await tap('#dayBack');assert(await p.isVisible('#visitGap'));
  assert.equal(await p.locator('[data-seed=missing]').count(),4);
  assert.equal(await p.locator('canvas[data-model="cucumber:0"]').count(),0);
  assert(await p.isDisabled('#citeVisit'));
  await tap('#fillVisit');await status(1,'yes');await temp(1,'=5');assert(await p.isDisabled('#visitCsv'));await temp(1,'25');
  await tap('#dayForward');assert.match(await p.innerText('#orderResult'),/无法确定/);
  assert.match(await p.innerText('#seedCompare'),/第 3 天 未见，第 6 天 首次见到/);
  assert.equal(await p.locator('#dayStrip button').count(),4);
  await tap('[data-log-day="2024-03-02"]');assert.equal(await p.inputValue('#diarySeek'),'4');
  await p.selectOption('#compareB','2');assert(await p.isDisabled('#citeVisit'));
  await p.selectOption('#compareB','1');await tap('[data-log-day="2024-03-04"]');
  await snap('overlap');await tap('#citeVisit');
  await p.fill('#finding','观察间隔重叠，不能确定。');await p.fill('#next','下次每天看一次。');
  assert(await p.isEnabled('#finish'));
  await status(0,'no');assert(await p.isVisible('.stale'));assert(await p.isDisabled('#finish'));
  assert.match(await p.innerText('#orderResult'),/支持 B 田/);
  await p.reload();await p.waitForSelector('canvas[data-model="cucumber:0"]');
  assert.equal(await p.locator('canvas[data-model="cucumber:0"]').count(),1);
  assert.equal(await p.inputValue('#soilRead0'),'23.1');assert(await p.isDisabled('#finish'));
  await tap('[data-remove]');await tap('#citeVisit');await p.fill('#finding','B 田见苗后，A 田还有未见记录。');
  await p.selectOption('[data-ref-bed="0"]','15');
  assert.equal(await p.inputValue('#soilRead0'),'23.1');assert(await p.isDisabled('#finish'));
  await p.selectOption('[data-ref-bed="0"]','40');
  await snap('ordered');
  const csv=await file('#visitCsv');assert.equal(csv.trim().split('\n').length,17);assert.match(csv,/22.75/);
  assert.match(csv,/未试验/);assert.match(csv,/未观察",""/);assert.match(csv,/未观察","0"/);
  await tap('#finish');await p.waitForSelector('[data-report-csv]');
  assert.equal(await file('[data-report-csv]'),csv);assert.match(await file('[data-file]'),/23.1/);
  assert(await p.locator('.diaryReport').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await snap('archived','.records article');
  await tap('aside a[href="#sprouts"]');await p.waitForSelector('#eraseVisit');
  p.once('dialog',dialog=>dialog.accept());await tap('#eraseVisit');
  assert(await p.isDisabled('#finish'));assert(await p.isVisible('.stale'));
  await tap('nav a[href="#notes"]');await p.waitForSelector('[data-report-csv]');assert.equal(await file('[data-report-csv]'),csv);
  await tap('nav a[href="#lab"]');await tap('.missions a[href="#sprouts"]');
  await p.waitForSelector('#diaryDay');assert.equal(await p.inputValue('#visitDay'),'2024-03-03');
  assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','soil diary, gaps, dates, evidence revisions, saved report');
 }
 if(process.argv.includes('all')){
   const {seedIds}=await import('../src/school/seedData.js');
   const p=await b.newPage({viewport:{width:800,height:900}});p.setDefaultTimeout(12000);
   await p.goto(root+'#sprouts');await p.fill('#sown','2024-05-21');
   for(const id of seedIds){
     await p.selectOption('#diaryCrop',id);await p.fill('#visitDay','2024-05-27');await p.click('#openVisit');
     await p.selectOption('#seenSeed0','no');
     await p.waitForSelector('.beds button:first-child canvas[data-model="'+id+':-1"]');
     const get=()=>p.locator('.beds canvas').first().evaluate(c=>c.toDataURL());
     const soil=await get();
     await p.selectOption('#seenSeed0','yes');await p.waitForSelector('canvas[data-model="'+id+':0"]');
     assert.notEqual(soil,await get(),id);
     if(process.env.SNAP_DIR)await p.locator('.beds button').first().screenshot({path:path.join(process.env.SNAP_DIR,'sprout-'+id+'.png')});
     p.once('dialog',d=>d.accept());await p.click('#eraseVisit');
     assert(await p.isEnabled('#diaryCrop'));
   }
   await p.close();console.log('PASS eight single atlas seedlings and resetting observations');
 }
 if(web){
   const p=await b.newPage();p.setDefaultTimeout(10000);
   await p.route('**/three.module-*.js',r=>r.abort());await p.goto(root+'#sprouts');
   await p.fill('#sown','2026-01-01');await p.fill('#visitDay','2026-01-04');await p.click('#openVisit');
   await p.waitForSelector('#retryLesson');await p.selectOption('#seenSeed0','yes');
   await p.unroute('**/three.module-*.js');await p.click('#retryLesson');await p.waitForSelector('canvas[data-model="tomato:0"]');await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1200));process.exitCode=1});
