import {by,mount,esc,options,formText,csvFile,link} from './common.js';
import {lineChart} from './chart.js';
import {colors,observations,contrast,maxDay,growth} from './data.js';
import {potSource,outdated} from './labRecords.js';
import {showNote,notebook,draft,put,makeDraft,addEvidence,registerReport} from './notebook.js';

import {potView} from './potView.js';
import {potCrops,stageRecord,stageTable,hasStages} from './potStages.js';

const letters='ABCD';
const metrics=[['株高','厘米'],['展开的真叶数','片']];
const factors=['每天见光时长','花盆大小','栽培方式','每次浇水量','自己写一个条件'];
const empty=()=>({day:'',values:['','','','']});
const defaults=()=>makeDraft('field',{crop:'生菜',factor:0,custom:'',same:'',count:2,names:['','','',''],metric:0,rows:[empty(),empty(),empty()],pair:[0,1],selected:''});
export function field(){
 const d=draft('field')||defaults(),f=d.config;
 let observer,seenStale,shapes;
 const hasReadings=()=>f.rows.some(r=>hasStages(r)||r.values.some(v=>v!==''));
 const changedDesign=()=>!hasReadings()||window.confirm('更换实验设计会清空逐日读数和形态。旧证据会标记为待核。请先下载需要的记录。确认更换吗？');
 const stale=()=>d.evidence.map((_,i)=>Number(outdated(d,i))).join('');
 function potReport(){
   const [metric,unit]=metrics[f.metric];
   const {rows}=observations(f.rows,f.count);
   const shapes=stageRecord(f,rows);
   return {kind:'pots',metric,unit,labels:labels(),rows,shapes,
     csv:[['作物',f.crop],['只改变',factor()],['保持相同',f.same],['猜想',d.guess],['测量项目',metric+'（'+unit+'）'],
       ['天数',...labels()],...rows.map(r=>[r.day,...r.values]),...stageTable(shapes,labels())]};
 }
 registerReport(d,()=>by('errors').textContent?{problem:'请先检查逐日读数。'}:{report:potReport()});
 const save=()=>put('field',d);
 const groups=()=>Array.from({length:f.count},(_,j)=>j);
 const factor=()=>f.factor===4?f.custom.trim():factors[f.factor];
 const labels=()=>groups().map(i=>letters[i]+' 组'+(f.names[i].trim()?' · '+f.names[i].trim():''));
 function start(){
   observer?.disconnect();shapes?.dispose();
   mount('lab',`<a href="#lab" class="back">← 自主实验室</a>
   <div class="lead"><div class="eyebrow">动手观察 · 本机记录</div><h1>几盆苗，怎样比才公平？</h1><p>找同一品种、大小相近的幼苗，给每盆贴上字母。每组固定观察一株，尽量在每天同一时间量。由老师或家长陪同。</p></div>
   <section class="paper">
   <h2>先设计实验</h2>
   <div class="formgrid">
   <label>作物<input id="crop" list="potCrops" maxlength="30" value="${esc(f.crop)}"><datalist id="potCrops">${potCrops.map(name=>`<option value="${esc(name)}"></option>`).join('')}</datalist></label>
   <label>几组<select id="count">${options([2,3,4].map(i=>[i,i+' 组']),f.count)}</select></label>
   <label>只改变<select id="factor">${options(factors.map((v,i)=>[i,v]),f.factor)}</select></label>
   <label>测量什么<select id="metric">${options(metrics.map(([m,u],i)=>[i,m+'（'+u+'）']),f.metric)}</select></label>
   </div>
   <label id="own" ${f.factor===4?'':'hidden'}>我的条件<input id="custom" value="${esc(f.custom)}" maxlength="40"></label>
   <div id="treatments" class="formgrid">${groups().map(i=>`<label><strong style="color:${colors[i]}">${letters[i]} 组</strong><input id="name${i}" value="${esc(f.names[i])}" maxlength="44" placeholder="${f.factor===0?'每天见光多久':'填这个条件的具体设置'}"></label>`).join('')}</div>
   ${formText('哪些条件保持相同？','same',f.same,'写下相同的品种、测量时间和其他相同条件。',2)}
   ${formText('我的猜想','guess',d.guess,'我猜哪一组变化更大，因为……')}
   <p id="designStatus" class="guide"></p>
   </section>
   <section class="paper"><div class="row wrap"><h2>逐日记录</h2><button id="csv">下载记录表</button></div>
   <p class="muted" id="help"></p>
   <div class="measurements"><table><thead id="heads"></thead><tbody id="rows"></tbody></table></div>
   <div class="actions"><button id="add">＋ 增加一天</button><span id="errors" role="status"></span></div>
   <div class="row wrap"><h3 id="axis"></h3><span id="legend"></span></div>
   <div id="chart" class="chart"></div>
   <div class="formline">第<select id="at" aria-label="选择观察日"></select>天，比较<select id="a" aria-label="第一组"></select>与<select id="b" aria-label="第二组"></select></div>
   <section id="potView"></section>
   <div class="guide" id="difference"></div><div id="growth"></div><div class="actions"><button id="take" class="primary">记下证据 ＋</button><span id="taken" role="status"></span></div></section>
   ${notebook()}
   <details><summary>观察方法与数据来源</summary><p>读数由观察者填写。每组一株只能说明这些植株的差别。再做一轮时，可在相同条件下多观察几株，检查结论是否稳定。${link('https://openstax.org/books/concepts-biology/pages/1-2-the-process-of-science','OpenStax《生物学概念》第 1.2 节 · 实验变量与对照')}</p></details>`,'种植观察');
   shapes=potView(by('potView'),f,update);
   showNote(d);seenStale=stale();
   function editSetting(input,obj,k){
     // Commit an existing treatment on blur so typing does not cause repeated prompts.
     input.oninput=()=>{
       if(!hasReadings()){obj[k]=input.value;update()}
     };
     input.onchange=()=>{
       if(obj[k].trim()&&obj[k].trim()!==input.value.trim()&&hasReadings()){
         if(!changedDesign()){input.value=obj[k];return}
         f.rows=[empty(),empty(),empty()];f.selected='';table();
       }
       obj[k]=input.value;update();
     };
   }
   for(const k of ['crop','same','custom'])editSetting(by(k),f,k);
   groups().forEach(i=>editSetting(by('name'+i),f.names,i));
   for(const k of ['count','factor','metric'])by(k).onchange=e=>{
     if(!changedDesign()){
       e.target.value=f[k];return;
     }
     f[k]=+e.target.value;f.rows=[empty(),empty(),empty()];f.pair=[0,1];f.selected='';
     if(k==='factor')f.names=['','','',''];
     save();start();
   };
   function table(){
     by('heads').innerHTML='<tr><th>第几天</th>'+groups().map(i=>`<th style="color:${colors[i]}">${letters[i]} 组</th>`).join('')+'<th></th></tr>';
     by('rows').innerHTML=f.rows.map(({day,values},j)=>`<tr>
     <td><input aria-label="第 ${j+1} 行天数" type="number" min="1" max="${maxDay}" value="${esc(day)}"></td>
     ${groups().map(i=>`<td><input aria-label="第 ${j+1} 行 ${letters[i]} 组" type="number" inputmode="decimal" step="${f.metric?1:0.1}" min="0" max="10000" value="${esc(values[i])}"></td>`).join('')}
     <td><button aria-label="删除第 ${j+1} 行">×</button></td></tr>`).join('');
     [...by('rows').children].forEach((tr,j)=>{
       tr.querySelectorAll('input').forEach((input,i)=>input.oninput=()=>{
         if(!i){
           f.rows[j].day=input.value;
           f.selected=Number(input.value);
         }
         else{
           f.rows[j].values[i-1]=input.value;
           if(f.rows[j].day)f.selected=+f.rows[j].day;
         }
         update();
       });
       tr.querySelector('button').onclick=()=>{
         if((hasStages(f.rows[j])||f.rows[j].values.some(Boolean))&&!window.confirm('移除这天的读数和形态吗？'))return;
         f.rows.splice(j,1);
         if(!f.rows.length)f.rows.push(empty());
         table();update();
       };
     });
     by('help').textContent=(f.metric?'只数已展开的真叶，不数最初的子叶，每次都用相同标准。':'直尺从土面量到植株自然最高点，单位为厘米，最多填一位小数。')+'第一天填 1。没量就留空，零也算读数。';
   }
   by('add').onclick=()=>{
     f.rows.push(empty());table();update();by('rows').lastChild.querySelector('input').focus();
   };
   ['a','b'].forEach((id,i)=>by(id).onchange=e=>{f.pair[i]=+e.target.value;update()});
   by('at').onchange=e=>{f.selected=+e.target.value;update()};
   table();update();
   observer=new ResizeObserver(plot);observer.observe(by('chart'));
 }
 function plot(){
   const {rows}=observations(f.rows,f.count);
   const measured=rows.filter(r=>r.values.some(v=>v!==null));
   if(!measured.length||by('errors').textContent){
     by('chart').innerHTML='<div class="blank">'+(by('errors').textContent?'检查上方的读数。':'填下第一天的读数，图上就会出现对应的点。')+'</div>';return;
   }
   const series=groups().map(i=>rows.map(r=>r.values[i]===null?null:{x:r.day,y:r.values[i]}));
   lineChart(by('chart'),{series,unit:metrics[f.metric][1],labels:labels(),lo:rows[0].day,hi:rows[rows.length-1].day,current:f.selected,points:true,xText:n=>n+'天',description:'按观察日排列的学生记录，精确读数见上表',onPick:v=>{
     f.selected=rows.reduce((best,r)=>Math.abs(r.day-v)<Math.abs(best-v)?r.day:best,rows[0].day);update();
   }});
 }
 function update(){
   by('taken').textContent='';
   by('reportIssue').textContent='';
   const currentStale=stale();
   if(currentStale!==seenStale){showNote(d);seenStale=currentStale}
   const [metric,unit]=metrics[f.metric];
   const [a,b]=f.pair;
   const {rows,errors}=observations(f.rows,f.count);
   const inputs=[...by('rows').querySelectorAll('input')];
   if(f.rows.some(row=>hasStages(row)&&!row.day))errors.push('有形态记录的行也要填第几天。');
   if(inputs.some(input=>!input.validity.valid))errors.push(f.metric?'天数和叶片数请填整数。':'天数填整数，株高最多一位小数。');
   by('errors').textContent=errors[0]||'';
   const names=groups().map(i=>f.names[i].trim());
   const bad=!f.crop.trim()||!factor()?'先写清楚作物和要改变的条件。':names.some(n=>!n)?'分别写出各组的设置。':
     new Set(names).size!==f.count?'有两组设置相同，检查你要比较的条件。':!f.same.trim()?'再写下需要保持相同的条件。':'';
   by('designStatus').textContent=bad||'再检查一遍。除了“'+factor()+'”，还有哪项条件可能不小心变了？';
   if(!rows.some(r=>r.day===f.selected))f.selected=rows.length?rows[rows.length-1].day:'';
   const r=rows.find(r=>r.day===f.selected);
   by('at').innerHTML=options(rows.map(r=>[r.day,r.day]),f.selected)||'<option>—</option>';
   ['a','b'].forEach((id,j)=>by(id).innerHTML=options(groups().map(i=>[i,letters[i]+' 组']),f.pair[j]));
   const shapeNote=shapes.sync(rows,r,unit,errors[0]);
   const warning=errors[0]||bad||(a===b?'请选择不同的两组。':!r||r.values[a]===null||r.values[b]===null?'在同一天记下两组读数，再比较。':'');
   const result=warning||contrast(letters[a]+' 组',letters[b]+' 组',r.values[a],r.values[b],unit,f.metric?0:1);
   by('difference').textContent=result;
   const change=warning?null:growth(rows,r.day,a,b);
   let note='';
   by('growth').textContent='';
   if(change){
     const {start,gains}=change;
     const signed=value=>(value>0?'+':'')+value.toFixed(f.metric?0:1);
     const lead=gains[0]===gains[1]?'两组的变化量相同。':letters[gains[0]>gains[1]?a:b]+' 组的变化量更大。';
     note='从第 '+start.day+' 天到第 '+r.day+' 天，'+[a,b].map((n,i)=>letters[n]+' 组从 '+start.values[n]+' 到 '+r.values[n]+' '+unit+'（'+signed(gains[i])+' '+unit+'）').join('，')+'。'+lead;
     by('growth').innerHTML='<h3>从同一天起，变化了多少？</h3><p>'+note+'</p><small>变化量用最后的读数减去起点。两株苗最初的读数就可能不同。</small>';
   }else if(!warning){
     by('growth').textContent='再记一天，选较晚的一天，就能比较两组从共同起点到这天的变化。';
   }
   by('take').disabled=!!warning;
   by('take').onclick=()=>{
     if(warning)return;
     addEvidence(d,`自测 · ${f.crop}，只改${factor()}，保持相同的条件为${f.same}。第 ${r.day} 天测${metric}。${labels()[a]}为 ${r.values[a]} ${unit}，${labels()[b]}为 ${r.values[b]} ${unit}。${result}${note}${shapeNote}`,potSource(f,[a,b],r.day));
     seenStale=stale();by('taken').textContent=by('saved').textContent;
   };
   by('axis').textContent=metric+'（'+unit+'）';
   by('legend').innerHTML=groups().map(i=>`<b style="color:${colors[i]}">${letters[i]} 组 </b>`).join('　');
   by('csv').disabled=!!errors.length;
   by('csv').onclick=()=>csvFile('种植观察.csv',potReport().csv);
   save();plot();
 }
 start();return ()=>{observer?.disconnect();shapes?.dispose()};
}

