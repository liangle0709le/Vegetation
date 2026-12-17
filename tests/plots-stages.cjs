// Exercise every lesson slider stop against the current atlas. Verify the
// rendered pixels too: a label change alone must not count as a stage change.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const web=process.argv.includes('web');
 const {groups,labels}=await import('../src/atlas/directory.js');
 const {schedules}=await import('../src/atlas/stages.js');
 const {criterion}=await import('../src/atlas/criteria.js');
 const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
   const p=await browser.newPage({viewport:{width:web?1280:375,height:850},serviceWorkers:'block'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400||!web&&/^https?:/.test(r.url()))errors.push(r.url())});
   await p.goto(home+'#plots-wheat');await p.waitForSelector('.beds canvas[data-model="wheat:6"]');
   let count=0;
   for(const id of groups.flat()){
     await p.selectOption('#species',id);
     const stages=schedules[id].stages;
     assert.equal(await p.getAttribute('#phase','max'),String(stages.length-1));
     let previous;
     for(const [i] of stages.entries()){
       const ref=criterion(id,i);
       const key=id+':'+i;
       // "Home" will not dispatch an event when the thumb already reads zero.
       if(i===0)await p.click('#prev');else await p.locator('#phase').press('ArrowRight');
       await p.waitForFunction(k=>[...document.querySelectorAll('.beds canvas')].every(c=>c.dataset.model===k),key);
       const result=await p.evaluate(()=>{
         const get=id=>document.getElementById(id);
         return [...document.querySelectorAll('.beds canvas')].map((c,j)=>{
           const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
           let hash=2166136261,opaque=0;
           for(let n=0;n<pixels.length;n+=4){
             if(pixels[n+3])opaque++;
             hash=Math.imul(hash^((pixels[n]<<16)|(pixels[n+1]<<8)|pixels[n+2]),16777619);
           }
           const ref=get('ref'+j).querySelector('a');
           return {hash,opaque,heading:c.nextElementSibling.textContent,
             crop:get('species'+j).value,stage:get('phase'+j).value,sign:get('sign'+j).textContent,
             link:ref.getAttribute('href'),citation:ref.textContent,atlas:get('inspect'+j).href};
         });
       });
       assert.equal(result.length,4);
       for(const bed of result){
         assert.equal(bed.crop,id);assert.equal(bed.stage,String(i));
         assert.equal(bed.sign,ref.note);assert.equal(bed.link,ref.url);
         assert(bed.citation.startsWith(ref.citation));assert(bed.heading.includes(labels[id]+' · '+ref.label));
         assert(bed.atlas.endsWith('?stage='+ref.key+'#'+id));
         assert(bed.opaque>1000,key);assert.equal(bed.hash,result[0].hash,key);
       }
       assert.notEqual(result[0].hash,previous,'Unchanged stage '+key);
       previous=result[0].hash;count++;
     }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',web?'web':'offline',groups.flat().length,'crops',count,'stages',count*4,'bed checks');
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1000));process.exitCode=1});
