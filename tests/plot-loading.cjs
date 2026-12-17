// Run against the production preview. Exercise slow imports and both
// versions of mature wheat separately. Offline mode uses no WebGL or HTTP.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const gate=()=>{let release;const wait=new Promise(r=>release=r);return {wait,release}};
const full='**/atlas/wheat.glb.gz',marker='**/atlas/wheat-field.glb.gz';
const web=process.argv.includes('web');
const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
const three='**/three.module-*.js';
const field='canvas[data-model="wheat:6"][data-precision="field"]';
const detail='canvas[data-model="wheat:6"][data-precision="full"]';
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 const errors=[];
 async function open(width=1280){
   const p=await b.newPage({viewport:{width,height:940},isMobile:width<500,hasTouch:width<500,acceptDownloads:true,serviceWorkers:'block'});
   p.setDefaultTimeout(23000);p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   return p;
 }
 async function snap(p,name){
   if(process.env.SNAP_DIR)await p.locator('#farm').screenshot({path:path.join(process.env.SNAP_DIR,name+'.png')});
 }
 try{
  if(web){
    // Timelines, comparisons, the crop picker, and citations are live before Three.
    {
     const p=await open(),g=gate(),requests=[];
     await p.clock.install();
     p.on('request',r=>requests.push(r.url()));
     await p.route(three,async r=>{await g.wait;await r.continue()});
     await p.goto(home+'#plots-wheat',{waitUntil:'commit'});
     await p.waitForSelector('#farm.pendingBeds');
     assert(await p.isDisabled('#allFarm'));assert(await p.isVisible('#plotLoad'));
     await p.clock.fastForward(12500);
     assert(await p.isVisible('#retryLesson'));assert.match(await p.innerText('#plotLoad'),/较慢/);
     await p.selectOption('#species','rice');await p.locator('#phase').press('End');
     assert.match(await p.innerText('#ref0'),/BBCH/);
     assert.match(await p.innerText('#farm'),/水稻.*成熟/);await snap(p,'loading');
     assert(!requests.some(u=>u.endsWith('wheat.glb.gz')||u.endsWith('wheat-field.glb.gz')));
     g.release();await p.waitForSelector('#farm:not(.pendingBeds) canvas[data-model^="rice:"]');
     assert.equal(await p.locator('#farm canvas[data-model^="rice:"]').count(),4);
     assert(!requests.some(u=>u.endsWith('wheat.glb.gz')||u.endsWith('wheat-field.glb.gz')));
     assert(await p.isEnabled('#allFarm'));assert(await p.isHidden('#retryLesson'));await p.close();
    }
    // Failed three module still allows saving and exporting a new observation.
    {
     const p=await open(375);
     await p.route(three,r=>r.abort());
     await p.goto(home+'#plot-lab-maize');await p.waitForSelector('#retryLesson');
     await p.fill('#observed','2026-03-02');
     for(let i=0;i<4;i++)await p.fill('#height'+i,String(4+i));
     await p.click('#log');await p.waitForSelector('#measureExport');
     const [file]=await Promise.all([p.waitForEvent('download'),p.click('#measureExport')]);
     const text=fs.readFileSync(await file.path(),'utf8');assert.match(text,/2026-03-02/);assert.match(text,/"7"/);
     await snap(p,'readings');
     await p.unroute(three);await p.click('#retryLesson');
     await p.waitForSelector('#farm canvas[data-model^="maize:"]');
     assert.equal(await p.inputValue('#height3'),'7');
     assert.equal(await p.inputValue('#observed'),'2026-03-02');await p.close();
    }
    // Moving away while the high detail file is pending must not replace the new crop.
    {
     const p=await open(),g=gate();
     await p.route(full,async r=>{await g.wait;await r.continue()});
     await p.goto(home+'#plots-wheat');await p.waitForSelector(field);
     await Promise.all([p.waitForRequest(full),p.click('.beds button:last-child')]);
     assert(await p.isVisible(field));assert.match(await p.innerText('#farmError'),/精细/);
     await p.selectOption('#species','cotton');g.release();await p.waitForLoadState('networkidle');
     assert(await p.isVisible('canvas[data-model^="cotton:"]'));
     assert.equal(await p.innerText('#farmError'),'');await p.close();
    }
    // A slow overview must not hide wheat already loaded in detail.
    {
     const p=await open(),g=gate();
     await p.route(marker,async r=>{await g.wait;await r.continue()});
     await p.goto(home+'#plots-wheat',{waitUntil:'commit'});
     await p.waitForSelector('canvas[data-model="loading"]');
     await p.click('.beds button:last-child');await p.waitForSelector(detail);
     await p.click('#allFarm');
     assert(await p.isVisible(detail));assert.equal(await p.innerText('#farmError'),'');
     g.release();await p.waitForSelector(field);await p.close();
    }
    // A stalled detailed download offers retry without losing the field model.
    {
     const p=await open(),g=gate();let attempts=0;
     await p.clock.install();
     await p.route(full,async r=>{if(++attempts===1)await g.wait;await r.continue()});
     await p.goto(home+'#plots-wheat');await p.waitForSelector(field);
     await Promise.all([p.waitForRequest(full),p.click('.beds button:last-child')]);
     await p.clock.fastForward(31000);
     await p.waitForSelector('#farmError button');assert(await p.isVisible(field));
     g.release();await p.click('#farmError button');await p.waitForSelector(detail);
     assert.equal(attempts,2);assert.equal(await p.innerText('#farmError'),'');await p.close();
    }
    // Network failure for either mesh has an independent recovery path.
    {
     const p=await open();let attempts=0;
     await p.route(full,r=>++attempts===1?r.abort():r.continue());
     await p.goto(home+'#plots-wheat');await p.waitForSelector(field);await p.click('.beds button:last-child');
     await p.waitForSelector('#farmError button');assert(await p.isVisible(field));
     await p.click('#farmError button');await p.waitForSelector(detail);assert.equal(attempts,2);
     await p.close();
    }
    {
     const p=await open();await p.route(marker,r=>r.abort());
     await p.goto(home+'#plots-wheat');await p.waitForSelector(detail);
     assert.equal(await p.innerText('#farmError'),'');await p.close();
    }
  }
  for(const width of [1280,320]){
    const p=await open(width),req=[];
    p.on('request',r=>req.push(r.url()));
    const count=file=>req.filter(u=>u.endsWith(file)).length;
    const large=web?'wheat.glb.gz':'wheat-data.js';
    await p.goto(home+'#plots-wheat');await p.waitForSelector(field);
    assert.equal(count(large),0);
    assert.equal(count(web?'wheat-field.glb.gz':'wheat-marker.js'),1);
    await snap(p,'grid-'+width);
    const focus=()=>p.locator('.beds button').last().click();
    await focus();await p.waitForSelector(detail);
    await snap(p,'zoom-'+width);
    await p.click('#allFarm');await p.waitForSelector(field);
    await focus();await p.waitForSelector(detail);
    assert.equal(count(large),1);
    await p.click('#allFarm');await p.locator('#phase').press('End');
    assert.equal(await p.locator(field).count(),4);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await p.close();console.log('PASS',width,web?'web':'offline','progressive plots, marker and full detail');
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,850));process.exitCode=1});

