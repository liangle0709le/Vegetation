const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {cases,evidencePairs}=require('../src/school/healthData.js');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:940},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   p.setDefaultTimeout(17000);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const see=async(s,re)=>assert.match(await p.innerText(s),re,s);
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url());
   const snap=async(s,n)=>{if(process.env.SNAP_DIR)await p.locator(s).screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   await p.goto(home+'#health');await p.waitForSelector('#sample[data-view]');
   await tap('a[href="#health-compare"]');
   for(const [i,key,face] of [[0,'downy','front'],[1,'aphid','back']]){
     if(i)await tap('[data-side="1"]');
     await p.waitForSelector('#plain[data-view="'+face+'"]');
     const names=await p.locator('#samplePair canvas').evaluateAll(nodes=>nodes.map(n=>n.dataset.sample));
     assert.deepEqual([...names].sort(),[key,'mite'].sort());
     assert.equal(await p.getAttribute('#plain','data-control'),'false');
     const pick=names.indexOf(key);
     await tap('#leafQuestion [data-choice="'+(1-pick)+'"]');
     assert(await p.isHidden('#pairResult'));
     await tap('#leafQuestion [data-choice="'+pick+'"]');
     assert(await p.isHidden('#leafFinding'));
     assert(await p.isDisabled('#keepLeaf'));
     await tap('#leafReason [data-choice="'+(1-i)+'"]');
     assert(await p.isDisabled('#keepLeaf'));
     await tap('#leafReason [data-choice="'+i+'"]');
     await see('#leafReason .answer',i?/四对足/:/还要观察叶背/);
     await see('#leafFinding',i?/蚜虫/:/霜霉病/);
     await fit();await snap('#samplePair','leaf-'+face);
     await p.locator('#plain').press('ArrowLeft');
     await tap('#orient');await tap('#keepLeaf');
     await see('#note',i?/黄瓜叶背模型对比/:/黄瓜叶面模型对比/);
     await tap('#leafSources summary');assert(await p.locator('#leafRefs a').count()>=3);
     await tap('#againPair');assert(await p.isHidden('#pairResult'));
     assert(await p.isHidden('#leafRefs'));await fit();
   }
   await p.reload();await p.waitForSelector('#leafSides');
   await tap('#journal summary');await see('#note',/黄瓜叶面模型对比/);await see('#note',/黄瓜叶背模型对比/);
   await tap('a[href="#health"]');await p.waitForSelector('#samples');
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','cucumber comparisons, references, replay and notes');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
