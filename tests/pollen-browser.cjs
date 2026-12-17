const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const url=web?(process.env.ATLAS_URL||'http://127.0.0.1:4174/atlas.html'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','Atlas.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  for(const width of [1280,320]){
   const mobile=width<500;
   const p=await browser.newPage({viewport:{width,height:870},hasTouch:mobile,isMobile:mobile});
   const errors=[];
   p.setDefaultTimeout(9500);
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
   const click=sel=>{const el=typeof sel==='string'?p.locator(sel):sel;return mobile?el.tap():el.click()};
   const part=name=>p.getByRole('button',{name,exact:true});
   const see=async(s,t)=>assert((await p.innerText(s)).includes(t),s+' expected '+t);
   const ready=(id,label)=>p.waitForSelector('#wheat[data-ready][data-crop="'+id+'"][data-phase="'+label+'"]');
   const snap=async(id,sel)=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(process.env.SNAP_DIR)await p.locator(sel).screenshot({path:path.join(process.env.SNAP_DIR,id+'-'+width+'.png')});
   };
   for(const id of ['cucumber','pumpkin']){
    await p.goto(url+(id==='cucumber'?'?find=pollen':'')+'#'+id);
    if(id==='pumpkin'){await ready(id,'成熟');await click('#pollenFind')}
    await ready(id,'开花');await see('#hunt strong','产生花粉');
    assert.equal(await p.locator('footer a[href*="extension.umd.edu"]').count(),1);
    await click(part('花瓣'));await see('#hunt p','这里是花瓣');assert(await p.isHidden('#goNext'));
    await click('#home');await snap(id+'-paired','#view');
    if(web&&!mobile){
      const c=p.locator('#wheat');
      await c.scrollIntoViewIfNeeded();
      const r=await c.boundingBox();
      const x=r.x+r.width*.356,y=r.y+r.height*(id==='cucumber'?.666:.688);
      await p.mouse.move(x,y);
      await p.waitForSelector('#tip:not([hidden])');await see('#tip b','花药');
      assert(await p.isHidden('#goNext'));await p.mouse.click(x,y);
    }else await click(part('花药'));
    await see('#hunt p','找到了！花药');
    await click('#goNext');await see('#hunt strong','蜜蜂');
    await click('#stops button:first-child');await click('#jumpPhase');await ready(id,'开花');
    await click(part('柱头'));await see('#hunt p','不一定能受精');await snap(id+'-stigma','#stage');
    await click('#goNext');await click(part('子房'));await see('#hunt p','找到了！子房');
    await click('#goNext');await ready(id,'坐果');await click(part('果实'));
    await see('#hunt p',id==='cucumber'?'不经传粉':'雄花');
    assert((await p.getAttribute('#visit','href')).endsWith('#plots-'+id));
    await click('#again');await ready(id,'开花');await click('#stopFind');
    await click('#plantFind');await see('#hunt strong','1 / 3');await click('#stopFind');
    await click('#pollenFind');await see('#hunt strong','1 / 4');await click('#stopFind');
   }
   await p.goto(url+'?find=pollen#tomato');await ready('tomato','成熟');
   assert(await p.isHidden('#pollenFind'));assert(await p.isHidden('#hunt'));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,web?'web':'offline','pollen, stages, retry, evidence and free study');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,690));process.exitCode=1});
