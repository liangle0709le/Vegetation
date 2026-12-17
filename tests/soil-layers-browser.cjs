const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(12000);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const snap=async n=>{if(process.env.SNAP_DIR)await p.locator('.soilStudy').screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   const see=async(s,re)=>assert.match(await p.innerText(s),re,s);
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url());
   await p.goto(home);await tap('a[href="#soil"]');await p.waitForSelector('canvas[data-model="tomato:4"]');
   await p.waitForSelector('canvas[data-model="maize:4"]');
   assert.equal(await p.locator('canvas[data-model]').count(),4);
   assert(await p.isHidden('#soilResults'));await p.fill('#guess','粉土能给根提供更多的水吗？');
   assert(await p.isHidden('#soilViews'));await tap('#showSoil');
   await tap('[data-soilview="1"]');await see('#sliceDepth',/80–100/);
   assert.equal(await p.locator('canvas[data-limit="80"]').count(),2);
   assert.equal(await p.locator('canvas[data-limit="120"]').count(),2);
   const labels=()=>p.locator('.beds output').allTextContents();
   assert.deepEqual(await labels(),['根区外','根区外','18 毫米','34 毫米']);
   await fit();await snap('slice');
   if(process.env.SNAP_DIR)await p.locator('.waterBoard').screenshot({path:path.join(process.env.SNAP_DIR,'four-'+width+'.png')});
   const signature=()=>p.locator('.beds canvas').first().evaluate(c=>c.toDataURL());
   const baseline=await signature();
   await tap('#shallower');assert.notEqual(await signature(),baseline);
   assert.deepEqual(await labels(),['18 毫米','34 毫米','18 毫米','34 毫米']);
   await p.locator('#layer').press('Home');await see('#sliceDepth',/0–20/);
   if(process.env.SNAP_DIR)await p.locator('.beds').screenshot({path:path.join(process.env.SNAP_DIR,'surface-'+width+'.png')});
   assert(await p.isDisabled('#shallower'));await p.locator('#layer').press('End');
   assert(await p.isDisabled('#deeper'));await see('#sliceDepth',/100–120/);
   assert.equal(await p.locator('canvas[data-layer="5"]').count(),4);
   await p.selectOption('#soilLeft','2');
   assert.deepEqual(await labels(),['根区外','根区外','24 毫米','34 毫米']);
   await tap('#slicePanel summary');await see('#sliceMath',/120 × 0.2 ＝ 24/);
   await tap('#sliceQuiz [data-choice="1"]');await see('#sliceQuiz .answer',/白尺/);
   await tap('#sliceQuiz [data-choice="0"]');await see('#sliceQuiz .answer',/对。/);
   await tap('#takeSlice');await tap('#takeSlice');await see('#sliceSaved',/已经记下/);
   await see('#note',/100–120.*根区外.*24 毫米/s);
   await tap('.beds button:first-child');assert.equal(await p.locator('.beds button:visible').count(),1);
   if(width===1280){
    const canvas=p.locator('.beds canvas').first();
    await canvas.scrollIntoViewIfNeeded();
    for(const [name,dx] of [['front',-27],['side',131],['angle',-71]]){
     const box=await canvas.boundingBox(),x=box.x+box.width*.5,y=box.y+box.height*.5;
     const before=await signature();
     await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y,{steps:3});await p.mouse.up();
     await p.waitForFunction(([data])=>document.querySelector('.beds canvas').toDataURL()!==data,[before]);
     if(process.env.SNAP_DIR)await canvas.screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')});
    }
   }
   await tap('#allFarm');await p.reload();await p.waitForSelector('#slicePanel');
   await see('#sliceDepth',/100–120/);await see('#sliceQuiz .answer',/对。/);
   await tap('[data-soilview="0"]');assert.equal(await p.locator('canvas[data-layer]').count(),0);
   assert.deepEqual(await labels(),['96 毫米','136 毫米','144 毫米','204 毫米']);
   await tap('#soilDetails summary');assert.equal(await p.locator('#soilOverview tbody tr').count(),6);await fit();
   await tap('#resetSoil');await tap('[data-soilview="1"]');await see('#sliceDepth',/80–100/);
   await p.fill('#finding','这层只计入算例中玉米的根区。');
   await p.fill('#next','实际根深要怎样观测？');await tap('#finish');await p.waitForSelector('.records');
   await see('.records',/100–120.*式 82/s);await fit();
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','root zone, six layers, rotation, quiz, report and restore');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
