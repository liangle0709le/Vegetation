import {chromium} from 'playwright';
import {preview} from 'vite';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {lessons} from '../src/guideData.js';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const offline=process.argv.includes('offline'),width=offline?320:1280;
const host=offline?null:await preview({preview:{host:'127.0.0.1',port:4190}});
const base=offline?pathToFileURL(resolve(process.env.SCHOOL_DIR||'classroom')+'/').href:host.resolvedUrls.local[0];
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:[offline?'--disable-webgl':'--enable-unsafe-swiftshader']});
const errors=[],seen=new Set();
try{
 const page=await browser.newPage({viewport:{width,height:820},isMobile:offline,hasTouch:offline});
 page.setDefaultTimeout(6000);
 page.on('pageerror',e=>errors.push(e.message.slice(0,100)));
 if(offline)page.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
 const click=s=>offline?page.locator(s).tap():page.locator(s).click();

 for(const [key,title,where] of lessons){
  if(offline&&key==='classic')continue;
  const file=({atlas:'atlas',hunt:'atlas',facilities:'facilities',terms:'terms',classic:'classic'})[key];
  if(key.startsWith('trial-')||['report','record','quiz'].includes(key))continue;
  const url=base+(file?(offline?file[0].toUpperCase()+file.slice(1):file)+'.html'+(key==='hunt'?'?find=1#wheat':''):(offline?'School.html':'index.html')+'#'+key);
  try{
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForSelector('#how');
   if(!file)await page.waitForFunction(()=>document.querySelector('main h1,.sheet,.records')&&!document.querySelector('#retryLesson:not([hidden])'));
   await click('#how');await page.waitForSelector('#farmHelp[open]');
   assert(await page.evaluate(()=>document.querySelector('#helpDismiss').getBoundingClientRect().bottom<document.querySelector('#helpGo').getBoundingClientRect().top),'buttons overlap');
   assert.equal(await page.innerText('#helpTitle'),title);
   const check=async k=>{
    assert.equal(await page.locator('#farmHelp li').count(),3);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#farmHelp').scrollWidth<=document.querySelector('#farmHelp').clientWidth+1),'overflow');
    seen.add(k);
   };
   await check(key);
   if(key==='home'){
    const keys=await page.locator('#farmHelp option').evaluateAll(opts=>opts.map(o=>o.value));
    assert.deepEqual(keys,lessons.map(row=>row[0]).filter(k=>!offline||k!=='classic'));
    await page.selectOption('#farmHelp select','first');
    assert.equal(await page.innerText('#helpTitle'),'四田第一课');
    await click('#helpGo');await page.waitForSelector('#stepTitle');
    await page.goto(url);await page.waitForSelector('.hero');await click('#how');
   }
   if(['trial','atlas'].includes(key)){
    for(const id of await page.locator('#farmHelp option').evaluateAll(ns=>ns.map(n=>n.value))){
     await page.selectOption('#farmHelp select',id);
     assert.equal(await page.getAttribute('#farmHelp','data-lesson'),id);
     await check(id);
    }
    await page.selectOption('#farmHelp select',key);
   }
   if(process.env.SNAP_DIR&&['home','trial','atlas','terms','facilities','classic'].includes(key)){
    mkdirSync(process.env.SNAP_DIR,{recursive:true});
    await page.screenshot({path:resolve(process.env.SNAP_DIR,key+width+'.png')});
   }
   await click('#helpGo');
   if(!await page.locator('[data-guide-focus]').evaluateAll((ns,s)=>ns.some(n=>n.matches(s)),where))errors.push(key+' target '+where);
   await click('#how');await page.waitForSelector('#farmHelp[open]');await page.keyboard.press('Escape');await page.waitForSelector('#farmHelp',{state:'detached'});
  }catch(e){errors.push(key+' '+e.message.slice(0,100));await page.goto('about:blank')}

 }
 await page.goto(base+(offline?'School.html':'index.html')+'#home');await page.waitForSelector('.hero');
 await click('#how');await page.selectOption('#farmHelp select','atlas');await click('#helpGo');
 await page.waitForSelector('#directory button');await click('#how');
 assert.equal(await page.innerText('#helpTitle'),'作物图鉴');
 await click('#helpDismiss');await page.waitForSelector('#farmHelp',{state:'detached'});
 console.log(width,seen.size,'guides visited',errors);
 assert.equal(errors.length,0);assert.equal(seen.size,lessons.length-(offline?1:0));
}finally{await browser.close();host?.httpServer.close()}
