import {by,mount,switcher,link,options,formText,quiz,csvFile} from './common.js';
import {makeDraft,draft,showNote,notebook,addEvidence,put} from './notebook.js';
import {labels} from '../atlas/directory.js';
import {criterion} from '../atlas/criteria.js';
import {source,credit,maizeSource,reading,soilTemps,seedIds,example,compareSeeds,seedRows,seedNote} from './seedData.js';
import {plotView} from './plotView.js';
import {fieldGrid} from './fieldGrid.js';
import './seed.css';

const letters='ABCD';
export function seed(){
 const loading=import('./farm.js').catch(()=>null);
 const d=draft('seed')||makeDraft('seed',example());
 const c=d.config;
 try{compareSeeds(c)}catch{Object.assign(c,example())}
 mount('roots',`${switcher('seed')}
 <div class="lead"><span class="eyebrow">播深 1.27 厘米 · 土温试验</span>
 <h1>土越暖，出苗就越早吗？</h1>
 <p>四块田种同一种作物，只换土温。先猜哪块田最早出苗，再拖动天数。</p></div>
 ${formText('我的猜想','guess',d.guess,'我猜最早出苗的是……因为……',1)}
 <section class="paper seedLesson">
 <div class="row wrap"><label>作物 <select id="seedCrop">${options(seedIds.map(id=>[id,labels[id]]),c.id)}</select></label>
 <button id="seedReset">番茄示例</button></div>
 <div class="seedLayout">
 <div id="farm">
 <div class="seedTemps">${[...letters].map((v,i)=>`<label>${v} 田 <select id="soilTemp${i}" aria-label="${v} 田土温"></select></label>`).join('')}</div>
 ${fieldGrid}
 <p id="plotLoad" role="status">模型加载中，可以先看记录。</p>
 <button id="retryLesson" hidden>重新加载</button>
 <div class="actions"><button id="allFarm">四田全景</button><small>点田放大 · 左右拖动旋转</small></div>
 <small>看到幼苗，表示已到表中的出苗日。幼苗只作标记。图中子叶可能已经展开，不能据此判断当天叶片的样子。</small>
 </div>
 <div class="seedPanel">
 <div class="row wrap"><h2 id="seedNow"></h2><button id="seedNext">下次出苗</button></div>
 <div class="scrub"><button id="seedPrev" aria-label="前一天">−</button><input type="range" min="0" id="seedDay" aria-label="播后天数"><button id="seedPlus" aria-label="后一天">＋</button></div>
 <p id="seedProgress" aria-live="polite"></p>
 <button id="seedReveal" class="primary">看完整记录</button>
 <div id="seedResult" hidden><h3>播种到出苗</h3>
 <div id="seedBars"></div><p class="guide" id="seedSummary"></p>
 <details id="maizeCheck" hidden><summary>同样写着 20 ℃，天数一样吗？</summary>
 <p>这张表里，玉米在 20 ℃ 土温下用 ${reading('maize',20).days} 天出苗。${link(maizeSource,'德州市农业科学研究院《玉米气候指标》1.1 ③')}写的是 20 ℃ 时播种，5～6 天出苗。</p>
 <p>再查查播种深度、测温位置和品种。两份资料没有交代这些条件是否相同，不能据此判断哪块地一定更早出苗。</p></details>
 <button id="takeSeed" class="primary">记下证据 ＋</button> <small role="status" id="seedSaved"></small></div>
 </div></div>
 <div class="check" id="seedQuiz"></div>
 <details id="seedRefs"><summary>试验记录与图鉴</summary>
 <p>${link(source,credit)}。采用第二张表“Days to appearance of seedlings”，播深半英寸。土温按（华氏度 − 32）× 5 ÷ 9 换算。只用原表列出的温度，不推算两点之间的天数。</p>
 <p>“极少或未发芽”没有可用的出苗天数。“未试验”表示没有做这组试验。两者都不能记为 0 天。表中没有品种信息。图鉴示意与原表的出苗天数分开看。</p>
 <p id="seedStage"></p><button id="seedCsv">下载原表摘录</button></details>
 <div class="actions"><a id="seedJournal" class="primary" href="#lab-seed">去四田改土温 →</a><a id="seedPlots">看生育期 →</a><a href="#thermal">比较气温 →</a></div>
 </section>${notebook()}`,'土温与出苗');
 const view=plotView(by('farm'),loading);
 const buttons=[...by('farm').querySelectorAll('.beds button')];
 let state;
 function time(day){
   c.day=day;state=compareSeeds(c);
   const {max,beds}=state;
   const slider=by('seedDay');
   slider.max=max;slider.value=day;slider.disabled=!max;
   by('seedNow').textContent=day?'播后第 '+day+' 天':'播种当天';
   slider.setAttribute('aria-valuetext',by('seedNow').textContent);
   by('seedPrev').disabled=!day;
   by('seedNext').disabled=by('seedPlus').disabled=day===max;
   const reached=beds.flatMap((b,i)=>b.reached?[letters[i]]:[]);
   by('seedProgress').textContent=!max?state.summary:reached.length?
    reached.join('、')+' 田已到出苗日。'+(day===max?'有天数的记录都看完了。':''):
    '还没到表中最早的出苗日。';
   buttons.forEach((b,i)=>{
     b.dataset.seed=beds[i].days===null?'missing':beds[i].reached?'seen':'waiting';
   });
   view.update(beds);
   if(day===max)reveal();
   put('seed',d);
 }
 function reveal(){
   by('seedResult').hidden=false;by('seedReveal').hidden=true;
   by('seedBars').innerHTML=state.beds.map((b,i)=>`<div class="seedBar"><b>${letters[i]}　${b.temp} ℃</b>${b.days===null?'':`<span><i style="width:${b.days/state.max*100}%"></i></span>`}<strong>${b.status}</strong></div>`).join('');
   by('seedSummary').textContent=state.summary;
   by('maizeCheck').hidden=c.id!=='maize'||!c.temps.includes(20);
 }
 function setup(day=0){
   by('seedResult').hidden=true;by('seedReveal').hidden=false;
   by('seedSaved').textContent='';by('maizeCheck').open=false;
   by('seedCrop').value=c.id;
   c.temps.forEach((v,i)=>{
     const select=by('soilTemp'+i);
     select.innerHTML=options(soilTemps.map(t=>[t,t+' ℃']),v);
     for(const o of select.options)o.disabled=+o.value!==v&&c.temps.includes(+o.value);
   });
   const stage=criterion(c.id,0);
   by('seedStage').innerHTML=labels[c.id]+' · '+stage.note+'　'+link(stage.url,stage.citation);
   by('seedPlots').href='#plots-'+c.id;
   view.focus(-1);time(day);
 }
 by('seedCrop').onchange=e=>{c.id=e.target.value;setup()};
 c.temps.forEach((_,i)=>by('soilTemp'+i).onchange=e=>{c.temps[i]=+e.target.value;setup()});
 by('seedReset').onclick=()=>{Object.assign(c,example());setup()};
 by('seedDay').oninput=e=>time(+e.target.value);
 by('seedPrev').onclick=()=>time(c.day-1);
 by('seedPlus').onclick=()=>time(c.day+1);
 by('seedNext').onclick=()=>time(state.dates.find(x=>x>c.day));
 by('seedReveal').onclick=reveal;
 by('takeSeed').onclick=()=>{addEvidence(d,seedNote(c));by('seedSaved').textContent=by('saved').textContent};
 by('seedCsv').onclick=()=>csvFile('Seed-emergence.csv',seedRows());
 quiz(by('seedQuiz'),'一格写着“未试验”，能说种子不会发芽吗？',
   ['能','不能'],1,'对。还没有做这组试验，结果未知。','找一找“极少或未发芽”和“未试验”的区别。',
   {initial:c.quiz,onAnswer:i=>{c.quiz=i;put('seed',d)}});
 setup(c.day);showNote(d);
 return ()=>view.dispose();
}
