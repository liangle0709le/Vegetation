// Production preview. Pass "all" to exercise every stage in the live WebGL sandbox.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const {groups,labels}=await import('../src/atlas/directory.js');
 const {schedules}=await import('../src/atlas/stages.js');
 const {criterion}=await import('../src/atlas/criteria.js');
 const {ground}=await import('../src/atlas/fieldShape.js');
 const base=process.env.SCHOOL_URL||'http://127.0.0.1:4174/';
 const all=process.argv.includes('all');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
 try{
 const ctx=await browser.newContext({viewport:{width:1360,height:860}});
 const p=await ctx.newPage();
 p.setDefaultTimeout(24000);
 const errors=[],files=new Set();
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{
   if(r.status()>=400)errors.push(r.url());
   if(r.url().includes('/crowds/'))files.add(r.url().split('/').at(-1));
 });
 const shot=async name=>{
   if(!process.env.SNAP_DIR)return;
   await p.waitForTimeout(1100);
   await p.screenshot({path:path.join(process.env.SNAP_DIR,name+'.png')});
 };
 await p.goto(base+'classic.html');
 await p.waitForSelector('canvas[data-plot-2]');
 await p.locator('.farm-warmup').waitFor({state:'detached'});
 assert(files.size<20);
 await p.click('[data-camera="plot_2"]');
 await p.locator('[aria-label="农田板块"]').selectOption('dryland');
 const view=(id,i,n=2)=>p.waitForSelector('canvas[data-plot-'+n+'="'+id+'-'+i+'"]');
 const select=async id=>{
  const group=groups.findIndex(g=>g.includes(id));
  await p.click('[data-category="'+group+'"]');
  const choices=p.locator('[data-crop]');
  assert.deepEqual(await choices.allTextContents(),groups[group].map(k=>labels[k]));
  await p.click('[data-crop="'+id+'"]');
  await view(id,0);
 };
 const stage=p.locator('[aria-label="生长阶段"]');
 let count=0;
 for(const id of (all?groups.flat():['potato','sorghum','lotus','lemon','carrot'])){
   await select(id);
   const steps=schedules[id].stages;
   assert.equal(await stage.getAttribute('max'),String(steps.length-1));
   for(const [i,s] of steps.entries()){
     if(i)await stage.press('ArrowRight');
     await view(id,i);
     assert.equal(await stage.getAttribute('aria-valuetext'),s.label);
     const ref=criterion(id,i);
     const anchors=await p.locator('[data-stage] a').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
     assert.deepEqual(anchors,['./atlas.html?stage='+s.key+'#'+id,ref.url]);
     assert(files.has(id+'-'+s.key+'.glb'));
     const lift=p.locator('[data-lift]');
     assert.equal(await lift.count(),Number(ground(id,s.key)!=null));
     if(await lift.count()){
       await lift.click();
       await p.waitForFunction(()=>Number(document.querySelector('canvas[data-lift-2]')?.getAttribute('data-lift-2'))>0);
       if(['potato','carrot','peanut'].includes(id)&&s.key==='full')await shot(id+'-lift');
       await lift.click();
       await p.waitForSelector('canvas[data-lift-2="0"]');
     }
     if(['potato','sunflower','lotus','lemon','sorghum'].includes(id)&&s.key==='full')await shot(id+'-field');
     count++;
   }
   if(id==='potato'){
     await p.locator('[data-lift]').click();
     await p.getByRole('button',{name:/四田分期对照/}).click();
     await Promise.all([0,1,3,4].map((k,n)=>view(id,k,n)));
     await p.waitForFunction(()=>[0,1,2,3].every(n=>Number(document.querySelector('canvas[data-plot-0]').getAttribute('data-lift-'+n))>0));
     await shot('potato-compare');
     const href=await p.locator('#sendFields').getAttribute('href');
     const lab=await p.context().newPage();
     await lab.goto(new URL(href,p.url()).href);
     await lab.click('#importPlan');
     for(const [n,k] of [0,1,3,4].entries()){
       assert.equal(await lab.inputValue('#species'+n),id);
       assert.equal(await lab.inputValue('#phase'+n),String(k));
     }
     await lab.close();await p.bringToFront();
     await p.getByRole('button',{name:/恢复上次田块设置/}).click();
     await view(id,4);
     await p.click('[data-camera="plot_2"]');
   }
   if(id==='lotus'){
     await p.getByRole('button',{name:/四田找不同/}).click();
     await p.waitForSelector('canvas[data-sample-2="visitors"]');
     await p.getByRole('button',{name:/恢复上次田块设置/}).click();
     await p.click('[data-camera="plot_2"]');
   }
   console.log(id,count,files.size);
   assert.deepEqual(errors,[]);
 }
 if(all)assert.equal(count,224);
 await p.setViewportSize({width:375,height:812});
 const toggle=p.locator('[aria-controls="plot-panel"]');
 if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
 await select('hibiscus');await stage.press('End');await view('hibiscus',4);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await shot('mobile-flower');
 assert.deepEqual(errors,[]);
 console.log('PASS',count,'phases and citations, roots, comparison, animal example, lab transfer, mobile');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
