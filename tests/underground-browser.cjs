const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const base=process.env.SCHOOL_URL||'http://127.0.0.1:4174/';
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1360,height:860}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(17000);
  await p.goto(base+'classic.html');
  await p.waitForSelector('canvas[data-plot-0][data-plot-1][data-plot-2][data-plot-3]');
  const click=async name=>p.getByRole('button',{name}).click();
  const shot=async name=>{if(process.env.SNAP_DIR)await p.screenshot({path:path.join(process.env.SNAP_DIR,name+'.png')})};
  for(const width of [1360,375]){
    const mobile=width===375;
    if(mobile){
      await p.setViewportSize({width,height:812});
      await p.click('.mobile-tools-toggle');
    }
    await click(/趣味剧本/);
    if(mobile)await shot('menu-mobile');
    await click(/地下长的都是根吗/);
    await p.waitForSelector('canvas[data-plot-0="potato-4"][data-plot-1="carrot-3"][data-plot-2="peanut-5"][data-plot-3="radish-3"]');
    await p.waitForSelector('[data-bed="3"]');
    await p.waitForTimeout(2300);
    await shot('beds-'+width);
    await p.waitForFunction(()=>Array.from(document.querySelectorAll('[data-bed]')).every(node=>{
      const box=node.getBoundingClientRect();
      return box.left>0&&box.right<=innerWidth&&document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===node;
    }));
    assert.equal(await p.locator('[data-bed]').count(),4);
    assert.equal(await p.locator('[data-bed] small').count(),4);
    if(mobile)await p.click('[aria-controls="calendar-panel"]');
    await click(/^四田对照$/);
    const ids=['potato','carrot','peanut','radish'];
    for(const [i,id] of ids.entries()){
      const item=p.locator('[data-organ="'+id+'"]');
      const answer=['块茎','肉质根','荚果','肉质根'][i];
      await item.getByRole('button',{name:i===0?'荚果':'块茎'}).click();
      assert.match(await item.getByRole('status').innerText(),/再看/);
      await item.getByRole('button',{name:answer}).click();
      assert.match(await item.getByRole('status').innerText(),/答对了/);
      assert.match(await item.locator('a').getAttribute('href'),/^https:\/\/plants\.ces\.ncsu\.edu\/plants\//);
    }
    await shot('answers-'+width);
    await p.keyboard.press('Escape');
    if(mobile)await p.click('[aria-controls="calendar-panel"]');
    await p.click('[data-bed="0"]');
    await p.waitForSelector('[data-lift][aria-pressed=true]');
    await p.click('[data-lift]');
    await p.waitForSelector('canvas[data-lift-0="0"]');
    await click(/恢复上次田块设置/);
    await p.waitForSelector('canvas[data-plot-0="maize-5"]');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'underground, visible four labels, 4 questions, plot focus and restore');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
