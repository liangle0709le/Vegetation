import {compareChanges} from './changes.js';
import {changeTable} from './changeTable.js';
import {by,link,mount,formText,csvFile,switcher,quiz} from './common.js';
import {addEvidence,draft,makeDraft,notebook,put,showNote} from './notebook.js';
import {fieldGrid,createBeds} from './farm.js';
import {criterion} from '../atlas/criteria.js';
import {colors} from './data.js';
import {change,sample,series,windows,record,papers,exportHistory} from './maizeWeeks.js';

// Calendar spacing is intentional. Observations in one seven-day band have
// different dates. The line segments do not represent extra daily measurements.
function chart(selected,week){
 const x=day=>34+day*3.48,y=cm=>178-cm*.8;
 return `<svg viewBox="0 0 360 206" role="img" aria-label="横轴为采样日期，纵轴为平均株高，单位厘米。选中的年份为粗线。">
  <rect x="${x(week*7)-1.74}" y="15" width="24.36" height="163" fill="#ffdd8c" opacity=".54"/>
  ${[0,50,100,150,200].map(n=>`<path d="M32 ${y(n)}H349" stroke="#d5dfd6"/><text x="26" y="${y(n)+4}" text-anchor="end">${n}</text>`).join('')}
  ${[[0,'6/4'],[28,'7/2'],[56,'7/30'],[84,'8/27']].map(([d,s])=>`<text x="${x(d)}" y="198" text-anchor="middle">${s}</text>`).join('')}
  ${[0,1,2,3].sort((a,b)=>Number(a===selected)-Number(b===selected)).map(i=>{
   const active=i===selected,{points}=series[i];
   return `<g stroke="${colors[i]}" opacity="${active?1:.48}">
     <polyline fill="none" stroke-linejoin="round" points="${points.map(p=>x(p.day)+','+y(p.cm)).join(' ')}" stroke-width="${active?2.7:1.5}"/>
     ${points.map((p,j)=>`<circle cx="${x(p.day)}" cy="${y(p.cm)}" r="${j===week?4:active?2:1.25}" fill="${j===week?'white':colors[i]}" stroke-width="${j===week?2.5:1}"/>`).join('')}</g>`;
  }).join('')}</svg>`;
}
export function maizeHistory(){
 const d=draft('history')||makeDraft('history',{week:6,year:1,organ:false});
 const c=d.config;
 mount('roots',`${switcher('history')}
 <div class="lead"><span class="eyebrow">德国 · 1875 – 1878</span><h1>同一种玉米，每年都一样高吗？</h1>
 <p>四块田代表同一地点的四个年份。图上显示抽样测得的平均株高。</p></div>
 ${formText('我的猜想','guess',d.guess,'我猜同一周里，四块田的平均株高会……',1)}
 <section class="paper fieldPage history">
 <div class="fieldLayout">
  <div id="farm">${fieldGrid}
   <div class="row wrap"><button id="allFarm">四田全景</button><b id="weekName"></b></div>
   <div class="scrub"><button id="prevWeek">上一周</button><input type="range" min="0" max="12" id="week" aria-label="采样周"><button id="nextWeek">下一周</button></div>
   <div class="chips"><button id="heightView">比株高</button><button id="organView">查器官</button><button id="findGain">比变化量</button></div>
   <p class="muted" id="historyHint"></p>
   <small id="historyError"></small>
  </div>
  <div class="fieldPanel">
   <section class="gains" id="cornTask" hidden>
    <h3>最后更高，一周内也长得更多吗？</h3>
    <p>看 C、D 两田。相隔 7 天，哪组的平均株高增加得更多？</p>
    <div class="chips"><button id="cornStart">看起点</button><button id="cornEnd">看终点</button></div>
    <div id="cornTable"></div>
    <div class="actions" id="cornPick"><button data-gain="2">C 田</button><button data-gain="3">D 田</button><button data-gain="0">一样多</button></div>
    <p role="status" id="cornAnswer"></p>
    <small>两个年份的抽样日不同。两次抽到的玉米也可能不同。</small>
    <div class="actions"><button class="primary" id="cornProof" disabled>记下变化 ＋</button><button id="closeTask">结束挑战</button>
     <small role="status" id="proofSaved"></small></div>
   </section>
   <div id="historyReadings">
   <h2>平均株高 <small>厘米</small></h2>
   <div id="historyChart" title="点选日期"></div>
   <small>黄带是选中的一周，圆点是采样日。点图选日期，点年份看变化。</small>
   <div id="annualRows">${series.map(({letter,year},i)=>`<button data-year="${i}" style="--series:${colors[i]}"><b>${letter} · ${year}</b><span></span><strong></strong></button>`).join('')}</div>
   <p id="contrastYear" class="guide" aria-live="polite"></p>
   <div class="actions"><button id="saveYear" class="primary">记下证据 ＋</button><button id="downloadYears">下载 52 条记录</button></div>
   <small id="yearSaved" role="status"></small></div>
  </div>
 </div>
 <div class="actions"><button id="findDrop">找一次下降</button><a href="#plots-maize">看玉米生育期 →</a></div>
 <div id="sampleQuiz"></div>
 <details><summary>记录与出处</summary>
 <p>德国波佩尔斯多夫，Badischer 玉米。选取每年 6 月 4 日起连续 13 周，每周每年各一条。原研究按外观挑选有代表性的样株，抽样数量会变化。各年的天气、播种和取样条件不能当作完全相同。四年间的差异不能单独归因于天气。</p>
 <p>数据见 ${link(papers.data,'agridat · kreusler.maize')}，取 plantheight、tassel、grain 三列。对照 ${link(papers.mirror,'Rdatasets 表')}，行号随下载表附上。${link(papers.guide,'试验说明与旧文献目录')}列出《农业化学年报》第 20 至 22 卷。本课依据整理表，未复核德文原刊。</p>
 <p>图鉴模型仅作高度比例尺或器官示意。株数、株距、外形与采样株不一一对应。花序和籽粒有称重记录时可以确认样本里有该器官，不能倒推出首次抽雄、吐丝或成熟日。图鉴形态参照 ${link(criterion('maize',2).url,'BBCH 玉米分期，第 28–31 页')}。</p></details>
 </section>
 ${notebook()}`,'玉米株高');
 const beds=createBeds(by('farm')),buttons=[...by('annualRows').querySelectorAll('button')];
 // Two seven-day pairs, not observations on the same calendar dates.
 const first=9,end=10;
 const task=compareChanges([2,3].map(i=>{
   const a=sample(i,first),b=sample(i,end);
   return {i,year:a.year,from:a.short,to:b.short,before:a.cm,after:b.cm};
 }),'厘米');
 let active=false,answer=null;
 const correct=task.rows[0].gain===task.rows[1].gain?0:task.rows[0].gain>task.rows[1].gain?2:3;
 const buttonsForChoice=[...by('cornPick').querySelectorAll('button')];
 function taskView(){
   if(c.organ||![first,end].includes(c.week))active=false;
   by('cornTask').hidden=!active;
   by('historyReadings').hidden=by('week').parentElement.hidden=active;
   by('findGain').setAttribute('aria-pressed',String(active));
   by('heightView').setAttribute('aria-pressed',String(!active&&!c.organ));
   if(!active)return;
   by('cornStart').setAttribute('aria-pressed',String(c.week===first));
   by('cornEnd').setAttribute('aria-pressed',String(c.week===end));
   const solved=answer===correct;
   by('cornTable').innerHTML=changeTable(task,true);
   by('cornTable').className=c.week===first?'atStart':'atEnd';
   if(!solved)for(const td of by('cornTable').querySelectorAll('td strong'))td.textContent='？';
   buttonsForChoice.forEach(b=>{b.setAttribute('aria-pressed',String(+b.dataset.gain===answer));b.disabled=solved});
   by('cornAnswer').textContent=solved?task.detail+task.result:answer===null?'':'再算一算。每一行都用终点减起点。';
   by('cornProof').disabled=!solved;
   by('proofSaved').textContent='';
 }
 by('findGain').onclick=()=>{
   by('allFarm').click();active=true;answer=null;c.year=2;c.organ=false;seek(end);
   by('farm').scrollIntoView({block:'start'});
 };
 by('cornStart').onclick=()=>seek(first);
 by('cornEnd').onclick=()=>seek(end);
 by('closeTask').onclick=()=>{active=false;update();by('findGain').focus()};
 buttonsForChoice.forEach(b=>b.onclick=()=>{answer=+b.dataset.gain;taskView()});
 by('cornProof').onclick=()=>{
   if(!active||answer!==correct)return;
   addEvidence(d,'平均株高 · '+record(2,end)+' '+record(3,end)+' '+task.detail+task.result);
   by('proofSaved').textContent=by('saved').textContent;
 };
 function update(){
   taskView();
   const {week,year,organ}=c;
   by('week').value=week;
   by('week').setAttribute('aria-valuetext',windows[week]);
   by('prevWeek').disabled=week===0;by('nextWeek').disabled=week===12;
   by('weekName').textContent=windows[week];
   
   by('organView').setAttribute('aria-pressed',String(organ));
   by('historyHint').textContent=organ?'按称重记录展示花序或籽粒，优先展示籽粒。斜纹表示两项都缺记录。此时只认器官，不比高度。':
    '四田用同一个玉米模型，大小按平均株高缩放。点田块放大，拖动旋转。';
   if(active)by('historyHint').textContent='模型按平均株高缩放。切换起点和终点，观察 C、D 两田。';
   by('historyChart').innerHTML=chart(year,week);
   const values=buttons.map((b,i)=>{
    const p=sample(i,week);
    b.setAttribute('aria-pressed',String(i===year));
    b.querySelector('span').textContent=p.short;
    b.querySelector('strong').textContent=p.cm+' cm';
    const index=p.grain!=null?4:p.tassel!=null?2:-1;
    return {id:'maize',index:organ?index:1,cm:organ?undefined:p.cm,
      label:organ?(index<0?'缺记录':index===4?'籽粒':'花序'):p.cm+' cm'};
   });
   const p=sample(year,week);
   const organs='花序 '+(p.tassel==null?'缺记录':p.tassel+' 克')+'，籽粒 '+(p.grain==null?'缺记录':p.grain+' 克')+'。';
   by('contrastYear').textContent=organ?p.date+'。'+organs:p.year+' 年 · '+change(year,week);
   by('yearSaved').textContent='';
   try{beds.update(values)}catch{by('historyError').textContent='三维田块暂不可用，仍可读图。'}
   put('history',d);
 }
 function seek(n){c.week=Math.max(0,Math.min(12,n));update()}
 by('week').oninput=e=>seek(+e.target.value);
 by('prevWeek').onclick=()=>seek(c.week-1);by('nextWeek').onclick=()=>seek(c.week+1);
 by('findDrop').onclick=()=>{
  c.year=1;c.organ=false;by('allFarm').click();seek(4);
  by('annualRows').scrollIntoView({block:'center'});
 };
 const plots=[...by('farm').querySelectorAll('.beds button')];
 plots.forEach((b,i)=>b.addEventListener('click',()=>{
    if(plots.some(plot=>plot.hidden)&&!b.hidden){c.year=i;update()}
 }));
 buttons.forEach((b,i)=>b.onclick=()=>{
   if(plots[i].hidden)by('allFarm').click();
   c.year=i;update();
 });
 by('historyChart').onclick=e=>{
  const box=by('historyChart').getBoundingClientRect();
  seek(Math.floor((((e.clientX-box.left)/box.width*360-34)/3.48+.5)/7));
 };
 by('heightView').onclick=()=>{active=false;c.organ=false;update()};
 by('organView').onclick=()=>{c.organ=true;update()};
 by('downloadYears').onclick=()=>csvFile('玉米四年株高.csv',exportHistory());
 by('saveYear').onclick=()=>{
   addEvidence(d,record(c.year,c.week)+(c.organ?' '+by('contrastYear').textContent:''));
   by('yearSaved').textContent=by('saved').textContent;
 };
 quiz(by('sampleQuiz'),'有一周，B 田平均株高下降了。能确定什么？',['这批样株的平均值较小','每一株都变矮了','一定是天气造成的'],0,
 '两次可能抽到不同的植株。想知道某一株的变化，要给它做标记，再连续测量。','留意“平均”二字。表中没有逐株编号，也没有说明原因。');
 showNote(d);update();
 return ()=>beds.dispose();
}
