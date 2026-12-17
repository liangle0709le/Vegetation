// Run on local production builds only. No browser profiles, external traffic,
// global network or cache settings. Each visit uses a fresh Chromium context.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),http=require('node:http'),fs=require('node:fs'),{gzipSync}=require('node:zlib');
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const rounds=+(process.env.SPEED_ROUNDS||3);
const root=path.resolve(process.env.SPEED_ROOT||'dist');
const modes={
 home:['','a[href="#plots"]','a[href="#plots"]'],
 atlas:['atlas.html#wheat','#stops button','#wheat[data-crop="wheat"][data-ready]'],
 plots:['#plots-maize','#phase','#farm .beds canvas[data-model="maize:0"]'],
 wheat:['#plots-wheat','#phase','#farm .beds canvas[data-model="wheat:6"]'],
 trial:['#trial-tomato','#designCrop','#designCrop']
};
const cache=new Map();
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 if(!cache.has(file)){
   const ext=path.extname(file),raw=fs.readFileSync(file),gzip=/^\.(html|js|css|json)$/.test(ext);
   const data=gzip?gzipSync(raw,{level:6}):raw;
   cache.set(file,[{'Content-Type':mime[ext]||'application/octet-stream','Content-Length':data.length,...(gzip?{'Content-Encoding':'gzip'}:{})},data]);
 }
 const [headers,data]=cache.get(file);res.writeHead(200,headers);res.end(data);
});
async function visit(browser,mode){
 const [route,controls,ready]=modes[mode];
 const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1366,height:900}});
 try{
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(32000);
   const session=await page.context().newCDPSession(page);
   await session.send('Network.enable');
   await session.send('Network.setCacheDisabled',{cacheDisabled:true});
   await session.send('Network.emulateNetworkConditions',{offline:false,latency:85,downloadThroughput:625000,uploadThroughput:250000});
   await page.addInitScript(({controls,ready,mode})=>{
     window.sample={};
     const visible=el=>el&&el.getClientRects().length&&!el.disabled;
     function watch(){
       const m=window.sample;
       if(!m.control&&visible(document.querySelector(controls)))m.control=Math.round(performance.now());
       const el=document.querySelector(ready);
       if(!m.draw&&visible(el)){
         if(mode==='atlas'){
           const photo=document.querySelector('#photo img');
           if(photo.naturalWidth&&document.querySelectorAll('#parts button').length===9)m.draw=Math.round(performance.now());
         }else if(mode==='plots'||mode==='wheat'){
           const all=[...document.querySelectorAll('#farm canvas')];
           if(all.length===4&&all.every(c=>visible(c)&&c.dataset.model&&c.dataset.model!=='loading'&&c.width>=480))m.draw=Math.round(performance.now());
         }else m.draw=Math.round(performance.now());
       }
       if(m.draw&&m.control)requestAnimationFrame(()=>m.painted=Math.round(performance.now()));else requestAnimationFrame(watch);
     }
     requestAnimationFrame(watch);
   },{controls,ready,mode});
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+route,{waitUntil:'commit'});
   await page.waitForFunction(()=>window.sample.painted>0);
   const sample=await page.evaluate(()=>({...window.sample,resources:performance.getEntriesByType('resource').map(r=>[new URL(r.name).pathname,Math.round(r.startTime),Math.round(r.responseEnd),r.encodedBodySize,r.decodedBodySize]),html:performance.getEntriesByType('navigation')[0].encodedBodySize}));
   sample.bytes=sample.html+sample.resources.reduce((a,r)=>a+r[3],0);
   sample.requests=sample.resources.length+1;
   if(mode==='plots'||mode==='wheat'){
     if(mode==='wheat'){
       const last=page.locator('.beds button').last();
       const t=await page.evaluate(()=>performance.now());
       await last.click();
       await page.waitForFunction(()=>{
         const canvas=document.querySelector('.beds button:last-child canvas');
         // Before adaptive loading the grid always used the original.
         return canvas.width===900&&canvas.dataset.model==='wheat:6'&&(!canvas.dataset.precision||canvas.dataset.precision==='full');
       });
       sample.focus=Math.round(await page.evaluate(()=>performance.now())-t);
       await page.click('#allFarm');
     }
     const bed=page.locator('.beds button').first(),canvas=bed.locator('canvas');
     const pixels=()=>canvas.evaluate(c=>c.toDataURL());
     const before=await pixels(),box=await bed.boundingBox();
     const x=box.x+box.width/2,y=box.y+box.height/2;
     await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+38,y,{steps:4});await page.mouse.up();
     await page.waitForFunction(s=>document.querySelector('.beds canvas').toDataURL()!==s,before);
     await page.locator('#phase').press('ArrowRight');
     await page.waitForFunction(()=>[...document.querySelectorAll('.beds canvas')].every(c=>c.dataset.model.endsWith(':1')));
   }
   if(mode==='atlas'){
     await page.click('#parts button:nth-child(8)');assert.equal(await page.textContent('#tip b'),'叶耳');
     const t=await page.evaluate(()=>performance.now());
     await page.click('#directory [data-crop="rice"]');await page.waitForSelector('#wheat[data-ready][data-crop="rice"]');
     sample.change=Math.round(await page.evaluate(()=>performance.now())-t);
   }
   if(mode==='home'){await page.click('a[href="#topics"]');await page.waitForSelector('#topicQuery')}
   if(mode==='trial'){await page.selectOption('#designCrop','maize');assert.equal(await page.inputValue('#designCrop'),'maize')}
   assert.deepEqual(errors,[]);
   return sample;
 }finally{await page.close()}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  const result={};
  for(let i=0;i<rounds;i++)for(const key of (process.env.SPEED_MODES||Object.keys(modes).join(',')).split(',')){
   const sample=await visit(b,key);
   (result[key]??=[]).push(sample);
   console.log(i+1,key,sample.control,sample.painted,sample.bytes,sample.requests);
   if(process.env.SPEED_FILE)fs.writeFileSync(process.env.SPEED_FILE,JSON.stringify(result,null,2));
  }
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e.message.slice(0,600));server.close();process.exitCode=1});
