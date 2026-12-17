import {dates,base,headingStudy,zeroBase,standard,terms,readings,readDay,colors,contrast,endIndex,weatherUrl,climateRef,shortDate,apsimRef,emergenceTarget,emergenceDetails} from './data.js';
import {mount,switcher,by,variables,options,quiz,link,picks,bindChoices,formText,links,csvFile} from './common.js';
import {draft,makeDraft,notebook,showNote,put,addEvidence} from './notebook.js';
import {winterSource,inWinterWindow,windowDays} from './winterWindow.js';
import {lineChart} from './chart.js';

const letters='ABCD';
const group=i=>letters[i]+' 田';
const unit='℃·天';
const modes=['相同播后天数','同一天'];
const label=s=>shortDate(s)+(standard.includes(s)?' · '+terms[standard.indexOf(s)]:'');
const question='冬小麦早播，积温一定更多吗？';
const teach='南京 · 2023 年 10 月至 2024 年 2 月';
export function wheat(lab){
 const d=lab&&draft('wheat')||makeDraft('wheat',{sows:[...standard],age:true,day:6,pair:[0,1],show:lab,zoom:true});
 const c=d.config;
 let timer,observer,view,ended=false;
 const max=()=>endIndex(c.sows,c.age);
 function save(){if(lab)put('wheat',d)}
 function stop(){
   clearInterval(timer);timer=null;
   if(by('play'))by('play').textContent='播放';
 }
 function cleanup(){stop();observer?.disconnect();view?.dispose();ended=true}
 function setup(){
   cleanup();ended=false;
   mount(lab?'lab':'roots',`${lab?'<a class="back" href="#lab">← 自主实验室</a>':switcher('wheat')}
    <div class="lead"><div class="eyebrow">${teach}</div><h1>${lab?'自己安排四块田的播期':question}</h1>
    <p>每天从日均温中减去 ${base} ℃，差值小于零就记零。逐日加起来，就是本课比较的<b>有效积温</b>。</p></div>
    ${variables('播种日期','同一种冬小麦、同一份南京气温记录','累计有效积温（℃·天）')}
    ${lab?formText('我的猜想','guess',d.guess,'我认为播后第几天，哪两块田的差距最大？为什么？'):''}
    <section class="paper experiment">
    <div class="row wrap"><h2>${lab?'选择播期':'四块麦田'}</h2><a href="${links.atlas}?stage=sprout#wheat">观察麦苗 ↗</a></div>
    <div id="farm"></div><div class="plots">${c.sows.map((s,i)=>`<div class="plot" style="--ink:${colors[i]}">
     <strong>${group(i)} <span class="trace line${i}"></span></strong>
     ${lab?`<select aria-label="${group(i)}播种日" id="sow${i}">${options(dates.slice(0,46).map((_,j)=>[j,label(j)]),s)}</select>`:`<div>${label(s)}播</div>`}
     <div id="plot${i}"></div></div>`).join('')}</div>
    <div id="predict" ${c.show?'hidden':''}><h3>都从播种当天开始数，前 7 天哪块田的积温最多？</h3>
    <div class="chips">${picks([...letters].map((_,i)=>group(i)),-1,'predict')}</div></div>
    <div id="results" ${c.show?'':'hidden'}>
     <div class="row wrap"><div class="chips" id="modes">${picks(modes,c.age?0:1,'mode')}</div>
     <div id="jump" class="chips"></div></div>
     <div class="axis"><b id="current"></b><span>积温（${unit}）</span></div>
     <div id="chart" class="chart"></div>
     <div class="scrub"><button id="play">播放</button><input type="range" min="0" aria-label="观察进度" id="seek"><button id="end">看终点</button></div>
     <p class="muted" id="scale"></p>
     <div class="formline"><span>比较</span><select id="first" aria-label="第一块田"></select>和<select id="second" aria-label="第二块田"></select><b id="delta"></b></div>
     <div id="why" class="guide"></div><div id="calendar"></div>
     <details><summary>这一天怎么算？</summary><div id="calc"></div>
     <p>曲线只累计日均温超过 ${base} ℃ 的部分。基温借用 ${link(climateRef+'#page=14','AGS2020 播种至抽穗的研究值（表 5）')}。</p>
     <p>出苗另算。按 ${link(apsimRef+'#page=5','APSIM-Wheat 式 4、7')}，用气温近似冠部温度。假设水分充足、播种当天萌发、播深 40 毫米，累计到 ${emergenceTarget} ℃·天即停止。这是课堂推演。</p><p>热量多不一定收成好。这里只有天气和播期，没有籽粒产量或株高的测量记录。</p></details>
     <details id="baseLesson"><summary>换个基温，麦苗就长快了吗？</summary>
      <p>把每天的起算温度从 ${base} ℃ 换成 0 ℃，低于起点仍记零。先猜猜，两种算法每天都会相差 ${base} ℃·天吗？</p>
      <button id="baseJump" type="button">找一个接近零度的日子</button>
      <p id="baseToday" class="guide"></p>
      <div id="baseRows" class="plots"></div>
      <small>南京 · 课堂试算，单位为 ℃·天。滑动上方时间轴可换日期。主图沿用 ${base} ℃，出苗推演也保持原样。</small>
      <div id="baseQuiz" class="check"></div>
      <p><b>论文里的小麦</b>　美国东南部的 AGS2020 从播种到抽穗平均用了 ${headingStudy.days} 天。同一批记录按 0 ℃ 起算，平均积温为 ${headingStudy.zeroHeat} ℃·天。按 ${headingStudy.base} ℃ 起算，为 ${headingStudy.estimatedHeat} ℃·天。这些平均值不能当作南京小麦的抽穗条件。</p>
      <small>Salazar-Gutierrez 等（2013） · ${link(climateRef+'#page=14','表 5 基温')} · ${link(climateRef+'#page=15','表 6 播种至抽穗')}</small>
     </details>
     <details id="winterLesson"><summary>冷天也能积温吗？</summary>
      <p>冬性小麦需要经历一段低温，才有条件转向开花。这个过程叫春化。我们用文献中的 0–5 ℃ 做观察窗口，数一数播种后有几天的日均气温在这个范围内。</p>
      <div id="winterRows"></div>
      <div class="check" id="winterQuiz"></div>
      <button id="winterJump" type="button"></button>
      <p>日均气温来自天气记录。天数可以不连续，不能据此判断小麦已完成春化。${link(winterSource,'乔巧等（2024）表 1 · 冬性小麦')}</p>
     </details>
     <div class="actions">${lab?'<button id="take" class="primary">记下证据 ＋</button><span role="status" id="taken"></span>':'<a id="copy" class="primary" href="#sow-lab">复制到自主实验室 →</a>'}<button id="csv">下载逐日表</button></div>
     ${lab?'':'<div class="check" id="check"></div>'}
    </div></section>
    ${lab?notebook():'<div class="follow row wrap"><a href="#roots">← 栽培方式</a><a href="#year">下一课 · 换茬时间 →</a></div>'}
    <details><summary>气温来源与计算方法</summary>
    <p>${link(weatherUrl,'Open-Meteo · ERA5 逐日气温')}，南京附近网格 32°N、118.75°E，北京时间日均温，覆盖 2023 年 10 月 8 日至 2024 年 2 月 29 日。${link('https://doi.org/10.1002/qj.3803','Hersbach 等（2020）')}，${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}。这是气象再分析数据，四田是课堂假设。</p>
    <p>${link(climateRef,'Salazar-Gutierrez 等（2013）表 5')}中 AGS2020 从播种至抽穗的估计基温为 ${base} ℃。课堂统一借用这一数值，未校准图鉴品种。${link('https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T2023c.txt','2023 年节气日期')}。播种当天记第 1 天。未播的日期不计入，也不记成 0。</p></details>`,'冬小麦播期');
   import('./farm.js').then(({farm})=>{
     if(ended)return;
     view=farm(by('farm'),()=>{stop();save()});
     view.update(c.show?readings(c.sows,c.age,c.day):[null,null,null,null]);
   }).catch(()=>{if(!ended)by('farm').textContent='三维田块暂不可用，仍可查看下方读数。'});
   if(lab){
     showNote(d);
     c.sows.forEach((s,i)=>by('sow'+i).onchange=e=>{
       stop();c.sows[i]=+e.target.value;
       c.day=Math.min(c.day,max());by('taken').textContent='';save();draw();
     });
     by('take').onclick=()=>{
       stop();
       const [a,b]=c.pair,values=readings(c.sows,c.age,c.day);
       const statement=i=>`${group(i)} ${dates[c.sows[i]]} 播，至 ${dates[values[i].at]} 共 ${values[i].count} 天，积温 ${values[i].heat.toFixed(1)} ${unit}`;
       addEvidence(d,`${teach}，同种冬小麦，只改播期。${modes[c.age?0:1]}。${statement(a)}。${statement(b)}。${by('delta').textContent} ERA5 逐日均温，基温 ${base} ℃（Salazar-Gutierrez 等，2013，表 5，AGS2020 播种至抽穗），课堂计算。数据来源为 Open-Meteo，ERA5 文献 DOI 10.1002/qj.3803。`);
       by('taken').textContent=by('saved').textContent;
     };
   }else{
     bindChoices(by('predict'),'predict',i=>{
       d.guess='我猜'+group(i)+'前 7 天积温最多。';
       by('predict').hidden=true;by('results').hidden=false;
       c.show=true;draw();
       by('chart').scrollIntoView({block:'nearest'});
     });
     if(draft('wheat'))by('copy').textContent='继续上次实验 →';
     by('copy').onclick=()=>{stop();if(!draft('wheat'))put('wheat',d)};

   }
   by('seek').oninput=e=>seek(+e.target.value);
   by('end').onclick=()=>{c.zoom=false;seek(max())};
   by('play').onclick=()=>{
     if(timer){stop();save();return}
     const cap=c.age&&c.zoom?29:max();
     if(c.day>=cap)c.day=0;
     by('play').textContent='暂停';draw();
     timer=setInterval(()=>{c.day++;draw();if(c.day>=cap){stop();save()}},170);
   };
   bindChoices(by('modes'),'mode',i=>{
     const age=!i;
     if(c.age!==age){
       const last=Math.max(...c.sows);
       // Restore each axis independently. A date before the last sowing
       // cannot be round-tripped through a nonnegative age.
       if(c.age){c.ageDay=c.day;c.ageZoom=c.zoom}
       else c.calendarDay=c.day;
       c.day=age?(c.ageDay??Math.max(0,c.day-last)):(c.calendarDay??c.day+last);
       c.age=age;c.zoom=age&&(c.ageZoom??(c.day<=29));
     }
     seek(c.day);
   });
   by('baseLesson').ontoggle=()=>{if(by('baseLesson').open){stop();save()}};
   by('baseJump').onclick=()=>{
     const at=dates.findIndex((_,i)=>i>=Math.max(...c.sows)&&readDay(0,false,i).mean>0&&readDay(0,false,i).mean<base);
     if(at<0)return;
     if(c.age)by('modes').querySelector('[data-mode="1"]').click();
     seek(at);
   };
   quiz(by('baseQuiz'),'同一块田，换算法后累计数更大，能说明什么？',
     ['麦苗长得更快了','计入的热量更多了'],1,
     '对。天气和麦苗都没变。比较积温前，先核对基温和起止日期。',
     '再想想。我们改了天气、麦苗，还是计算的起点？');
   const exampleDay=dates.findIndex((_,i)=>{
     const r=readDay(0,false,i);
     return i>=Math.max(...standard)&&inWinterWindow(r.mean)&&r.added>0;
   });
   if(exampleDay>=0){
     const sample=readDay(0,false,exampleDay);
     quiz(by('winterQuiz'),`${shortDate(exampleDay)} 日均 ${sample.mean} ℃，这天怎么算？`,
       ['只计入低温天数','只增加积温','两者都算'],2,
       `对！${sample.mean} ℃ 落在 0–5 ℃ 内，也超过 ${base} ℃。当天积温增加 ${sample.added.toFixed(1)} ℃·天。`,
       `再试试。先判断气温是否在 0–5 ℃ 内，再看它是否超过曲线基温 ${base} ℃。`);
     by('winterJump').textContent='对照 '+shortDate(exampleDay)+' 的四块田';
     by('winterJump').onclick=()=>{
       if(c.age)by('modes').querySelector('[data-mode="1"]').click();
       seek(exampleDay);
     };
   }else by('winterJump').hidden=true;
   ['first','second'].forEach((id,j)=>{
     by(id).innerHTML=options(c.sows.map((s,i)=>[i,group(i)]),c.pair[j]);
     by(id).onchange=e=>{c.pair[j]=+e.target.value;seek(c.day)};
   });
   by('csv').onclick=()=>{
     stop();
     const rows=[['田','播种日期','观察日期','播后天数','日均温 ℃','基温 ℃','当天增加 ℃·天','累计积温 ℃·天','数据来源','比较方式','气温原始查询','基温来源（AGS2020 播种至抽穗，表 5）',
       '出苗推演累计 ℃·天（达标即停）','首次达到出苗条件日期（推演）','出苗条件 ℃·天','课堂假设','APSIM-Wheat 式 4、7','日均温在 0–5 ℃ 内','播种以来窗口内天数（非春化进度）','温度窗口依据（表 1）','0 ℃ 起算当天增加 ℃·天','0 ℃ 起算累计 ℃·天','两种基温对照依据（表 6）']];
     c.sows.forEach((s,i)=>{
       for(let j=0;j<=max();j++){
         const v=readDay(s,c.age,j);
         if(!v)continue;
         const e=emergenceDetails(s,v.at);
         rows.push([letters[i],dates[s],dates[v.at],v.count,v.mean,base,v.added,v.heat,'Open-Meteo ERA5 南京',
           modes[c.age?0:1],weatherUrl,climateRef+'#page=14',e.total.toFixed(1),dates[e.first]??'',emergenceTarget,
           '水分充足，播种当天萌发，播深 40 毫米，日均气温近似冠部温度',apsimRef+'#page=5',
           inWinterWindow(v.mean)?'是':'否',windowDays(readDay,s,v.at),winterSource,zeroBase(s,v.at).added,zeroBase(s,v.at).heat,climateRef+'#page=15']);
       }
     });
     csvFile('冬小麦-'+modes[c.age?0:1]+'.csv',rows);
   };
   observer=new ResizeObserver(()=>{if(c.show)chart()});observer.observe(by('chart'));
   if(c.show)draw();
 }
 function seek(n){
   stop();c.day=Math.min(Math.max(0,n),max());
   if(c.day>29)c.zoom=false;
   if(lab)by('taken').textContent='';
   draw();save();
 }
 function chart(){
   const limit=c.age&&c.zoom?29:max();
   const series=c.sows.map(s=>Array.from({length:limit+1},(_,x)=>{
     const v=readDay(s,c.age,x);return v?{x,y:v.heat}:null;
   }));
   lineChart(by('chart'),{series,labels:c.sows.map((_,i)=>group(i)),unit,lo:0,hi:limit,current:c.day,onPick:seek,xText:n=>c.age?(n+1)+'天':shortDate(n),description:by('current').textContent+'。'+by('delta').textContent});
 }
 function checkPair(a,b){
   const area=by('check');
   const key=[c.age,a,b].join('/');
   area.hidden=a===b;
   if(area.hidden||area.dataset.key===key)return;
   area.dataset.key=key;
   const names=[group(a),group(b)];
   if(!c.age){
     quiz(area,'同一天截止，哪块田经历的天数更多？',names,
       c.sows[a]<c.sows[b]?0:1,'对。两块田都播下后，播得早的那块多经历了 '+Math.abs(c.sows[a]-c.sows[b])+' 天。','点“全部播下”，比较两块田各自的天数。');
     return;
   }
   const compareAt=n=>{
     const x=readDay(c.sows[a],true,n-1).heat,y=readDay(c.sows[b],true,n-1).heat;
     return x===y?3:x>y?0:1;
   };
   const first=compareAt(7),last=compareAt(30);
   const choices=[...names,'两次领先的田不同','至少有一次相等'];
   const answer=first===3||last===3?3:first===last?first:2;
   const winner=i=>i===3?'两田相等':names[i]+'更多';
   quiz(area,names.join('和')+'，第 7 天和第 30 天哪块田的积温都更多？',choices,answer,
    '对。第 7 天'+winner(first)+'，第 30 天'+winner(last)+'。两次读数不能说明中间每一天的情况。',
    '分别点第 7 天和第 30 天，看看两次的积温差。');
 }
 function draw(){
   const values=readings(c.sows,c.age,c.day);
   view?.update(values);
   const first=values.findIndex(Boolean);
   by('baseToday').textContent=first<0?'四田都还没有播种。':(()=>{
     const v=values[first],z=zeroBase(c.sows[first],v.at);
     return `${group(first)} · ${dates[v.at]} 日均 ${v.mean.toFixed(1)} ℃。从 0 ℃ 起算，今天增加 ${z.added.toFixed(1)} ℃·天。从 ${base} ℃ 起算，增加 ${v.added.toFixed(1)} ℃·天。两者相差 ${(z.added-v.added).toFixed(1)} ℃·天。`;
   })();
   by('baseRows').innerHTML=values.map((v,i)=>`<div class="plot" style="--ink:${colors[i]}"><strong>${group(i)}</strong>`+
     (v?`<small>累计至 ${shortDate(v.at)}</small><div>0 ℃　${zeroBase(c.sows[i],v.at).heat.toFixed(1)}</div><div>${base} ℃　${v.heat.toFixed(1)}</div>`:'未播种')+'</div>').join('');
   by('seek').max=c.age&&c.zoom?29:max();by('seek').value=c.day;
   by('current').textContent=c.age?'播后第 '+(c.day+1)+' 天':dates[c.day];
   by('seek').setAttribute('aria-valuetext',by('current').textContent);
   values.forEach((v,i)=>by('plot'+i).innerHTML=v?`<b>${v.heat.toFixed(1)} <small>${unit}</small></b><small>${shortDate(v.at)} · 第 ${v.count} 天</small>`:'<b>未播种</b><small>暂无读数</small>');
   [...by('modes').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(c.age===!i)));
   const buttons=c.age?['第 7 天','第 30 天',c.zoom?'看全程':'放大前 30 天']:['全部播下','冬至'];
   const key=buttons.join();
   if(by('jump').dataset.key!==key){
     by('jump').dataset.key=key;by('jump').innerHTML=picks(buttons,-1,'jump');
     bindChoices(by('jump'),'jump',i=>{
       if(!c.age)return seek(i?dates.indexOf('2023-12-22'):Math.max(...c.sows));
       if(i===2){c.zoom=!c.zoom;seek(c.zoom?Math.min(29,c.day):c.day)}
       else {c.zoom=true;seek(i?29:6)}
     });
   }
   const [a,b]=c.pair,u=values[a],v=values[b];
   if(!lab)checkPair(a,b);
   const error=a===b?'选两块不同的田。':c.sows[a]===c.sows[b]?'两块田同日播种，换一个播期再比较。':!u||!v?'等两块田都播种后再比较。':'';
   by('delta').textContent=error||contrast(group(a),group(b),u.heat,v.heat,unit);
   if(lab)by('take').disabled=!!error;
   by('scale').textContent=c.age?(c.zoom?'图中只看前 30 天。':'以最后播种的田为限。')+' 各田播后天数相等，经历的天气可能不同。':'横轴是日历日期。先播的田，已经多积累了几天。';
   const winner=values.findIndex(v=>v&&v.heat===Math.max(...values.filter(Boolean).map(w=>w.heat)));
   const week=!lab&&c.age&&c.day===6?('这组数据里，'+group(winner)+'前 7 天积温最多。'):'';
   by('why').textContent=(!lab?d.guess+week+' ':'')+(error?'拖动时间，或换一对田。':c.age?
     `${group(a)}和${group(b)}都经历了 ${c.day+1} 天。把播期放到日历上看看，哪几天只出现在其中一块田的记录里？`:
     `同一天截止，${group(a)}已经播了 ${u.count} 天，${group(b)}播了 ${v.count} 天。各田重叠的日期用的是同一份气温。`);
   by('calendar').innerHTML='';
   if(!error){
     const lo=Math.min(c.sows[a],c.sows[b]),hi=Math.max(u.at,v.at);
     const span=hi-lo+1;
     const overlap=Math.max(0,Math.min(u.at,v.at)-Math.max(c.sows[a],c.sows[b])+1);
     by('calendar').innerHTML='<div class="row wrap"><strong>对齐日历看天气</strong><small>共同经历 '+overlap+' 天</small></div>'+
      [a,b].map(i=>{
       const t=values[i],left=100*(c.sows[i]-lo)/span;
       return '<div class="window"><b>'+group(i)+'</b><div><i style="left:'+left+'%;width:'+100*t.count/span+'%;background:'+colors[i]+'"></i></div><span>'+shortDate(c.sows[i])+' 至 '+shortDate(t.at)+'</span></div>';
      }).join('')+'<small>色条从各自的播种日画到观察日。上下重叠的部分用的是同一天的气温。</small>';
   }
   const selected=[...new Set([a,b])];
   by('winterRows').innerHTML=selected.map(i=>{
     const r=values[i];
     if(!r)return `<p><strong>${group(i)}</strong> · 未播种</p>`;
     return `<p><strong>${group(i)} · ${shortDate(r.at)}</strong> · 日均 ${r.mean.toFixed(1)} ℃<br>
       今天${inWinterWindow(r.mean)?'在':'不在'}低温窗口内，积温增加 ${r.added.toFixed(1)} ℃·天。<br>
       播种以来共 ${r.count} 天，其中 ${windowDays(readDay,c.sows[i],r.at)} 天在窗口内。</p>`;
   }).join('');
   by('calc').innerHTML=selected.map(i=>{
     const r=values[i],sow=c.sows[i];
     const title='<strong>'+group(i)+'</strong>';
     if(!r)return `<p>${title} · 未播种，暂无读数。计划 ${shortDate(sow)} 播种。</p>`;
     const e=emergenceDetails(sow,r.at);
     const progress=e.first===null?'尚未达标':shortDate(e.first)+' 首次达标';
     return `<p>${title} · ${dates[r.at]} · 第 ${r.count} 天 · 日均 ${r.mean.toFixed(1)} ℃<br>
       曲线积温　${(r.heat-r.added).toFixed(1)} ＋ ${r.added.toFixed(1)} ＝ ${r.heat.toFixed(1)} ℃·天<br>
       出苗推演　${e.total.toFixed(1)} ℃·天，${progress}</p>`;
   }).join('');
   chart();
 }
 setup();
 return cleanup;
}

