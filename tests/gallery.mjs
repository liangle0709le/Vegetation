import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {additions} from '../src/atlas/galleryData.js';
import {houses} from '../src/atlas/houses.js';
mkdirSync('checks',{recursive:true});
const server=process.env.SCHOOL_URL?null:await preview({preview:{host:'127.0.0.1',port:4587}});
const url=process.env.SCHOOL_URL||server.resolvedUrls.local[0],file=url.startsWith('file:');
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage(),errors=[];
 p.setDefaultTimeout(35000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,200))});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const open=(name,id)=>p.goto(new URL((file?name:name.toLowerCase())+'.html#'+id,url).href);
 for(const width of [1280,375]){
  await p.setViewportSize({width,height:940});
  const check=async id=>{
   await p.waitForTimeout(260);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflow');
   if(width===1280)await p.locator('canvas').first().screenshot({path:'checks/'+id+'.png'});
   console.log(id,width);
  };
  for(const [id,{plan,article,tasks}] of Object.entries(additions)){
   await open('Atlas',id);
   await p.waitForSelector('#wheat[data-crop="'+id+'"]');
   await p.locator('#photo img').evaluate(i=>i.decode());
   assert.equal(await p.locator('h1').first().textContent(),article.name);
   assert.equal(await p.locator('#stops button').count(),plan.stages.length);
   for(const [i,{key,label}] of plan.stages.entries()){
    await p.locator('#stops button').nth(i).click();
    await p.waitForSelector('#wheat[data-phase="'+label+'"]');
    for(const [,part] of tasks.filter(t=>t[0]===key)){
     await p.getByRole('button',{name:part,exact:true}).first().click({timeout:3500});
     await p.locator('#stops button').nth(i===0?1:0).click();
     await p.locator('#stops button').nth(i).click();
     await p.waitForSelector('#wheat[data-phase="'+label+'"]');
    }
   }
   await check(id);
   if(id==='sweetpotato'){
    await p.locator('#relatedCrop').click();
    await p.waitForSelector('#wheat[data-crop="potato"][data-phase="膨大"]');
    await p.locator('#relatedCrop').click();
    await p.waitForSelector('#wheat[data-crop="sweetpotato"][data-phase="收获"]');
   }
  }
  for(const id of ['raised-bed','tomato-cage','wick-pot','low-tunnel','shade-net','drip']){
   await open('Facilities',id);
   await p.waitForSelector('canvas[data-ready="'+id+'"]');
   assert.equal(await p.locator('#guide> *').count(),Object.keys(houses[id][5]).length);
   for(const i of [1,2,0]){
    await p.locator('#modes button').nth(i).click();
    if(i===1&&width===1280&&id==='wick-pot')await p.locator('canvas').screenshot({path:'checks/section.png'});
   }
   for(const key of Object.keys(houses[id][5])){
    const b=p.locator(width>950?'#guide [data-key="'+key+'"] button':'#parts button[data-key="'+key+'"]');
    await b.click();
    assert.equal(await p.locator('#partRef b').innerText(),houses[id][5][key][0]);
    await b.click();
   }
   await check(id);
  }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();server?.httpServer.close()}
