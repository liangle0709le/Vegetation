const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const desktop=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:process.argv.includes('software')?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const w of [1280,375]){
   const page=await browser.newPage({viewport:{width:w,height:830},isMobile:w<500,hasTouch:w<500,acceptDownloads:true});
   page.setDefaultTimeout(16000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
   const home=desktop?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>w<500?page.locator(sel).first().tap():page.locator(sel).first().click();
   const see=async(sel,txt)=>assert((await page.locator(sel).first().innerText()).includes(txt),sel+' missing '+txt);
   const read=async()=>{
     const event=page.waitForEvent('download');
     await click('#rootCsv');
     const saved=await event;
     return fs.readFileSync(await saved.path(),'utf8').trim().split('\r\n');
   };
   const wait=async(phase,study)=>page.waitForFunction(([phase,study])=>[...document.querySelectorAll('canvas[data-model]')].filter((c,i)=>c.dataset.model==='lettuce-'+phase+'-'+i+'-'+study&&c.width>300).length===4,[phase,study]);
   await page.goto(home+'#roots');await wait(2,0);
   await see('.factors','根总长');
   assert.equal(await page.locator('.rootBeds canvas:visible').count(),4);
   assert(!/3043/.test(await page.locator('.rootBeds').innerText()));
   await click('#findRoot');
   await click('[data-plant="1"] canvas');await see('#rootAnswer','喷头');
   for(const i of [3,2,1]){
     await click('[data-plant="'+i+'"] canvas');
     await see('#rootAnswer','找到了');await click('#moreRoot');
   }
   await click('#closeRoot');await page.waitForSelector('canvas[data-view*="|true|"]');
   if(w>500){
     const at='[data-plant="3"] canvas';
     const b=await page.locator(at).boundingBox();
     await page.mouse.move(b.x+b.width*.16,b.y+b.height*.50);
     await see('#tip','喷头');
     const before=await page.locator('canvas').first().getAttribute('data-view');
     await page.mouse.down();await page.mouse.move(b.x+156,b.y+113,{steps:6});await page.mouse.up();
     await page.waitForFunction(prev=>document.querySelector('canvas').dataset.view!==prev,before);
   }
   await click('#resetRoot');await click('[data-rosette="0"]');await wait(1,0);
   await click('[data-guess="2"]');await wait(1,0);await see('[data-plant="3"]','3043');
   await click('[data-metric="2"]');await click('.rootStats summary');
   await see('.rootLetters','8.67 ± 1.20');await click('#lettersQuiz button:nth-child(2)');await see('#lettersQuiz .answer','未检出');
   const csv=await read();
   assert.equal(csv.length,10);assert(!csv.join('').includes('土培"'));assert(csv.join('').includes('"3043","231","a"'));
   await click('#copy');await wait(2,0);await click('#take');await see('#note','未检出');
   await page.selectOption('#left','3');assert(await page.locator('#reveal').isDisabled());
   await page.selectOption('#right','1');await click('#reveal');await click('#take');
   await see('#note','检出了');
   assert.equal((await read()).length,7);
   await click('[data-study="1"]');await wait(2,1);
   await click('[data-plant="2"] span');await see('#tip','通气');await click('#reveal');
   assert.equal(await page.locator('.rootStats').count(),0);
   assert.equal((await read()).length,3);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.goto(home+'#roots');await wait(2,0);await click('[data-study="1"]');await wait(2,1);
   await click('[data-guess="0"]');const soil=await read();
   assert.equal(soil.length,4);assert(soil.join('').includes('61.5')&&!soil.join('').includes('气雾培'));
   await page.goto(home+'#home');await page.waitForSelector('.hero');assert.deepEqual(errors,[]);
   console.log(w,'cutaways, challenges, estimates, groups, saved evidence and exports passed');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
