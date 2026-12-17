// Regenerate a two-page classroom activity from the shipped observation subset
// and two real renders of the plots, keeping the handout usable without Wi-Fi.
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {source,stationOptions,timeline,results,short} from '../src/school/phenology.js';
const folder=resolve(process.argv[2]||'classroom');
const season=timeline('wheat',stationOptions('wheat').slice(0,4).map(([s])=>s));
const heading=results(season,18).observations;
const [a,b,c]=heading;
if(a.at-b.at!==9||c.at-a.at!==3||a.offset-c.offset!==12||season.fields[0].points[0].date!==season.fields[1].points[0].date)
 throw Error('Review teaching questions for new data');
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:2});
 await page.goto(pathToFileURL(resolve(folder,'School.html')).href+'#seasons-wheat');
 await page.waitForSelector('.beds canvas[data-model="wheat:3"]');
 if(await page.textContent('#seasonNow')!=='2025/05/17')throw Error('Unexpected observation date');
 const shots=[];
 for(const [i,index] of [2,3].entries()){
   const plot=page.locator('.beds button').nth(i);
   if(await plot.locator('canvas').getAttribute('data-model')!=='wheat:'+index)throw Error('Check plot '+i);
   shots.push('data:image/png;base64,'+(await plot.screenshot()).toString('base64'));
 }
 const header=(label,page)=>`<header><b>数字农田　/　四地物候</b><span>${label}　　 ${page} / 2</span></header>`;
 const title=(n,label)=>`<h2><em>${n}</em>${label}</h2>`;
 const rule='<div class="line"></div>';
 const table=(ans=false)=>`<table><thead><tr><th>观察站</th><th>播种记录（2024）</th><th>抽穗记录（2025）</th><th>间隔天数</th></tr></thead><tbody>${season.fields.map((f,i)=>`<tr><th>${f.letter}　${f.station}</th><td>${short(f.points[0].date)}</td><td>${short(heading[i].date)}</td><td>${ans||i>=2?heading[i].offset:''}</td></tr>`).join('')}</tbody></table>`;
 const footer=`<footer>资料取自德国气象局 DWD 气候数据中心年度物候观察 v007（2026 年 12 月 14 日摘录）。对象 202 为冬小麦。<br><a href="${source.crops.wheat.file}">观察记录</a>　<a href="${source.crops.wheat.definitions}">阶段定义</a>　<a href="${source.license}">CC BY 4.0</a>　已选取记录、翻译并计算日期差。图中植株为数字农田三维示意。</footer>`;
 const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>四地物候 · 冬小麦探究单</title><style>
 @page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;background:#e6ede8;font:11pt/1.58 "Microsoft YaHei",sans-serif;color:#183d32}section{position:relative;width:210mm;height:297mm;margin:auto;background:white;break-after:page;padding:13mm 16mm 0}section:last-child{break-after:auto}
 header,aside{display:flex;justify-content:space-between;align-items:center}header{font-size:10pt;letter-spacing:.5pt;border-bottom:2px solid #18513e;padding-bottom:2mm}
 h1{font:bold 21pt/1.4 SimSun,serif;margin:5mm 0 2mm}h2{font-size:13pt;margin:4.6mm 0 1.6mm;display:flex;gap:2.5mm;align-items:center}em{font:700 12pt Arial;color:#985212}
 p{margin:1.5mm 0}.line{border-bottom:1px solid #718c7f;height:8mm}.pics{display:flex;gap:4mm}.pics img{width:67mm;height:auto;object-fit:contain}.pics p{font-size:10pt;margin:0}.pics span{flex:1}
 small,footer{font-size:9pt;color:#476453}footer{position:absolute;bottom:11mm;left:16mm;right:16mm;border-top:1px solid #8ba597;padding-top:2mm}a{color:inherit}
 table{width:100%;border-collapse:collapse;text-align:center;font-size:10.5pt;font-variant-numeric:tabular-nums}th,td{border:1px solid #9bb0a4;padding:1.8mm 0}thead{background:#e5f1e4}strong{color:#8c4e12}
 .guide{background:#edf4e9;border-left:3px solid #397355;padding:3mm 4mm;margin:3mm 0}
 .lane{display:grid;grid-template-columns:13mm 1fr 22mm;gap:4mm;align-items:center;margin:2mm 0;font-size:10pt}.lane i{display:block;height:3.4mm;background:#408568}.lane:nth-child(odd) i{background:#946229}
 @media print{body{background:white;print-color-adjust:exact}}
 </style>
 <section>${header('学生探究单',1)}
 <h1>同一天播种，会同一天抽穗吗？</h1>
 <aside>姓名　　　　　　　　　小组　　　　　　<span>日期　　　　　　　</span></aside>
 ${title('01','先猜一猜')}
 <p>两个地方都种冬小麦，播种记录在同一天。我猜它们会</p>${rule}
 ${title('02','看麦穗，找证据')}
 <div class="pics"><img src="${shots[0]}" alt="A 站记录示意"><img src="${shots[1]}" alt="B 站记录示意"><span><p><b>2025 年 5 月 17 日</b></p><p>在图上圈出露出叶鞘的麦穗。哪一站当天有新记录？</p><p>● 当天有记录，其他画面保留上次记录。</p></span></div>
 <p>A 站画面的记录日期是　　　　月　　　　日。仅凭这张图，能确定 A 站当天每一株的样子吗？</p>${rule}
 ${title('03','读四个站的记录')}
 ${table()}
 <small>日期按月 / 日表示。间隔天数从播种当天的 0 天算起。B 站到抽穗经过 229 天。</small>
 <p>填好空格。A、B 两站中，　　　　站先记录到抽穗，两站相差　　　　天。</p>
 ${title('04','换一种比法')}
 <p>比较 A、C 两站。哪一站先记录到抽穗？哪一站从播种到抽穗用时更短？写出两组数字说明。</p>${rule}${rule}
 ${footer}</section>
 <section>${header('教师参考页',2)}
 <h1>把“日期早”和“用时短”分开</h1>
 <div class="guide"><b>课堂目标</b>　学生能从记录中读出两个日期，计算差值，并说明还需要哪些证据才能解释差异。小学高年级可先做第 1 至 3 题，初中可追加换站验证。</div>
 ${title('01','打开四地物候，选冬小麦')}
 <p>先让学生找出穗尖。DWD 的抽穗记录指约一半麦秆的穗尖从叶鞘侧面露出。图中 B 站在 5 月 17 日有抽穗记录，A 站保留 4 月 16 日的拔节画面。没有新记录时，不能从旧画面断定当天每株的状态。</p>
 ${title('02','核对日期和计算')}
 ${table(true)}
 <p><strong>A 与 B</strong>　两站都在 9 月 30 日记录播种。B 站 5 月 17 日记录抽穗，早于 A 站的 5 月 26 日。差值为 9 天，因此 A 站的间隔为 229 ＋ 9 ＝ 238 天。</p>
 ${title('03','切到播种后相同天数')}
 <div>${heading.map((p,i)=>`<div class="lane"><b>${'ABCD'[i]} 站</b><i style="width:${p.offset/250*100}%"></i><span>${p.offset} 天</span></div>`).join('')}</div>
 <small>各条从 0 天开始，满格为 250 天。长度表示两次记录之间的日历天数。</small>
 <p><strong>A 与 C</strong>　A 站的抽穗日期早 3 天。C 站播种晚 15 天，间隔却短 12 天。问学生为什么两种排序可以同时成立。</p>
 ${title('04','换站验证')}
 <p>进入“四站观察”，换一个站，写下猜想再比较。请学生把证据存入观察本，并说出还想查什么。站点代表观察区，未控制天气、品种、土壤和管理条件，不能仅凭日期把差异归因于气温。</p>
 ${footer}</section></html>`;
 await page.setContent(html);
 await page.emulateMedia({media:'print'});
 await page.evaluate(()=>document.fonts.ready);
 const clear=await page.evaluate(()=>[...document.querySelectorAll('section')].map(s=>{
  const foot=s.querySelector('footer');
  return foot.getBoundingClientRect().top-foot.previousElementSibling.getBoundingClientRect().bottom;
 }));
 if(Math.min(...clear)<5)throw Error('Check footer clearance '+clear);
 await writeFile(resolve(folder,'Phenology-sheet.html'),html);
 await page.pdf({path:resolve(folder,'Phenology-sheet.pdf'),preferCSSPageSize:true,printBackground:true,tagged:true});
 console.log('Worksheet footer clearance, px',clear);
}finally{await browser.close()}
