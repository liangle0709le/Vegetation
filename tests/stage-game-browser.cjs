const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
 const {schedules}=await import('../src/atlas/stages.js');
 const {criterion}=await import('../src/atlas/criteria.js');
 const web=process.argv.includes('web');
 const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(18000);
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const snap=async name=>{if(process.env.SNAP_DIR)await p.screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')})};
   const read=()=>p.locator('[id^="phase"]:is(select)').evaluateAll(els=>els.map(el=>el.value));
   await p.goto(url+'#plots-wheat');await p.waitForSelector('#playStages');
   for(const id of width===1280?['wheat','bean','apple','rose','cucumber','pumpkin']:['wheat']){
     await p.selectOption('#species',id);
     await p.selectOption('#phase0','1');
     const before=await read(),seen=new Set(),n=schedules[id].stages.length;
     await tap('#playStages');
     for(let i=0;i<(id==='wheat'?n:1);i++){
       await p.waitForFunction(()=>[...document.querySelectorAll('.beds canvas')].every(c=>c.dataset.model&&c.dataset.model!=='loading'));
       const keys=await p.locator('.beds canvas').evaluateAll(cs=>cs.map(c=>c.dataset.model));
       assert.equal(new Set(keys).size,4);
       const label=(await p.innerText('#stageQuestion')).match(/“(.+)”/)[1];
       assert(!seen.has(label));seen.add(label);
       const index=schedules[id].stages.findIndex(s=>s.label===label);
       const answer=keys.indexOf(id+':'+index);
       assert(answer>=0,JSON.stringify({id,index,keys}));
       const target=criterion(id,index);
       assert(!(await p.innerText('.beds')).includes(label));
       assert(await p.isHidden('#plotControls'));
       if(!i){
         await tap('.beds button:first-child');assert.equal(await p.locator('.beds button:visible').count(),1);
         await tap('#allFarm');await tap('#stageHint');
         assert((await p.innerText('#stageFeedback')).includes(target.note));
         if(id==='wheat')await snap('challenge');
         await tap('#stageWords summary');assert.equal(await p.locator('#stageWords p:visible').count(),4);
         await tap('#stageWords summary');
         await tap('[data-bed-answer="'+((answer+1)%4)+'"]');
         assert.match(await p.innerText('#stageFeedback'),/再找找/);
       }
       await tap('[data-bed-answer="'+answer+'"]');
       assert.equal(await p.locator('#stageFeedback a').first().getAttribute('href'),target.url);
       assert.equal(await p.locator('#stageFeedback a').last().getAttribute('href'),(web?'./atlas.html':'Atlas.html')+'?stage='+target.key+'#'+id);
       assert((await p.innerText('.beds')).includes(label));
       assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
       if(!i&&id==='wheat')await snap('solution');
       await tap('#nextStageRound');
     }
     await tap('#endStages');assert.deepEqual(await read(),before);
   }
   await p.selectOption('#species0','maize');assert(await p.isDisabled('#playStages'));
   await tap('#copyPlots');await p.waitForSelector('#observed');assert.equal(await p.locator('#playStages').count(),0);
   assert.equal(await p.inputValue('#species0'),'maize');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'model questions, retry, citations, next round, restored setup and lab handoff');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
