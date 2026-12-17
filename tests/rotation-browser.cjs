const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const web=process.argv.includes('web'),soft=process.argv.includes('software');
 const base=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom')+path.sep).href;
 const home=base+(web?'index.html':'School.html'),dial=base+(web?'terms.html':'Terms.html');
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:soft?['--disable-webgl']:['--enable-unsafe-swiftshader']});
 try{
  for(const width of [1280,375]){
   const p=await b.newPage({viewport:{width,height:880},hasTouch:width<500,isMobile:width<500});
   p.setDefaultTimeout(13000);
   const errors=[],urls=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>urls.push(r.url()));
   const click=sel=>width<500?p.locator(sel).first().tap():p.locator(sel).first().click();
   const see=async(sel,re)=>assert.match(await p.locator(sel).first().textContent(),re);
   const snap=async(sel,name)=>{
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
     if(process.env.SNAP_DIR)await p.locator(sel).first().screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')});
   };
   await p.goto(dial+'#0-8');
   await p.waitForSelector('#line button');
   const cases=await p.evaluate(()=>{
     const out=[];
     for(const site of document.querySelectorAll('#cases button')){
       site.click();
       for(const btn of document.querySelectorAll('#terms button')){
         btn.click();
         if(document.querySelector('#term').textContent!==btn.textContent)throw Error('term mismatch');
         if(!document.querySelector('#meaning').textContent||!document.querySelector('#following').textContent)throw Error('missing explanation');
         if(document.querySelectorAll('#sequence button[aria-pressed=true]').length!==1)throw Error('missing current crop');
         const options=[...document.querySelectorAll('#dateOptions button')];
         const labels=options.slice(0,2).map(b=>b.textContent.split('年')[1].split('月')[1].split('日')[0]).map(Number);
         const correct=labels[0]<labels[1]?0:labels[0]>labels[1]?1:2;
         if(document.querySelector('#dateResult').textContent)throw Error('stale answer');
         options[(correct+1)%3].click();
         if(document.querySelector('#dateOptions').dataset.pass!=='false')throw Error('wrong choice');
         options[correct].click();
         if(document.querySelector('#dateOptions').dataset.pass!=='true')throw Error('wrong calendar comparison');
         if(/undefined|NaN/.test(document.querySelector('main').innerText))throw Error('broken dial');
       }
       for(const btn of document.querySelectorAll('#line button')){
         btn.click();
         const l=document.querySelector('#model');
         out.push([document.querySelectorAll('#line button[aria-pressed=true]').length,l.hash,new URL(l.href).searchParams.get('stage'),location.hash]);
       }
     }
     return out;
   });
   assert.equal(cases.length,12);
   for(const [i,[count,crop,key,ref]] of cases.entries()){
     assert.equal(count,1);const j=i%4;
     assert.equal(crop,[0,3].includes(j)?'#wheat':i<8?'#maize':'#rice');
     assert.equal(key,j%2?'sprout':'full');assert(ref.endsWith('-'+j));
   }
   await click('#cases button:first-child');
   await click('#line button:nth-child(1)');await see('#model',/小麦.*成熟/);
   await click('#line button:nth-child(2)');await see('#model',/玉米.*出苗/);
   await see('#term',/芒种/);
   await click('.real summary');await click('#dateOptions button:nth-child(2)');await see('#dateResult',/2026 年早 1 天/);
   for(const k of [1,1,3,2]){
     await click('#answers button:nth-child('+k+')');
     await click('#more');
   }
   await see('#question',/2011年6月6日芒种，6月15日播玉米/);
   await see('#question',/2012年6月5日芒种，6月11日播玉米/);
   await click('#answers button:nth-child(2)');
   await see('#feedback',/9 天.*6 天/);await snap('body','Dial');
   await click('#model');await p.waitForSelector('canvas[data-crop="maize"][data-phase="出苗"]');
   await click('#termsPage');await p.waitForSelector('#line button');
   assert.equal(new URL(p.url()).hash,'#0-8-1');await see('#model',/玉米.*出苗/);
   await click('#compareYear');await p.waitForSelector('#when');await see('#farmDay',/6月15日/);
   await see('#task0',/播玉米/);
   for(let i=0;i<3;i++)await click('#backDay');
   await see('#farmDay',/6月12日/);
   await see('#task0',/小麦在田/);await see('#task1',/夏玉米已播/);await see('#task2',/两茬之间/);
   await p.waitForSelector('canvas[data-model="wheat:6"]');
   assert.equal(await p.locator('canvas[data-model="maize:-1:sowing"]').count(),1);
   assert(urls.some(u=>u.endsWith(web?'wheat-field.glb.gz':'wheat-marker.js'))||await p.locator('#markerPacked').count());
   assert(!urls.some(u=>u.endsWith('wheat.glb.gz')||u.endsWith('wheat-data.js')));
   await snap('.rotation .fieldLayout','Summer');
   await click('[data-align="1"]');await see('#farmDay',/2 天/);
   await see('#task0',/播玉米/);await see('#task1',/播玉米/);
   await click('[data-area="2"]');await click('#gap [data-choice="0"]');
   await see('#gap .answer',/12 天.*7 天/);
   await click('#takeYear');await see('.evidence',/12 天.*7 天.*5 天/);
   await click('[data-season="1"]');await see('#task3',/后茬未记录/);
   assert.equal(await p.locator('.beds .unknown').count(),1);
   await click('#gap [data-choice="3"]');await see('#gap .answer',/不能比较/);
   await click('#takeYear');assert.match(await p.locator('.evidence').last().textContent(),/后茬日期未记录/);
   await snap('.rotation','Autumn');await p.reload();await p.waitForSelector('#when');
   assert.equal(await p.locator('.evidence').count(),2);
   await click('#rotation2 button:last-child');await see('#task2',/播小麦/);
   await click('.lane a');await p.waitForSelector('#model');await see('#model',/水稻.*成熟/);
   await p.goto(home+'#seasons-wheat');
   await p.selectOption('#eventPick','15');await see('#dateQuestion',/最早记录到拔节/);
   await click('[data-earliest="1"]');await see('#seasonAnswer',/答对了/);
   await see('#clockCompare',/B 站.*03-29.*D 站.*171 天/);
   await click('#otherClock');await see('#dateQuestion',/从播种到拔节.*用时最短/);
   await click('[data-earliest="3"]');await see('#seasonAnswer',/答对了/);
   await snap('.compareEvents','Two-clocks');
   if(!web)assert(!urls.some(url=>url.startsWith('http')));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,web?'web':'offline',soft?'CPU':'GPU','72 terms, 12 actions, atlas return, 4 rotations, gap and clocks');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
