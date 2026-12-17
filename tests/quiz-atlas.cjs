const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const records=require('../scripts/crop-notes.json');
const checks={rice:['分蘖','分蘖'],wheat:['成熟','叶鞘'],rapeseed:['莲座','叶片'],maize:['抽雄','雄穗'],cotton:['吐絮','棉纤维'],soybean:['结荚','荚果'],eggplant:['采收','花萼'],tomato:['成熟','花萼'],strawberry:['成熟','瘦果'],cucumber:['展叶','卷须']};
(async()=>{
 const web=process.env.ATLAS_URL;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  const width=web?1280:320,height=web?900:740;
  const p=await browser.newPage({viewport:{width,height},offline:!web,isMobile:!web,hasTouch:!web});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('request',r=>{if(!web&&/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(9000);
  const click=sel=>web?p.click(sel):p.tap(sel);
  const url=web||pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','Atlas.html')).href;
  await p.goto(url+'#cucumber');
  await p.waitForSelector('#wheat[data-ready][data-crop="cucumber"]');
  await click('#quizStart');
  let n=0;
  for(const id of ['cucumber',...Object.keys(records).slice(0,-1)]){
    const c=records[id], [phase,part]=checks[id];n++;
    assert.equal(await p.innerText('#quizModal h1'),c.prompt);
    assert.equal(await p.innerText('#count'),n+' / 10');
    await click((n!==3)===c.answer?'#yes':'#no');
    assert.equal(await p.innerText('#feedback p'),c.fact);
    assert(await p.locator('#quizModal').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    if(n===1)await p.screenshot({path:'../quiz'+width+'.png'});
    await click('#inspect');
    await p.waitForSelector('#wheat[data-ready][data-crop="'+id+'"][data-phase="'+phase+'"]');
    assert.equal(new URL(p.url()).hash,'#'+id);
    assert((await p.innerText('#quizGuide')).includes(phase));
    assert(await p.isHidden('#quizStart'));
    assert(await p.isVisible('#quizResume'));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(n===1)await p.screenshot({path:'../look'+width+'.png'});
    await p.locator('#parts button').filter({hasText:new RegExp('^'+part+'$')}).click();
    await p.waitForSelector('#tip');
    await click('#quizResume');
    assert(await p.isVisible('#quizStart'));
    assert.equal(await p.innerText('#feedback p'),c.fact);
    assert.equal(await p.innerText('#count'),n+' / 10');
    assert(await p.isDisabled('#yes'));
    await click('#next');
  }
  assert.equal(await p.innerText('#quizModal h1'),'答对 9 / 10 题');
  await click('#next');await click('#close');await click('#quizStart');
  assert.equal(await p.innerText('#quizModal h1'),records.wheat.prompt);
  await click('#yes');await click('#next');
  assert.equal(await p.innerText('#quizModal h1'),'答对 1 / 1 题');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,'quiz to 10 atlas models, organs, score, retry');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
