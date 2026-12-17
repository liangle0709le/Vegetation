const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const web=process.argv.includes('web');
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:920},isMobile:width<500,hasTouch:width<500});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   p.setDefaultTimeout(20000);
   const see=async(sel,re)=>assert.match(await p.innerText(sel),re);
   const click=async sel=>width<500?p.locator(sel).first().tap():p.locator(sel).first().click();
   const snap=async name=>{
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     if(process.env.SNAP_DIR)await p.locator('.visitStudy').screenshot({path:path.join(process.env.SNAP_DIR,'visits-'+width+'-'+name+'.png')});
   };
   await p.goto(home);await click('a[href="#visits"]');
   await see('#visitTotal',/646.*天蛾/);assert(await p.isHidden('#visitStudy'));
   await click('[data-year="0"]');await see('#visitTotal',/329.*木蜂/);
   await click('[data-visitor="2"]');await see('#visitRates',/1.29.*0.00.*5.28.*3.49/s);
   await see('#visitOutcome',/降低/);assert(await p.isHidden('#saveVisits'));
   await click('[data-year="1"]');await click('[data-net="1"]');await snap('comparison');
   await see('#visitRates',/3.49.*0.00.*2.39.*3.56/s);
   await see('#visitOutcome',/没有显示出明确差异/);
   await see('#visitReview',/2009.*木蜂/);
   await click('#visitQuiz [data-choice="1"]');await see('#visitQuiz .answer',/对。/);
   await p.fill('#guess','我猜木蜂。');await click('#saveVisits');await see('#note',/2009.*158.*0033803/);
   await p.reload();await see('#visitReview',/2009.*木蜂/);
   await click('#visitReset');assert(await p.isHidden('#visitStudy'));await snap('start');
   await click('[data-visitor="3"]');await click('[data-net="1"]');await click('#saveVisits');
   await see('#note',/2010.*429.*次数还不知道/);
   await p.fill('#finding','次数不能代替结籽的证据。');await p.fill('#next','换一种植物呢？');await click('#finish');
   await see('.records',/2009.*158.*2010.*429/s);
   await p.goto(home+'#ladybird');await click('#ladyQuiz [data-choice="1"]');
   await click('#dietCheck [data-choice="1"]');await see('#dietCheck .answer',/所有作用/);
   await click('#ladyDiet a[href="#visits"]');await click('a[href*="find=pollen"]');
   await p.waitForSelector('#wheat[data-crop="cucumber"]');
   await click('article a[href$="#visits"]');await see('#visitTotal',/646/);
   assert.deepEqual(errors,[]);console.log('PASS',width,web?'web':'offline','years, rates, notebook, ladybird, cucumber and return');await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,780));process.exitCode=1});
