const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(12000);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const snap=async n=>{if(process.env.SNAP_DIR)await p.locator('.soilStudy').screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   const see=async(s,re)=>assert.match(await p.innerText(s),re,s);
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url());
   await p.goto(home);await tap('a[href="#soil"]');await p.waitForSelector('canvas[data-model="tomato:4"]');
   await p.waitForSelector('canvas[data-model="maize:4"]');
   assert.equal(await p.locator('canvas[data-model]').count(),4);
   assert(await p.isHidden('#soilResults'));await p.fill('#guess','粉土能给根提供更多的水吗？');
   await tap('#showSoil');await see('#soilAnswer',/B 田多 64 毫米/);
   const amounts=()=>p.locator('#soilBars b').allTextContents();
   assert.deepEqual(await amounts(),['72','136','108','204']);
   await tap('#takeSoil');await fit();await snap('soil');
   await see('#soilStrips',/350 毫米/);await tap('[data-retained="1"]');
   await see('#soilStrips',/320 − 150 ＝ 170 毫米/);await see('#soilStrips',/350 − 230 ＝ 120 毫米/);
   await tap('#retentionQuiz [data-choice="1"]');await see('#retentionQuiz .answer',/减法/);
   await tap('#retentionQuiz [data-choice="0"]');await see('#retentionQuiz .answer',/50 毫米/);
   await fit();
   await tap('.beds button:nth-child(2)');assert.equal(await p.locator('.beds button:visible').count(),1);
   await tap('[data-soilpair="2"]');assert.equal(await p.locator('.beds button:visible').count(),4);
   await see('#soilAnswer',/C 田多 36 毫米/);
   await tap('[data-soilmetric="1"]');assert.deepEqual(await amounts(),['29','54','59','112']);
   await tap('#takeSoil');await tap('#takeSoil');await see('#soilSaved',/已经记下/);
   await p.selectOption('#soilLeft','2');assert.deepEqual(await amounts(),['38','54','79','112']);
   assert(await p.isDisabled('#soilRight option[value="2"]'));
   await tap('#soilDetails summary');await see('#soilMath',/120 × 1.2/);
   await tap('#soilQuiz [data-choice="1"]');await see('#soilQuiz .answer',/作物/);
   await tap('#soilQuiz [data-choice="0"]');await see('#soilQuiz .answer',/对。/);
   await fit();await snap('root');
   await p.reload();await p.waitForSelector('#soilResults');
   assert.equal(await p.inputValue('#soilLeft'),'2');await see('#soilAnswer',/易利用水量.*41 毫米/);
   assert.equal(await p.locator('#note .evidence').count(),2);
   await see('#soilStrips',/350 − 230/);await see('#retentionQuiz .answer',/50 毫米/);
   await tap('#resetSoil');await see('#soilStrips',/350 毫米/);assert.deepEqual(await amounts(),['72','136','108','204']);
   await p.fill('#finding','固定作物和根深，换土壤得到不同结果。');
   await p.fill('#next','怎样知道今天实际还剩多少水？');await tap('#finish');
   await p.waitForSelector('.records');await see('.records',/例 36/);await fit();
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','soil, plant models, comparisons, restore and evidence');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
