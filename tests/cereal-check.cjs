const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const web=process.argv.includes('web');
(async()=>{
 const {criterion}=await import('../src/atlas/criteria.js');
 const {schedules}=await import('../src/atlas/stages.js');
 const root=process.env.SCHOOL_DIR||'classroom';
 const home=web?process.env.SCHOOL_URL:pathToFileURL(path.resolve(root,'School.html')).href;
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
 const p=await b.newPage({viewport:{width:web?1280:320,height:850},offline:!web,acceptDownloads:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(15000);
 for(const atlas of [true,false]){
  await p.goto(atlas?(web?home+'atlas.html':pathToFileURL(path.resolve(root,'Atlas.html')).href)+'#wheat':home+'#plots-wheat');
  const sel=atlas?'#cerealCheck':'#cereal0';
  await p.click(sel+' summary');
  const {groups}=await import('../src/atlas/directory.js');
  let count=0;
  for(const id of groups.flat()){
    if(atlas&&id==='rose')await p.locator('nav button').nth(1).click();
    if(atlas&&id==='apple')await p.locator('nav button').nth(2).click();
    if(atlas&&id==='tomato')await p.locator('nav button').nth(3).click();
    if(atlas)await p.click('#directory [data-crop="'+id+'"]');
    else await p.selectOption('#species',id);
    for(const [i] of schedules[id].stages.entries()){
     const ref=criterion(id,i);
     if(atlas)await p.click('#stops button:nth-child('+(i+1)+')');
     else if(!i)await p.click('#prev');else await p.locator('#phase').press('ArrowRight');
     if(!atlas)await p.waitForFunction(key=>[...document.querySelectorAll('.beds canvas')].every(c=>c.dataset.model===key),id+':'+i);
     if(!await p.isVisible(sel+' p'))await p.click(sel+' summary');
     assert.equal(await p.innerText(sel+' p'),ref.check.text);
     if(!atlas){
       const notes=await p.locator('.cerealCheck p').allTextContents();
       assert.deepEqual(notes,Array(4).fill(ref.check.text));
       const links=await p.locator('.cerealCheck a').evaluateAll(a=>a.map(link=>link.href));
       assert.deepEqual(links,Array(4).fill(ref.url));
     }
     if(id==='sorghum')assert.ok((await p.innerText(sel+' a')).startsWith('KSU C687'));
     if(ref.general)assert.ok((await p.innerText(sel+' a')).startsWith('通用 BBCH '+ref.check.codes));
     count++;
     assert.equal(await p.getAttribute(sel+' a','href'),ref.url);
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
  }
  if(!atlas){
   await p.locator('#sourceTable').evaluate(el=>el.closest('details').open=true);
   const getting=p.waitForEvent('download');await p.click('#sourceTable');
   const csv=fs.readFileSync(await (await getting).path(),'utf8');
   assert.equal(csv.split('\r\n').length,225);
   assert.match(csv,/借用矮生菜豆/);assert.match(csv,/不能据此判断种子成熟/);
   assert.match(csv,/西洋梨/);assert.match(csv,/酸樱桃/);assert.match(csv,/欧洲李/);
   assert.match(csv,/KSU C687 · 生理成熟/);
   assert.doesNotMatch(csv,/BBCH 生理成熟/);
   assert.match(csv,/中间一圈/);
   assert.match(csv,/黑层/);assert.match(csv,/阶段会重叠/);
  }
  assert.equal(count,224);
  console.log('PASS',web?'web':'offline',atlas?'atlas':'fields',count);
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
