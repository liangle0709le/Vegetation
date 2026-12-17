// Run with a production preview. Check actual initial browser requests and
// simulate a student leaving a lesson while its first request is delayed.
const {chromium}=require('playwright');
const {gzipSync}=require('node:zlib');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined});
 try{
  const home=process.env.SCHOOL_URL||'http://127.0.0.1:4174/';
  const page=await browser.newPage();
  const scripts=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.request().resourceType()==='script')scripts.push(r)});
  page.setDefaultTimeout(10000);
  let release,started;
  const gate=new Promise(r=>release=r),pending=new Promise(r=>started=r);
  await page.route('**/year-*.js',async route=>{started();await gate;await route.continue()});
  await page.goto(home);
  await page.waitForSelector('a[href="#history"]');
  const loaded=await Promise.all(scripts.map(async r=>({name:r.url().split('/').at(-1),bytes:await r.body()})));
  const names=loaded.map(x=>x.name);
  assert(names.some(name=>name.startsWith('index-')));
  assert(!names.some(name=>/^(lab|notebook|teacher|lady|ladyData|ladyModel|soil|rootWater|water|waterData|fao56|lettuce|climate|temperature|temperatureData|roomData|almanac|criteria|three|history|canopy|canopyData|bloom|bloomData|seasons|health|sprouts|sproutData|seed|seedData|frost|field|farm|legs|wheat|roots|year|sheets|plots|density|plants)[.-]/.test(name)));
  const bytes=loaded.reduce((n,x)=>n+x.bytes.length,0);
  console.log('Home',names.length,'scripts',bytes,'bytes',loaded.reduce((n,x)=>n+gzipSync(x.bytes,{level:9}).length,0),'gzip');
  assert(bytes<27000);
  for(const path of ['lab','notes','teacher']){
    await page.goto(home+'#'+path);
    await page.waitForSelector({lab:'#challenge',notes:'.records',teacher:'#teacherPrint'}[path]);
  }
  await page.goto(home);await page.waitForSelector('a[href="#history"]');
  await page.click('a[href="#year"]');
  await page.waitForSelector('main p[role="status"]');
  await pending;
  await page.click('header a[href="#home"]');
  await page.waitForSelector('a[href="#history"]');
  release();
  await page.waitForLoadState('networkidle');
  assert.match(await page.textContent('h1'),/从一株菜/);
  await page.click('a[href="#year"]');
  await page.waitForSelector('.topic a[href="#year"][aria-current="page"]');
  await page.goBack();await page.waitForSelector('a[href="#history"]');
  // WebKit/Chromium can retry a failed module preload during import().
  // Keep the outage in place through the actual import, then restore service.
  const lesson='**/history-*.js';
  let failures=0;
  await page.route(lesson,route=>{failures++;return route.abort()});
  await page.click('a[href="#history"]');
  await page.waitForSelector('#retryLesson');
  assert(failures>0);assert.match(await page.textContent('main [role="alert"]'),/加载失败/);
  await page.unroute(lesson);
  await page.click('#retryLesson');await page.waitForSelector('canvas[data-cm]');
  assert.deepEqual(errors,[]);
  console.log('PASS home, late navigation, return, retry');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
