const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:soft?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const width of [1280,375]){
   const p=await browser.newPage({viewport:{width,height:860},hasTouch:width<500,isMobile:width<500});
   p.setDefaultTimeout(11000);
   const errors=[],urls=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>urls.push(r.url()));
   const click=sel=>width<500?p.locator(sel).first().tap():p.locator(sel).first().click();
   const snap=async name=>{
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     if(process.env.SNAP_DIR)await p.locator('.bloom').screenshot({path:path.join(process.env.SNAP_DIR,'Bloom-'+name+'-'+width+'.png')});
   };
   await p.goto(home);await p.waitForSelector('a[href="#bloom"]');
   assert(!urls.some(u=>/\/bloom[-.]/.test(u)));
   await click('a[href="#bloom"]');await p.waitForSelector('[data-bloom]');
   await p.fill('#guess','所有补光组都更早吗？');
   const events=[[66,85],[94,102],[81,104],[108,136]];
   const readings=await p.evaluate(()=>{
     const slider=document.querySelector('#bloomDay'),out=[];
     for(let day=65;day<=136;day++){
       slider.value=day;slider.dispatchEvent(new Event('input'));
       out.push([[...document.querySelectorAll('.beds canvas')].map(el=>+el.dataset.bloom),
         document.querySelectorAll('#bloomTimes .reached').length,document.querySelector('#bloomSummary').innerText]);
     }
     return out;
   });
   for(const [i,[counts,total,summary]] of readings.entries()){
     const expected=events.map(row=>row.filter(day=>day<=i+65).length);
     assert.deepEqual(counts,expected);assert.equal(total,expected.reduce((a,b)=>a+b));
     for(const k of [0,2])assert(summary.includes((expected[k]+expected[k+1])+' / 4 株'));
   }
   await click('#earlier');assert.equal(await p.inputValue('#bloomDay'),'108');
   await click('#counterexample');await snap('early');
   assert.equal(await p.inputValue('#bloomDay'),'81');
   assert.equal(await p.locator('canvas[data-model="rapeseed:3"]').count(),4);
   const pixels=await p.locator('.beds canvas').evaluateAll(cs=>cs.map(c=>c.toDataURL()));
   assert.equal(pixels[0],pixels[2]);assert.notEqual(pixels[1],pixels[2]);
   await click('#takeBloom');await click('#later');
   assert.equal(await p.inputValue('#bloomDay'),'85');
   await click('[data-day="102"]');await snap('day102');
   await click('.beds button');assert.equal(await p.locator('.beds button:visible').count(),1);
   await click('#allFarm');await click('#bloomMean');
   assert.match(await p.textContent('#bloomSummary'),/86\.75 天.*107\.25 天/s);
   await click('#takeBloom');
   assert.equal(await p.locator('.evidence').count(),2);
   await click('#bloomQuiz [data-choice="1"]');await snap('means');
   await p.reload();await p.waitForSelector('#bloomMean');
   assert.equal(await p.getAttribute('#bloomMean','aria-pressed'),'true');
   assert.match(await p.locator('.evidence').last().textContent(),/20.5.*0102611.s008/);
   await click('#benchQuiz [data-choice="2"]');assert(await p.isHidden('#benchResult'));
   await click('#benchQuiz [data-choice="1"]');await p.waitForSelector('#benchResult');
   assert.match(await p.textContent('#benchChart'),/75.5 天.*98 天.*92.5 天.*122 天/s);
   assert.match(await p.textContent('#benchClue'),/20.5 天.*98 天.*92.5 天/);
   await click('#takeBenches');assert.equal(await p.locator('.evidence').count(),3);
   assert.match(await p.locator('.evidence').last().textContent(),/Monty-028DH.*表 S3/);
   if(process.env.SNAP_DIR)await p.locator('#benchStudy').screenshot({path:path.join(process.env.SNAP_DIR,'bench-'+width+'.png')});
   await click('#bloomCount');assert(await p.isHidden('#benchStudy'));
   await click('a[href="#trial-rapeseed"]');await p.waitForSelector('#designCrop');
   assert.equal(await p.inputValue('#designCrop'),'rapeseed');
   await click('#dayHint summary');await click('#oilTrial');await p.waitForSelector('#bloomCSV',{state:'attached'});
   assert.deepEqual(errors,[]);
   if(!web)assert(!urls.some(u=>u.startsWith('http')));
   console.log('PASS',width,web?'web':'offline',soft?'CPU':'GPU','72 days, 4 beds, exception, means, journal, planner');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
