const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,375,320]){
   const p=await browser.newPage({viewport:{width,height:880},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(10000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const snap=async n=>{if(process.env.SNAP_DIR)await p.locator('#roomCalendar').screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   const see=async(s,re)=>assert.match(await p.innerText(s),re);
   const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#roomGrid').scrollWidth<=document.querySelector('#roomGrid').clientWidth+1));
   await p.goto(url+'#climate');
   await tap('#roomCalendar summary');
   await p.waitForSelector('[data-stamp="3"]');
   assert.equal(await p.locator('[data-stamp]').count(),39);
   await see('#clockCount',/高 39 天，低 0 天/);
   await tap('#nightCase');await see('#clockCount',/高 36 天，低 3 天/);
   await see('#clockExample',/14.6 ℃.*低 2.0 ℃/);
   await tap('#saveClock');await tap('#saveClock');await see('#clockSaved',/已经记下/);
   await tap('#saveDay');
   await tap('[data-stamp="4"]');await see('#clockExample',/2022-05-06.*高 3.3 ℃/);
   await see('#clockLabel',/2022-05-06.*21:00/);
   assert.equal(await p.inputValue('#roomDate'),'4');
   assert.equal(await p.inputValue('#hour'),'21');
   await tap('#saveDay');
   await tap('#clockQuiz [data-choice="0"]');await see('#clockQuiz .answer',/箭头/);
   await tap('#clockQuiz [data-choice="1"]');await see('#clockQuiz .answer',/推翻/);
   await fits();await snap('room');
   await tap('[data-room="1"]');await see('#clockCount',/高 34 天，低 5 天/);
   await tap('[data-kind="1"]');await see('#clockCount',/高 18 天，低 21 天/);
   await see('#clockExample',/百分点/);
   await p.selectOption('#calendarHour','12');await see('#clockCount',/高 26 天，低 13 天/);
   await tap('[data-stamp="38"]');await see('#clockExample',/2022-06-09/);
   await p.reload();await p.waitForSelector('[data-stamp="38"][aria-pressed="true"]');
   await see('#clockScope',/CVA 室.*12:00.*相对湿度/);
   await see('#clockQuiz .answer',/推翻/);
   assert.equal(await p.locator('#note .evidence').count(),3);
   await see('#note',/36 天.*3 天/);
   await p.selectOption('#roomDate','0');await tap('#hourNext');await see('#clockExample',/2022-05-02.*13:00/);
   await tap('[data-measure="0"]');await see('#clockScope',/气温/);
   await fits();await snap('change');assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,web?'web':'offline','calendar, both rooms, linked chart, quiz, draft and evidence');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
