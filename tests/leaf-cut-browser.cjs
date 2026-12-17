const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const web=process.argv.includes('web');
 const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:910},hasTouch:width<500,isMobile:width<500});
   const errors=[],requests=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   p.setDefaultTimeout(12000);
   const click=s=>width<500?p.tap(s):p.click(s);
   const frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   const snap=async n=>{if(process.env.SNAP_DIR)await p.locator('#leafCut').screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   await p.goto(url+'#health');await p.waitForSelector('#toCut');
   assert(!requests.some(x=>x.includes('leafCut-')));
   await click('#toCut');await p.waitForSelector('#cutLeaf1[data-view]');
   await frame();await snap('surface');
   // Read in the render frame, before WebGL clears its drawing buffer.
   const pixels=()=>p.locator('.cutPair canvas').evaluateAll(xs=>new Promise(resolve=>{
     for(const key of ['ArrowRight','ArrowLeft'])xs[0].dispatchEvent(new KeyboardEvent('keydown',{key}));
     requestAnimationFrame(()=>resolve(xs.map(c=>{
     const b=document.createElement('canvas');b.width=b.height=100;
     const ctx=b.getContext('2d');ctx.drawImage(c,0,0,100,100);
     return Array.from(ctx.getImageData(0,0,100,100).data).filter((v,i)=>i%4===3&&v).length;
     })));
   }));
   const occupancy=await pixels();
   assert(occupancy[0]>occupancy[1]&&occupancy[1]>1200,JSON.stringify(occupancy));
   await click('#splitLeaf');await frame();await snap('section');
   const section=await pixels();assert(section[1]<occupancy[1]);
   await p.locator('#cutLeaf1').press('ArrowUp');await frame();
   const rotated=await pixels();assert(rotated.every((n,i)=>n!==section[i]));
   await click('#cutQuestion [data-choice="0"]');assert(await p.isHidden('#cutSave'));
   await click('#cutQuestion [data-choice="1"]');await click('#cutSave');
   await p.waitForSelector('#journal .evidence');assert.match(await p.innerText('#journal'),/叶片模型.*贯穿/);
   await click('#leafCut summary');await p.reload();await click('#toCut');await p.waitForSelector('#cutSave');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(!web)assert.deepEqual(requests,[]);
   assert.deepEqual(errors,[]);console.log('PASS',width,occupancy,section);await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
