// Run on a production preview. Fresh browser contexts, no warm HTTP cache.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
 const url=(process.env.SCHOOL_URL||'http://127.0.0.1:4174/')+'atlas.html';
 try {
  for(let i=0;i<3;i++){
   const p=await browser.newPage();
   const cdp=await p.context().newCDPSession(p);
   await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:4000000,uploadThroughput:1000000});
   await p.goto(url+'#wheat',{waitUntil:'commit'});
   await p.waitForSelector('#wheat[data-ready][data-crop="wheat"]');
   const metrics=await p.evaluate(()=>{
    const resources=performance.getEntriesByType('resource');
    const wheat=resources.filter(r=>r.name.endsWith('/wheat.glb.gz'));
    const engine=resources.find(r=>r.name.includes('/three.module-'));
    return {requests:wheat.length,bytes:wheat[0].encodedBodySize,modelStart:Math.round(wheat[0].startTime),engineEnd:Math.round(engine.responseEnd),ready:Math.round(performance.now())};
   });
   console.log(metrics);
   assert.equal(metrics.requests,1);
   assert(metrics.modelStart<metrics.engineEnd,'model transport waited for the engine');
   await p.close();
  }
  const p=await browser.newPage();
  const errors=[];
  const wheatRequests=[];
  p.on('request',r=>{if(r.url().endsWith('/wheat.glb.gz'))wheatRequests.push(r.url())});
  for(const target of ['#rice','?find=pollen#cucumber']){
    await p.goto(url+target);
    await p.waitForSelector('#wheat[data-ready]');
    assert.equal(wheatRequests.length,0,'unexpected mature wheat download: '+target);
  }
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  let attempts=0,unblock;
  const gate=new Promise(resolve=>unblock=resolve);
  await p.route('**/wheat.glb.gz',async route=>{
    attempts++;
    if(attempts===1){
      await gate;
      await route.fulfill({status:503,body:'offline'});
    }else if(attempts===2)await route.fulfill({status:503,body:'retry'});
    else await route.continue();
  });
  const ready=id=>p.waitForSelector('#wheat[data-ready][data-crop="'+id+'"]');
  await p.goto(url+'?stage=sprout#wheat');
  await ready('wheat');
  assert.equal(wheatRequests.length,0);
  assert.equal(attempts,0,'seedling should not request mature wheat');
  await Promise.all([p.waitForRequest('**/wheat.glb.gz'),p.locator('#phase').press('End')]);
  await p.click('button[data-crop="rice"]');
  await ready('rice');
  unblock();
  await p.waitForLoadState('networkidle');
  assert(await p.isHidden('#retryModel'),'late failure obscured rice');
  await p.click('button[data-crop="wheat"]');
  await p.waitForSelector('#retryModel');
  await p.click('#retryModel');
  await ready('wheat');
  assert.equal(attempts,3);
  await p.locator('#phase').press('Home');
  await p.waitForSelector('#wheat[data-phase="出苗"]');
  await p.locator('#phase').press('End');
  await p.waitForSelector('#wheat[data-phase="成熟"]');
  assert.equal(attempts,3,'completed model must be reused');
  assert.deepEqual(errors,[]);
  // Failed HTML preloads must not permanently poison the following retry.
  await p.unroute('**/wheat.glb.gz');
  let fail=true;
  await p.route('**/wheat.glb.gz',route=>fail?route.fulfill({status:503,body:'failed preload'}):route.continue());
  await p.goto(url+'?stage=full#wheat');
  await p.waitForSelector('#retryModel');
  fail=false;
  await p.click('#retryModel');
  await ready('wheat');
  assert.deepEqual(errors,[]);
  console.log('PASS deferred wheat, stale failure, retry and model reuse');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
