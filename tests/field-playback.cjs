const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const web=process.argv.includes('web');
const home=web?process.env.SCHOOL_URL:pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
 const p=await b.newPage({viewport:{width:web?1280:320,height:880},isMobile:!web,hasTouch:!web,offline:!web});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 const click=s=>web?p.locator(s).first().click():p.locator(s).first().tap();
 const assertStage=async index=>{
   assert.equal(await p.inputValue('#phase'),String(index));
   for(let i=0;i<4;i++)assert.equal(await p.inputValue('#phase'+i),String(index));
 };
 await p.goto(home+'#plots-wheat');
 await p.waitForSelector('.beds[aria-busy=false]');
 await click('#prev');await click('#phaseNext');
 await click('#animate');await assertStage(1);
 await p.waitForFunction(()=>document.querySelector('#phase').value==='2');
 await click('#animate');await assertStage(2);
 assert.equal(await p.innerText('#animate'),'继续');
 await click('#animate');await assertStage(2);
 await click('#cereal0 summary');
 assert.equal(await p.innerText('#animate'),'继续');
 const note=await p.innerText('#cereal0 p');
 await p.waitForTimeout(2300);await assertStage(2);
 assert.equal(await p.innerText('#cereal0 p'),note);
 await click('#animate');await click('.beds button');
 assert.equal(await p.innerText('#animate'),'继续');await assertStage(2);
 await click('#animate');
 await p.waitForFunction(()=>document.querySelector('#phase').value==='3');
 await p.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true});
   document.dispatchEvent(new Event('visibilitychange'));
   delete document.hidden;
 });
 assert.equal(await p.innerText('#animate'),'继续');
 await assertStage(3);
 await p.locator('#phase').press('End');await click('#animate');await assertStage(0);
 await p.goto(home+'#seasons-wheat');await click('#seasonPlay');await click('#seasonPlay');
 assert.equal(await p.innerText('#seasonPlay'),'继续');
 const value=await p.inputValue('#seasonTime');await click('#seasonPlay');
 assert.equal(await p.inputValue('#seasonTime'),value);
 await click('.beds button');assert.equal(await p.innerText('#seasonPlay'),'继续');
 await p.waitForTimeout(2300);assert.equal(await p.inputValue('#seasonTime'),value);
 assert.deepEqual(errors,[]);
 console.log('PASS playback',web?'web':'offline');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
