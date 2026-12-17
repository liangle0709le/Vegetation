import {tagSuffix} from './plantTag.js';
import {sightings,sightLabel,observationMethod,watchSummary,watchText,watchSource,watchGuide} from './milestone.js';
import {by,esc,csvFile,options,link} from './common.js';
import {compareTrial,pairsOf} from './repeats.js';
import {groupChart,designLink} from './repeatView.js';
import {interval} from './changes.js';
import {changeTable} from './changeTable.js';
import {lineChart} from './chart.js';
import {colors} from './data.js';
import {labels as cropNames} from '../atlas/directory.js';
import {criterion} from '../atlas/criteria.js';
import {intervalSource} from './labRecords.js';
import {addEvidence,showNote,registerReport,registerReplay,releaseJournal} from './notebook.js';
import {poured,pourEvidence,waterSpan,hasPour} from './watering.js';
import {airForm,airStats,airFinding,airContrast} from './airChecks.js';
import {temperatureMethod,checkDesign,tableRows} from './design.js';
import {measures,setupOf,validate,summary,stageSummary,seriesFor,asCSV,nearest,measured,observedAny,hasReading,value,comparePair,changePlant,resetReadings,recorded,unsaved} from './plotReadings.js';

const letters=[...'ABCD'];
const clone=fields=>fields.map(f=>({...f}));
const describe=f=>({name:cropNames[f.id],...criterion(f.id,f.index)});
const pairOptions=letters.map((letter,i)=>[i,letter+' 田']);
export const measureBoxes=(item,i,watch)=>`<div class="plotInputs">
 <label>株高 <input inputmode="decimal" autocomplete="off" maxlength="8" id="height${i}" placeholder="未测" aria-label="${item}田株高（厘米）"> 厘米</label>
 <label>真叶 <input inputmode="numeric" autocomplete="off" maxlength="5" id="leaves${i}" placeholder="未数" aria-label="${item}田展开真叶数（片）"> 片</label>
 <label class="stageSeen"><input type="checkbox" id="stageSeen${i}" aria-label="${item}田已对照实物确认阶段">已对照实物确认阶段</label>
 <label class="plantTag">新株号 <input inputmode="numeric" autocomplete="off" maxlength="3" id="plantTag${i}" placeholder="原株留空" aria-label="${item}田新株号"> 同一株沿用</label></div>
 ${watch?`<label class="watchInput">${watch.label}特征 <select id="seen${i}" aria-label="${item}田是否见到${watch.label}特征">${options(sightings,'')}</select></label>`:''}`;

const symbols={yes:'●',no:'○',unsure:'?'};
function dateButton(row,i,watch){
 const date=esc(row.day);
 if(!watch)return `<button data-date="${i}">${date}</button>`;
 const labels=row.fields.map((f,j)=>'ABCD'[j]+'田'+sightLabel(f)).join('，');
 const signs=row.fields.map((f,j)=>`<span>${'ABCD'[j]}${symbols[f.seen]||'–'}</span>`).join('');
 return `<button data-date="${i}" aria-label="${date}，${labels}">${date}<span class="sightingMarks" aria-hidden="true">${signs}</span></button>`;
}
export const replayPanel=`<section id="timeline" hidden>
 <div class="row wrap"><h3>回看观察</h3><button id="measureExport">下载记录</button></div>
 <div id="replay"></div>
 <section id="watchPanel" class="repeatBox" hidden>
  <h3 id="watchTitle"></h3>
  <p id="watchDay"></p><div id="watchGrid"></div>
  <small id="watchGuide"></small>
  <small>点田卡回看首次见到的那天。 ${link(observationMethod,'观察方法')}</small>
  <div class="actions"><button id="takeWatch">记下追踪证据 ＋</button><small id="watchSaved" role="status"></small></div>
 </section>
 <div id="historyData" hidden>
  <div class="row wrap"><b id="recordDate"></b><select aria-label="曲线指标" id="plotMeasure">${options(measures.map((m,i)=>[i,m.label+'（'+m.unit+'）']),0)}</select></div>
  <div class="chart" id="recordChart"></div>
  <div id="recordValues"></div>
  <small>只画自填读数。缺测或换了植株、作物、条件，折线就断开。点图回看最近一次记录。</small>
  <section class="repeatBox" id="repeatBox" hidden>
   <div class="row wrap"><h3>两组对照</h3>
    <select id="repeatMode" aria-label="按条件比较"><option value="day">当天读数</option><option value="gain">变化量</option></select></div>
   <div id="repeatStart" hidden><label>起点 <select id="groupDate"></select></label></div>
   <p id="repeatWhen"></p>
   <div id="repeatPlot"></div>
   <p id="repeatText" role="status"></p>
   <div class="guide" id="groupWater" hidden></div>
   <small id="repeatCaution"></small>
   <div class="actions"><button id="takeGroups">记下两组 ＋</button><small id="groupSaved" role="status"></small></div>
   <details><summary>怎么算？</summary><p>每组两田，两个读数相加再除以 2。比较变化时，先用每田的终点读数减去起点读数，再求平均。平均数可以有小数。</p>
   <small>同一田量两次仍是一田。条件来自方案，实际有变化请在解释中注明。${designLink()}</small></details>
  </section>
  <div class="pairPick"><span>比较</span><select id="fieldA" aria-label="第一块对照田">${options(pairOptions,0)}</select>
    <span>和</span><select id="fieldB" aria-label="第二块对照田">${options(pairOptions,1)}</select></div>
  <p id="pairFinding"></p>
  <section class="gains" id="interval" hidden>
   <div class="row wrap"><h3>这段时间，谁的变化量更大？</h3>
    <label>起点 <select id="startDate"></select></label></div>
   <p id="gainPeriod"></p>
   <div id="gainRows"></div>
   <div id="waterSpan" class="guide" hidden></div>
   <p id="gainResult" role="status"></p>
   <small id="gainCaution"></small>
   <div class="actions"><button id="saveGain">记下变化 ＋</button><small id="gainSaved" role="status"></small></div>
  </section>
 </div>
 <small id="snapshotHint" role="status"></small>
</section>`;

export const journalActions=`<div id="airMount"></div><div id="waterMount"></div><div class="actions">
 <button id="log" class="primary">记录四田</button><button id="take">记下证据 ＋</button>
 <button id="removeLog" hidden>删除当天记录</button></div><p id="logStatus" role="status"></p>`;

export function plotJournal(d,{save,stop,render,watch}){
 const c=d.config,trial=d.id==='trial';
 const water=trial&&c.design.target==='water';
 if(water){
   by('waterMount').innerHTML=`<section class="pourBox">
    <h3>测量后每株浇水 · 毫升</h3>
    <p>先量植株，再记实际浇入的水。确认没浇填 0，不知道就留空。</p>
    <div class="planCells">${letters.map((l,i)=>`<label>${l} 田<input id="pour${i}" inputmode="decimal" maxlength="10" placeholder="未记" autocomplete="off" aria-label="${l}田实浇毫升"></label>`).join('')}</div>
    <div class="actions"><button id="takePour">记下实浇量 ＋</button><small id="pourMessage" role="status"></small></div>
   </section>`;
   letters.forEach((_,i)=>by('pour'+i).oninput=e=>{
     stop();
     if(e.target.value.trim())c.fields[i].poured=e.target.value;
     else delete c.fields[i].poured;
     refresh();save();say(validate(c.fields));
   });
   by('takePour').onclick=takePour;
 }
 function takePour(){
   stop();
   const row=snapshot();
   const message=by('pourMessage');
   if(!matches(row))return say(message.textContent='请先记录当天的四田观察。');
   const body=pourEvidence(row);
   if(!body)return say(message.textContent='请记录两块计划量不同的田的实浇量。');
   addEvidence(d,c.day+' · '+cropNames[c.design.id]+'。'+body,row);
   message.textContent=by('saved').textContent;say(message.textContent);
 }
 const period=trial&&temperatureMethod(c.design)?c.design.tempTimes:null;
 const targets=period?checkDesign(c.design).target.cells.map(Number):undefined;
 let airInputs=[];
 if(period){
   by('airMount').innerHTML=airForm(period);
   airInputs=[...by('airMount').querySelectorAll('[data-air]')];
   for(const box of airInputs)box.oninput=()=>{
     stop();
     const f=c.fields[+box.dataset.air],h=+box.dataset.hour;
     // Earlier dates and the editable draft must never share a mutable reading.
     const next={...f.air};
     if(box.value.trim())next[h]=box.value;else delete next[h];
     if(Object.keys(next).length)f.air=next;else delete f.air;
     refresh();save();say(validate(c.fields,period));
   };
   by('takeAir').onclick=takeAir;
 }
 function takeAir(){
   stop();
   const row=snapshot();
   const message=by('airMessage');
   if(!matches(row))return say(message.textContent='请先记录当天的四田观察。');
   const body=airFinding(row,period,targets);
   if(!body)return say(message.textContent='至少两块计划温度不同的田要测齐当天的气温。');
   addEvidence(d,c.day+' · '+cropNames[c.design.id]+'。'+body,row);
   message.textContent=by('saved').textContent;say(message.textContent);
 }
 c.startSetup??=setupOf(c.fields);
 const needsLog=()=>unsaved(c)&&(!!c.day||observedAny(c.fields));
 registerReport(d,()=>{
   if(needsLog())return {problem:'请先记录四田，再保存报告。'};
   if(trial&&!c.logs.length)return {problem:'请先记录一次四田观察。'};
   if(!c.logs.length)return {};
   const plan=trial?{name:cropNames[c.design.id],start:criterion(c.design.id,c.design.stage).label,
     target:checkDesign(c.design).target.title,rows:tableRows(c.design),...(water?{water}:{}),...(period?{period,targets}:{}),...(watch?{watch}:{})}:null;
   const logs=c.logs.map(row=>({day:row.day,fields:row.fields.map(f=>{
     const {name,label,citation,url}=describe(f);
     return {id:f.id,index:f.index,condition:f.condition,name,label,citation,url,...(f.stageSeen===true?{stageSeen:true}:{}),...(f.plantTag?{plantTag:f.plantTag}:{}),
       height:value(f,'height'),leaves:value(f,'leaves'),...(water?{poured:poured(f)}:{}),...(period?{air:f.air}:{}),...(watch?{seen:f.seen||''}:{})};
   })}));
   return {report:{plan,logs}};
 });
 let selected=-1;
 const snapshot=()=>c.logs.find(row=>row.day===c.day);
 const matches=row=>recorded(c,row);
 const accept=()=>!unsaved(c)||confirm('当前观察还没记录。放弃这些修改吗？');
 const say=text=>by('logStatus').textContent=text;
 const metric=()=>measures[+by('plotMeasure').value];
 function finding(){
   const row=c.logs[selected];
   if(!row)return '';
   return comparePair(row,metric().key,+by('fieldA').value,+by('fieldB').value);
 }
 const baseline=()=>c.logs.findIndex(r=>r.day===by('startDate').value);
 const changes=()=>interval(c.logs,baseline(),selected,metric().key,+by('fieldA').value,+by('fieldB').value);
 const grouping=trial&&pairsOf(checkDesign(c.design).target.cells);
 if(grouping)by('fieldB').value=grouping[1].indices[0];
 function grouped(){
   if(!grouping||!c.logs[selected])return null;
   const gain=by('repeatMode').value==='gain';
   const first=gain?baseline():selected;
   if(gain&&(first<0||first>=selected))return {problem:'请把起点设在当前日期之前。'};
   return compareTrial(c.design,c.logs.slice(first,selected+1),metric().key);
 }
 function refreshGroups(){
   if(!grouping)return;
   by('groupSaved').textContent=matches(c.logs[selected])?'':'只显示已保存的记录。';
   by('takeGroups').disabled=!matches(c.logs[selected])||!grouped()?.summary;
 }
 function groupPanel(){
   if(!grouping)return;
   by('repeatBox').hidden=false;
   by('repeatMode').options[1].disabled=selected<1;
   if(selected<1)by('repeatMode').value='day';
   by('repeatStart').hidden=by('repeatMode').value!=='gain';
   by('groupDate').value=by('startDate').value;
   const r=grouped();
   by('repeatWhen').textContent=r.when?r.when+' · '+r.target+' · '+r.metric:'';
   by('repeatPlot').innerHTML=groupChart(r,r.unit);
   by('repeatText').textContent=r.problem||r.result+r.example;
   const panel=by('groupWater');
   panel.hidden=!r.supply;
   panel.replaceChildren();
   if(r.supply){
     for(const line of [r.supply.pairs[0].scope,...r.supply.pairs.map(g=>g.text),r.supply.note]){
       const part=document.createElement('div');part.textContent=line;panel.append(part);
     }
   }
   by('repeatCaution').textContent=r.caution||'';
   refreshGroups();
 }
 by('repeatMode').onchange=groupPanel;
 by('groupDate').onchange=()=>{by('startDate').value=by('groupDate').value;plot()};
 by('takeGroups').onclick=()=>{
   stop();
   const r=grouped();
   if(!r?.summary||!matches(c.logs[selected]))return;
   addEvidence(d,'自测 · '+cropNames[c.design.id]+' · '+r.summary,r.source);
   by('groupSaved').textContent=by('saved').textContent;
 };
 const linkedWater=r=>water&&!r.problem?waterSpan(r.span,r.rows.map(x=>x.i)):null;
 function gainPanel(){
   by('interval').hidden=c.logs.length<2;
   if(c.logs.length<2)return;
   const r=changes();
   by('gainPeriod').textContent='终点 '+c.logs[selected].day+(r.days?' · 相隔 '+r.days+' 天 · '+r.label:'');
   by('gainRows').innerHTML=r.problem?'':changeTable(r);
   const supply=linkedWater(r);
   by('waterSpan').hidden=!supply;
   by('waterSpan').textContent=supply?.text||'';
   by('gainResult').textContent=r.problem||r.result;
   by('gainCaution').textContent=r.caution||'';
   by('gainSaved').textContent='';
   by('saveGain').disabled=!!r.problem;
 }
 by('saveGain').onclick=()=>{
   stop();
   const r=changes();
   if(r.problem)return;
   const status=by('gainSaved');
   if(!matches(c.logs[selected])){status.textContent='请先记录当前观察，或点日期回看。';return}
   const [a,b]=r.rows.map(row=>c.fields[row.i]);
   if(trial&&a.condition===b.condition){status.textContent='请选不同条件的两块田。';return}
   const where=r.rows.map(({i})=>letters[i]+' 田'+tagSuffix(c.fields[i])+'（'+(c.fields[i].condition||'条件未填')+'）').join('、');
   addEvidence(d,`自测 · ${cropNames[a.id]} · ${r.label}。${r.span[0].day} 至 ${c.day}，相隔 ${r.days} 天。${where}。${r.detail}${r.result}${r.caution}${linkedWater(r)?.text||''}`,intervalSource(r.span,r.rows.map(x=>x.i),metric().key,water));
   status.textContent=by('saved').textContent;
 };
 function refresh(){
   const row=c.logs[selected];
   if(water){
     letters.forEach((_,i)=>{
       const input=by('pour'+i),v=c.fields[i].poured??'';
       if(input.value!==v)input.value=v;
     });
     by('pourMessage').textContent='';
   }
   if(period){
     for(const box of airInputs){
       const val=c.fields[+box.dataset.air].air?.[box.dataset.hour]??'';
       if(box.value!==val)box.value=val;
     }
     by('airResult').innerHTML=c.fields.map((f,i)=>{
       const s=airStats(f,period);
       return '<small>'+letters[i]+' 田 · '+esc(s.issue||s.summary)+'</small>';
     }).join('');
     const check=by('airContrast');
     check.textContent=airContrast(c,period,targets)?.text||'';
     check.hidden=!check.textContent;
     by('airMessage').textContent='';
   }
   by('removeLog').hidden=!snapshot();refreshGroups();
   if(watch){
     by('takeWatch').disabled=!row||!matches(row);
     by('watchSaved').textContent='';
   }
   by('gainSaved').textContent='';
   by('snapshotHint').textContent=!row?'':matches(row)?(observedAny(row.fields)?'田块和记录已同步。':'只保存了图鉴示意，未记录实物观察。'):'正在编辑。曲线只显示已保存的观察。';
   by('replay').querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selected&&!!matches(row))));
 }
 function milestones(row){
   const span=c.logs.slice(0,selected+1);
   by('watchPanel').hidden=false;
   by('watchTitle').textContent='追踪 · '+watch.label+'　'+watch.note;
   by('watchDay').textContent='截至 '+row.day+' · 只看已记录的日期';
   by('watchGuide').textContent=watchGuide(span);
   const {fields}=watchSummary(span);
   by('watchGrid').innerHTML=fields.map(({letter,first,condition,detail,last})=>`<button ${first?'':'disabled'}>
     <b>${letter} 田 · 当天${last}</b><small>${esc(condition)}</small><small>${detail.split('，').map(esc).join('<br>')}</small></button>`).join('');
   by('watchGrid').querySelectorAll('button').forEach((btn,i)=>{
     if(fields[i].first)btn.onclick=()=>select(c.logs.findIndex(r=>r.day===fields[i].first));
   });
 }
 function takeWatch(){
   stop();
   const span=c.logs.slice(0,selected+1);
   if(!span.length||!matches(span.at(-1)))return say('请先记录当天的四田观察。');
   if(!watchSummary(span).comparable){
     const warning='请在两种不同条件下都留下“见到”或“未见”的记录。';
     by('watchSaved').textContent=warning;say(warning);return;
   }
   addEvidence(d,watchText(span,watch,cropNames[c.design.id]),watchSource(span,watch.key));
   by('watchSaved').textContent=by('saved').textContent;say(by('saved').textContent);
 }
 if(watch)by('takeWatch').onclick=takeWatch;
 function plot(){
   const row=c.logs[selected];
   if(!row)return;
   if(watch)milestones(row);
   const any=c.logs.some(log=>measured(log.fields));
   by('historyData').hidden=!any;
   if(!any)return;
   const {key,label,unit}=metric();
   const {days,series,start}=seriesFor(c.logs,key);
   const here=days[selected];
   const hasMetric=row.fields.some(f=>Number.isFinite(value(f,key)));
   by('recordDate').textContent=row.day+(hasMetric?' · 自测':observedAny(row.fields)?' · 该项未测':' · 图鉴示意');
   by('recordValues').innerHTML=row.fields.map((f,i)=>{
     const n=value(f,key);
     return `<span><b style="color:${colors[i]}">${letters[i]} · ${esc(cropNames[f.id]+tagSuffix(f))}</b> ${n==null?'未测':n+' '+unit}</span>`;
   }).join('');
   by('pairFinding').textContent=finding();gainPanel();groupPanel();
   const root=by('recordChart');
   if(!series.some(line=>line.some(Boolean))){
     root.textContent='还没有这个指标的读数。';root.onclick=null;return;
   }
   const full=days.at(-1)>300;
   lineChart(root,{series,unit,labels:pairOptions.map(p=>p[1]),lo:0,hi:days.at(-1),current:here,baseline:days[baseline()],points:true,
     xText:x=>new Date(start+x*86400000).toISOString().slice(full?2:5,10).replaceAll('-','/'),
     description:'四田'+label+'（'+unit+'），横轴为观察日期。下方可查看选中日期的读数。',
     onPick:x=>select(nearest(days,x))});
 }
 function mark(){
   const range=by('replayRange');
   if(range&&selected>=0){
     range.value=selected;
     range.setAttribute('aria-valuetext',c.logs[selected].day);
   }
   refresh();plot();
   const tabs=by('replay').querySelector('.logDates');
   const tab=tabs.children[selected];
   if(tab)tabs.scrollLeft+=tab.getBoundingClientRect().left-tabs.getBoundingClientRect().left-(tabs.clientWidth-tab.offsetWidth)/2;
 }
 function select(i){
   stop();
   if(!accept()){mark();return}
   selectSaved(i);
 }
 registerReplay(d,day=>{
   const i=c.logs.findIndex(r=>r.day===day);
   if(i<0)return;
   stop();
   if(!accept())return;
   selectSaved(i);
   by('observed').focus();
   by('observed').scrollIntoView({block:'center'});
 });
 function selectSaved(i){
   const row=c.logs[i];
   selected=i;
   c.fields=clone(row.fields);c.startSetup=setupOf(c.fields);
   by('observed').value=c.day=row.day;
   render();mark();by('reportIssue').textContent='';
   say('已载入 '+row.day+' 的观察记录。');
 }
 function history(){
   by('timeline').hidden=!c.logs.length;
   const starts=c.logs.slice(0,-1).map(r=>[r.day,r.day]);
   by('startDate').innerHTML=options(starts,by('startDate').value);
   if(grouping)by('groupDate').innerHTML=by('startDate').innerHTML;
   if(trial)by('editPlan').hidden=!!c.logs.length;
   selected=c.logs.findIndex(row=>row.day===c.day);
   if(selected===-1)selected=c.logs.length-1;
   by('replay').innerHTML=(c.logs.length>1?`<input type="range" min="0" max="${c.logs.length-1}" aria-label="回看观察日期" id="replayRange">`:'')
     +'<div class="logDates">'+c.logs.map((row,i)=>dateButton(row,i,watch)).join('')+'</div>'
     +(watch?'<small>● 见到　○ 未见　? 拿不准　– 未观察</small>':'');
   if(by('replayRange'))by('replayRange').oninput=e=>select(+e.currentTarget.value);
   by('replay').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>select(i));
   for(const [i,option] of [...by('plotMeasure').options].entries())
     option.disabled=!c.logs.some(r=>r.fields.some(f=>Number.isFinite(value(f,measures[i].key))));
   if(by('plotMeasure').selectedOptions[0]?.disabled){
     const available=[...by('plotMeasure').options].find(o=>!o.disabled);
     if(available)by('plotMeasure').value=available.value;
   }
   mark();
 }
 by('observed').value=c.day;
 by('observed').onchange=e=>{
   stop();
   const day=e.target.value;
   if(day===c.day)return;
   const previous=snapshot();
   const existing=c.logs.find(r=>r.day===day);
   // A fresh date carries the current setup. Reopening a saved day replaces it.
   if(existing){
     if(!accept()){e.target.value=c.day;return}
     selectSaved(c.logs.indexOf(existing));return;
   }
   if(c.day&&(observedAny(c.fields)||previous&&observedAny(previous.fields))){
     const dirty=c.fields.some((f,i)=>JSON.stringify(f.air)!==JSON.stringify(previous?.fields[i].air))||[...measures,{key:'seen'},{key:'poured'},{key:'stageSeen'}].some(({key})=>c.fields.some((f,i)=>
       String(f[key]??'')!==String(previous?.fields[i][key]??'')));
     if(dirty&&!confirm('放弃尚未记录的读数并换日期吗？')){e.target.value=c.day;return}
     resetReadings(c.fields);
     say('已留空上次读数。请填本次测量。');
   }else say('已保留作物、条件和阶段。请核对后记录。');
   c.day=day;
   if(previous)c.startSetup=setupOf(previous.fields);
   render();
 };
 by('newLog').onclick=()=>{
   stop();if(!accept())return;
   if(snapshot())c.fields=clone(snapshot().fields);
   c.day=by('observed').value='';
   resetReadings(c.fields);c.startSetup=setupOf(c.fields);render();say('已保留作物和条件。请填写新日期，按当天情况调整阶段。');
   by('observed').focus();
 };
 by('log').onclick=()=>{
   stop();
   if(!c.day||!by('observed').validity.valid)return say('请填写实际观察日期。只看模型可直接记下证据。');
   const issue=validate(c.fields,period);if(issue)return say(issue);
   const prior=snapshot();
   if(trial&&!hasReading(c.fields))return say(water?'请记录当天的浇水量或生长观察。':period?'请先填写当天的实测气温或生长观察。':watch?'请填入当天观察到的特征、株高或真叶数。':'请填入实际测得的株高或真叶数。');
   if(recorded(c,prior))return say('这一天的记录没有变化。');
   if(prior&&!confirm('替换 '+c.day+' 的四田记录？'))return;
   if(prior)prior.fields=clone(c.fields);
   else c.logs.push({day:c.day,fields:clone(c.fields)});
   c.logs.sort((a,b)=>a.day.localeCompare(b.day));
   c.startSetup=setupOf(c.fields);save();history();showNote(d);say('已记录 '+c.day+(observedAny(c.fields)?' 的四块田。':' 的图鉴示意，未记录实物观察。'));
 };
 by('removeLog').onclick=()=>{
   stop();
   if(!snapshot()||!confirm('删除 '+c.day+' 的四田记录？观察本中的证据会保留。'))return;
   c.logs=c.logs.filter(row=>row.day!==c.day);
   c.day=by('observed').value='';
   resetReadings(c.fields);c.startSetup=setupOf(c.fields);history();render();showNote(d);say('已删除当天记录。');
 };
 by('measureExport').onclick=()=>csvFile('四田观察.csv',asCSV(c.logs,describe,watch,period,water,targets));
 by('take').onclick=()=>{
   stop();
   const logged=matches(snapshot());
   if(needsLog())return say('请先记录四田，再把本次观察存为证据。');
   if(trial){
     if(!logged)return say('请先记录四田，再记下证据。');
     if(water&&!measured(c.fields)&&hasPour(c.fields))return takePour();
     if(period&&!measured(c.fields)&&c.fields.some(f=>f.air))return takeAir();
     if(watch&&!measured(c.fields))return takeWatch();
     const a=+by('fieldA').value,b=+by('fieldB').value,key=metric().key;
     if(!matches(c.logs[selected]))return say('请先点选要引用的观察日期。');
     if(a===b||[a,b].some(i=>!Number.isFinite(value(c.fields[i],key))))
       return say('请选两块不同的田，并确认都有这个指标的读数。');
     if(c.fields[a].condition===c.fields[b].condition)return say('两田条件相同。请另选一块不同条件的田对照。');
   }

   const body=c.fields.map((field,i)=>{
     const s=describe(field),reading=logged?summary(field):'';
     return letters[i]+' 田'+tagSuffix(field)+(field.condition?'（'+field.condition+'）':'')+' '+s.name+' · '+stageSummary(field,s.label)+'（图鉴特征：'+s.note+'，'+s.citation+'）'+(reading?'，自填读数：'+reading:'');
   }).join('。');
   const comparison=logged&&matches(c.logs[selected])&&measured(c.fields)?finding():'';
   const a=+by('fieldA').value,b=+by('fieldB').value;
   const pair=comparison&&a!==b&&(c.fields[a].id!==c.fields[b].id||
     [a,b].every(i=>Number.isFinite(value(c.fields[i],metric().key))))?'。'+comparison:'';
   const kind=logged&&observedAny(c.fields)?'四田记录':'图鉴形态对照';
   addEvidence(d,(logged?c.day+' · ':'')+kind+'。'+body+pair,logged?snapshot():null);
   say(by('saved').textContent);
 };
 by('plotMeasure').onchange=plot;
 by('startDate').onchange=by('fieldA').onchange=by('fieldB').onchange=plot;
 if(watch)letters.forEach((_,i)=>{
   by('seen'+i).onchange=e=>{
     if(e.target.value)c.fields[i].seen=e.target.value;else delete c.fields[i].seen;
     refresh();save();say('');
   };
 });
 letters.forEach((_,i)=>{
   by('stageSeen'+i).onchange=e=>{
     stop();
     if(e.target.checked)c.fields[i].stageSeen=true;
     else delete c.fields[i].stageSeen;
     refresh();save();say('');
   };
   by('plantTag'+i).oninput=e=>{
     stop();
     const f=c.fields[i],label=letters[i]+' 田';
     const items=['株高','真叶数',...(watch?['特征观察']:[]),...(water?['单株浇水量']:[])];
     const changed=changePlant(f,e.target.value,()=>confirm(label+' 换株后，当前填写的'+items.join('、')+'将清空。已保存的记录暂时不变。确认换株吗？'));
     if(!changed){e.target.value=f.plantTag||'';return}
     by('stageSeen'+i).checked=false;
     for(const {key} of measures)by(key+i).value='';
     if(watch)by('seen'+i).value='';
     refresh();save();say(validate(c.fields,period)||label+' 已换株，请重新观察和测量。');
   };
 });
 for(const [i] of letters.entries())for(const {key} of measures){
   by(key+i).oninput=e=>{
     stop();c.fields[i][key]=e.target.value;refresh();save();say(validate(c.fields,period));
   };
 }
 history();
 let width=0;
 const observer=new ResizeObserver(entries=>{
   const w=entries[0].contentRect.width;
   if(w!==width&&w>0){width=w;plot()}
 });
 observer.observe(by('timeline'));
 return {refresh,accept,dispose:()=>{observer.disconnect();releaseJournal(d)}};
}
