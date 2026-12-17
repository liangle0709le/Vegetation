import {labels,groups} from '../atlas/directory.js';
import sources from '../atlas/sources.json';
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
import {by,link,links,mount,options,switcher,formText,csvFile} from './common.js';
import {plotJournal,replayPanel,measureBoxes,journalActions} from './plotJournal.js';
import {unpack,toDraft,planSummary} from './fieldPlan.js';
import {measures,setupOf} from './plotReadings.js';
import {draft,put,notebook,makeDraft,showNote} from './notebook.js';
import {fieldGrid} from './fieldGrid.js';
import {plotView} from './plotView.js';

import {trialPage,menu,designSummary,existingTrial,watchOf} from './planner.js';
import {bindStageGame,gamePanel} from './stageGame.js';
import {showFieldCheck} from '../atlas/fieldChecks.js';
import {vegetableIds,fieldIds,seedlingStage} from '../atlas/seedlingRefs.js';
import {stageRows} from '../atlas/stageRows.js';
const letters=[...'ABCD'];
const stages=id=>schedules[id].stages;
const spread=id=>letters.map((_,i)=>({id,index:Math.round(i*(stages(id).length-1)/3),condition:''}));
const seedTasks=[
 {ids:vegetableIds,label:'蔬菜 · 轮廓',question:'哪块田的子叶像两把小勺？',answer:'lettuce',
  prompt:'放大每块田，看看子叶从茎到叶尖怎样变宽或变窄。',hint:'找一对靠茎处窄，外端宽而圆的子叶。',follow:'两片子叶之间还有什么？'},
 {ids:fieldIds,label:'大田 · 缺口',question:'哪块田的子叶在外端有缺口？',answer:'rapeseed',
  prompt:'顺着叶柄看向外端。仔细比较油菜和棉花。',hint:'缺口在远离叶柄的那一端。',follow:'棉花的凹口靠近叶柄，油菜的在另一端。'},
 {ids:fieldIds,label:'大田 · 厚薄',question:'哪块田的子叶像两瓣厚厚的豆子？',answer:'soybean',
  prompt:'左右拖动田块，从侧面看看子叶的厚薄。',hint:'找像豆瓣一样鼓起的子叶。',follow:'肥厚的子叶为幼苗储存养分。'}
];
const cotyledons=task=>task.ids.map(id=>({id,index:0,condition:''}));



function preview(plan){
 if(!plan)return '<aside class="paper" id="fieldPlan">田块设置不完整，已保留原草稿。<button id="keepDraft">关闭</button></aside>';
 const {same,changed,advice}=planSummary(plan);
 return `<aside class="paper" id="fieldPlan">
  <div class="row wrap"><h2>沙盘方案</h2><b>哪些条件变了？</b></div>
  <div class="fieldPreview">${toDraft(plan).map((f,i)=>`<div><b>${letters[i]} 田 · ${labels[f.id]} · ${criterion(f.id,f.index).label}</b><small>${f.condition}</small></div>`).join('')}</div>
  <p>相同 · ${same.join('、')||'无'}<br>不同 · ${changed.join('、')||'无'}</p>
  <p class="guide">${advice}</p>
  <small>只带入作物、阶段和条件。沙盘外观不算观察证据。先核对实际情况，再填写测量日期和读数。已有记录和证据会保留。</small>
  <div class="actions"><button class="primary" id="importPlan">采用四田方案</button><button id="keepDraft">保留原设置</button></div>
 </aside>`;
}

export function plots(lab,initial,trial,loading){
 const id=groups.flat().includes(initial)?initial:'maize';
 const kind=trial?'trial':'plots';
 const d=lab&&draft(kind)||makeDraft(kind,{fields:spread(id),logs:[],day:''});
 let disposeNext;
 const c=d.config;
 const watch=trial&&watchOf(c.design);
 const url=new URL(location.href);
 const shared=lab&&!trial&&url.searchParams.has('plots');
 const plan=shared?unpack(url.searchParams.get('plots')):null;
 const save=()=>{if(lab)put(kind,d)};
 mount(lab?'lab':'roots',`${lab?'<a class="back" href="#lab">← 自主实验室</a>':switcher('plots')}
 <div class="row wrap plotHead"><h1>${trial?'四田实验':lab?'四田观察':'四田生育期'}</h1>
 <label>四田作物 <select id="species">${menu}<option value="" disabled>混合对照</option></select></label></div>
 ${trial?existingTrial(initial,c.design)+designSummary(c.design)+'<button id="editPlan">修改方案</button>':lab?'<a href="#trial">设计单变量实验 →</a>':''}
 ${shared?preview(plan):''}
 ${lab?formText('我的猜想','guess',d.guess,'如果只改变一个条件，哪块田会先开花？',1):''}
 <section class="paper fieldPage">
 <div class="fieldLayout">
  <div id="farm" class="${trial?'trialTags':''}">${fieldGrid}
   ${trial?'<small>田内标注是计划条件。模型按你选的阶段显示，株高以实测为准。</small>':''}
   <p id="plotLoad" role="status">正在加载模型，可以先选阶段。</p>
   <button id="retryLesson" hidden>重新加载</button>
   <div class="actions"><button id="allFarm">四田全景</button><small>点田块放大，左右拖动旋转</small></div><small id="farmError" role="status"></small>
   ${lab?'':'<button id="playStages">看图找田</button>'}
   <a id="stationLink" hidden>查看四地物候 →</a>
   ${lab?replayPanel:''}
  </div>
  ${lab?'':gamePanel}
  <div class="fieldPanel" id="plotControls">
   ${lab?`<div class="row wrap logTop"><label>观察日期 <input type="date" id="observed" max="9999-12-31" min="0001-01-01"></label><button id="newLog">新一天</button></div>
   <p class="muted">每田跟踪同一株，按同一方法量株高、数展开的真叶。没测就留空。原株不用编号。换株时填写新号码，重新测量。继续观察同一株时沿用原号码。</p>
   ${watch?`<div class="guide">追踪 · ${watch.label}　${watch.note}　${link(watch.url,watch.citation)}
   <p>每田都看过了吗？先按实物选阶段，再单独填是否见到特征。${watch.label}模型只供对照。</p></div>`:''}`:''}
   <div class="row wrap"><h2>看特征，辨阶段</h2>${lab?'':'<button id="compareSeeds">比较子叶</button>'}<button id="spread" ${trial?'hidden':''}>分段对照</button></div>
   ${lab?'':`<aside id="seedQuestion" class="guide" hidden>
    <div class="actions">${seedTasks.map((task,i)=>`<button data-task="${i}">${task.label}</button>`).join('')}</div>
    <b id="seedPrompt"></b>
    <div class="actions">${letters.map(k=>`<button data-bed="${k}">${k} 田</button>`).join('')}</div>
    <span role="status" id="seedFeedback"></span>
   </aside>`}
   <div class="stageSlide" ${trial?'hidden':''}><button aria-label="上一阶段" id="prev">−</button><input type="range" min="0" id="phase" aria-label="四田同步阶段"><button aria-label="下一阶段" id="phaseNext">＋</button><button id="animate">播放</button></div>
   <div class="demoBanner" id="demoBanner" hidden>形态演示 · 不改动读数 <button id="endDemo">回到观察</button></div>
   <small id="mode"  ${trial?'hidden':''}></small>
   ${letters.map((k,i)=>`<div class="fieldRow">
     <div><b>${k}</b><select id="species${i}" aria-label="${k}田作物">${menu}</select>
       <select id="phase${i}" aria-label="${k}田阶段"></select><a id="inspect${i}">图鉴 ↗</a></div>
     <div class="fieldMark"><span id="sign${i}"></span><small id="ref${i}"></small></div><details class="cerealCheck" id="cereal${i}" hidden></details>
     ${lab?`<input ${trial?'readonly':''} id="factor${i}" placeholder="${k} 田条件" aria-label="${k}田条件" maxlength="60">${measureBoxes(k,i,watch)}`:''}</div>`).join('')}
   ${lab?'':''}
  </div>
 </div>
 <div id="plotExtras">
 <p class="guide" id="notice" aria-live="polite"></p>
 <details><summary>分期依据</summary>
 <p>BBCH 用可观察的形态划分生育期。单个数字指主阶段，两位数字指细分阶段。图鉴选取典型形态，同一主阶段可以有多个画面。初开、盛开等单株细节不能推算全田开花比例。</p>
 <p>花卉、柿和部分蔬菜的坐果参照通用分期。马铃薯的匍匐茎伸展展示结薯前的形态。高粱参考堪萨斯州立大学 C687 第 3 页。模型的大小、密度和动画间隔仅供观察。</p>
 <div id="citations"></div><button id="sourceTable">下载全部分期依据</button></details>
 ${lab?journalActions:
 '<div class="actions"><a id="setupFromAtlas">设计单变量实验 →</a><a id="copyPlots" class="primary" href="#plot-lab">复制到自主实验室 →</a><a href="#wheat">冬小麦播期 →</a></div>'}
 </div>
 </section>${lab?notebook():''}`,trial?'四田实验':lab?'四田观察':'四田生育期');
 if(trial)by('farm').querySelectorAll('.beds button').forEach((button,i)=>{
   const tag=document.createElement('em');
   tag.textContent=c.fields[i].condition;
   button.append(tag);
 });
 const view=plotView(by('farm'),loading);
 let timer,journal,demo;
 let seedTask,priorFields;
 const visible=()=>demo??c.fields;
 function showFields(fields){
   if(lab)demo=fields;
   else c.fields=fields;
   render();
 }
 by('endDemo').onclick=()=>{stop();demo=null;render();by('phase').focus({preventScroll:true})};
 function stop(){clearTimeout(timer);timer=null;by('animate').textContent='播放'}
 function pause(){
   if(timer==null)return;
   stop();by('animate').textContent='继续';
 }
 function visibility(){if(document.hidden)pause()}
 document.addEventListener('visibilitychange',visibility);
 const farm=by('farm');
 farm.addEventListener('pointerdown',pause);
 farm.addEventListener('click',pause);
 by('plotControls').addEventListener('click',e=>{
   if(e.target.closest('.cerealCheck'))pause();
 });
 // Start the viewing interval after each render, including slow first loads.
 function schedule(){
   if(farm.querySelector('.beds[aria-busy="true"]')){
     timer=setTimeout(schedule,150);
     return;
   }
   timer=setTimeout(()=>{
     sync(visible()[0].index+1);
     if(visible()[0].index===+by('phase').max)stop();
     else schedule();
   },2100);
 }
 function render(){
   const fields=visible(),first=fields[0],same=fields.every(f=>f.id===first.id);
   if(seedTask&&!fields.every((f,i)=>f.id===seedTask.ids[i]&&f.index===0)){
     seedTask=priorFields=null;
     view.focus(-1);
   }
   const comparing=!!seedTask;
   if(!lab){
     by('farm').classList.toggle('seedCompare',comparing);
     by('seedQuestion').hidden=!comparing;
     by('compareSeeds').textContent=comparing?'回到原田':'比较子叶';
     by('compareSeeds').setAttribute('aria-expanded',String(comparing));
   }
   const synced=same&&fields.every(f=>f.index===first.index);
   if(lab&&!trial){
     by('demoBanner').hidden=!demo;
     by('demoBanner').closest('.fieldPage').classList.toggle('previewOnly',!!demo);
     for(const id of ['species','log','take','removeLog','importPlan'])if(by(id))by(id).disabled=!!demo;
     letters.forEach((_,i)=>{by('species'+i).disabled=by('phase'+i).disabled=!!demo});
   }
   const select=by('phase');
   by('species').value=same?first.id:'';
   by('stationLink').hidden=!same||!['wheat','maize','sunflower','rapeseed','apple','pear','cherry','grape'].includes(first.id);
   by('stationLink').href='#seasons-'+first.id;
   if(!lab){
     by('setupFromAtlas').href='#lab-'+(['maize','wheat','rapeseed','sunflower'].includes(first.id)?'sow':['tomato','lettuce','cucumber','eggplant','carrot','radish','pea'].includes(first.id)?'seed':['lily','lotus','cosmos','lemon','daisy','poppy','zinnia'].includes(first.id)?'track':'study')+'-'+first.id;
     by('copyPlots').href='#lab-shape-'+first.id;
     by('copyPlots').textContent='用这种作物做四田对照 →';
   }
   if(!lab){
     by('playStages').disabled=!same;
     by('playStages').hidden=comparing;
     by('spread').hidden=comparing;
     by('phase').closest('.stageSlide').hidden=comparing;
   }
   by('spread').disabled=!same;
   select.max=stages(first.id).length-1;select.value=first.index;
   by('prev').disabled=!same||synced&&first.index===0;
   by('phaseNext').disabled=!same||synced&&first.index===+select.max;
   by('animate').disabled=select.disabled=!same;
   select.setAttribute('aria-valuetext',same?stages(first.id)[first.index].label:'分田观察');
   const next=stages(first.id)[first.index+1];
   by('mode').textContent=comparing?'四田都已展开子叶，各自放大。只比形态，不比大小。':!same?'选择同种作物后可同步拖动。':!synced?'拖动滑轨，四田同步看同一阶段。':
     next?'下一阶段 · '+next.label+'　'+next.note:'已到图鉴最后一个阶段。';
   const refs=new Map();
   const models=fields.map(({id,index,condition},i)=>{
      const s=criterion(id,index),name=labels[id],seedling=seedlingStage(id,index);
      by('species'+i).value=id;
      by('phase'+i).innerHTML=options(stages(id).map((v,j)=>[j,v.label]),index);
      by('sign'+i).textContent=s.note;
      showFieldCheck(by('cereal'+i),s);
      if(lab)by('stageSeen'+i).checked=!demo&&fields[i].stageSeen===true;
      by('ref'+i).innerHTML=link(s.url,s.citation)+(seedling?' · '+link(seedling.url,'形态'):'');
      by('inspect'+i).href=links.atlas+'?stage='+s.key+'#'+id;
      if(lab){
        by('factor'+i).value=condition;
        by('plantTag'+i).value=c.fields[i].plantTag||'';
        if(watch)by('seen'+i).value=c.fields[i].seen||'';
        for(const m of measures)by(m.key+i).value=c.fields[i][m.key]??'';
      }
      refs.set(id,`<p><b>${name}</b> · ${id==='sorghum'?'Kansas State University, Grain Sorghum Production Handbook': 'Meier 主编《BBCH 植物生育期专著》（2018）'} ${sources[id]?link(sources[id].doc,'植物资料'):''}${seedling?' · '+link(seedling.url,seedling.credit):''}</p>`);
      return {id,index,face:comparing?(seedTask.answer==='soybean'?'thickness':'cotyledons'):undefined,label:name+' · '+s.label};
   });
   by('citations').innerHTML=[...refs.values()].join('');
   view.update(models);
   if(demo){
     by('notice').textContent='滑轨只演示形态。回到观察后，按实际看到的特征选择每块田的阶段。';
     return;
   }
   by('notice').textContent=comparing?'子叶在种子里就有了。中间的嫩芽会长出真叶。模型比例不同，不能比较实际大小或出苗速度。':!same?'不同作物的生育期长短不同，不能按画面顺序比较生长速度。':
    lab?'看过实物再勾选对应田块。未勾选的阶段记为图鉴示意。':
    '找一找，哪块田出现了新的器官？这里只比较形态，滑轨间距不代表天数。';
   journal?.refresh();save();
 }
 function sync(index){
   showFields(c.fields.map(f=>({...f,index})));
 }
 function change(fn){return ()=>{stop();fn();render()}}
 by('species').onchange=change(()=>{if(!lab||journal.accept())c.fields=spread(by('species').value)});
 by('spread').onclick=()=>{
   stop();
   showFields(spread(c.fields[0].id).map((f,i)=>({...c.fields[i],index:f.index})));
 };
 letters.forEach((_,i)=>{
   by('species'+i).onchange=change(()=>{if(!lab||journal.accept())c.fields[i]={id:by('species'+i).value,index:0,condition:''}});
   by('phase'+i).onchange=change(()=>{
     delete c.fields[i].stageSeen;
     c.fields[i].index=+by('phase'+i).value;
   });
   if(lab)by('factor'+i).oninput=e=>{
     delete c.fields[i].stageSeen;by('stageSeen'+i).checked=false;
     c.fields[i].condition=e.target.value;journal.refresh();save();
   };
 });
 by('phase').oninput=e=>{stop();sync(+e.target.value)};
 const step=delta=>()=>{stop();sync(Math.max(0,Math.min(+by('phase').max,visible()[0].index+delta)))};
 by('prev').onclick=step(-1);by('phaseNext').onclick=step(1);
 by('animate').onclick=()=>{
   if(timer!=null)return pause();
   const fields=visible(),at=fields[0].index;
   const aligned=fields.every(f=>f.index===at);
   sync(aligned&&at<+by('phase').max?at:0);
   by('animate').textContent='暂停';
   schedule();
 };
 by('sourceTable').onclick=()=>csvFile('四田分期依据.csv',stageRows());
 if(!lab){
   bindStageGame(view,{stop,render});
   const feedback=by('seedFeedback');
   const tabs=by('seedQuestion').querySelectorAll('[data-task]');
   function ask(task){
     stop();view.focus(-1);
     priorFields??=c.fields;
     seedTask=task;
     tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(seedTasks[i]===task)));
     by('seedPrompt').textContent=task.question;
     feedback.textContent=task.prompt;
     showFields(cotyledons(task));
   }
   tabs.forEach((tab,i)=>tab.onclick=()=>ask(seedTasks[i]));
   by('compareSeeds').onclick=()=>{
     if(!seedTask)return ask(seedTasks[fieldIds.includes(c.fields[0].id)?1:0]);
     view.focus(-1);c.fields=priorFields;priorFields=seedTask=null;render();
   };
   if(initial==='cotyledons'||initial==='fieldseeds')ask(seedTasks[initial==='fieldseeds'?1:0]);
   for(const button of by('seedQuestion').querySelectorAll('[data-bed]')){
     button.onclick=()=>{
       const i=letters.indexOf(button.dataset.bed),{id}=c.fields[i];
       view.focus(i);
       const right=id===seedTask.answer;
       feedback.textContent=(right?'找到了！':'再找找。')+labels[id]+'的'+seedlingStage(id,0).look+
         (right?seedTask.follow:seedTask.hint);
     };
   }
 }
 if(lab){
   if(trial){
     for(const b of document.querySelectorAll('select[id^="species"]'))b.disabled=true;
     by('editPlan').onclick=()=>{
       if(c.logs.length||!journal.accept())return;
       c.active=false;save();
       cleanup();disposeNext=trialPage(c.design.id);window.scrollTo(0,0);
     };
   }
   journal=plotJournal(d,{save,stop,render,watch});
   showNote(d);
   if(shared){
     function closePlan(){
       by('fieldPlan').remove();
       url.searchParams.delete('plots');
       try{history.replaceState(null,'',url.href)}catch{}
     }
     by('keepDraft').onclick=closePlan;
     if(plan)by('importPlan').onclick=()=>{
       stop();
       if(!journal.accept())return;
       c.fields=toDraft(plan);c.startSetup=setupOf(c.fields);
       c.day=by('observed').value='';
       by('logStatus').textContent='已带入沙盘方案。未添加任何观察记录。';
       render();closePlan();
     };
   }
 }
 render();
 function cleanup(){document.removeEventListener('visibilitychange',visibility);stop();journal?.dispose();view.dispose()}
 return ()=>{if(disposeNext)disposeNext();else cleanup()};
}
