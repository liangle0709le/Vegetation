// Reopen both real course pages and compare each browser export with the file
// shipped for teachers. No downloads or network access outside the app.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--disable-webgl']});
 try{
  const page=await browser.newPage({acceptDownloads:true});
  page.setDefaultTimeout(15000);
  const base=path.resolve(process.env.SCHOOL_DIR||'classroom');
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  for(const [route,table,button,count] of [
    ['seed','Seed-emergence','seedCsv',72],
    ['frost','Fruit-frost','frostCsv',8],
    ['year','Rotation','rotationCSV',15],
    ['year','Solar-terms','termsCSV',72],
    ['bloom','Rapeseed','bloomCSV',8],
    ['plots-maize','Stage-sources','sourceTable',224],
    ['ladybird','Ladybird','ladyCsv',11],
    ['soil','Soil-water','soilCsv',6],
    ['water','Water-comparison','waterCsv',13],
    ['climate','Greenhouse-hours','roomCsv',936],
    ['solar','House-parts','houseCsv',52],
    ['green','Health-sources','exportHealth',24],
    ['seasons','Phenology','siteCsv',276],
    ['visits','Flower-visits','visitCSV',15],
    ['canopy','Wheat-canopy','canopyCsv',180],
    ['harvest','Wheat-harvest','earCsv',4],
    ['density','Maize-density','cornCsv',4],
    ['lettuce','Lettuce-samples','lettuceCsv',198],
    ['history','Maize-weeks','downloadYears',52],
    ['wheat','Atlas-tasks','taskExport',120],
    ['wheat','Photo-sources','photoExport',40],
    ['wheat','Varieties','varietyExport',40]
  ]){
    const file=route==='wheat'?'Atlas.html':route==='solar'?'Facilities.html':'School.html';
    await page.goto(pathToFileURL(path.join(base,file)).href+'#'+route);
    const target=page.locator('#'+button);
    await target.waitFor({state:'attached'});
    await target.evaluate(b=>{const panel=b.closest('details');if(panel)panel.open=true});
    if(route==='harvest')await page.click('[data-forecast="2"]');
    if(route==='density'){await page.click('[data-predict="0"]');await page.click('#revealCorn')}
    const event=page.waitForEvent('download');
    await target.click();
    const actual=fs.readFileSync(await (await event).path());
    assert.equal(actual.toString('utf8').split('\r\n').length,count+1,table);
    assert(actual.equals(fs.readFileSync(path.join(base,table+'.csv'))),table);
    console.log(table,count,'rows verified');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
