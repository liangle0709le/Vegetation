const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const {names,initialPhase,stationOptions,results,timeline}=await import('../src/school/phenology.js');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:soft?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const width of [1280,375]){
   const page=await browser.newPage({viewport:{width,height:840},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   page.setDefaultTimeout(20000);
   const errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>width<500?page.locator(sel).first().tap():page.locator(sel).first().click();
   const snap=async (name,sel)=>{if(process.env.SNAP_DIR)await (sel?page.locator(sel):page).screenshot({path:path.join(process.env.SNAP_DIR,'seasons-'+width+'-'+name+'.png')})};
   const read=sel=>page.locator(sel).first().textContent();
   const narrow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.goto(home);await page.waitForSelector('a[href="#seasons"]');
   assert(!requests.some(r=>r.includes('seasons-')));
   await click('a[href="#seasons"]');
   await page.waitForSelector('canvas[data-model="wheat:3"]');
   await snap('wheat');await narrow();
   await click('[data-see="1"]');assert.match(await read('#siteCard'),/2025-05-17.*抽穗/);
   await click('[data-earliest="3"]');
   assert.match(await read('#eventDates'),/2025-05-26.*2025-05-17/);
   await click('[data-sample-date="1"]');
   assert.equal(await read('#seasonNow'),'2025/05/17');
   await click('#byElapsed');assert.match(await read('#seasonNow'),/播种后/);
   await click('#byDate');
   await click('#seasonPrev');await click('#seasonNext');
   await click('#seasonPlay');await page.waitForFunction(()=>document.querySelector('#seasonPlay').textContent==='暂停');await click('#seasonPlay');
   await page.selectOption('#eventPick','21');await page.waitForSelector('canvas[data-model="wheat:6"]');await narrow();
   for(const id of Object.keys(names)){
     await page.selectOption('#seasonCrop',id);
     const t=timeline(id,stationOptions(id).slice(0,4).map(r=>r[0]));
     const first=results(t,initialPhase[id]).observations[1].at;
     const models=await page.locator('.beds canvas').evaluateAll(arr=>arr.map(c=>c.dataset.model));
     assert.deepEqual(models,t.atTime(first).map(f=>id+':'+f.index+(f.variant?':'+f.variant:'')));
     if(id==='rapeseed'||id==='sunflower'){
       await page.selectOption('#eventPick','12');
       await page.waitForSelector('canvas[data-model="'+id+':0"]');
       const i=await page.locator('.beds canvas').evaluateAll((a,id)=>a.findIndex(v=>v.dataset.model===id+':0'),id);
       await click('[data-see="'+i+'"]');
       assert.match(await read('#siteCard'),/出苗.*记录的是破土。模型把子叶展开/s);
       assert.equal(await page.getAttribute('#siteCard .guide a','href'),'#plots-fieldseeds');
       await narrow();await snap(id+'-emergence','#siteCard');
       await page.selectOption('#eventPick',String(initialPhase[id]));
     }
     if(id==='apple'){
       await page.selectOption('#eventPick','7');
       await page.waitForSelector('canvas[data-model="apple:2:spent"]');
       await snap('orchard','.seasons .fieldLayout');
       await click('.beds button');assert.equal(await page.locator('.beds button:visible').count(),1);
       await click('#allFarm');assert.equal(await page.locator('.beds button:visible').count(),4);
     }
     await narrow();assert.equal(await read('#farmError'),'');
   }
   await page.locator('[data-track="0"]').press('Enter');
   await click('.seasons details summary');
   const event=page.waitForEvent('download');await click('#siteCsv');
   const buf=fs.readFileSync(await (await event).path());
   assert.equal(buf.toString('utf8').trim().split('\r\n').length,277);
   if(process.env.SNAP_DIR&&width===1280)fs.writeFileSync(path.join(process.env.SNAP_DIR,'Phenology.csv'),buf);
   await click('#trySites');await page.waitForSelector('#site0');
   assert.equal(await page.inputValue('#seasonCrop'),'grape');
   assert.equal(await page.locator('#site0 option:disabled').count(),3);
   await page.selectOption('#site0','9401');assert.match(await read('#siteCard'),/Unter-Hambach/);
   await click('#byElapsed');await click('[data-earliest="1"]');await click('#takeDates');
   assert.match(await read('.evidence'),/09401/);await narrow();await snap('lab','.seasons .fieldLayout');
   await page.reload();await page.waitForSelector('#site0');
   assert.equal(await page.inputValue('#site0'),'9401');
   assert.equal(await page.locator('.evidence').count(),1);
   await click('#allStages');await page.waitForSelector('#stationLink');await click('#stationLink');
   await page.waitForSelector('#seasonCrop');assert.equal(await page.inputValue('#seasonCrop'),'grape');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,web?'web':'offline',soft?'CPU':'GPU','8 crops, two clocks, orchard, station lab, source table and notes');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
