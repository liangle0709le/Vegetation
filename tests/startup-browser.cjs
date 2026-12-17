// Sum decoded HTTP response bodies. This does not measure network transfer size or elapsed time.
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
try{
 for(const [route,selectors] of [['atlas.html#wheat',['#directory button','#wheat[data-ready]']],['atlas.html?find=pollen#cucumber',['#directory button','#wheat[data-ready]']],['#trial-tomato',['#designCrop']],['#lab',['#challenge']],['#notes',['.records']]]){
  const p=await b.newPage(),res=[];
  p.on('response',r=>res.push(r));
  await p.goto((process.env.SCHOOL_URL||'http://127.0.0.1:4174/')+route,{waitUntil:'commit'});
  for(const s of selectors)await p.waitForSelector(s);
  await p.waitForLoadState('networkidle');
  const items=await Promise.all(res.map(async r=>[r.url().split('/').at(-1).split('?')[0],(await r.body()).length]));
  const bytes=rows=>rows.reduce((s,v)=>s+v[1],0);
  console.log(route,bytes(items),bytes(items.filter(([n])=>n.endsWith('.js'))),items.filter(x=>x[1]>80000));
  await p.close();
 }
}finally{await b.close()}
})()
