const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const web=process.argv.includes('web');
const root=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
(async()=>{
 const {seedlingRefs,vegetableIds:seedlingIds,fieldIds}=await import('../src/atlas/seedlingRefs.js');
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
 const width=web?1340:320;
 const p=await b.newPage({viewport:{width,height:920},isMobile:!web,hasTouch:!web});
 p.setDefaultTimeout(24000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400||(!web&&/^https?:/.test(r.url())))errors.push(r.url())});
 const tap=s=>web?s.click():s.tap();
 const snap=async(name,target)=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+name);
   if(process.env.SNAP_DIR)await p.locator(target).screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')});
 };
 await p.goto(root+'#plots-cotyledons');
 const ready=(group=seedlingIds)=>p.waitForFunction(ids=>ids.every((id,i)=>document.querySelectorAll('.beds canvas')[i]?.dataset.model===id+':0'),group);
 await ready();
 const links=[];
 for(const [i,id] of seedlingIds.entries()){
   links.push(await p.locator('#inspect'+i).evaluate(a=>a.href));
   assert.match(await p.innerText('#ref'+i),/BBCH 10/);
   assert.equal(await p.getAttribute('#ref'+i+' a:last-child','href'),seedlingRefs[id].url);
 }
 await snap('compare','.fieldLayout');
 for(const k of 'ABDC'){
   await tap(p.locator('[data-bed="'+k+'"]'));
   assert.equal(await p.locator('.beds button:visible').count(),1);
   assert.equal(await p.locator('.beds button:visible canvas').getAttribute('data-model'),seedlingIds['ABCD'.indexOf(k)]+':0');
   assert.match(await p.innerText('#seedFeedback'),k==='C'?/找到了/:/再找找/);
 }
 await snap('focused','#farm');
 await tap(p.locator('#allFarm'));
 await p.selectOption('#phase0','1');
 assert(await p.isHidden('#seedQuestion'));assert.equal(await p.locator('#ref0 a').count(),1);
 await p.selectOption('#species','maize');await tap(p.locator('#animate'));
 await tap(p.locator('#compareSeeds'));await ready();
 assert.equal(await p.innerText('#animate'),'播放');
 assert.match(await p.innerText('#seedFeedback'),/放大/);
 await tap(p.locator('#copyPlots'));await p.waitForSelector('#observed');await ready();
 assert.equal(await p.locator('#compareSeeds').count(),0);
 await p.goto(root+'#sprouts');await p.selectOption('#diaryCrop','cucumber');
 assert.match(await p.innerText('#sproutSign'),/破土.*BBCH 09/);
 await tap(p.locator('#sproutSign a[href="#plots-cotyledons"]'));await ready();
 await tap(p.locator('[data-task="1"]'));await ready(fieldIds);
 const allIds=[...seedlingIds,...fieldIds];
 for(const [i,id] of fieldIds.entries()){
   links.push(await p.locator('#inspect'+i).evaluate(a=>a.href));
   assert.match(await p.innerText('#ref'+i),/BBCH 10/);
   assert.equal(await p.getAttribute('#ref'+i+' a:last-child','href'),seedlingRefs[id].url);
 }
 for(const [task,answer] of [[1,'B'],[2,'A']]){
   await tap(p.locator('[data-task="'+task+'"]'));
   await ready(fieldIds);
   assert.equal(await p.locator('.beds button:visible').count(),4);
   assert.doesNotMatch(await p.innerText('#seedFeedback'),/找到了|再找找/);
   assert.match(await p.innerText('#seedPrompt'),task===1?/缺口/:/豆子/);
   assert(await p.evaluate(()=>[...document.querySelectorAll('.beds button')].every(b=>
     b.querySelector('span').getBoundingClientRect().top>=b.querySelector('canvas').getBoundingClientRect().bottom-1)),'field labels cover models');
   await snap(task===1?'notch':'thick','.fieldLayout');
   for(const k of 'ABCD'){
     await tap(p.locator('[data-bed="'+k+'"]'));
     assert.equal(await p.locator('.beds button:visible canvas').getAttribute('data-model'),fieldIds['ABCD'.indexOf(k)]+':0');
     assert.match(await p.innerText('#seedFeedback'),k===answer?/找到了/:/再找找/);
     if(k===answer)await snap('correct'+task,'#farm');
   }
 }
 await tap(p.locator('[data-task="0"]'));await ready();
 assert.match(await p.innerText('#seedPrompt'),/小勺/);
 await tap(p.locator('#compareSeeds'));
 assert(await p.isHidden('#seedQuestion'));
 await p.selectOption('#species','cotton');
 await p.selectOption('#phase2','1');
 const state=()=>p.evaluate(()=>Array.from(document.querySelectorAll('.fieldRow select'),s=>s.value));
 const old=await state();
 await tap(p.locator('#compareSeeds'));await ready(fieldIds);
 await tap(p.locator('[data-task="0"]'));await ready();
 await tap(p.locator('#compareSeeds'));
 assert.deepEqual(await state(),old);
 await p.goto(root+'#plots-fieldseeds');await ready(fieldIds);
 await tap(p.locator('#copyPlots'));await p.waitForSelector('#observed');await ready(fieldIds);
 assert.equal(await p.locator('[data-task]').count(),0);
 for(const [i,id] of allIds.entries()){
   await p.goto(links[i]);
   await p.waitForSelector('#wheat[data-ready][data-crop="'+id+'"][data-phase="子叶"]');
   assert.equal(await p.getAttribute('#shapeRef','href'),seedlingRefs[id].url);
   assert((await p.innerText('#phaseInfo')).includes(seedlingRefs[id].look));
   await snap(id,'#view');
   const names=['茎','子叶','嫩芽'];
   if(['cotton','sunflower','rapeseed'].includes(id))names.push('叶柄');
   for(const name of names){
     await tap(p.locator('#parts button').filter({hasText:new RegExp('^'+name+'$')}));
     await p.waitForSelector('#tip');
     assert((await p.innerText('#tip')).includes(name));
   }
   await tap(p.locator('#stops button').nth(1));
   assert(await p.isHidden('#shapeRef'));
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',width,'comparison, feedback, lab copy, diary, eight atlas references and 27 parts');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1});
