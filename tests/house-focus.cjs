const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const web=process.argv.includes('web');
(async()=>{
 const {houses}=await import('../src/atlas/houses.js');
 const url=web?process.env.SCHOOL_URL+'facilities.html':pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','Facilities.html')).href;
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  const p=await b.newPage({viewport:web?{width:1280,height:800}:{width:320,height:640},hasTouch:!web,isMobile:!web,offline:!web});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(18000);
  const click=s=>web?p.click(s):p.tap(s);
  const press=k=>p.keyboard.press(k);
  const image=async()=>{
    await p.mouse.move(1,1);
    await p.focus('#expand');
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    return p.locator('canvas').screenshot();
  };
  let count=0;
  for(const [id,item] of Object.entries(houses)){
   await p.goto(url+'#'+id);
   await p.waitForSelector('canvas[data-ready="'+id+'"]');
   await p.focus('#expand');await press('Enter');
   assert.equal(await p.getAttribute('#room','aria-modal'),'true');
   await p.focus('#parts button:last-child');await press('Tab');
   assert(await p.evaluate(()=>document.activeElement===document.querySelector('canvas')));
   await press('Shift+Tab');
   assert(await p.evaluate(()=>document.activeElement===document.querySelector('#parts button:last-child')));
   const keys=Object.keys(item[5]);
   for(const key of keys){
    const sel='#parts [data-key="'+key+'"]';
    await click(sel);
    assert.equal(await p.innerText('#partRef b'),item[5][key][0]);
    assert.equal(await p.innerText('#partRef .partInfo'),item[5][key][1]);
    assert.equal(await p.getAttribute(sel,'aria-pressed'),'true');
    assert(await p.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect(),t=box('#partRef'),part=box('#parts [aria-pressed=true]');
      return box('#stage').bottom<=t.top&&t.bottom<=box('#dock').top+1&&box('#stage').height>120&&
       part.top>=box('#dock').top-1&&part.bottom<=box('#dock').bottom+1&&document.documentElement.scrollWidth<=innerWidth+1;
    }),id+'/'+key);
    if(process.env.HOUSE_SHOT&&key==='lettuce')await p.screenshot({path:process.env.HOUSE_SHOT});
    count++;
   }
   await press('Escape');
   assert(await p.evaluate(()=>document.activeElement.id==='expand'&&!document.querySelector('#types').inert));
   assert.equal(await p.innerText('#partRef b'),item[5][keys.at(-1)][0]);
   await p.focus('canvas');await press('Home');
   assert(await p.isHidden('#partRef'));
   if(id==='solar'){
     const original=await image();
     await p.focus('canvas');await press('ArrowLeft');await press('ArrowUp');await press('+');
     const moved=await image();
     assert(!moved.equals(original));
     await click('#expand');await press('Escape');
     const restored=await image();
     if(process.env.HOUSE_COMPARE){
       const fs=require('node:fs');
       fs.writeFileSync(process.env.HOUSE_COMPARE+'-before.png',moved);
       fs.writeFileSync(process.env.HOUSE_COMPARE+'-after.png',restored);
     }
     assert(restored.equals(moved),'camera changed across expand and close');
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',web?'web':'offline',count,'house components, keyboard focus and camera restoration');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
