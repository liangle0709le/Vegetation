const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:soft?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const w of [1280,375]){
   const page=await browser.newPage({viewport:{width:w,height:830},isMobile:w<500,hasTouch:w<500,acceptDownloads:true});
   page.setDefaultTimeout(15000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>w<500?page.locator(sel).first().tap():page.locator(sel).first().click();
   const see=async(sel,txt)=>assert((await page.locator(sel).first().innerText()).includes(txt),sel+' missing '+txt);
   const snap=async (name,sel)=>{if(process.env.SNAP_DIR)await (sel?page.locator(sel):page).screenshot({path:path.join(process.env.SNAP_DIR,'study-'+w+'-'+name+'.png')})};
   await page.goto(home+'#health-aphid');await click('#countFeet');
   const c=page.locator('#specimenLegs');
   await c.waitFor();
   for(const [i,id] of ['aphid','mite','fly'].entries()){
    const pairs=i===1?4:3;
    await click('[data-animal="'+i+'"]');
    await page.waitForSelector('canvas[data-animal="'+id+'"][data-angle="0.00"]');
    await c.press('Space');
    await page.waitForSelector('canvas[data-selected="足1"]');
    await see('#partLabel','第一对足');
    assert(await page.isHidden('#counted'));
    await c.press('Home');
    await c.press('ArrowRight');
    await page.waitForSelector('canvas[data-angle="-0.20"]');
    await c.press('Home');await page.waitForSelector('canvas[data-angle="0.00"]');
    await c.click({force:true});
    assert.notEqual(await page.locator('#partLabel').textContent(),'样本 '+'ABC'[i]);
    await snap(id,'#specimenLegs');
    await click('#bellyLegs');await page.waitForSelector('canvas[data-angle="3.14"]');
    await click('[data-answer="0"]');assert(await page.isHidden('#counted'));
    await click('[data-answer="'+(pairs-2)+'"]');await see('#checkLegs','数对了');
    await page.waitForSelector('canvas[data-selected="全部足"]');
    await see('#legFact',i===1?'四对足':'三对足');
    assert.equal(await page.locator('#legPairs button').count(),pairs+1);
    await snap(id+'-class');
    await click('[data-hilight="足2"]');await see('#partLabel','第二对足');
    await page.waitForSelector('canvas[data-angle="3.14"][data-selected="足2"]');
    const organ=['腹管','体侧斑','翅'][i];
    await click('[data-hilight="'+organ+'"]');await see('#partLabel',organ);
    await page.waitForSelector('canvas[data-angle="0.00"][data-selected="'+organ+'"]');
    if(i===1){
      await see('#pairScore','D · 待数');
      assert(await page.isHidden('#pairQuiz'));
    }
    if(i===2){
      await click('#flyQuiz [data-choice="0"]');
      await see('#flyQuiz .answer','再想想');
      assert(await page.isHidden('#flyReading'));
      await click('#flyQuiz [data-choice="1"]');
      await see('#flyReading','不完全变态');
      await see('#flyReading','若虫');
      if(process.env.FLY_SHOT&&w<500)await page.locator('#flyCompare').screenshot({path:process.env.FLY_SHOT});
    }else assert(await page.isHidden('#flyCompare'));
    await click('#legEvidence');
    if(i===2)await see('#note','资料说明 · 粉虱');
    assert.equal(await page.locator('.evidence').count(),i+1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }
   await click('[data-animal="3"]');
   await page.waitForSelector('canvas[data-animal="larva"]');
   assert(await page.isHidden('#flyCompare'));
   await snap('larva','#specimenLegs');
   await click('[data-answer="2"]');assert(await page.isHidden('#counted'));
   await click('[data-answer="1"]');await see('#legFact','幼螨有三对足');
   assert.equal(await page.locator('#legPairs button').count(),4);
   assert.equal(await page.locator('#backToLeaf').getAttribute('href'),'#health-mite');
   await see('#pairScore','B · 四对');await see('#pairScore','D · 三对');
   await page.waitForSelector('#youngMite[data-angle="3.14"][data-selected="全部足"]');
   await page.waitForSelector('#adultMite[data-angle="3.14"][data-selected="全部足"]');
   for(const k of [1,2,3,4,5]){
    await click('#countAlong button:nth-child('+k+')');
    const key=k===5?'全部足':'足'+k;
    await page.waitForSelector('#adultMite[data-selected="'+key+'"]');
    await page.waitForSelector('#youngMite[data-selected="'+(k===4?'':key)+'"]');
    if(k===4){
     await see('#compareTip','只有成螨');
     await snap('fourth','#miteCompare');
    }
   }
   await click('[data-infer="0"]');await see('#pairReason','再看');
   await click('#switchStage');await page.waitForSelector('canvas[data-animal="mite"]');
   await see('#legFact','四对足');
   await page.waitForSelector('canvas[data-selected="全部足"]');
   assert.equal(await page.locator('#pairReason').textContent(),'');
   await click('#switchStage');await see('#legFact','三对足');
   await click('[data-infer="1"]');await see('#pairReason','只凭三对足不能');
   await see('#pairReason','以叶螨为例');
   await snap('mite-pairs','.legStudy');
   await click('#legEvidence');
   assert.equal(await page.locator('.evidence').count(),4);
   assert((await page.locator('.evidence').last().innerText()).includes('成螨有四对足'));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await click('[data-animal="2"]');await see('#legFact','粉虱');
   assert(await page.isHidden('#miteCompare'));
   await click('#backToLeaf');await page.waitForSelector('#sample[data-sample="fly"]');
   await page.goto(home+'#legs-larva');
   await page.waitForSelector('canvas[data-animal="larva"]');
   await click('[data-answer="1"]');
   assert(await page.isHidden('#pairQuiz'));
   await click('#switchStage');await click('[data-answer="2"]');
   await see('#pairScore','D · 三对');
   assert(await page.isVisible('#pairQuiz'));
   await click('#backToLeaf');await page.waitForSelector('#sample[data-sample="mite"]');
   assert.match(await page.locator('#atlas').getAttribute('href'),/#cucumber$/);
   await page.goto(home+'#health-fly');
   await page.waitForSelector('#sample[data-sample="fly"]');
   assert.match(await page.locator('#atlas').getAttribute('href'),/#tomato$/);
   await click('#atlas');
   await page.waitForSelector('#directory button[data-crop="tomato"]');
   await click('footer summary');
   await see('.exampleInfo','普罗旺斯');
   const event=page.waitForEvent('download');await click('#varietyExport');
   const download=await event,buf=fs.readFileSync(await download.path());
   const lines=buf.toString('utf8').trim().split('\r\n');
   assert.equal(lines.length,41);
   assert(lines.some(line=>/秋英.*Daydream/.test(line)));
   assert(lines.some(line=>/中麦175.*W859752629/.test(line)));
   if(w===1280&&process.env.SNAP_DIR)fs.writeFileSync(path.join(process.env.SNAP_DIR,'Varieties.csv'),buf);
   await page.goto(page.url().split('#')[0]+'#cosmos');
   await page.waitForSelector('[data-crop="cosmos"][aria-pressed="true"]');
   await click('footer summary');await see('.exampleInfo','Daydream');
   await snap('variety','footer');
   await page.goto(page.url().split('#')[0]+'#wheat');
   await page.waitForSelector('[data-crop="wheat"][aria-pressed="true"]');
   await click('footer summary');await see('.exampleInfo','中麦175');
   assert.deepEqual(errors,[]);
   console.log('PASS',w,web?'web':'offline',soft?'software':'GPU','leg pairs, evidence, atlas sources');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
