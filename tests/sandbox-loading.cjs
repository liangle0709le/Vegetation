// Use fresh browser contexts, once with a deliberately delayed fourth plot.
// This separates first usable plots from a full interaction tour.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const assert=require('node:assert/strict');
const roots=[process.env.SANDBOX_DIR||'dist',process.env.BEFORE_SANDBOX].filter(Boolean).map(f=>path.resolve(f));
const server=http.createServer((req,res)=>{
 const [,index,...parts]=new URL(req.url,'http://127.0.0.1').pathname.split('/');
 const base=roots[index];
 if(!base){res.writeHead(404);res.end();return}
 const file=path.resolve(base,...parts);
 if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
const core='canvas[data-plot-0][data-plot-1][data-plot-2][data-plot-3]';
const next=/village_backdrop|pear-young|peach-young|apple-young|citrus-young|soybean-dry|cotton-full|dragonfly\.glb/;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  async function visit(index,delay){
   const page=await browser.newPage({viewport:{width:1360,height:860}});
   page.setDefaultTimeout(45000);
   const requests=[],errors=[];
   page.on('request',r=>requests.push(r.url()));
   page.on('pageerror',error=>errors.push(error.message));
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
   let release;
   if(delay){
     const hold=new Promise(r=>release=r);
     await page.route('**/rapeseed-flower.glb',async route=>{await hold;await route.continue()});
   }
   await page.addInitScript(selector=>{
     const observer=new MutationObserver(()=>{
       if(document.querySelector(selector)&&!document.querySelector('.farm-warmup')){
         performance.mark('four-plots-ready');
         observer.disconnect();
       }
     });
     observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-plot-0','data-plot-1','data-plot-2','data-plot-3']});
   },core);
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+index+'/classic.html',{waitUntil:'domcontentloaded'});
   if(delay){
     try{
       await page.waitForSelector('canvas[data-plot-0][data-plot-2][data-plot-3]');
       await page.waitForFunction(()=>document.querySelector('.plot-progress')?.textContent.includes('3 / 4'));
       assert(!requests.some(url=>next.test(url)),'secondary assets compete with four plots');
       assert.equal(requests.filter(url=>url.includes('crowds/')).length,4);
     }finally{release()}
   }
   await page.waitForFunction(()=>performance.getEntriesByName('four-plots-ready').length);
   await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('pear-young.glb')));
   await page.waitForSelector('.plot-progress',{state:'detached'});
   const stats=await page.evaluate(()=>{
     const ms=performance.getEntriesByName('four-plots-ready')[0].startTime;
     const loaded=performance.getEntriesByType('resource').filter(e=>e.name.includes('crowds/')&&e.startTime<ms);
     return {ms:Math.round(ms),requests:loaded.length,bytes:loaded.reduce((total,r)=>total+r.encodedBodySize,0)};
   });
   if(index===0)assert.equal(stats.requests,4);
   assert.deepEqual(errors,[]);
   await page.close();return stats;
  }
  console.log('delayed 4th plot',await visit(0,true));
  const data=roots.map(()=>[]);
  for(let trial=0;trial<(roots.length===1?1:3);trial++){
   for(const index of (trial%2?[...roots.keys()].reverse():[...roots.keys()])){
     const r=await visit(index,false);
     data[index].push(r.ms);console.log(index?'before':'after',r);
   }
  }
  console.log('median ms (new, previous)',data.map(arr=>arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)]));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1}).finally(()=>server.close());
