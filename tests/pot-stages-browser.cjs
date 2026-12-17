const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 try{
 for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:920},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   p.setDefaultTimeout(18000);
   const errors=[],req=[];
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
   p.on('request',r=>{req.push(r.url());if(!web&&/^https?:/.test(r.url()))errors.push(r.url())});
   const click=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
   const snap=async(s,n)=>{if(process.env.SNAP_DIR)await p.locator(s).screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   const see=async(s,re)=>assert.match(await p.innerText(s),re,s);
   const phase=(i,key)=>p.selectOption('#phase'+i,key);
   const input=(r,i,v)=>p.locator('#rows tr').nth(r).locator('input').nth(i).fill(v);
   const csv=async s=>{
     const down=p.waitForEvent('download');await click(s);
     return fs.readFileSync(await (await down).path(),'utf8');
   };
   await p.goto(home+'#field');await p.waitForSelector('#potView');
   await p.selectOption('#count','4');
   for(const [i,name] of ['甲条件','乙条件','丙条件','丁条件'].entries())await p.fill('#name'+i,name);
   await p.fill('#same','相同品种、观察时间和花盆');
   await p.fill('#guess','我猜最高的一株先结球');
   for(const [r,row] of [['9','6','6','8',''],['1','0','2','',''],['4','3','4','','5']].entries())
     for(const [i,v] of row.entries())if(v!=='')await input(r,i,v);
   await p.selectOption('#at','9');
   assert(!req.some(u=>/\/(farm|three|plants)-/.test(u)),req.join(' '));
   assert(await p.isHidden('#potModels'));
   await see('#potInterval',/距上次 5 天/);
   await see('#lettuceGuide',/叶片发育期/);
   const compare=await p.innerText('#difference'),chart=await p.innerHTML('#chart');
   for(const [i,k] of ['leaf','rosette','young','full'].entries())await phase(i,k);
   await p.waitForSelector('canvas[data-model="lettuce:4"]');
   assert.equal(await p.innerText('#difference'),compare);assert.equal(await p.innerHTML('#chart'),chart);
   await see('#shapeNote',/读数一样/);await see('#read3',/未测/);
   await click('#potSources summary');await see('#potSources',/BBCH 41 · 第 112 页/);await click('#potSources summary');
   await fit();await snap('#potView','four');
   await click('#potModels .beds button:nth-child(2)');assert.equal(await p.locator('#potModels canvas:visible').count(),1);
   await click('#earlier');assert(await p.isHidden('#potModels'));assert.equal(await p.inputValue('#at'),'4');
   await phase(0,'leaf');await phase(1,'leaf');await phase(3,'rosette');
   assert.equal(await p.locator('#potModels canvas:visible').count(),3);
   assert(await p.isDisabled('#potModels .beds button:nth-child(3)'));await see('#shapeNote',/同一形态/);
   await snap('#potView','partial');
   await p.locator('#potTime').press('Home');await see('#potDay',/第 1 天/);await see('#read0',/^0 厘米/);
   assert.equal(await p.inputValue('#phase0'),'');await phase(0,'sprout');
   await p.locator('#chart').click({position:{x:(await p.locator('#chart').boundingBox()).width-12,y:45}});
   await see('#potDay',/第 9 天/);assert.equal(await p.inputValue('#phase3'),'full');
   await click('#take');await see('#note',/自选形态.*展叶.*莲座/);
   await phase(2,'leaf');assert.equal(await p.locator('.stale').count(),0);
   await phase(0,'young');assert.equal(await p.locator('.stale').count(),1);
   await phase(0,'leaf');assert.equal(await p.locator('.stale').count(),0);
   await input(1,0,'9');assert(await p.isHidden('#potContent'));assert(await p.isDisabled('#csv'));
   await input(1,0,'1');await p.selectOption('#at','9');await p.reload();await p.waitForSelector('[data-model="lettuce:4"]');
   assert.equal(await p.inputValue('#phase0'),'leaf');await fit();
   const raw=await csv('#csv');assert.match(raw,/"9","展叶","莲座","展叶","采收"/);assert.match(raw,/BBCH.*https/);
   await p.fill('#finding','一样高的两株，形态不一样。');await p.fill('#next','等下一次再测。');await click('#finish');
   await p.waitForSelector('[data-pot-csv]');await see('.records',/自选形态.*莲座.*BBCH/s);
   assert.equal(await csv('[data-pot-csv]'),raw);await fit();
   if(width===1280){
     await p.goto(home+'#field');await p.waitForSelector('#crop');
     p.once('dialog',d=>d.accept());await p.selectOption('#count','2');
     await p.selectOption('#metric','1');await input(0,0,'1');await input(0,1,'0');await phase(0,'leaf');
     await see('#cue0',/子叶还是真叶/);assert.equal(await p.inputValue('#phase0'),'leaf');
     await phase(0,'sprout');await see('#cue0',/子叶展开/);
     p.once('dialog',d=>d.accept());await p.selectOption('#metric','0');
     await p.fill('#crop','冬小麦');await input(0,0,'1');await phase(0,'full');await phase(1,'fill');
     await p.waitForSelector('canvas[data-model="wheat:6"]');await snap('#potView','wheat');
     await input(0,0,'');assert(await p.isDisabled('#csv'));await see('#errors',/形态/);
     await input(0,0,'2');p.once('dialog',d=>d.dismiss());await p.selectOption('#metric','1');
     assert.equal(await p.inputValue('#metric'),'0');
     p.once('dialog',d=>d.accept());await p.fill('#crop','自家菜苗');await p.locator('#crop').blur();
     await see('#potHelp',/照常/);await input(0,0,'2');await input(0,1,'5');
     assert(await p.isHidden('#potContent'));assert(await p.isVisible('#chart svg'));
   }
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','stages, slider, gaps, evidence, report');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,700));process.exitCode=1});
