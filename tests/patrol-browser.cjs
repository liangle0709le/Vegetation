const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
 const web=process.argv.includes('web');
 const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   p.setDefaultTimeout(16000);
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const snap=async name=>{if(process.env.SNAP_DIR)await p.locator('.patrol').screenshot({path:path.join(process.env.SNAP_DIR,name+'-'+width+'.png')})};
   await p.goto(url+'#green');
   await tap('[data-site="1"]');await tap('[data-patrol="0"]');assert(await p.isHidden('#patrolProof'));
   await tap('[data-patrol="2"]');await tap('#patrolResult a');
   await p.waitForSelector('#sample[data-sample="early"]');
   await tap('main a[href="#green"]');
   await p.waitForSelector('[data-site="1"][aria-pressed="true"]');await fit();
   assert.match(await p.innerText('#patrolCount'),/1 \/ 3/);
   assert.match(await p.innerText('[data-site="1"]'),/✓/);
   for(const [i,field,answer,cue] of [[1,2,1,'环纹'],[2,0,0,'数量'],[3,1,2,'土壤']]){
     await p.waitForSelector('[data-site="'+i+'"][aria-pressed="true"]');
     await tap('[data-patrol="'+field+'"]');
     await tap('[data-claim="'+((answer+1)%3)+'"]');assert(await p.isHidden('#logSign'));
     await tap('[data-claim="'+answer+'"]');
     assert((await p.innerText('#claimWhy')).includes(cue));
     await tap('#logSign');await tap('#logSign');
     assert.equal(await p.locator('#note .evidence').count(),i);
     await fit();
     if(i===2)await snap('leaf');
     if(i===3)await snap('fruit');
     await tap('#nextFace');
   }
   await p.fill('#guess','相同颜色的斑会有不同原因吗？');
   await p.fill('#finding','叶片有环纹。果底凹陷，不能据此判断土壤含钙量。');
   await p.fill('#next','请老师一起查浇水记录。');
   await tap('#check3 [data-choice="1"]');await p.reload();
   await p.waitForSelector('#patrolProof');
   assert.match(await p.innerText('#patrolCount'),/三处/);
   assert.match(await p.innerText('#check3 .answer'),/澳洲瓢虫/);
   assert.equal(await p.locator('#patrolFaces [aria-pressed=true]').innerText(),'✓ 果底');
   assert.equal(await p.locator('#claims [aria-pressed=true]').innerText(),'果柄对面的褐斑向里凹');
   await tap('#journal summary');
   assert.equal(await p.locator('#note .evidence').count(),3);
   await tap('#finish');await p.waitForSelector('.records article');
   await fit();
   const text=await p.innerText('.records article');
   for(const term of ['番茄四田巡查','叶面','叶背','果底','浇水记录','Whiteflies','Blossom End Rot','Early Blight'])assert(text.includes(term));
   const pending=p.waitForEvent('download');await tap('[data-file="0"]');
   const file=fs.readFileSync(await (await pending).path(),'utf8');
   assert.equal(file.match(/模型观察/g).length,3);
   await tap('aside a[href="#green"]');await p.waitForSelector('#patrolProof');
   await tap('nav a[href="#notes"]');await tap('[data-clear="green"]');await tap('[data-clear="green"]');
   assert.equal(await p.locator('.records article').count(),1);
   await p.goto(url+'#green');await p.waitForSelector('#patrolCount');assert.match(await p.innerText('#patrolCount'),/0 \/ 3/);
   assert.deepEqual(errors,[]);await p.close();
   console.log('PASS',width,'return, progress, evidence distinction, reload, download and clear');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
