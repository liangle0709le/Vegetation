const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const web=process.argv.includes('web');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[web?'--enable-unsafe-swiftshader':'--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:web?1280:320,height:850},offline:!web,acceptDownloads:true,isMobile:!web,hasTouch:!web});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  const home=web?(process.env.SCHOOL_URL||'http://127.0.0.1:4174/'):pathToFileURL(path.resolve(process.env.SCHOOL_DIR||'classroom','School.html')).href;
  await p.goto(home+'#sow-lab');
  await p.click('[data-mode="1"]');
  await p.selectOption('#first','2');
  await p.selectOption('#second','3');
  const seek=n=>p.locator('#seek').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},n);
  const rows=()=>p.locator('#calc p').allTextContents();
  await seek(0);
  await p.locator('details:has(> #calc) > summary').click();
  assert.deepEqual((await rows()).map(t=>t.split(' · ')[0]),['C 田','D 田']);
  assert.ok((await rows()).every(t=>t.includes('未播种')&&!t.includes('积温')));
  assert.ok(await p.isDisabled('#take'));
  await seek(31);
  assert.match((await rows())[0],/2023-11-08.*第 1 天/);
  assert.match((await rows())[1],/未播种/);
  await seek(45);
  assert.ok(await p.isEnabled('#take'));
  assert.match((await rows())[1],/尚未达标/);
  await seek(144);
  assert.ok((await rows()).every(t=>t.includes('2024-02-29')&&t.includes('首次达标')));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.click('[data-mode="0"]');
  await seek(0);
  assert.match((await rows())[1],/2023-11-22.*第 1 天/);
  const waiting=p.waitForEvent('download');
  await p.click('#csv');
  const csv=fs.readFileSync(await (await waiting).path(),'utf8').trim().split('\r\n').map(s=>s.slice(1,-1).split('","'));
  assert.equal(csv.length,401);
  for(const field of ['C','D']){
    const list=csv.filter(row=>row[0]===field);
    assert.equal(list.length,100);
    const i=list.findIndex(row=>row[13]);
    assert.ok(i>0);
    assert.equal(list[i][13],list[i][2]);
    assert.ok(+list[i-1][12]<100&&+list[i][12]>=100);
    assert.equal(list.at(-1)[12],list[i][12]);
    assert.match(list[i][11],/pdf#page=14/);
    assert.match(list[i][16],/WheatDocumentation/);
    await seek(i);
    const text=(await rows())[field==='C'?0:1];
    assert.ok(text.includes(list[i][12]+' ℃·天')&&text.includes(Number(list[i][7]).toFixed(1)+' ℃·天'));
  }
  await p.click('#winterLesson summary');
  await p.click('#winterQuiz [data-choice="0"]');
  assert.match(await p.innerText('#winterQuiz .answer'),/再试试/);
  await p.click('#winterQuiz [data-choice="2"]');
  assert.match(await p.innerText('#winterQuiz .answer'),/1.6/);
  await p.click('#winterJump');
  assert.equal(await p.innerText('#current'),'2023-11-30');
  const cold=await p.locator('#winterRows p').allInnerTexts();
  assert.equal(cold.length,2);
  for(const [i,id] of ['C','D'].entries()){
   const row=csv.find(r=>r[0]===id&&r[2]==='2023-11-30');
   assert.equal(row[17],'是');
   assert.match(row[19],/10.7668/);
   assert.ok(cold[i].includes('其中 '+row[18]+' 天'));
   assert.match(cold[i],/今天在低温窗口内，积温增加 1.6/);
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await seek(31);
  assert.match(await p.innerText('#winterRows p:last-child'),/未播种/);
  await p.selectOption('#second','2');
  assert.equal((await rows()).length,1);
  assert.ok(await p.isDisabled('#take'));
  await p.click('#baseLesson summary');
  assert.match(await p.innerText('#baseRows .plot:last-child'),/未播种/);
  await p.click('#baseJump');
  assert.equal(await p.innerText('#current'),'2023-12-19');
  assert.match(await p.innerText('#baseToday'),/日均 0.6.*增加 0.6.*增加 0.0.*相差 0.6/);
  for(const [i,k] of [...'ABCD'].entries()){
   const row=csv.find(r=>r[0]===k&&r[2]==='2023-12-19');
   assert.equal(+row[20],0.6);
   assert.ok(+row[21]>+row[7]);
   assert.match(row[22],/pdf#page=15/);
   const text=await p.locator('#baseRows .plot').nth(i).innerText();
   assert.ok(text.includes(Number(row[21]).toFixed(1))&&text.includes(Number(row[7]).toFixed(1)));
  }
  await p.click('#baseQuiz [data-choice="0"]');
  assert.match(await p.innerText('#baseQuiz .answer'),/再想想/);
  await p.click('#baseQuiz [data-choice="1"]');
  assert.match(await p.innerText('#baseQuiz .answer'),/天气和麦苗都没变/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.goto(home+'#wheat');await p.click('[data-predict="0"]');
  await p.click('#baseLesson summary');await p.click('#baseJump');
  assert.match(await p.innerText('#baseToday'),/2023-12-19/);
  assert.deepEqual(errors,[]);
  console.log('PASS wheat',web?'web':'offline');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
