const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const base=process.env.SCHOOL_URL||'http://127.0.0.1:4174/';
const atlas=new URL('atlas.html',base).href;
const js='**/three.module-*.js';
const gate=()=>{
 let release;
 const wait=new Promise(r=>release=r);
 return {wait,release};
};
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 async function open(){
   const p=await browser.newPage({viewport:{width:1280,height:890}});
   p.setDefaultTimeout(14000);p.on('pageerror',e=>errors.push(e.message));return p;
 }
 async function snap(p,name){
   if(process.env.SNAP_DIR)await p.screenshot({path:path.join(process.env.SNAP_DIR,name+'.png')});
 }
 const ready=(p,id,label)=>p.waitForSelector('#wheat[data-ready][data-crop="'+id+'"][data-phase="'+label+'"]');
 try{
   // A slow 3D library cannot hold the text, stage controls or photograph hostage.
   {
    const p=await open(),g=gate(),requests=[];
    let waiting=false;
    p.on('request',r=>requests.push(r.url()));
    await p.route(js,async route=>{waiting=true;await g.wait;await route.continue()});
    const html=await p.goto(atlas+'#wheat',{waitUntil:'commit'});
    await p.waitForSelector('#directory button');
    await p.click('#directory [data-crop="rice"]');await p.click('#stops button:first-child');
    assert((await p.innerText('h1')).includes('水稻'));
    assert((await p.innerText('#phaseSource')).includes('BBCH'));
    assert(await p.isHidden('#wheat'));assert(await p.isDisabled('#plantFind'));
    await p.click('#photo');await p.waitForSelector('#lightbox[open]');
    await p.keyboard.press('Escape');
    assert(waiting);assert(!requests.some(u=>/wheat\.(png|glb\.gz)/.test(u)));
    // Vite adds hints dynamically when import() runs, after the shell is interactive.
    assert(!/modulepreload[^>]+three\.module/.test(await html.text()));
    assert.equal(await p.innerText('#stageReading strong'),await p.innerText('#stops button:nth-child(2)'));
    await snap(p,'directory');
    await p.click('#nextReading');
    assert.equal(await p.locator('#stops button:nth-child(2)').getAttribute('aria-pressed'),'true');
    await p.click('#stops button:first-child');
    g.release();
    const first=await p.innerText('#stops button:first-child');
    await ready(p,'rice',first);assert(await p.isHidden('#stageReading'));
    assert(await p.isHidden('#loading'));assert(!requests.some(u=>u.endsWith('wheat.glb.gz')));
    await p.close();
   }
   {
    const p=await open();
    await p.route(js,r=>r.abort());
    await p.goto(atlas+'?find=pollen#cucumber');
    await p.waitForSelector('#retryModel');
    assert((await p.innerText('h1')).includes('黄瓜'));
    await p.click('#stops button:first-child');
    await p.waitForSelector('#retryModel');
    await p.unroute(js);await p.click('#retryModel');
    await ready(p,'cucumber','出苗');await p.click('#jumpPhase');await ready(p,'cucumber','开花');
    await p.close();
   }
   {
    const p=await open();let count=0;
    await p.route('**/atlas/wheat.glb.gz',r=>++count===1?r.abort():r.continue());
    await p.goto(atlas+'#wheat');
    await p.waitForSelector('#retryModel');
    assert(await p.isVisible('#poster'));await snap(p,'fallback');
    await p.click('#retryModel');await ready(p,'wheat','成熟');
    assert.equal(count,2);assert(await p.isHidden('#poster'));
    assert.equal(await p.locator('#parts button').count(),9);
    await p.click('#parts button:nth-child(8)');assert.equal(await p.textContent('#tip b'),'叶耳');
    await p.close();
   }
   {
    const p=await open();
    await p.addInitScript(()=>Object.defineProperty(window,'WebAssembly',{value:undefined}));
    await p.goto(atlas+'#wheat');
    await ready(p,'wheat','成熟');
    assert.equal(await p.locator('#parts button').count(),9);
    await p.close();
   }
   {
    const p=await open(),g=gate();
    await p.route('**/atlas/wheat.glb.gz',async route=>{await g.wait;await route.continue()});
    await Promise.all([p.waitForRequest('**/atlas/wheat.glb.gz'),p.goto(atlas+'#wheat',{waitUntil:'domcontentloaded'})]);
    await p.click('#stops button:first-child');await ready(p,'wheat','出苗');
    g.release();await p.waitForLoadState('networkidle');await ready(p,'wheat','出苗');
    await p.close();
   }
   {
    const p=await open(),g=gate(),scripts=[];let requested=false;
    p.on('response',r=>{if(r.request().resourceType()==='script')scripts.push(r)});
    await p.route(js,async route=>{requested=true;await g.wait;await route.continue()});
    await p.goto(base+'#trial-tomato');await p.waitForSelector('#designCrop');
    const sizes=await Promise.all(scripts.map(async r=>(await r.body()).length));
    const jsBytes=sizes.reduce((a,b)=>a+b,0);
    assert(jsBytes>0&&jsBytes<135000,'Trial plan JS bytes '+jsBytes);
    assert(!scripts.some(r=>/three\.module|plots-|plantRenderer/.test(r.url())));
    assert(!requested);await p.fill('#designGuess','不同光照下叶片数会不同吗？');
    for(let i=0;i<4;i++)await p.fill('#lightPlan'+i,String(4+i));
    await p.check('#sameMethod');await p.click('#startTrial');
    await p.waitForSelector('main p[role=status]');
    await p.click('header a[href="#home"]');await p.waitForSelector('.books');
    g.release();await p.waitForLoadState('networkidle');assert(requested);
    assert(await p.isHidden('#observed'));
    await p.goto(base+'#trial-tomato');await p.waitForSelector('#observed');
    assert((await p.inputValue('#guess')).includes('不同光照'));
    for(const day of [1,2]){
      if(day>1)await p.click('#newLog');
      await p.fill('#observed','2026-05-0'+day);
      for(let i=0;i<4;i++)await p.fill('#height'+i,String(10*day+i));
      await p.click('#log');
    }
    const snapshot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('digital-field.records.v1')).drafts.trial);
    const recorded=await snapshot();assert.equal(recorded.config.logs.length,2);
    await p.route(js,r=>r.abort());
    await p.reload();await p.waitForSelector('#retryLesson');
    assert.equal(await p.getByRole('button',{name:'下载记录',exact:true}).count(),1);
    const [file]=await Promise.all([p.waitForEvent('download'),p.click('#measureExport')]);
    const csv=require('node:fs').readFileSync(await file.path(),'utf8');
    assert.equal(csv.trim().split('\n').length,9);
    assert(csv.includes('2026-05-01')&&csv.includes('2026-05-02')&&csv.includes('番茄')&&csv.includes('"23"'));
    await snap(p,'failed-trial');
    await p.unroute(js);await p.click('#retryLesson');await p.waitForSelector('#observed');
    assert.equal(await p.inputValue('#observed'),'2026-05-02');
    assert.equal(await p.inputValue('#height3'),'23');
    assert.deepEqual((await snapshot()).config.logs,recorded.config.logs);
    await p.goto(base+'#trial-wheat');await p.waitForSelector('#existingTrial');
    assert.match(await p.innerText('#existingTrial'),/冬小麦.*番茄/);
    assert.deepEqual((await snapshot()).config.logs,recorded.config.logs);
    await p.close();
   }
   assert.deepEqual(errors,[]);console.log('PASS slow library, failed module and model, same-stage retry, stale requests, no WASM, trial handoff and saved readings after network failure');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
