const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const web=process.argv.includes('web');
 const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  for(const width of [375,320,1280]){
   const p=await browser.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(12000);
   const errors=[],loaded=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>loaded.push(r.url()));
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const focused=s=>p.waitForFunction(sel=>document.activeElement.matches(sel),s);
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url());
   const snap=async name=>{if(process.env.SNAP_DIR)await p.screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')})};
   await p.goto(url);
   await focused('main h1');
   assert.equal(await p.locator('.topics a:visible').count(),19);
   const home=await p.evaluate(()=>document.documentElement.scrollHeight);
   await fit();
   if(width===1280){
     await p.keyboard.press('Tab');await focused('.launch a[href="#first"]');
     await p.keyboard.press('Tab');await focused('.launch a[href="#roots"]');
     await p.keyboard.press('Enter');await focused('main h1');
     await p.waitForSelector('.topic [href="#roots"][aria-current]');
     await p.keyboard.press('Shift+Tab');await focused('#jumpTopic');
     await p.keyboard.press('Home');await p.keyboard.press('ArrowDown');
     await p.waitForSelector('.topic [href="#plots"][aria-current]');
     await focused('main h1');
     await p.selectOption('#jumpTopic','wheat');
     await p.waitForSelector('.topic [href="#wheat"][aria-current]');
     await focused('main h1');
     await tap('.topic [href="#topics"]');
   }else await tap('nav a[href="#topics"]');
   await p.waitForSelector('#topicQuery');await focused('main h1');
   if(width<500)assert(!loaded.some(u=>/\.(glb|gltf)|\/(three|farm|plants|roots|plots)-[^/]+\.js/.test(u)));
   assert.equal(await p.locator('.topics section').count(),4);
   await fit();await snap('catalog');
   await p.fill('#topicQuery','找不到这门课');assert.equal(await p.locator('.topics a:visible').count(),0);
   await tap('#resetQuery');await focused('#topicQuery');
   await p.fill('#topicQuery','玉米');assert.equal(await p.locator('.topics a:visible').count(),3);
   await p.fill('#topicQuery','小麦 产量');assert.equal(await p.locator('.topics a:visible').count(),2);
   await p.keyboard.press('Tab');await p.keyboard.press('Tab');await focused('.topics a[href="#harvest"]');
   await p.keyboard.press('Enter');await p.waitForSelector('#earPredict');await focused('main h1');
   await fit();
   const size=await p.evaluate(()=>({bar:document.querySelector('.topic').clientHeight,top:Math.round(document.querySelector('#farm').getBoundingClientRect().top)}));
   assert(size.bar<=48&&size.top<510,JSON.stringify(size));
   assert.equal(await p.locator('#jumpTopic optgroup option').count(),19);
   await snap('farm');
   await p.goBack();await focused('.topics a[href="#harvest"]');
   assert.equal(await p.inputValue('#topicQuery'),'小麦 产量');
   await tap('#resetQuery');await tap('.topics [href="#green"]');
   await p.waitForSelector('.topic [href="#green"][aria-current]');await fit();
   await p.selectOption('#jumpTopic','plots');await p.waitForSelector('.topic [href="#plots"][aria-current]');await fit();
   await tap('nav [href="#home"]');await tap('.lower [href="#lab"]');
   await p.fill('#guess','气温高的那组会先吐丝吗？');await fit();
   await tap('nav [href="#notes"]');await p.waitForSelector('.records');await fit();
   await tap('aside a[href="#lab-heat"]');await p.waitForSelector('#guess');
   assert.equal(await p.inputValue('#guess'),'气温高的那组会先吐丝吗？');
   await tap('nav [href="#lab"]');await p.waitForSelector('#challenge');await fit();
   assert.deepEqual(errors,[]);
   console.log('PASS',width,{home,...size});
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
