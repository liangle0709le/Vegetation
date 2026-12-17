// Exercise the student's real crop field and phase selector. Confirm the canvas
// contains a plant, not just the bed. No measurements are pre-filled.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const {labels}=await import('../src/atlas/directory.js');
 const {schedules}=await import('../src/atlas/stages.js');
 const {criterion}=await import('../src/atlas/criteria.js');
 const web=process.argv.includes('web');
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:web?['--enable-unsafe-swiftshader']:['--disable-webgl']});
 try{
   const p=await b.newPage({viewport:{width:1240,height:920}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',d=>d.accept());
   const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
   await p.goto(home+'#field');
   await p.waitForSelector('#crop');
   assert.equal(await p.locator('#potCrops option').count(),40);
   let n=0;
   for(const [id,name] of Object.entries(labels)){
     await p.fill('#crop',name);await p.locator('#crop').blur();
     await p.locator('#rows input').first().fill('1');
     const steps=schedules[id].stages;
     assert.equal(await p.locator('#phase0 option').count(),steps.length+1);
     for(const [index,s] of steps.entries()){
       await p.selectOption('#phase0',s.key);
       const model=id+':'+index;
       await p.waitForSelector('#potModels canvas[data-model="'+model+'"]');
       assert.equal(await p.innerText('#cue0'),s.note,model);
       assert.equal(await p.locator('#potSources p a').nth(index).getAttribute('href'),criterion(id,index).url);
       assert.equal(await p.innerText('#read0'),'未测');
       const changed=await p.locator('#potModels .beds').evaluate(el=>{
         const pixels=[...el.querySelectorAll('canvas')].map(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data);
         let diff=0;
         for(let i=0;i<pixels[0].length;i+=4)if(Math.abs(pixels[0][i+1]-pixels[1][i+1])>10)diff++;
         return diff;
       });
       assert(changed>60,model+' differs from empty bed at only '+changed+' pixels');
       n++;
     }
   }
   assert.equal(n,224);assert.deepEqual(errors,[]);
   console.log('PASS',web?'web':'offline','40 crops, 224 selected models, cues, non-empty images and source links');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
