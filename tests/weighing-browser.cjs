const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const web=process.argv.includes('web');
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.join(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
  for(const width of [1280,320,375]){
   const p=await browser.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   p.setDefaultTimeout(12500);
   const click=sel=>width<500?p.locator(sel).first().tap():p.locator(sel).first().click();
   const pin=s=>'#samplePins [data-sample="'+s+'"]';
   const see=async(sel,re)=>assert.match(await p.innerText(sel),re);
   const snap=async name=>{
     if(process.env.SNAP_DIR)await p.locator('#farm').screenshot({path:path.join(process.env.SNAP_DIR,'weigh-'+width+'-'+name+'.png')});
   };
   await p.goto(home+'#lettuce');await p.fill('#guess','同宽的生菜一样重吗？');
   await click('#sameWidth');
   await see('#weighPanel',/30.00[\s\S]*30.00/);assert(!(await p.innerText('#weighPanel')).includes('311.62'));
   assert.equal(await p.locator('#samplePins button').count(),6);
   await click('[data-weigh="2"]');await see('#weighPanel',/311.62[\s\S]*300.01[\s\S]*11.61/);
   await see('#weighPanel',/L3 比 R4 重 11.61 克/);
   await snap('result');
   await click('#pinToggle');assert(await p.isHidden('#samplePins'));
   await see('#weighPanel',/311.62/);
   await click('#pinToggle');assert(await p.isVisible('#samplePins'));
   await click('#weighSave');await see('#note',/Image168.*Image169.*11.61/);
   await click('#newPair');await click(pin('L1'));await click(pin('R6'));await click('[data-weigh="0"]');
   await see('#weighPanel',/猜对了.*更轻/);
   const first=await p.locator(pin('L1')).getAttribute('style');
   await p.locator('.weighStage').scrollIntoViewIfNeeded();
   const rect=await p.locator('.weighStage').boundingBox();
   const x=rect.x+rect.width*.18,y=rect.y+rect.height*.9;
   await p.mouse.move(x,y);await p.mouse.down();
   for(const delta of [35,60,87,105]){
     await p.mouse.move(x+delta,y);
     await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
     assert(await p.evaluate(()=>{
       const list=[...document.querySelectorAll('#samplePins button')].map(el=>el.getBoundingClientRect());
       return list.every((a,i)=>list.slice(i+1).every(b=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top));
     }),'overlapping labels at '+width+'px');
   }
   await p.mouse.up();
   assert.notEqual(await p.locator(pin('L1')).getAttribute('style'),first);
   await see('#weighPanel',/猜对了/);await snap('turned');
   await click('#earlier');assert.equal(await p.locator('[data-weigh]').count(),0);
   await click(pin('L2'));await p.selectOption('#house1','307');
   assert.equal(await p.locator('#samplePins [aria-pressed="true"]').count(),0);
   await click('#sameWidth');await click('#later');assert(await p.isHidden('#weighPanel'));
   assert.equal(await p.locator('#samplePins button').count(),0);
   await click('#allFarm');await click('#exampleWeek');await click('.beds button');
   await click(pin('L1'));await click(pin('R4'));await see('#weighPanel',/31.50[\s\S]*34.50/);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.reload();await see('#note',/Image168.*Image169/);
   await p.fill('#finding','不能只按冠幅判断鲜重。');await p.fill('#next','下一对是否也这样？');
   await click('#finish');await see('.records',/304 室.*Image168.*Image169.*11.61/);
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,web?'web':'offline','paired sample predictions, rotation, resets and evidence');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,730));process.exitCode=1});
