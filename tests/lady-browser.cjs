const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const sw=process.argv.includes('software'),web=process.argv.includes('web');
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[sw?'--disable-webgl':'--enable-unsafe-swiftshader']});
 try{
   const url=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   for(const w of [1280,sw?320:375]){
     const touch=w<600,errors=[];
     const p=await b.newPage({viewport:{width:w,height:842},hasTouch:touch,isMobile:touch});
     p.on('pageerror',e=>errors.push(e.message));
     if(!web)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
     p.setDefaultTimeout(11000);
     const click=sel=>touch?p.locator(sel).first().tap():p.locator(sel).first().click();
     const see=async(sel,t)=>assert((await p.innerText(sel)).includes(t),sel+' '+await p.innerText(sel));
     await p.goto(url+'#health-aphid');await click('a[href="#ladybird"]');
     const canvas=p.locator('#ladyCanvas');
     await canvas.waitFor();
     await p.fill('#guess','幼虫的背上会有七个斑点吗？');
     await click('[data-part="叶片"]');
     await see('#ladyFeedback','这里是叶片');
     await click('#ladyClue');
     await click('[data-part="卵粒"]');
     await click('#ladyNext');
     await p.waitForSelector('#ladyCanvas[data-animal="larva"]');
     await canvas.press('Space');await canvas.press('Space');await canvas.press('Space');
     await see('#ladyPart','第三对足');
     assert(await p.isHidden('#ladySave'));
     await canvas.press('Enter');await see('#ladyFeedback','找到了');
     await click('#ladySave');
     await p.locator('#ladySlide').press('ArrowRight');
     await click('#ladyTurn');
     await click('[data-part="附着处"]');await see('#ladyFeedback','腹部');
     await click('#ladyNext');
     await p.waitForSelector('#ladyCanvas[data-animal="adult"][data-angle="0.00"]');
     await canvas.evaluate(el=>el.scrollIntoView({block:'center'}));
     const r=await canvas.boundingBox(),scale=Math.min(r.width,r.height)/3.56;
     const x=r.width/2,y=r.height/2-(.37-.07)*scale;
     if(touch){
       const cd=await p.context().newCDPSession(p);
       const finger=(id,offset)=>({id,x:r.x+x+offset,y:r.y+y});
       const send=(type,...touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
       await send('touchStart',finger(1,0));
       await send('touchMove',finger(1,20));
       await send('touchStart',finger(1,20),finger(2,-30));
       await send('touchMove',finger(1,32),finger(2,-60));
       await send('touchEnd');
       await p.waitForSelector('#ladyCanvas[data-angle="-0.38"]');
       assert(await p.isHidden('#ladySave'));
       await click('#ladyReset');
       await p.waitForSelector('#ladyCanvas[data-angle="0.00"]');
       await canvas.tap({position:{x,y}});
     }else{
       await canvas.hover({position:{x,y}});
       await see('#ladyPart','中间斑');
       assert(await p.isHidden('#ladySave'));
       await canvas.click({position:{x,y}});
     }
     await see('#ladyFeedback','找到了');await see('#ladyProgress','4 / 4');
     await click('#ladySave');
     await click('#ladyQuiz [data-choice="1"]');await see('#ladyQuiz .answer','捕食蚜虫');
     await click('.legSources summary');assert.equal(await p.locator('#ladyRefs a').count(),3);
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     await p.reload();await canvas.waitFor();
     await see('#ladyProgress','4 / 4');assert.equal(await p.locator('.evidence').count(),2);
     await p.fill('#finding','幼虫三对足，成虫鞘翅上有斑点。');
     await p.fill('#next','其他瓢虫的幼虫长什么样？');
     await click('#finish');
     await click('nav a[href="#notes"]');
     await p.getByText('七星瓢虫',{exact:false}).first().waitFor();
     assert.deepEqual(errors,[]);
     console.log('PASS',w,web?'web':'offline',sw?'software':'GPU','4 stages, geometry picking, keyboard, journal');
     await p.close();
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
