const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const {series}=await import('../src/school/maizeWeeks.js');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:soft?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const width of [1280,375]){
   const page=await browser.newPage({viewport:{width,height:840},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   page.setDefaultTimeout(15000);
   const errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>requests.push(r.url()));
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>width<500?page.locator(sel).first().tap():page.locator(sel).first().click();
   const snap=async name=>{if(process.env.SNAP_DIR)await page.screenshot({path:path.join(process.env.SNAP_DIR,'week-'+width+'-'+name+'.png'),fullPage:true})};
   await page.goto(home);
   await page.waitForSelector('a[href="#history"]');
   assert(!requests.some(r=>r.includes('history-')));
   await click('a[href="#history"]');
   await page.waitForSelector('.beds canvas[data-cm]');
   await snap('full');
   await page.fill('#guess','我猜平均株高会上升。');
   await click('#findDrop');
   assert.match(await page.textContent('#contrastYear'),/减少 17.5/);
   await click('#saveYear');
   assert.match(await page.textContent('.evidence'),/1876.*118、119/);
   await click('.beds button');assert.equal(await page.locator('.beds button:visible').count(),1);
   assert.equal(await page.getAttribute('[data-year="0"]','aria-pressed'),'true');
   await click('[data-year="2"]');assert.equal(await page.locator('.beds button:visible').count(),4);
   await click('#allFarm');
   const checks=await page.evaluate(()=>{
    const out=[];
    for(let i=0;i<13;i++){
     const seek=document.querySelector('#week');
     seek.value=i;seek.dispatchEvent(new Event('input'));
     out.push([...document.querySelectorAll('.beds canvas')].map((el,j)=>{
      const label=document.querySelectorAll('#annualRows button')[j].textContent;
      return [+el.dataset.cm,label,el.dataset.model];
     }));
    }
    return out;
   });
   for(const [i,row] of checks.entries())for(const [j,[height,label,key]] of row.entries()){
     const p=series[j].points[i];
     assert.equal(height,p.cm);assert(label.includes(p.short)&&label.includes(p.cm+' cm'));assert.equal(key,'maize:1');
   }
   await click('#organView');await click('[data-year="0"]');
   assert.match(await page.textContent('#contrastYear'),/花序 缺记录.*籽粒 11.168/);
   assert.equal(await page.locator('canvas[data-model="maize:4"]').count(),4);
   for(let j=0;j<4;j++)await click('#prevWeek');
   await snap('parts');
   assert.equal(await page.locator('canvas[data-model="maize:2"]').count(),3);
   assert.equal(await page.locator('canvas[data-model="maize:-1"]').count(),1);
   await click('#heightView');await click('#nextWeek');
   await click('#historyChart');
   assert.equal(await page.inputValue('#week'),'6');
   await page.reload();await page.waitForSelector('#week');assert.equal(await page.inputValue('#week'),'6');
   assert.equal(await page.locator('.evidence').count(),1);
   const event=page.waitForEvent('download');await click('#downloadYears');
   const buf=fs.readFileSync(await (await event).path());
   assert.equal(buf.toString('utf8').trim().split('\r\n').length,53);
   if(process.env.SNAP_DIR&&width===1280)fs.writeFileSync(path.join(process.env.SNAP_DIR,'Maize-weeks.csv'),buf);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await click('a[href="#plots-maize"]');await page.waitForSelector('.beds canvas[data-model^="maize:"]');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,web?'web':'offline',soft?'CPU':'GPU','52 readings, organ evidence, chart, CSV, notebook');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
