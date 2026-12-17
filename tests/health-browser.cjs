const assert=require('node:assert/strict');
const {cases,decisions,evidencePairs}=require('../src/school/healthData.js');
module.exports=async function inspect(p,click,w){
 await click('.books a[href="#health"]');
 const caseCanvas=p.locator('#sample');
 await p.waitForSelector('#sample[data-view]');
 assert.equal(await p.locator('[data-case]').count(),7);
 for(const [i,s] of cases.entries()){
   await click('[data-case="'+i+'"]');
   assert.equal(await caseCanvas.getAttribute('data-sample'),s.id);
   await click('[data-face="all"]');
   await p.waitForSelector('#sample[data-view="all"]');
   await click('[data-face="'+(['叶背','果实'].includes(s.part)?'back':'front')+'"]');
   await p.locator('#magnification').press('End');
   await p.waitForTimeout(130);
   const scenario=await caseCanvas.screenshot();
   await click('#control');
   assert(await p.locator('[data-sign]').first().isDisabled());
   await p.waitForTimeout(130);
   assert(!scenario.equals(await caseCanvas.screenshot()),s.name+' control');
   await click('#control');
   const choice=p.locator('[data-sign]').filter({hasText:s.sign});
   const wrong=(await choice.getAttribute('data-sign'))==='0'?1:0;
   await click('[data-sign="'+wrong+'"]');
   assert(await p.isHidden('#conclusion'));
   await choice.click();
   await click('#control');
   assert(await p.isDisabled('[data-identify="0"]'));
   assert(await p.isHidden('#conclusion'));
   await click('#control');
   await p.locator('[data-identify]').filter({hasText:s.name}).click();
   assert((await p.innerText('#explain')).includes(s.group));
   assert.equal(await p.locator('#refs a').count(),s.refs.length);
   await click('#control');
   assert(await p.isDisabled('#saveSign'));
   assert(await p.isHidden('#explain'));
   await click('#control');
   assert(await p.isDisabled('#saveSign'));
   await p.locator('#evidenceCheck [data-choice]').filter({hasText:evidencePairs[s.id][0]}).click();
   assert(await p.isEnabled('#saveSign'));
   await click('#control');assert(await p.isDisabled('#saveSign'));
   await click('#control');assert(await p.isEnabled('#saveSign'));
   if(i===0||i===3)await click('#saveSign');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+' overflow '+s.name);
 }
 assert((await p.innerText('#progress')).includes('7 / 7'));
 assert.equal(await p.locator('#note .evidence').count(),2);
 await click('#forward');
 await p.waitForSelector('#check0');
 for(const [n,field] of [[1,2],[2,0],[3,1]]){
   await click('[data-site="'+n+'"]');
   assert.equal(await p.locator('.beds canvas').count(),4);
   await click('[data-patrol="'+field+'"]');
   assert(await p.locator('#patrolResult a').isVisible());
 }
 assert((await p.innerText('#patrolCount')).includes('三处'));
 for(const [i,s] of decisions.entries()){
   await click('#check'+i+' [data-choice="'+s.answer+'"]');
   assert((await p.innerText('#check'+i+' .answer')).includes('判断有依据'));
 }
 await click('.pairs a');
 await p.waitForSelector('#sample[data-sample="mildew"]');
 await p.reload();await p.waitForSelector('#sample[data-sample="mildew"]');
 assert((await p.innerText('#progress')).includes('7 / 7'));
 console.log('PASS',w,'7 samples, controls, decisions and journal');
};
