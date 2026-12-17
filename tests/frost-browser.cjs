const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
  for(const width of [1280,320,375]){
   const p=await b.newPage({viewport:{width,height:950},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(25000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const see=async(s,re)=>assert.match(await p.innerText(s),re,s);
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
   const snap=async name=>{if(process.env.SNAP_DIR)await p.locator('.frost').screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')})};
   const fields=async(a,c)=>assert.deepEqual(await p.locator('.beds canvas').evaluateAll(cs=>cs.map(el=>el.dataset.model)),[a+':1',a+':2:opening',c+':1',c+':2:opening']);
   await p.goto(url);await tap('a[href="#frost"]');
   await p.waitForSelector('canvas[data-model="apple:1"]');await fields('apple','cherry');
   assert(await p.isHidden('#freezeValues'));await p.fill('#guess','初花更怕冷吗？');
   const image=()=>p.locator('.beds canvas').first().evaluate(el=>el.toDataURL());
   const close=await image();await tap('#frostZoom');const whole=await image();assert(whole!==close);
   await snap('branches');await tap('#frostZoom');assert(await image()===close);
   await tap('.beds button:first-child');assert.equal(await p.locator('.beds canvas:visible').count(),1);
   await tap('#allFarm');await tap('[data-frostguess="0"]');
   await see('#frostQuestion',/再看/);await see('#freezeReadout',/高 0.5 ℃.*低 0.1 ℃.*相反/s);
   await see('#freezeScale',/-2.8 ℃.*-2.3 ℃.*-2.7 ℃.*-2.8 ℃/s);await fit();await snap('compare');
   await tap('#takeFrost');await see('#note',/30 分钟.*10%/);
   await tap('[data-rate="1"]');assert(await p.isHidden('#freezeValues'));await see('#rateHelp',/90 个/);
   await tap('[data-frostguess="1"]');await see('#frostQuestion',/猜对/);await see('#freezeReadout',/高 2.0 ℃.*高 0.8 ℃.*相同/s);
   await tap('#takeFrost');assert.equal(await p.locator('#note .evidence').count(),2);
   await p.selectOption('#fruit0','pear');await p.selectOption('#fruit1','peach');
   await fields('pear','peach');assert.equal(await p.locator('#fruit0 option[value="peach"]').count(),0);
   assert(await p.isHidden('#freezeValues'));await tap('[data-frostguess="1"]');
   await see('#freezeReadout',/Bartlett.*高 2.5 ℃.*Elberta.*高 3.3 ℃/s);
   await tap('#frostSources summary');await see('#fruitRefs',/First white.*BBCH 5.*First bloom.*BBCH 6/s);
   await fit();await snap('sources');
   await p.reload();await p.waitForSelector('canvas[data-model="pear:1"]');await fields('pear','peach');
   assert(await p.isHidden('#freezeValues'));await see('#note',/10%.*90%/s);
   await p.fill('#finding','比较条件改了，温度差也会变。');await p.fill('#next','换一种树试试。');
   await tap('#finish');await p.waitForSelector('.records');await see('.records',/果树与晚霜.*10%.*90%.*表 4.7/s);await fit();
   assert.deepEqual(errors,[]);console.log('PASS',width,web?'web':'offline','FAO four fruit, cold thresholds, evidence and sources');await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
