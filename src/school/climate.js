import {by,options,switcher,link,links,mount,formText,picks,bindChoices,csvFile,quiz} from './common.js';
import {notebook,draft,makeDraft,put,showNote,addEvidence} from './notebook.js';
import {lineChart} from './chart.js';
import {colors} from './data.js';
import {days,time,metrics,locations,sample,readings,record,difference,format,paper,license,attribution,sameHour,sameHourRecord,climateRows} from './roomData.js';
import './climate.css';

const clockDates=days.map((day,i)=>[i,day.slice(5).replace('-','/')]);
function opening(name,n){
 return `<div><span>${name}</span><b>${format(n,'%')}</b>
 <div class="gauge" aria-hidden="true">${n==null?'':`<div style="width:${n}%"></div>`}</div></div>`;
}
export function climate(){
 const d=draft('climate')||makeDraft('climate',{day:3,hour:12,metric:0});
 const c=d.config;
 c.room??=1;
 c.calendar??=false;
 mount('roots',`${switcher('climate')}
 <div class="lead"><span class="eyebrow">荷兰 · 2022 年 5 至 6 月</span><h1>温室里一定更暖吗？</h1>
 <p>两间温室都在种生菜。对照同一时刻的室外读数，看看从白天到夜里，温差会怎样变。</p></div>
 ${formText('我的猜想','guess',d.guess,'我猜到了晚上……',1)}
 <section class="paper roomLesson">
 <div class="row wrap"><div class="chips" id="measureKind">${picks(metrics.map(m=>m.name),c.metric,'measure')}</div>
 <label>观察日 <select id="roomDate">${options(clockDates,c.day)}</select></label></div>
 <div class="roomValues">${locations.map((name,i)=>`<div style="--trace:${colors[i]}"><b>${name}</b><strong id="reading${i}"></strong></div>`).join('')}</div>
 <div class="row wrap"><b id="clockLabel"></b><small id="roomUnit"></small></div>
 <div class="chart" id="roomChart"></div>
 <div class="scrub"><button id="hourBack">前一小时</button><input type="range" id="hour" min="0" max="23" aria-label="原表时刻"><button id="hourNext">后一小时</button></div>
 <div class="actions"><button id="atNoon">5 月 5 日 · 12 时</button><button id="atNight">5 月 5 日 · 21 时</button><button id="takeRoom" class="primary">记下证据 ＋</button><small id="taken" role="status"></small></div>
 <p class="guide" id="roomDiff" aria-live="polite"></p>
 <details id="vents"><summary>当时窗开了多少？</summary>
 <div id="windowReadings"></div>
 <p>开度指窗打开的程度。风向、风速、温差和其他设备也会影响室内环境。只看开度和气温，不能确定变化是谁造成的。</p>
 <div class="actions"><button id="ventGap">找一次缺测</button><a href="${links.houses}?part=roofVents#glass">看三维天窗 ↗</a></div>
 <small>三维模型只展示结构，未还原荷兰试验的实际设备。</small></details>
 <div class="check" id="roomQuiz"></div>
 <details id="roomCalendar" ${c.calendar?'open':''}><summary>同一时刻，换一天呢？</summary>
 <p>5 月 5 日 21 时参考室更凉，别的日子也一样吗？选一间温室，每天同一时刻跟室外比。</p>
 <div class="row wrap">
  <div class="chips" id="calendarRoom">${picks(locations.slice(1),c.room-1,'room')}</div>
  <div class="chips" id="calendarMetric">${picks(metrics.map(m=>m.name),c.metric,'kind')}</div>
 </div>
 <div class="actions"><label>每天 <select id="calendarHour">${options(Array.from({length:24},(_,i)=>[i,time(i)]),c.hour)}</select></label><button id="nightCase">看参考室 21 时气温</button></div>
 <div class="roomCompare">
   <div><b>2022 年 5 月 2 日至 6 月 9 日</b>
    <div class="roomDays" aria-hidden="true">${[...'一二三四五六日'].map(w=>'<span>'+w+'</span>').join('')}</div>
    <div class="roomDays" id="roomGrid" role="group" aria-label="点日期对照室外"></div>
   </div>
   <div class="roomTotals"><h3 id="clockScope"></h3>
     <div id="clockCount" aria-live="polite"></div>
     <small>↑ 高　↓ 低　＝ 读数相同<br>按一位小数比较。点日期看读数。</small>
     <p class="guide" id="clockExample" aria-live="polite"></p>
     <div class="actions"><button id="saveClock">记下统计 ＋</button><button id="saveDay">记下这天 ＋</button></div>
     <small id="clockSaved" role="status"></small>
   </div>
 </div>
 <div class="check" id="clockQuiz"></div>
 </details>
 <details><summary>记录与出处</summary>
 <p>${link(paper,attribution)}。地点为荷兰布莱斯韦克。参考室和 CVA 室对应原始文件夹 reference、cva。没有用图像编号推定这两间温室的生菜样本。</p>
 <p>从 2022 年 5 月 2 日到 6 月 9 日的 39 个完整共同日期，取每小时整点的记录。按原表时钟显示，未转为北京时间。原始间隔为 5 分钟，图上每个点代表一次读数。连线仅帮助读图。</p>
 <p>室外取 Weather.xlsx 的 Tout、Rhout。室内取 TimeSeries 下各自 GreenhouseClimate.xlsx 的 Tair、Rhair、VentLee 和 VentWind。显示值四舍五入保留一位小数，差值由显示值相减。字段含义见试验 ReadMe.docx。</p>
 <p id="roomLine"></p>
 <p>通风原理见 ${link('https://www.fao.org/4/i3284e/i3284e.pdf#page=66','FAO 217 第 50 页')}。数据节选和换算依据 ${link(license,'CC BY 4.0')}。</p>
 <button id="roomCsv">下载 936 个时刻</button></details>
 <div class="actions"><a href="#thermal">比较两天的均温 →</a><a href="#lettuce">对照生菜样本 →</a><a href="${links.houses}#solar">拆开温室 ↗</a></div>
 </section>${notebook()}`,'温室温差');
 const calendar=by('roomCalendar');
 let rendered='';
 function compare(){
   if(!calendar.open)return;
   const key=[c.room,c.hour,c.metric].join('-');
   const m=metrics[c.metric];
   if(key!==rendered){
     rendered=key;
     const {scope,counts,entries}=sameHour(c.hour,c.metric,c.room);
     by('clockScope').textContent=scope;
     by('clockCount').textContent=counts;
     by('calendarHour').value=c.hour;
     for(const [id,v] of [['calendarRoom',c.room-1],['calendarMetric',c.metric]]){
       [...by(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===v)));
     }
     by('roomGrid').innerHTML=entries.map(({date,day,delta})=>{
       const mark=delta>0?'↑':delta<0?'↓':'＝';
       const label=delta===0?'读数相同':(delta>0?'高 ':'低 ')+format(Math.abs(delta),m.difference);
       const stamp=date.slice(5,7)!==days[0].slice(5,7)?+date.slice(5,7)+'/'+Number(date.slice(8)):+date.slice(8);
       return `<button data-stamp="${day}" data-sign="${Math.sign(delta)}" title="${date} · ${label}" aria-label="${date} ${scope}，与室外相比，${label}">${stamp}<span>${mark}</span></button>`;
     }).join('');
     bindChoices(by('roomGrid'),'stamp',i=>{c.day=i;move(c.hour)});
   }
   [...by('roomGrid').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===c.day)));
   const {date,measurements}=sample(c.day,c.hour);
   const v=measurements[c.metric];
   by('clockExample').textContent=`${date} · ${time(c.hour)}。室外 ${format(v[0],m.unit)}，${locations[c.room]} ${format(v[c.room],m.unit)}。${difference(v,c.metric,c.room)}。`;
   by('clockSaved').textContent='';
 }
 calendar.ontoggle=()=>{c.calendar=calendar.open;compare();put('climate',d)};
 bindChoices(by('calendarRoom'),'room',i=>{c.room=i+1;compare();put('climate',d)});
 bindChoices(by('calendarMetric'),'kind',i=>{c.metric=i;move(c.hour)});
 by('calendarHour').onchange=e=>move(+e.target.value);
 by('nightCase').onclick=()=>{c.room=1;example(21)};
 by('saveClock').onclick=()=>{
   addEvidence(d,sameHourRecord(c.hour,c.metric,c.room));
   by('clockSaved').textContent=by('saved').textContent;
 };
 by('saveDay').onclick=()=>{by('takeRoom').click();by('clockSaved').textContent=by('saved').textContent};
 quiz(by('clockQuiz'),'这 39 天里，每天 21 时参考室都比室外凉吗？',['每天都凉','有时凉，有时暖','每天都暖'],1,
   '对。5 月 5 日低，5 月 6 日高。两天就能推翻“每天都凉”，要知道哪种更常见，还得数完这 39 天。',
   '点“看参考室 21 时气温”，再点 5 月 5 日和 6 日。比较箭头方向。',{initial:c.clockAnswer,onAnswer:i=>{c.clockAnswer=i;put('climate',d)}});
 function draw(){
   lineChart(by('roomChart'),{series:readings(c.day,c.metric),labels:locations,unit:metrics[c.metric].unit,
    lo:0,hi:23,current:c.hour,xText:n=>n+'时',points:true,onPick:move,description:days[c.day]+' · 室外和两室每小时的'+metrics[c.metric].name});
 }
 function move(hour){
   c.hour=hour;by('taken').textContent='';
   const p=sample(c.day,hour);
   const m=metrics[c.metric],values=p.measurements[c.metric];
   by('roomDate').value=c.day;
   by('hour').value=hour;by('hour').setAttribute('aria-valuetext',time(hour));
   by('hourBack').disabled=hour===0;by('hourNext').disabled=hour===23;
   by('clockLabel').textContent=p.date+' · '+time(hour);
   by('roomUnit').textContent=m.name+'（'+m.unit+'）· 点曲线选时刻';
   [...by('measureKind').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===c.metric)));
   values.forEach((v,i)=>by('reading'+i).textContent=format(v,m.unit));
   by('roomDiff').textContent=[1,2].map(i=>difference(values,c.metric,i)).join('，')+'。'+
    (c.metric?'两个百分数相减，差值用百分点表示。':'');
   by('windowReadings').innerHTML=p.vents.map(([lee,wind],i)=>`<div><b>${locations[i+1]}</b>${opening('背风窗',lee)}${opening('迎风窗',wind)}</div>`).join('')+
     (p.vents.flat().includes(null)?'<small>缺测表示没有记录，不能认定窗户关了。</small>':'');
   by('roomLine').textContent='当前三个文件均为 Sheet1 第 '+p.row+' 行。';
   compare();draw();put('climate',d);
 }
 by('roomDate').onchange=e=>{c.day=+e.target.value;move(c.hour)};
 by('hour').oninput=e=>move(+e.target.value);
 by('hourBack').onclick=()=>move(c.hour-1);by('hourNext').onclick=()=>move(c.hour+1);
 bindChoices(by('measureKind'),'measure',i=>{c.metric=i;move(c.hour)});
 const example=hour=>{c.day=3;c.metric=0;move(hour)};
 by('atNoon').onclick=()=>example(12);by('atNight').onclick=()=>example(21);
 by('ventGap').onclick=()=>example(14);
 by('roomCsv').onclick=()=>csvFile('温室逐时记录.csv',climateRows());
 by('takeRoom').onclick=()=>{
   addEvidence(d,record(c.day,c.hour,c.metric));by('taken').textContent=by('saved').textContent;
 };
 quiz(by('roomQuiz'),'5 月 5 日 21 时，哪间温室比室外凉？',['参考室','CVA 室','两室都更暖'],0,
   '对。参考室比室外低 2.0 ℃。只要找到这一个例子，就能说明温室里不一定更暖。',
   '查看 5 月 5 日 21 时的气温，找低于 16.6 ℃ 的那一间。');
 showNote(d);move(c.hour);
 const observer=new ResizeObserver(draw);observer.observe(by('roomChart'));
 return ()=>{calendar.ontoggle=null;observer.disconnect()};
}
