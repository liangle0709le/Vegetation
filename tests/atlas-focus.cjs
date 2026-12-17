const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=!!process.env.ATLAS_URL;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:web?{width:1280,height:820}:{width:320,height:640},offline:!web,hasTouch:!web,isMobile:!web});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  const goto=process.env.ATLAS_URL||pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','Atlas.html')).href;
  await p.goto(goto+'#wheat');await p.waitForSelector('#wheat[data-ready]');
  const press=k=>p.keyboard.press(k);
  const focus=()=>p.evaluate(()=>document.activeElement.id);
  await p.focus('#expand');await press('Enter');
  assert.equal(await p.getAttribute('#view','aria-modal'),'true');
  assert(await p.evaluate(()=>document.querySelector('#quizStart').closest('[inert]')!==null));
  await p.focus('#parts button:last-child');await press('Tab');assert.equal(await focus(),'wheat');
  await press('Shift+Tab');assert(await p.locator('#parts button:last-child').evaluate(el=>document.activeElement===el));
  await press('Enter');await p.waitForSelector('#tip');
  assert.equal(await p.innerText('#tip b'),'叶舌');
  if(!web){
   await p.tap('#parts button:nth-child(7)');
   await p.waitForTimeout(200);
   assert.equal(await p.innerText('#tip b'),'叶鞘');
   assert(await p.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect(),t=box('#tip');
    return box('#stage').bottom<=t.top&&t.bottom<=box('#dock').top&&box('#stage').height>120;
   }));
   assert(await p.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect(),part=box('#parts [aria-pressed=true]');
    return part.top>=box('#dock').top&&part.bottom<=box('#dock').bottom+1;
   }));
   assert.equal(await p.locator('#cerealCheck summary').evaluate(el=>getComputedStyle(el).color),'rgb(188, 240, 209)');
   if(process.env.ATLAS_SHOT)await p.screenshot({path:process.env.ATLAS_SHOT});
  }
  await p.focus('#wheat');
  for(const key of ['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','+','-','Home']){
    await press(key);assert.equal(await focus(),'wheat');
  }
  await p.focus('#parts button:last-child');await press('Enter');
  await p.focus('#phase');await press('Home');
  await p.waitForSelector('#wheat[data-phase="出苗"]');
  assert(await p.isHidden('#tip'));
  assert(!/麦穗|旗叶|麦芒/.test(await p.innerText('#parts')));
  await press('Escape');assert.equal(await focus(),'expand');
  assert.equal(await p.getAttribute('#expand','aria-expanded'),'false');
  assert(await p.evaluate(()=>!document.querySelector('#quizStart').closest('[inert]')));
  await p.click('#directory [data-crop=rice]');await p.waitForSelector('#wheat[data-crop=rice]');
  assert.deepEqual(errors,[]);
  console.log('PASS',web?'web':'offline','expanded focus, part selection, stage reset, escape, crop change');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
