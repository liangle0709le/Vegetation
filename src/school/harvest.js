import {by,mount,picks,bindChoices,link,links,variables,options,quiz,switcher,formText,csvFile} from './common.js';
import {draft,makeDraft,notebook,showNote,addEvidence,put} from './notebook.js';
import {fieldGrid,createBeds} from './farm.js';
import {criterion} from '../atlas/criteria.js';
import {schedules} from '../atlas/stages.js';
import {source,paper,licence,fields,traits,peak,read,compare,record,exportRows} from './harvestData.js';
import './harvest.css';
import {grainUrl,grainSource,grainColumns,grains,grainLeader,grainRows} from './grainStats.js';

function nationalGrain(){
 const total=grainLeader(1),unit=grainLeader(2);
 function show(i){
  const leader=grainLeader(i),[title,label]=grainColumns[i];
  by('grainMetric').textContent=title+' · '+label;
  by('grainBars').innerHTML=grains.map(g=>
    `<div class="yieldBar"><span>${g.name}</span><span><i style="width:${100*g.values[i]/leader.values[i]}%"></i></span><b>${g.values[i].toFixed(1)}</b></div>`).join('');
  by('grainHint').textContent=[
    '三种作物里，'+leader.name+'播种面积最大。种得多，会影响总产量。',
    '三种作物里，'+leader.name+'总产量最多。换成一样大的地，排名会变吗？',
    '平均每公顷收得最多的是'+leader.name+'。全国平均值不能预测某块田的收成。'
  ][i];
  for(const b of by('grainButtons').children)b.setAttribute('aria-pressed',String(+b.dataset.grain===i));
 }
 bindChoices(by('grainButtons'),'grain',show);
 show(1);
 quiz(by('grainQuiz'),'三种作物里，哪一种总产量最多，单产却没有排第一？',grains.map(g=>g.name),grains.indexOf(total),
   '对。'+total.name+'总产量最多，'+unit.name+'单产最高。还要看各自种了多大的面积。',
   '先找总产量最长的条，再切换到单产，看看排第一的是谁。');
 by('grainCsv').onclick=()=>csvFile('2025年全国三种粮食作物.csv',grainRows());
}

export function harvest(){
 const d=draft('harvest')||makeDraft('harvest',{metric:0,prediction:-1,pair:[1,2],calc:1});
 const c=d.config,save=()=>put('harvest',d);
 const names=fields.map(f=>f.name);
 const choose=(id,label,i)=>`<select id="${id}" aria-label="${label}">${options(names.map((n,k)=>[k,n]),i)}</select>`;
 mount('roots',`${switcher('harvest')}
 <div class="lead"><span class="eyebrow">山东泰安 · 冬小麦 · 2010–2012</span>
 <h1>麦穗多就能多收吗？</h1>
 <p>一株麦苗能长出好几穗。哪块田收的麦粒最重？</p></div>
 ${variables('每平方米种几株','同一地点、品种 Jimai20','穗数、每穗粒数、千粒重、实收')}
 <section class="paper fieldPage harvest">
 <div class="fieldLayout">
 <div id="farm">
  <div class="row wrap"><strong id="earStage"></strong><button id="allFarm">四田全景</button></div>
  ${fieldGrid}
  <small id="earKey"></small><small id="farmError" role="status"></small>
 </div>
 <div class="fieldPanel">
  <div class="chips" id="earTraits">${picks(traits.map(t=>t[0]),c.metric,'trait')}</div>
  <p id="earDefinition"></p><div id="earBars" aria-live="polite"></div>
  <div id="earPredict"><strong>哪块田实收最多？</strong>
   <div class="chips">${picks(names,-1,'forecast')}</div></div>
  <p id="earVerdict" role="status"></p>
  <button id="earAgain" hidden>重新猜</button>
 </div></div>
 <div id="earResults" hidden>
  <div class="actions"><strong>比一比</strong>${choose('earFrom','第一块田',c.pair[0])} 和 ${choose('earTo','第二块田',c.pair[1])}
   <button id="peakPair">穗最多和实收最多</button></div>
  <p class="guide" id="earContrast" role="status"></p>
  <details id="earCalc"><summary>算一算，为什么和实收不同？</summary>
   <div class="actions">${choose('earField','估算田块',c.calc)}<b>一平方米能收多少克麦粒？</b></div>
   <div id="earEquation"></div>
   <p>穗数、每穗粒数和千粒重各自取了平均。把几个平均数相乘，不一定等于收获后称出的平均重量。原文还分别取样研究麦穗、收获一平方米测产。仅凭这张表，不能确定差距是怎样造成的。</p>
  </details>
  ${formText('我的猜想','guess',d.guess,'我先选了哪块田？当时看的是哪一个指标？',1)}
  <div class="actions"><button id="earSave" class="primary">记下两田证据 ＋</button><span id="earSaved" role="status"></span>
   <button id="earCsv">下载原表摘录</button></div>
  <div class="check" id="earQuiz"></div>
 </div>
 <details id="grainLesson"><summary>总产量最多，单产也最高吗？</summary>
  <p><b>2025 年 · 全国</b>　总产量是合计收了多少，单产是平均每单位面积收了多少。切换指标，比一比稻谷、小麦和玉米。</p>
  <div id="grainButtons" class="chips">${picks(grainColumns.map(([name])=>name),1,'grain')}</div>
  <div aria-live="polite"><strong id="grainMetric"></strong><div id="grainBars"></div><p id="grainHint"></p></div>
  <small>每张图从零开始，最长条表示该指标的最大值。切换后单位和刻度会变化。</small>
  <div class="check" id="grainQuiz"></div>
  <div class="actions"><button id="grainCsv">下载三种作物数据</button>${link(grainUrl,grainSource)}</div>
  <small>统计范围覆盖全国。上面的四块田来自山东一项小麦试验，两组数据的年份、范围和单位都不同。</small>
 </details>
 <details><summary>试验与来源</summary>
  <p>${link(paper,source)}。试验跨两个生长季。A 至 D 对应 D1 至 D4，只选其中一个品种。表 2 给出三次重复的平均值，未展示误差和显著性分组。这里比较表中数值，不能用来推荐当地的播种密度。</p>
  <p>图鉴冬小麦仅示意出苗与成熟形态。画面按密度和穗数分别换算，行距、株高、穗形和籽粒大小均未实测还原。数据经摘录、翻译和计算，遵循 ${link(licence,'CC BY 4.0')}。</p>
  <div class="actions"><a href="${links.atlas}#wheat">看冬小麦 ↗</a><a href="#wheat">比较播期 →</a><a href="#canopy">比较叶面积 →</a><a href="#density">换玉米试试 →</a></div>
 </details></section>${notebook()}`,'麦穗与收成');
 const beds=createBeds(by('farm'),null,{wheatMarker:true});
 function calculation(){
   const k=c.calc,f=fields[k];
   by('earEquation').innerHTML=`<div>${read(k,1)} 穗 × 每穗 ${read(k,2)} 粒 × 每千粒 ${read(k,3)} 克 ÷ 1000</div>
   <div><span>按均值估算 <b>${f.estimate.toFixed(1)} 克</b></span><span>试验实收 <b>${read(k,4)} 克</b></span></div>`;
 }
 function contrast(){
   const [a,b]=c.pair;
   by('earSave').disabled=a===b;
   by('earSaved').textContent='';
   by('earContrast').textContent=a===b?'请选两块不同的田。':[1,2,3,4].map(m=>compare(a,b,m)+'。').join('');
 }
 function paint(){
   const m=c.metric,revealed=c.prediction>=0,metric=traits[m],s=m===0?0:1;
   const stage=s?schedules.wheat.stages.length-1:0;
   const info=criterion('wheat',stage);
   by('earStage').textContent=s?'成熟 · 每平方米穗数':'出苗示意 · 每平方米种植株数';
   by('earKey').innerHTML=(s?'每个模型约代表 25 穗，按试验穗数四舍五入。':'每个模型代表 25 株，按种植密度示意。')+
     '读数看田块标签。点田块放大，拖动旋转。 '+link(info.url,info.citation);
   beds.update(fields.map((f,i)=>({id:'wheat',index:stage,stand:Math.round(f.values[s]/25),label:read(i,s)+(s?' 穗':' 株')})));
   [...by('earTraits').children].forEach((b,i)=>{
     b.setAttribute('aria-pressed',String(i===m));b.hidden=i===4&&!revealed;
   });
   by('earDefinition').textContent=metric[3];
   by('earBars').innerHTML=`<strong>${metric[0]}（${metric[1]}）</strong>`+fields.map((f,i)=>
     `<div class="yieldBar"><span>${f.name}</span><span><i style="width:${f.values[m]/fields[peak(m)].values[m]*100}%"></i></span><b>${read(i,m)}</b></div>`).join('');
   by('earPredict').hidden=revealed;
   by('earResults').hidden=by('earAgain').hidden=!revealed;
   by('earVerdict').textContent=revealed?'你猜的是'+names[c.prediction]+'。'+names[peak(1)]+'的穗最多，'+names[peak(4)]+'实收最多。':'选一块田，揭晓实收。';
   if(revealed){contrast();calculation()}
   save();
 }
 bindChoices(by('earTraits'),'trait',i=>{c.metric=i;paint()});
 bindChoices(by('earPredict'),'forecast',i=>{c.prediction=i;c.metric=4;paint()});
 by('earAgain').onclick=()=>{c.prediction=-1;c.metric=0;paint()};
 ['earFrom','earTo'].forEach((id,k)=>by(id).onchange=e=>{c.pair[k]=+e.target.value;contrast();save()});
 by('peakPair').onclick=()=>{
   c.pair=[peak(4),peak(1)];by('earFrom').value=c.pair[0];by('earTo').value=c.pair[1];contrast();save();
 };
 by('earField').onchange=e=>{c.calc=+e.target.value;calculation();save()};
 by('earCsv').onclick=()=>csvFile('冬小麦穗数与实收.csv',exportRows());
 by('earSave').onclick=()=>{
   addEvidence(d,record(...c.pair,c.prediction));by('earSaved').textContent=by('saved').textContent;
 };
 quiz(by('earQuiz'),'只知道哪块田穗最多，能确定它实收最多吗？',
 ['能，穗越多就一定收得越多','不能，每穗的粒数和每粒的重量也会变'],1,
 '对。穗数只是其中一项，比较收成还要看同样面积的实收。','比较 B、C 两田的每穗粒数和千粒重，再看看实收。');
 nationalGrain();showNote(d);paint();return ()=>beds.dispose();
}

