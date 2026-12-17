const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {cases,evidencePairs}=require('../src/school/healthData.js');
(async()=>{
 const web=process.argv.includes('web');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:940},isMobile:width<500,hasTouch:width<500,acceptDownloads:true});
   p.setDefaultTimeout(17000);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   const tap=s=>width<500?p.locator(s).tap():p.locator(s).click();
   const see=async(s,re)=>assert.match(await p.innerText(s),re,s);
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.url());
   const snap=async(s,n)=>{if(process.env.SNAP_DIR)await p.locator(s).screenshot({path:path.join(process.env.SNAP_DIR,n+'-'+width+'.png')})};
   await p.goto(home+'#health');await p.waitForSelector('#sample[data-view]');
   assert(await p.isHidden('#plain'));await tap('#control');assert(await p.isDisabled('#spot'));await tap('#control');
   await tap('#spot');await p.waitForSelector('#plain[data-view]');
   const capture=async()=>Promise.all(['#sample','#plain'].map(sel=>p.locator(sel).screenshot()));
   for(const [i,item] of cases.entries()){
     if(i)await tap('[data-case="'+i+'"]');
     await p.waitForSelector('#sample[data-sample="'+item.id+'"]');
     assert(await p.isVisible('#plain'));assert(await p.isHidden('#sampleQuestions'));
     await tap('[data-face="all"]');await p.waitForSelector('#plain[data-view="all"]');
     const side=item.part==='叶片'?'front':'back';
     await tap('[data-face="'+side+'"]');await p.waitForSelector('#plain[data-view="'+side+'"]');
     await p.waitForSelector('#sample[data-view="'+side+'"]');
     await p.locator('#magnification').press('ArrowRight');await p.waitForTimeout(135);
     if(item.id==='downy'){
       await p.locator('#magnification').press('End');await p.waitForTimeout(170);
       await snap('#samplePair','veins');
       await p.locator('#magnification').press('Home');await p.waitForTimeout(170);
     }
     const imgs=await capture();assert(!imgs[0].equals(imgs[1]),'different at '+item.id);
     if(i===0||i===5){
       for(const sel of ['#plain','#sample']){
         await p.locator(sel).scrollIntoViewIfNeeded();const box=await p.locator(sel).boundingBox();
         const prev=await capture(),x=box.x+box.width/2,y=box.y+box.height/2;
         await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+39,y+9,{steps:3});await p.mouse.up();
         await p.waitForTimeout(150);const after=await capture();
         assert(after.every((a,j)=>!a.equals(prev[j])),'dual drag '+sel);
       }
       await tap('[data-face="'+side+'"]');
     }
     if(i===2||i===3)await p.locator('#magnification').press('End');
     await p.waitForTimeout(160);
     await snap('#samplePair',item.id);
     const pos=await p.innerText('#caption')==='甲'?0:1;
     const boxes=await Promise.all(['#sample','#plain'].map(sel=>p.locator(sel).boundingBox()));
     assert.equal(boxes[0].x<boxes[1].x,pos===0);assert(Math.abs(boxes[0].width-boxes[1].width)<=1);
     await tap('[data-whichside="'+(1-pos)+'"]');await see('#spotResult',/再比/);
     assert(await p.isHidden('#sampleQuestions'));
     if(i===0||i===5){
       const original=await capture(),name=await p.innerText('#caption'),power=await p.innerText('#power');
       await tap('#peek');assert(await p.isHidden('#sample'));assert(await p.isHidden('#spotCheck'));
       await see('#plainCaption',/^正常样本$/);await see('#peek',/回到甲乙/);
       const center=await p.locator('#plain').boundingBox();
       const pairBox=await p.locator('#samplePair').boundingBox();
       assert(Math.abs(center.x+center.width/2-pairBox.x-pairBox.width/2)<2);
       assert.equal(center.width,boxes[1].width);assert.equal(center.height,boxes[1].height);
       await snap('.lens','reference-'+item.id);
       await p.locator('#plain').press('Escape');
       const restored=await capture();
       // The compositor may rerasterize the rounded edges after centering.
       // Compare decoded pixels, not PNG compression or antialiased corners.
       for(let j=0;j<2;j++){
         const diff=await p.evaluate(async buffers=>{
           const [a,b]=await Promise.all(buffers.map(async b=>{
             const img=await createImageBitmap(await (await fetch('data:image/png;base64,'+b)).blob());
             const ctx=new OffscreenCanvas(img.width,img.height).getContext('2d');
             ctx.drawImage(img,0,0);img.close();
             return ctx.getImageData(4,4,ctx.canvas.width-8,ctx.canvas.height-8);
           }));
           if(a.width!==b.width||a.height!==b.height)return 1;
           let changed=0;
           for(let n=0;n<a.data.length;n++)if(Math.abs(a.data[n]-b.data[n])>4)changed++;
           return changed/a.data.length;
         },[restored[j],original[j]].map(b=>b.toString('base64')));
         assert(diff<.002,'reference pose '+width+' '+item.id+' '+j+' '+diff);
       }
       assert.equal(await p.innerText('#caption'),name);assert.equal(await p.innerText('#power'),power);
       assert.equal(await p.getAttribute('[data-whichside="'+(1-pos)+'"]','aria-pressed'),'true');
       await tap('#peek');await p.locator('#plain').press('ArrowRight');await tap('#peek');
       const turned=await capture();
       assert(turned.every((s,j)=>!s.equals(original[j])),'both follow keys');
       await p.locator('#sample').press('ArrowLeft');await p.waitForTimeout(125);
       await fit();
     }
     await tap('[data-whichside="'+pos+'"]');await see('#spotResult',/找到了/);
     assert(await p.isVisible('#sampleQuestions'));await fit();
     await p.locator('[data-sign]').filter({hasText:item.sign}).click();
     await p.locator('[data-identify]').filter({hasText:item.name}).click();
     await see('#explain',new RegExp(item.name));await see('#spotResult',/已完成对照/);
     const [observation,inference]=evidencePairs[item.id];
     const option=text=>p.locator('#evidenceCheck [data-choice]').filter({hasText:text});
     assert(await p.isDisabled('#saveSign'));
     await option(inference).click();
     await see('#evidenceCheck .answer',/查资料得出/);
     assert(await p.isDisabled('#saveSign'));
     await option(observation).click();
     await see('#evidenceCheck .answer',/找对了/);
     assert(await p.isEnabled('#saveSign'));
     await option(inference).click();
     assert(await p.isDisabled('#saveSign'));
     await option(observation).click();
     if(item.id==='mildew'||item.id==='downy'){
       assert.equal(await p.getAttribute('#evidenceCheck a','href'),item.id==='downy'?'#health-mildew':'#health-downy');
       await snap('.scout','quiz-'+item.id);await fit();
     }
     if(i===0||i===5){
       await tap('#peek');assert(await p.isHidden('#sampleQuestions'));
       await tap('#peek');await see('#explain',new RegExp(item.name));
       await see('#plainCaption',/正常对照/);
       await tap('#saveSign');await see('#note',/并排对照/);await see('#note',new RegExp(observation+'.*对照判断.*资料说明.*'+inference,'s'))}
     if(i===0){await tap('#reshuffle');assert(await p.isHidden('#sampleQuestions'));assert(await p.isHidden('#explain'))}
   }
   await see('#progress',/7 \/ 7.*找不同 7 \/ 7/);await snap('.scout','summary');
   await tap('#peek');await tap('#spot');assert(await p.isHidden('#peek'));assert(await p.isVisible('#sample'));assert(await p.isHidden('#plain'));assert(await p.isVisible('#control'));
   await tap('#control');assert(await p.isHidden('#sampleQuestions'));await tap('#control');
   await p.reload();await p.waitForSelector('#sample[data-view]');await see('#progress',/找不同 7 \/ 7/);
   await p.locator('#journal').evaluate(el=>el.open=true);
   assert.equal(await p.locator('#note .evidence').count(),2);
   await p.fill('#guess','两幅果底不一样吗？');await p.fill('#finding','果底的斑有凹陷。');await p.fill('#next','再看果柄的位置。');
   await tap('#finish');await p.waitForSelector('.records');await see('.records',/并排对照.*脐腐/s);
   const saving=p.waitForEvent('download');
   await tap('[data-file="0"]');
   const exported=fs.readFileSync(await (await saving).path(),'utf8');
   for(const id of ['early','rot']){
     const [seen,read]=evidencePairs[id];
     assert.ok(exported.includes(seen+'。对照判断')&&exported.includes('资料说明 · '+read+'。'));
   }
   await p.goto(home+'#health-downy');
   await p.waitForSelector('#sample[data-sample="downy"]');
   const solve=async id=>{
     const item=cases.find(c=>c.id===id);
     await p.locator('[data-sign]').filter({hasText:item.sign}).click();
     await p.locator('[data-identify]').filter({hasText:item.name}).click();
     await see('#explain',new RegExp(item.group));
   };
   await solve('downy');
   await tap('#evidenceCheck a');await p.waitForSelector('#sample[data-sample="mildew"]');
   await tap('[data-case="6"]');await solve('downy');
   await tap('#evidenceCheck a');await p.waitForSelector('#sample[data-sample="mildew"]');
   assert(await p.isHidden('#explain'));
   await fit();assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','seven pairs, keyboard, normal reference, shared orbit, reset, hints, evidence and restore');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
