const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {plantTasks}=await import('../src/atlas/plantTasks.js');
 const {schedules}=await import('../src/atlas/stages.js');
 const bundle=await require('esbuild').build({entryPoints:[path.resolve(__dirname,'../src/atlas/varieties.js')],bundle:true,platform:'node',format:'esm',write:false});
 const {example,imageRecord}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
 const software=process.argv.includes('software');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[software?'--disable-webgl':'--enable-unsafe-swiftshader']});
 try{
  const width=software?320:1280;
  const page=await browser.newPage({viewport:{width,height:software?740:900},hasTouch:software,isMobile:software});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!process.env.ATLAS_URL)errors.push(r.url())});
  page.setDefaultTimeout(10000);
  const url=process.env.ATLAS_URL||pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','Atlas.html')).href;
  const click=sel=>{const loc=typeof sel==='string'?page.locator(sel):sel;return software?loc.tap():loc.click()};
  const text=sel=>page.locator(sel).innerText();
  const ready=id=>page.waitForSelector('#wheat[data-ready][data-crop="'+id+'"]');
  await page.goto(url+'#wheat');
  await ready('wheat');
  if(software){
    await click('#parts button:nth-child(6)');
    await page.waitForSelector('#tip');
    assert(await page.evaluate(()=>document.querySelector('#tip').getBoundingClientRect().top>=document.querySelector('#stage').getBoundingClientRect().bottom));
    await click('#home');
  }
  await click('#plantFind');
  await click('#parts button:nth-child(2)');
  await click('#goNext');
  await click('#stops button:first-child');
  assert.match(await text('#hunt strong'),/^2 . 3/);
  await click('#jumpPhase');
  await ready('wheat');
  await click('#parts button:nth-child(6)');
  assert.match(await text('#hunt p'),/找到了！旗叶/);
  assert(await page.isHidden('#tip'));
  await click('#directory [data-crop="rice"]');
  await click('#directory [data-crop="wheat"]');
  await ready('wheat');
  assert.match(await text('#hunt p'),/找到了！旗叶/);
  await click('#stopFind');
  assert(!page.url().includes('find=1'));
  await page.goto(url+'?find=1#wheat');
  let n=0;
  for(const [id,list] of Object.entries(plantTasks)){
   await page.evaluate(id=>{location.hash=id},id);
   await ready(id);
   const v=example(id),record=imageRecord(id);
   assert.equal(await text('#varietyToggle'),v.name);
   assert.equal(await page.getAttribute('#varietyToggle','aria-expanded'),'false');
   await click('#varietyToggle');
   assert((await text('#varietyInfo')).includes(record.note),id);
   assert.deepEqual(await page.locator('#varietyInfo a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),[record.source.src,v.url]);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id);
   if(process.env.VARIETY_SHOT&&id==='sunflower')await page.locator('article').screenshot({path:process.env.VARIETY_SHOT});
   await click('#varietyToggle');
   assert(await page.isHidden('#varietyInfo'));
   await click('#photo');
   const info=await text('#photoNote');
   assert(info.includes(({potato:'Kennebec',pumpkin:"Rouge Vif",sunflower:'Big Smile'})[id]||'不能据此确认品种'),id);
   assert.equal(await page.getAttribute('#lightbox img','alt'),await text('.field figcaption'));
   assert(await page.evaluate(async()=>{const box=document.querySelector('#lightbox');await box.querySelector('img').decode();return box.scrollWidth<=box.clientWidth+1&&box.querySelectorAll('a').length===2}),id);
   await click('#lightbox button');
   for(const [i,[key,target,question]] of list.entries()){
     const label=schedules[id].stages.find(s=>s.key===key).label;
     await page.waitForSelector('#wheat[data-ready][data-crop="'+id+'"][data-phase="'+label+'"]');
     assert((await text('#hunt strong')).includes(question),id+'/'+key);
     assert.match(await text('#phaseSource'),/BBCH|KSU/);
     const name=({awn:'麦芒',flag:'旗叶',sheath:'叶鞘'})[target]||target;
     await click(page.locator('#parts button').filter({hasText:new RegExp('^'+name+'$')}));
     assert((await text('#hunt p')).startsWith('找到了！'+name),id+'/'+key+'/'+name);
     n++;
     if(i<2)await click('#goNext');
   }
   if(id!=='wheat')assert((await page.getAttribute('#visit','href')).endsWith('#plots-'+id));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id);
   if(id==='potato'){
    await click('#again');
    await click('#expand');
    await page.waitForSelector('#view #hunt');
    await click('#clue');
    await click('#expand');
   }
  }
  assert.equal(n,120);
  assert.deepEqual(errors,[]);
  console.log(width,n,'questions, stage jumps, reloads, narrow tips and four-field links passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1});
