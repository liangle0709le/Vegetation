const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const cards=Object.values(require('../scripts/crop-notes.json'));
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined});
 try{
 for(const width of [320,1280]){
  const p=await browser.newPage({viewport:{width,height:740},offline:true});
  p.setDefaultTimeout(4000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(process.argv[2]).href);
  const answer=async(c,correct)=>{
    assert.equal(await p.innerText('h1'),c.prompt);
    assert(await p.isHidden('#next'));
    assert(await p.isHidden('#feedback'));
    await p.click(correct===c.answer?'#yes':'#no');
    assert.equal(await p.innerText('#feedback p'),c.fact);
    assert.equal(await p.getAttribute('#feedback a','href'),c.url);
    assert.equal((await p.innerText('#feedback strong')).startsWith('答对'),correct);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert(await p.isDisabled('#yes')&&await p.isDisabled('#no'));
    await p.click('#next');
  };
  for(const [i,c] of cards.entries())await answer(c,i%2===0);
  assert.equal(await p.innerText('h1'),'答对 5 / 10 题');
  assert.equal(await p.locator('li').count(),5);
  await p.click('#next');
  for(const c of cards.filter((_,i)=>i%2===1))await answer(c,true);
  assert.equal(await p.innerText('h1'),'答对 5 / 5 题');
  await p.click('#next');
  assert.equal(await p.innerText('#count'),'1 / 10');
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS offline',width);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
