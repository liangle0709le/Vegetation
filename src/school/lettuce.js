import {by,link,mount,formText,csvFile,switcher,quiz,options,picks,bindChoices} from './common.js';
import {addEvidence,draft,makeDraft,notebook,put,showNote} from './notebook.js';
import {fieldGrid,createBeds} from './farm.js';
import {lineChart} from './chart.js';
import {colors} from './data.js';
import {attribution,paper,licence,dates,short,rooms,startRooms,metrics,format,group,swap,evidence,lettuceRows} from './lettuceData.js';
import {weighing} from './weighing.js';
import './lettuce.css';

const letters=[...'ABCD'];
const label=i=>letters[i]+' 田';
const roomOptions=rooms.map(room=>[room,room+' 室']);
const pairs=letters.map((_,i)=>[i,label(i)]);
const mm=metrics.map(m=>m.title);
function table(g){
 if(!g.samples.length)return '<p>这天没有该室的样本。</p>';
 return `<table><thead><tr><th>样本</th><th>冠幅<br>厘米</th><th>鲜重<br>克</th><th>高度<br>厘米</th></tr></thead>
 <tbody>${g.samples.map(([n,,,tag,...values])=>'<tr><th>'+tag+' · '+n+'</th>'+values.map(v=>'<td>'+format(v)+'</td>').join('')+'</tr>').join('')}</tbody>
 <tfoot><tr><th>平均</th>${g.means.map(n=>'<td>'+format(n)+'</td>').join('')}</tr></tfoot></table>
 <small>编号对应原表 Image 序号。L、R 是温室分区的左右两侧。</small>`;
}
export function lettuce(){
 const d=draft('lettuce')||makeDraft('lettuce',{rooms:[...startRooms],week:0,metric:0,pair:[0,1],sample:0});
 const c=d.config;
 mount('roots',`${switcher('lettuce')}
 <div class="lead"><span class="eyebrow">荷兰 · 2022 年 5 至 6 月</span><h1>叶子铺得更宽，生菜就更重吗？</h1>
 <p>同一种水培生菜，分在不同的温室里。每次各取 6 株，量一量，再称一称。每周取的都是新样本。</p></div>
 ${formText('我的猜想','guess',d.guess,'我猜平均冠幅更大的一组……',1)}
 <section class="paper fieldPage lettuce">
 <div class="fieldLayout">
  <div id="farm">
   <div class="row wrap"><h2 id="sampleDate"></h2><div class="chips"><button id="pinToggle" aria-controls="samplePins" aria-pressed="true" hidden>隐藏编号</button><button id="allFarm">四田全景</button></div></div>
   <div class="weighStage">${fieldGrid}<div id="samplePins" role="group" aria-label="选择两株生菜"></div></div>
   <div id="weighPanel" hidden></div>
   <div class="scrub"><button id="earlier">上一周</button><input id="lettuceTime" min="0" max="${dates.length-1}" type="range" aria-label="采样周"><button id="later">下一周</button></div>
   <small>点田块选两株，拖动旋转。每株按实测冠幅同比例缩放。叶形、株距和高度仅作示意。</small>
   <div class="actions"><button id="sameWidth">同宽就一样重吗？</button><button id="exampleWeek">找反例 · 6 月 7 日</button><button id="gapWeek">找缺测</button><a href="#plots-lettuce">看生育期 →</a><a href="#climate">查温差 →</a></div>
  </div>
  <div class="fieldPanel">
   <div class="row wrap"><h2>样本平均值</h2><div class="chips" id="lettuceMetrics">${picks(mm,c.metric,'trait')}</div></div>
   <small id="measureDef"></small>
   <div id="lettuceChart" class="chart"></div>
   <div id="roomValues">${letters.map((k,i)=>`<div style="--series:${colors[i]}"><label><b>${k}</b>
    <select aria-label="${k} 田温室" id="house${i}">${options(roomOptions,c.rooms[i])}</select></label>
    <b id="average${i}"></b><button data-samples="${i}">看单株</button></div>`).join('')}</div>
   <small id="gapNote"></small>
  </div>
 </div>
 <details id="singleSamples"><summary id="tableTitle"></summary><div id="rawLettuce"></div></details>
 <div class="actions"><b>对比</b><select id="compare0" aria-label="第一块田">${options(pairs,c.pair[0])}</select>和<select id="compare1" aria-label="第二块田">${options(pairs,c.pair[1])}</select>
 <button class="primary" id="takeLettuce">记下证据 ＋</button><span id="taken" role="status"></span></div>
 <div id="pairResult" class="guide" aria-live="polite"></div>
 <div id="lettuceQuiz" class="check"></div>
 <details><summary>数据与方法</summary>
 <p>${link(paper,attribution)}。荷兰布莱斯韦克，Lugano 生菜。每块田对应一个温室分区。各室的气候和株距管理可能都不同，不能把差异归因于其中一项。</p>
 <p>依据第二次试验 Images/ReadMe.docx 的单位和 RGB 文件名，选取 GroundTruth_All_213_Images.json 中有分区编号的 Image16 至 Image213。按采样日、分区计算算术平均值，四舍五入保留两位小数。连线只帮助读图。</p>
 <p>差值按页面显示的两组均值相减。采样时已将植株取下。图鉴模型只表示冠幅比例，不能据此判断生育期、株高或产量。使用与改编遵循 ${link(licence,'CC BY 4.0')}。</p>
 <button id="lettuceCsv">下载 198 条样本</button></details>
 </section>${notebook()}`,'温室生菜');
 const onSamples=weighing(c,text=>addEvidence(d,text));
 const view=createBeds(by('farm'),null,{onSamples});
 function plot(){
  const metric=metrics[c.metric];
  const series=c.rooms.map(room=>dates.map((_,i)=>{
   const n=group(room,i).means[c.metric];return n==null?null:{x:i,y:n};
  }));
  lineChart(by('lettuceChart'),{series,unit:metric.unit,labels:c.rooms.map((r,i)=>label(i)+' '+r+' 室'),lo:0,hi:dates.length-1,current:c.week,
    onPick:jump,xText:short,description:'六次采样的平均'+metric.title+'，单位为'+metric.unit+'。点击日期查看四田。',points:true});
 }
 function compare(){
   const [i,j]=c.pair,[a,b]=[i,j].map(k=>group(c.rooms[k],c.week));
   by('taken').textContent='';
   const problem=i===j?'选两块不同的田。':!a.samples.length||!b.samples.length?'有一间温室这天没有样本。换田或回看上一周。':'';
   by('takeLettuce').disabled=!!problem;
   const sentence=m=>{
     const [x,y]=[a.means[m],b.means[m]],{title,unit}=metrics[m];
     return x==null||y==null?title+'缺测。':'平均'+title+'，'+label(i)+' '+format(x)+' '+unit+'，'+label(j)+' '+format(y)+' '+unit+'。';
   };
   const summary=by('pairResult');
   if(problem){summary.textContent=problem;return}
   const width=a.means[0]-b.means[0],weight=a.means[1]-b.means[1];
   const wider=width>0?i:j,other=width>0?j:i;
   const widthText=width===0?'两组平均冠幅相同':label(wider)+'比'+label(other)+'宽 '+format(Math.abs(width))+' 厘米';
   const weightText=weight===0?'平均鲜重相同':width===0?label(weight>0?i:j)+'重 '+format(Math.abs(weight))+' 克':
    (width*weight<0?'却轻 ':'也重 ')+format(Math.abs(weight))+' 克';
   summary.innerHTML='<b>'+widthText+'，'+weightText+'。</b><small>'+[0,1,2].map(sentence).join('')+'</small>';
 }
 function update(){
  const records=c.rooms.map(room=>group(room,c.week));
  const m=metrics[c.metric];
  by('sampleDate').textContent=short(c.week)+' · 第 '+(c.week+1)+' 次采样';
  by('lettuceTime').value=c.week;by('lettuceTime').setAttribute('aria-valuetext',dates[c.week]);
  by('earlier').disabled=c.week===0;by('later').disabled=c.week===dates.length-1;
  by('measureDef').textContent=m.title+'（'+m.unit+'）· '+m.explain;
  [...by('lettuceMetrics').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===c.metric)));
  view.update(records.map(({room,samples,means},i)=>{
    by('house'+i).value=room;
    by('average'+i).textContent=!samples.length?'无样本':means[c.metric]==null?'缺测':format(means[c.metric])+' '+m.unit;
    return {id:'lettuce',index:samples.length?2:-1,widths:samples.map(r=>r[4]),label:room+' 室'+(samples.length?'':' · 无样本')};
  }));
  by('gapNote').textContent=(c.metric===2?'5 月 17 日高度缺测，曲线断开。':'点曲线选日期。')+
   (c.week===5?'斜纹表示这天没有该室样本。':'选择已有温室时，两田互换。');
  by('tableTitle').textContent=label(c.sample)+' · '+c.rooms[c.sample]+' 室 · '+short(c.week)+' 单株记录';
  by('rawLettuce').innerHTML=table(records[c.sample]);
  c.pair.forEach((i,j)=>by('compare'+j).value=i);
  plot();compare();put('lettuce',d);
 }
 function jump(n){c.week=n;update()}
 by('earlier').onclick=()=>jump(c.week-1);
 by('later').onclick=()=>jump(c.week+1);
 by('lettuceTime').oninput=e=>jump(+e.target.value);
 by('sameWidth').onclick=()=>{
   c.rooms=[...startRooms];c.metric=0;c.sample=1;c.pair=[0,1];jump(dates.indexOf('2022-06-07'));
   view.focus(1);
   onSamples.selectPair('L3','R4');
   document.querySelector('.weighStage').scrollIntoView({block:'nearest'});
 };
 by('exampleWeek').onclick=()=>{c.rooms=[...startRooms];c.metric=0;c.pair=[0,1];c.sample=0;jump(4)};
 by('gapWeek').onclick=()=>{c.metric=2;jump(1)};
 bindChoices(by('lettuceMetrics'),'trait',i=>{c.metric=i;update()});
 c.rooms.forEach((_,i)=>by('house'+i).onchange=e=>{c.rooms=swap(c.rooms,i,+e.target.value);update()});
 c.pair.forEach((_,j)=>by('compare'+j).onchange=e=>{c.pair[j]=+e.target.value;compare();put('lettuce',d)});
 document.querySelectorAll('[data-samples]').forEach(el=>el.onclick=()=>{
   c.sample=+el.dataset.samples;update();by('singleSamples').open=true;
   by('singleSamples').scrollIntoView({block:'nearest'});
 });
 by('takeLettuce').onclick=()=>{
   const s=evidence(c.rooms,c.week,c.pair);
   if(s){addEvidence(d,s);by('taken').textContent=by('saved').textContent}
 };
 by('lettuceCsv').onclick=()=>csvFile('温室生菜.csv',lettuceRows());
 quiz(by('lettuceQuiz'),'5 月 17 日的高度曲线断开了，能说明什么？',['生菜没长','高度没有记录','这一周没有生菜'],1,
  '对。同一天还有冠幅和鲜重读数。没有高度记录，就不能推断高度。','点“找缺测”，再打开一块田的单株记录。');
 showNote(d);update();
 const observer=new ResizeObserver(plot);observer.observe(by('lettuceChart'));
 return ()=>{observer.disconnect();view.dispose()};
}
