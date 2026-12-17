const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const targets={
 solar:['film','walls','lettuce'],glass:['roofVents','rack','tomato'],
 'plastic-arch':['frame','ventilation','irrigation'],
 'multispan-film':['frame','inflatableFilm','cooling'],
 'pc-sheet':['pcSheet','boomIrrigation','roofVent'],sawtooth:['roofFilm','sawtoothVents','fogCooling'],
 photovoltaic:['pvArray','glazing','ledGrow'],'geodesic-dome':['spaceFrame','crownVent','thermalPool']
};
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:soft?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const width of [1280,375]){
   const p=await browser.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(15000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/') :pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const click=sel=>width<500?p.locator(sel).first().tap():p.locator(sel).first().click();
   const snap=async name=>{if(process.env.SNAP_DIR)await p.screenshot({path:path.join(process.env.SNAP_DIR,'gh-'+width+'-'+name+'.png'),fullPage:true})};
   const see=async(sel,text)=>assert((await p.locator(sel).first().textContent()).includes(text),sel+' expected '+text);
   const narrow=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const wait=id=>p.waitForSelector('canvas[data-ready="'+id+'"]');
   await p.goto(url+'#climate');
   await see('#reading0','17.6');await see('#roomDiff','高 5.6');
   await p.fill('#guess','温室会一直比外面暖吗？');await click('#takeRoom');
   await click('#atNight');await see('#roomDiff','低 2.0');await click('#takeRoom');await see('#note','14.6');
   await click('#roomQuiz [data-choice="0"]');await see('#roomQuiz .answer','对。');
   await narrow();await snap('lesson');
   await click('[data-measure="1"]');await see('#roomDiff','个百分点');
   await p.selectOption('#roomDate','38');await see('#clockLabel','2022-06-09');
   await click('#vents summary');await click('#ventGap');await see('#windowReadings','缺测');
   await narrow();await snap('gap');
   await click('#vents a');await wait('glass');await see('#partRef','天窗');
   const facility=p.url().split('?')[0].split('#')[0];
   await p.goto(facility+'#solar');
   await wait('solar');await click('#startFind');await p.waitForSelector('#hunt');
   const choose=key=>click((width<500?'#parts button[data-key="'+key+'"]':'#guide [data-key="'+key+'"] button'));
   await choose('walls');await see('#hunt p','这里是');
   assert.equal(await p.locator('#parts [aria-pressed="true"]').count(),0);
   await click('#stopFind');
   await p.goto(facility+'?find=1#solar-embed');await wait('solar');
   for(const [id,keys] of Object.entries(targets)){
    if(id!=='glass'&&id!=='solar')await p.goto(facility+'?find=1#'+id);
    await wait(id);await p.waitForSelector('#hunt');
    for(const [i,key] of keys.entries()){
      await choose(key);await see('#hunt p','找到了');await narrow();
      assert(await p.isVisible('#partRef'));
      if(['lettuce','tomato'].includes(key)){
       assert((await p.getAttribute('#partRef a','href')).endsWith('#'+key));
       await snap(key);
      }
      if(i<2)await click('#goNext');
    }
    if(id==='solar'){await click('#visit');await wait('glass');assert(await p.isHidden('header'))}
   }
   await click('#stopFind');await click('#home');
   await click('#modes button:nth-child(2)');await click('#views button:nth-child(2)');
   await click('#expand');await p.keyboard.press('Escape');
   assert(!await p.locator('body').evaluate(b=>b.classList.contains('expanded')));
   await click('#toClimate');await see('#note','14.6');await see('#note','23.2');
   await p.fill('#finding','这间温室在21时更凉。');await p.fill('#next','其他日子呢？');
   await click('#finish');await see('.records','14.6');
   assert.deepEqual(errors,[]);
   console.log('PASS',width,web?'web':'offline',soft?'software':'GPU','climate, 8 houses, 24 tasks, links and evidence');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
