import {drawTreatments,pairsOf} from './repeats.js';
import {designLink} from './repeatView.js';
import {observationMethod} from './milestone.js';
import {contexts} from './temperatureSources.js';
import {daylightHint,eggplantSources} from './daylight.js';
import {by,esc,link,links,mount,options,formText,quiz} from './common.js';
import {soilDesign,temperatureMethod,tempTimes,blankDesign,conditions,checkDesign,initialFields,tableRows} from './design.js';
import {schedules} from '../atlas/stages.js';
import {loadPlots} from './plotLoader.js';
import {labels as cropNames,groups,categories} from '../atlas/directory.js';
import {draft,makeDraft,put,status,savedLocally} from './notebook.js';
import {asCSV} from './plotReadings.js';
import {criterion} from '../atlas/criteria.js';
import {csvFile} from '../download.js';
import './trial.css';

export function watchOf(plan){
 const i=schedules[plan?.id]?.stages.findIndex(s=>s.key===plan.watch);
 return i>=0?criterion(plan.id,i):null;
}
export function designSummary(plan){
 const watch=watchOf(plan);
 const target=checkDesign(plan).target;
 const crop=cropNames[plan.id];
 return `<details class="trialSummary"><summary>方案 · 只改${target.title}</summary>
  <p>${crop} · 起始阶段为${schedules[plan.id].stages[plan.stage].label}。四田采用同一品种和测量方法。</p>
  ${watch?`<p>追踪 · ${watch.label}　${watch.note}　${link(watch.url,watch.citation)}</p>`:''}
  <table><thead><tr><th>条件</th><th>A</th><th>B</th><th>C</th><th>D</th></tr></thead><tbody>${tableRows(plan).map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')}</tbody></table>
  <small>表中是你的计划。实际条件如有变化，请在解释中注明。</small></details>`;
}

export const menu=groups.map((group,i)=>`<optgroup label="${categories[i]}">${options(group.map(id=>[id,cropNames[id]]))}</optgroup>`).join('');

function trialFailure(d){
 const {design,logs=[]}=d.config;
 const name=cropNames[design?.id]||'四田';
 mount('lab',`<section class="paper">
   <p role="alert">四田暂时无法打开，请检查网络。</p>
   <h2>${name} · ${logs.length} 天记录</h2><p>${esc(d.guess)}</p>
   <div id="savedPlan"></div>
   <div class="actions"><button id="retryLesson">重新加载</button>
     ${logs.length?'<button id="saveReadings">下载记录</button>':''}
     <a href="#notes">观察本</a><a href="#lab">返回实验室</a></div>
   ${status()}</section>`,'四田实验');
 by('retryLesson').onclick=()=>{
   if(savedLocally()||confirm('浏览器没有保存草稿，重新加载会丢失本页记录。已另存需要的内容吗？'))location.reload();
 };
 if(logs.length)by('saveReadings').onclick=()=>csvFile('四田观察.csv',asCSV(logs,f=>({name:cropNames[f.id],...criterion(f.id,f.index)}),watchOf(design),temperatureMethod(design)?design.tempTimes:null,design?.target==='water',temperatureMethod(design)?checkDesign(design).target.cells.map(Number):null));
 if(design&&cropNames[design.id]){
   try{by('savedPlan').innerHTML=designSummary(design)}catch{ /* Older drafts can still export their readings. */ }
 }
}
const soilCrop=initial=>initial==='soilmaize'?'maize':initial==='soiltomato'?'tomato':null;
export function existingTrial(initial,plan){
 if(soilCrop(initial)||initial==='water'||initial==='temperature'){
   const target=soilCrop(initial)?'soil':initial;
   if(plan.target!==target||(soilCrop(initial)&&soilCrop(initial)!==plan.id)){
     return `<p class="guide" id="existingTrial">保留了上次的${cropNames[plan.id]}实验，未套用新方案。<a href="#notes">查看草稿</a></p>`;
   }
 }
 if(!groups.flat().includes(initial)||initial===plan.id)return '';
 return `<p class="guide" id="existingTrial">你打开的是${cropNames[initial]}。正在继续上次的${cropNames[plan.id]}实验。<a href="#notes">查看草稿</a></p>`;
}

// A student can read and save a plan before any rendering code is requested.
export function trialPage(initial){
 const fromThermal=initial==='temperature',fromWater=initial==='water';
 const id=soilCrop(initial)|| (fromThermal?'lettuce':fromWater?'bean':groups.flat().includes(initial)?initial:'maize');
 const d=draft('trial')||makeDraft('trial',{logs:[],day:''});
 if(soilCrop(initial)&&!d.config.design){
   d.config.design=soilDesign(id,draft('soil')?.config);
 }
 if(fromWater&&!d.config.design)d.config.design={...blankDesign(id),target:'water'};
 if(fromThermal&&!d.config.design){
   d.config.design={...blankDesign(id),target:'temperature',tempTimes:'daily'};
 }
 let left=false,dispose;
 async function enter(){
   mount('lab','<p role="status">正在打开四田…</p>','四田实验');
   window.scrollTo(0,0);
   try{
     const {plots}=await loadPlots();
     if(!left)dispose=plots(true,initial,true);
   }catch(error){
     if(left)return;
     console.warn('Four plots unavailable',error);
     trialFailure(d);
   }
 }
 if(d.config.active||d.config.logs?.length)enter();
 else planner(d,id,enter,initial);
 return ()=>{left=true;dispose?.()};
}

function planner(d,id,start,initial){
 const plan=d.config.design??=blankDesign(id);
 plan.tempTimes??='daily';
 plan.values.soil??=['','','',''];
 const save=()=>put('trial',d);
 mount('lab',`<a class="back" href="#lab">← 自主实验室</a>
 <div class="lead"><span class="eyebrow">四田实验　/　设计方案</span><h1>只改一个条件</h1>
 <p>让四组植株从相同的起点出发。选一个想研究的条件，再比较株高、真叶数或首次见到某个特征的日期。</p></div>
 ${existingTrial(initial,plan)}
 <div class="paper design"><h2 class="stageTitle"><i>1</i>选作物和研究条件</h2>
 <div class="actions">
  <label>作物 <select id="designCrop">${menu}</select></label>
  <label>起始阶段 <select id="designStage"></select></label>
  <label>想研究 <select id="designTarget">${options(conditions.map(r=>[r.key,r.title]),plan.target)}</select></label>
 </div>
 <div class="actions"><label>追踪特征 <select id="watchKey"></select></label><small id="watchRef"></small></div>
 <p class="guide" id="watchIntro" hidden>每田固定一株，尽量在同一时段观察。每次分别记录见到、未见或拿不准。没看就留作“未观察”。${link(observationMethod,'记录方法')}</p>
 <section id="soilHint" class="drawPlots" hidden>
  <b>同一种作物，两种土</b>
  <p>每种土装两盆，花盆大小、装土体积、排水孔和浇水量保持相同。每盆固定观察一株。分不清土类时，用“土样甲、土样乙”给样本编号。</p>
  <p>填写土壤后，栽培方式按土培记录。比较两组实测变化，别用算例的存水量预测株高。<a href="#soil">看土壤存水 →</a></p>
  <div class="check" id="soilPlanQuiz"></div>
 </section>
 <section id="pourHint" class="drawPlots" hidden>
  <b>每天先量，再浇</b>
  <p>每田固定观察一株盆栽。每天同一时刻先量株高，再分别量出浇入每盆的水。保持花盆、土量和排水条件相同，留意雨水。</p>
  <p>计划按每株每天的毫升数填写。实际浇多少要和老师商量。<a href="#water">毫米和毫升怎么换？</a></p>
  <div class="check" id="pourQuiz"></div>
 </section>
 <section id="temperatureHint" class="drawPlots" hidden>
 <label>每天测温 <select id="tempTimes">${options(tempTimes,plan.tempTimes)}</select></label>
 <p>四田在相同时刻测气温。把每田当天的读数相加，除以测量次数。只在上学时测，就只能比较这些时刻的平均值。</p>
 <p id="cropTemp"></p>
 <details id="eggplantRange" hidden><summary>平均数一样，昼夜也一样吗？</summary>
 <p>PROSEA 记载，茄子适宜的白天气温为 25～35 ℃，夜间为 20～27 ℃。不同品种和地区可能有差异。</p>
 <small>${link(eggplantSources[0][1],eggplantSources[0][0])}</small>
 <p>假设两块田白天和夜间各测一次。甲田为 30 ℃、22 ℃，乙田为 36 ℃、16 ℃。两次读数的平均值都是 26 ℃。</p>
 <div id="eggplantQuiz"></div></details>
 <small>表中填计划值。比较时也要留意气温起伏。<a href="#thermal">看两天的气温曲线 →</a></small>
 </section>
 <details id="dayHint"><summary>照得久，还是照得强？</summary>
 <p>每天照几小时，讲的是时长。光有多强，讲的是强度。四田只改时长，尽量让光源、距离和温度相同。</p>
 <div id="lightQuiz"></div>
 <small>${link('https://extension.oregonstate.edu/gardening/techniques/environmental-factors-affecting-plant-growth','俄勒冈州立大学 · Light')}</small>
 <h3>研究者观察了什么？</h3>
 <p id="flowerExample"></p><small>要知道哪组长得更高，还得量一量。示例不一定适用于图鉴品种。</small>
 <div id="flowerLinks" class="actions"></div><a id="oilTrial" href="#bloom">看油菜初花试验 →</a></details>
 <h2 class="stageTitle"><i>2</i>猜猜会怎样</h2>
 ${formText('我的猜想','designGuess',d.guess,'如果只改变光照时长，哪块田的真叶会更多？',1)}
 <h2 class="stageTitle"><i>3</i>给四块田填条件</h2><p>先填绿色框里的 A、B、C、D 四格。其他条件约定相同，可整行留空。表里的数由你设计，实际种植请听老师指导。</p>
 <small>用肥只记录同一种肥料、同一观察期的计划用量。比较时也要约定好种植间距、浇水和测量的时间。</small>
 <div class="planGrid">
 ${conditions.map(({key,title,unit,values})=>`<div class="planRow" data-row="${key}">
 <div class="row"><b>${title}${unit?'（'+unit+'）':''}</b><button data-copy="${key}">都用 A 的值</button></div>
 <div class="planCells">${[...'ABCD'].map((letter,i)=>{
   const attr=`data-var="${key}" data-index="${i}" id="${key}Plan${i}" aria-label="${letter}田${title}"`;
   const value=plan.values[key][i];
   return `<label>${letter}${values?`<select ${attr}>${options([['','—'],...values.map(v=>[v,v])],value)}</select>`:
     `<input ${attr} inputmode="${key==='temperature'?'text':'decimal'}" maxlength="11" placeholder="—" value="${esc(value)}">`}</label>`;
 }).join('')}</div></div>`).join('')}</div>
 <div class="drawPlots">
  <div class="row wrap"><b>两种条件，各两田</b><button id="drawPlots">抽签分田</button></div>
  <p id="drawHint" role="status"></p>
  <details><summary>为什么每组要有两田？</summary>
   <p>同样的条件下，两株也可能长得不同。让每种条件分别用在两块田，先看组内差别，再比较两组平均值。</p>
   <p>抽签能减少总把某种条件放在靠窗位置的偏差。每块田应能单独安排条件。同一盏灯下的两株共用光照，不能算两次独立的补光试验。</p>
   <small>每组两田用于课堂练习，不能推断普遍规律。${designLink()}　<a href="#bloom">看油菜试验 →</a></small>
  </details>
 </div>
 ${status()}
 <label class="confirmSame"><input type="checkbox" id="sameMethod" ${plan.confirmed?'checked':''}> 四田用同一品种、相同起始阶段和测量方法。其他条件尽量保持相同。</label>
 <p class="guide" id="designReview" role="status"></p>
 <div class="actions"><button class="primary" id="startTrial">进入四田 →</button><a href="#plot-lab">自由观察</a></div>
 </div>`,'四田实验');
 quiz(by('soilPlanQuiz'),'甲组换土，又多浇了水。哪一步能让比较更公平？',
   ['把两组的浇水量调成相同','让甲组的盆更大'],0,'对。只换土，其他条件尽量相同。','这样连盆的大小也变了。');
 quiz(by('pourQuiz'),'周三先量株高，再浇水。哪次浇水发生在周三测量之前？',
   ['周二量完后浇的水','周三量完后浇的水'],0,'对。比较周二到周三的株高变化，要看两次测量之间浇了多少。','周三量完才浇的水，要放到下一段时间看。');
 quiz(by('lightQuiz'),'同一盏灯、同一距离，每天多开一会儿。直接改变了什么？',
   ['光照时长','灯的亮度','植株高度'],0,'对。是否长得更高，得看株高记录。','开灯时间变长了。不能据此判断亮度或株高。');
 function updateWatch(){
   const watch=watchOf(plan);
   by('watchIntro').hidden=!watch;
   by('watchRef').innerHTML=watch?link(watch.url,watch.citation):'可只量株高或数真叶';
 }
 function stages(){
   by('designCrop').value=plan.id;
   const phases=schedules[plan.id].stages;
   by('watchKey').innerHTML=options([['','暂不追踪'],...phases.map(s=>[s.key,s.label+' · '+s.note])],plan.watch);
   updateWatch();
   const range=by('eggplantRange');
   range.hidden=plan.id!=='eggplant';
   range.open=false;
   if(!range.hidden)quiz(by('eggplantQuiz'),'哪块田的两次读数都在对应的范围内？',
     ['甲田','乙田','两块田'],0,'对。乙田白天高于 35 ℃，夜间低于 20 ℃。仅凭两次读数，还不能判断哪块田长得更好。','先比白天，再比夜间。两个平均数相同，气温起伏也可能不同。');
   const temp=contexts[plan.id];
   by('cropTemp').hidden=!temp;
   by('cropTemp').innerHTML=temp?`${esc(temp.note)} <small>${link(temp.url,temp.ref)}　${link(links.atlas+'?stage='+temp.phase+'#'+plan.id,'看图鉴')}</small>`:'';
   const example=daylightHint(plan.id);
   by('flowerExample').textContent=example.note;
   by('flowerLinks').innerHTML=example.sources.map(([title,url])=>link(url,title)).join(' ');
   by('designStage').innerHTML=options(schedules[plan.id].stages.map((s,i)=>[i,s.label]),plan.stage);
 }
 function refresh(){
   const state=checkDesign(plan);
   by('oilTrial').hidden=plan.id!=='rapeseed';
   by('soilHint').hidden=plan.target!=='soil'&&!plan.values.soil.some(Boolean);
   by('pourHint').hidden=plan.target!=='water';
   by('temperatureHint').hidden=plan.target!=='temperature';
   by('dayHint').hidden=plan.target!=='light';
   by('designGuess').placeholder=watchOf(plan)?'哪块田会先看到“'+watchOf(plan).note+'”？':'只改变'+state.target.title+'，你觉得哪块田的植株会更高？';
   const chosen=document.querySelector(`[data-row="${plan.target}"]`);
   if(chosen?.previousElementSibling)chosen.parentNode.prepend(chosen);
   document.querySelectorAll('[data-row]').forEach(row=>{
     row.classList.toggle('research',row.dataset.row===plan.target);
     row.classList.toggle('extraChange',row.dataset.row!==plan.target&&!!state.rows.find(r=>r.key===row.dataset.row).varies);
   });
   const problem=state.problem||(!plan.confirmed?'请确认四田的起点与测量方法相同。':!d.guess.trim()?'写下你的猜想。':'');
   by('designReview').textContent=problem||'只改变了'+state.target.title+'。接下来记录各田的真实观察。';
   by('startTrial').disabled=!!problem;
   const pairs=!state.problem&&pairsOf(state.target.cells);
   const canDraw=!!drawTreatments(plan,()=>0);
   by('drawPlots').disabled=!canDraw;
   by('drawHint').textContent=pairs?pairs.map(g=>g.indices.map(i=>'ABCD'[i]).join('、')+' 田 · '+g.label+(state.target.unit||'')).join('　')+'。记录后可比组平均。':
     canDraw?'抽签会把 A、B 的两个值随机分给四田，每个值用两次。':
     '可选。先在 A、B 填两个不同的'+state.target.title+'，留空 C、D。也可以自己填满四田。';
   save();
 }
 by('tempTimes').onchange=e=>{plan.tempTimes=e.target.value;refresh()};
 by('watchKey').onchange=e=>{plan.watch=e.target.value;updateWatch();refresh()};
 by('designCrop').onchange=e=>{by('existingTrial')?.remove();plan.id=e.target.value;plan.stage=0;plan.watch='';stages();refresh()};
 by('designStage').onchange=e=>{plan.stage=+e.target.value;refresh()};
 by('designTarget').onchange=e=>{plan.target=e.target.value;refresh()};
 by('designGuess').oninput=e=>{d.guess=e.target.value;refresh()};
 by('sameMethod').onchange=e=>{plan.confirmed=e.target.checked;refresh()};
 document.querySelectorAll('[data-var]').forEach(box=>box.oninput=()=>{
   plan.values[box.dataset.var][+box.dataset.index]=box.value;refresh();
 });
 document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{
   const key=b.dataset.copy;
   const first=plan.values[key][0];
   for(let i=1;i<4;i++)by(key+'Plan'+i).value=plan.values[key][i]=first;
   refresh();
 });
 by('drawPlots').onclick=()=>{
   const result=drawTreatments(plan);
   if(!result)return;
   plan.values[plan.target]=result;
   result.forEach((v,i)=>by(plan.target+'Plan'+i).value=v);
   refresh();
 };
 by('startTrial').onclick=()=>{
   if(!checkDesign(plan).ready||!d.guess.trim())return;
   if(soilCrop(initial)||(initial&&initial!==plan.id&&groups.flat().includes(initial))){
     history.replaceState(null,'','#trial-'+plan.id);
     initial=plan.id;
   }
   d.config={design:plan,fields:initialFields(plan),logs:[],day:'',active:true};
   save();start();
 };
 stages();refresh();
}
