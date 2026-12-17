import {by,mount,switcher,link,options,picks,bindChoices,formText,quiz,csvFile} from './common.js';
import {makeDraft,draft,notebook,put,showNote,addEvidence} from './notebook.js';
import {days,time,locations,attribution,paper,license} from './roomData.js';
import {example,deg,temperaturePair,temperatureRows,temperatureNote,schedules} from './temperatureData.js';
import {lineChart} from './chart.js';
import {colors} from './data.js';
import './temperature.css';

const dateOptions=days.map((date,i)=>[i,date.slice(5).replace('-','/')]);
const pairKeys=['a','b'];
export function temperature(){
 const d=draft('thermal')||makeDraft('thermal',{...example});
 const c=d.config;
 mount('roots',`${switcher('thermal')}
 <div class="lead"><span class="eyebrow">荷兰 · 生菜温室 · 2022 年</span>
 <h1>平均气温相同，一天都一样吗？</h1>
 <p>先比中午，再看四个整点，最后比较全天 24 个整点。哪天的气温起伏更大？</p></div>
 ${formText('我的猜想','guess',d.guess,'我猜中午更热的那天……',1)}
 <section class="paper thermometer">
 <div class="row wrap"><label>地点 <select id="tempSite">${options(locations.map((v,i)=>[i,v]),c.room)}</select></label>
 <button id="tempReset">回到两天示例</button></div>
 <div class="chips" id="sampleMode">${picks(schedules.map(s=>s.name),c.mode,'sampling')}</div>
 <div class="tempDays">${pairKeys.map((k,j)=>`<section style="--trace:${colors[j]}">
 <label>${j?'乙':'甲'} <select aria-label="${j?'乙':'甲'}日期" id="temp${k}">${options(dateOptions,c[k])}</select></label>
 <strong id="mean${k}"></strong><small id="extent${k}"></small></section>`).join('')}</div>
 <div id="tempPlot" class="chart"></div>
 <div class="scrub" id="tempControl"><button id="tempPrev">上一个</button><input type="range" aria-label="对照时刻" id="tempStep" min="0"><button id="tempNext">下一个</button></div>
 <p id="tempValues" aria-live="polite"></p>
 <p class="guide" id="tempSummary"></p>
 <div class="actions"><button class="primary" id="takeTemp">记下证据 ＋</button><button id="exportTemp">下载所选读数</button><small role="status" id="tempSaved"></small></div>
 <details id="tempMath"><summary>怎么算的？</summary><div id="tempFormula"></div>
 <p>把选中的气温相加，除以读数个数，得到平均值。最高读数减最低读数，得到极差。两次测量之间还可能更热或更冷。</p>
 <p>四个整点取 0、6、12、18 时，供课堂比较。折线只帮你读图。原表每 5 分钟一条，按原表时钟取整点，保留一位小数再计算。这里的平均值只代表选中的读数。</p>
 <small>${link(paper,attribution)} · ${link(license,'CC BY 4.0')}。下载表附文件名、列名和行号。</small></details>
 <div id="tempQuiz" class="check"></div>
 <div class="actions"><a href="#seed">土温与出苗 →</a><a href="#frost">果树与晚霜 →</a><a href="#climate">对照室内外 →</a>
 <a id="thermalTrial" href="#lab-heat">去四田改气温 →</a></div>
 </section>${notebook()}`,'平均气温');
 let pair;
 function draw(){
   lineChart(by('tempPlot'),{series:pair.map(s=>s.points),labels:pair.map(s=>s.date),unit:'℃',lo:0,hi:23,
     xText:n=>n+'时',current:c.hour,points:true,description:locations[c.room]+' · '+pair.map(r=>r.date).join(' 与 ')+' 的整点气温',
     onPick:h=>{
       const selected=schedules[c.mode].hours.reduce((a,b)=>Math.abs(a-h)<=Math.abs(b-h)?a:b);
       move(selected);
     }});
 }
 function move(h){
   const hours=schedules[c.mode].hours;
   const i=hours.indexOf(h);
   c.hour=h;
   by('tempStep').max=hours.length-1;by('tempStep').value=i;
   by('tempStep').setAttribute('aria-valuetext',time(h));
   by('tempControl').hidden=hours.length===1;
   by('tempPrev').disabled=i===0;by('tempNext').disabled=i===hours.length-1;
   const [v,w]=pair.map(r=>r.points[i].y);
   by('tempValues').textContent=`${time(h)}　甲 ${deg(v)}　乙 ${deg(w)}`;
   draw();put('thermal',d);
 }
 function render(){
   pair=temperaturePair(c);
   by('tempSaved').textContent='';
   by('tempSite').value=c.room;
   [...by('sampleMode').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===c.mode)));
   const n=pair[0].points.length;
   pairKeys.forEach((key,i)=>{
     const r=pair[i],select=by('temp'+key);
     select.value=c[key];
     [...select.options].forEach((o,j)=>o.disabled=j===c[pairKeys[1-i]]);
     by('mean'+key).textContent=(n===1?'中午 ':'平均 ')+deg(r.mean);
     by('extent'+key).textContent=n===1?'只有一次读数':`${r.low.y.toFixed(1)} 至 ${deg(r.high.y)}，相差 ${deg(r.spread)}`;
   });
   const [a,b]=pair;
   const relation=(v,w)=>v===w?'两天相同':v>w?'甲更高':'乙更高';
   by('tempSummary').textContent=n===1?'只看中午，'+relation(a.mean,b.mean)+'。这能代表整天吗？':
     `按一位小数比较 ${n} 个整点的平均值，${relation(a.mean,b.mean)}。${a.spread===b.spread?'两组读数的极差相同。':(a.spread>b.spread?'甲':'乙')+'的最高和最低读数相差更大。'}`;
   by('tempFormula').innerHTML=n===1?'<p>一次读数只代表那个时刻。换到“四个整点”试一试。</p>':
     pair.map((r,i)=>`<p>${i?'乙':'甲'}　${n===4?'('+r.points.map(p=>p.y.toFixed(1)).join(' + ')+')':r.total.toFixed(1)} ÷ ${n} ≈ ${deg(r.mean)}</p>`).join('');
   move(schedules[c.mode].hours.includes(c.hour)?c.hour:12);
 }
 by('tempSite').onchange=e=>{c.room=+e.target.value;render()};
 pairKeys.forEach(key=>by('temp'+key).onchange=e=>{c[key]=+e.target.value;render()});
 bindChoices(by('sampleMode'),'sampling',i=>{c.mode=i;render()});
 by('tempStep').oninput=e=>move(schedules[c.mode].hours[+e.target.value]);
 by('tempPrev').onclick=()=>move(schedules[c.mode].hours[+by('tempStep').value-1]);
 by('tempNext').onclick=()=>move(schedules[c.mode].hours[+by('tempStep').value+1]);
 by('tempReset').onclick=()=>{Object.assign(c,example);render()};
 by('exportTemp').onclick=()=>csvFile('整点气温.csv',temperatureRows(c));
 by('takeTemp').onclick=()=>{addEvidence(d,temperatureNote(c));by('tempSaved').textContent=by('saved').textContent};
 quiz(by('tempQuiz'),'两组生菜的平均气温相同，能断定它们长得一样高吗？',
   ['能，平均值相同','还得测株高'],1,'对。气温记录只能告诉我们温度怎样变。要比较生长，还得在相同时间量株高。','平均值相同，温度起伏也可能不同。表里有没有株高？',
   {initial:c.quiz,onAnswer:i=>{c.quiz=i;put('thermal',d)}});
 showNote(d);render();
 const watcher=new ResizeObserver(draw);watcher.observe(by('tempPlot'));
 return ()=>watcher.disconnect();
}
