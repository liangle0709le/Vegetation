const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const targets={
 solar:['walls',0],glass:['roofVents',1],'plastic-arch':['ventilation',1],'multispan-film':['frame',0],
 'pc-sheet':['pcSheet',0],sawtooth:['sawtoothVents',1],photovoltaic:['pvArray',0],'geodesic-dome':['spaceFrame',1]
};
(async()=>{
 const web=process.argv.includes('web');
 const {houses}=await import('../src/atlas/houses.js');
 const {citations}=await import('../src/atlas/houseSources.js');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  for(const width of [1280,320]){
   const p=await browser.newPage({viewport:{width,height:840},isMobile:width===320,hasTouch:width===320,offline:!web});
   p.setDefaultTimeout(10000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!web&&/^https?:/.test(r.url()))errors.push(r.url())});
   const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/')+'facilities.html':pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','Facilities.html')).href;
   const click=sel=>width===320?p.tap(sel):p.click(sel);
   const wait=id=>p.waitForSelector('canvas[data-ready="'+id+'"]');
   let count=0;
   for(const [id,[key,right]] of Object.entries(targets)){
    await p.goto(url+'#'+id);await wait(id);
    const [name,info]=houses[id][5][key];
    assert(await p.isHidden('#houseResponse'));
    assert((await p.innerText('#seeHousePart')).includes(name));
    await click('#seeHousePart');
    assert.equal(await p.getAttribute('#parts [aria-pressed=true]','data-key'),key);
    if(width===320)assert.equal(await p.innerText('.partInfo'),info);
    await click('#seeHousePart');
    assert(await p.isHidden('#partRef'));
    await click('#houseOptions button:nth-child('+(2-right)+')');
    assert.equal(await p.innerText('#houseResponse b'),'再试一次');
    assert(await p.isHidden('#houseResponse a'));
    await click('#houseOptions button:nth-child('+(right+1)+')');
    assert.equal(await p.innerText('#houseResponse b'),'答对了 · '+(++count)+' / 8');
    assert.equal(await p.getAttribute('#houseResponse a','href'),citations(id,key)[0][1]);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(id==='solar'&&process.env.SNAP_DIR)await p.locator('#checkHouse').screenshot({path:path.join(process.env.SNAP_DIR,'check'+width+'.png')});
   }
   await p.goto(url+'#solar');await wait('solar');
   assert.equal(await p.innerText('#houseResponse b'),'答对了 · 8 / 8');
   await click('#startFind');await p.waitForSelector('#hunt');assert(await p.isHidden('#checkHouse'));
   await click('#stopFind');assert(await p.isVisible('#checkHouse'));
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline',count,'checks, models, citations, resume');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
