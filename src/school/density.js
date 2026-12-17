import {by,link,links,mount,options,picks,quiz,variables,formText,csvFile,switcher} from './common.js';
import {draft,makeDraft,put,notebook,showNote,addEvidence} from './notebook.js';
import {fieldGrid,createBeds} from './farm.js';
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
import {rows,source,measures,peak,difference,evidence,exportRows} from './maizeDensity.js';

const stages=schedules.maize.stages, last=stages.length-1;
const names=rows.map(x=>x.letter+' · '+x.count+' 株');
const choose=(id,index)=>`<select id="${id}" aria-label="${id==='fromHill'?'第一组':'第二组'}">${options(names.map((name,i)=>[i,name]),index)}</select>`;
export function density(lab=false){
 const d=draft('density')||makeDraft('density',{stage:1,guess:-1,shown:false,measure:'total',from:0,to:1});
 const c=d.config;
 const save=()=>put('density',d);
 mount(lab?'lab':'roots',`${lab?'<a href="#lab" class="back">← 自主实验室</a>':switcher('density')}
 <div class="lead"><span class="eyebrow">玉米密度 · 1963 年试验</span><h1>种得越密，收得越多吗？</h1>
 <p>同一个种植点叫一穴。把几株玉米留在同一穴，比较整穴的收获，再算平均每株分到多少。</p></div>
 ${variables('每穴留 2、4、6、8 株','杂交种 WF9×C103、单位面积穴数','每穴产量、平均每株产量')}
 ${formText('我的猜想','guess',d.guess,'增加每穴株数后，每穴和平均每株的产量会怎样变化？',1)}
 <section class="paper fieldPage density">
 <div class="fieldLayout">
 <div id="farm">${fieldGrid}
  <div class="actions"><button id="allFarm">四田全景</button><small>每田只画一穴。点田块放大，拖动旋转。</small></div>
  <label class="densityStage">形态示意 <input id="cornStage" type="range" min="0" max="${last}" value="${c.stage}" aria-label="玉米阶段"><b id="hillStage"></b></label>
  <div id="hillRef"></div><small id="farmError"></small>
  <p class="muted">图鉴模型用来数株和认阶段。株距、植株大小和果穗数量均为示意，不能从画面估产。</p>
 </div>
 <div class="fieldPanel">
  <h2>哪一穴收得最多？</h2>
  <div class="chips" id="prediction">${picks(names,c.guess,'predict')}</div>
  <div class="actions"><button id="revealCorn" class="primary">看收获数据</button><button id="hideCorn" hidden>再猜一次</button></div>
  <p id="guessResult" role="status"></p>
  <div id="yieldResult" hidden>
   <div class="chips">${picks(Object.values(measures),c.measure==='total'?0:1,'measure')}</div>
   <div id="yieldBars"></div>
   <small>横条从 0 开始，满格均为 1,000 克。</small>
   <p class="guide" id="peak" aria-live="polite"></p>
   <div class="actions">${choose('fromHill',c.from)}<span>到</span>${choose('toHill',c.to)}</div>
   <p id="cornChange" role="status"></p><small id="calc"></small>
  </div>
 </div>
 </div>
 <div id="afterCorn" hidden>
  <div id="cornQuiz"></div>
  <div class="actions"><button class="primary" id="cornEvidence">记下两组证据 ＋</button><button id="cornCsv">下载四组数据</button></div>
  <p role="status" id="cornSaved"></p>
 </div>
 <a href="#history">再看四年的玉米株高 →</a>
 <details><summary>试验与出处</summary>
 <p>1963 年试验包括 8 个杂交种、4 个密度处理，采用裂区设计，重复 5 次。这里固定一个杂交种，每英亩 4,000 穴。每组只给出一条汇总读数，不能据此判断差异是否显著，也不能据此推荐各地的种植密度。</p>
 <p>${link(source.doi,'Carmer 和 Jackobs（1965），Agronomy Journal 57，241–244')}。设计和取数见 ${link(source.design,'agridat 试验说明')}、${link(source.data,'carmer.density 数据表')} 中 WF9xC103 的四行。图鉴植株只示意玉米形态。</p>
 <p>按 ${link(source.units,'NIST SP 811 附录 B.8')}，1 磅约为 453.5924 克。每穴磅数乘换算系数，再除以每穴株数，得到平均每株产量。两项分别取整到克后再比较，平均值不能说明每株都一样。</p>
 </details>
 </section>
 ${notebook()}`,'玉米密度');
 const beds=createBeds(by('farm'));
 function render(){
  const stage=criterion('maize',c.stage);
  by('cornStage').value=c.stage;
  by('cornStage').setAttribute('aria-valuetext',stage.label);
  by('hillStage').textContent=stage.label;
  by('hillRef').innerHTML=`<a href="${links.atlas}?stage=${stage.key}#maize">${stage.note} ↗</a>　${link(stage.url,stage.citation)}`;
  beds.update(rows.map(r=>({id:'maize',index:c.stage,hill:r.count,label:'每穴 '+r.count+' 株'})));
 }
 function update(){
  by('yieldResult').hidden=by('afterCorn').hidden=by('hideCorn').hidden=!c.shown;
  by('revealCorn').hidden=c.shown;
  by('prediction').querySelectorAll('button').forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===c.guess));b.disabled=c.shown;
  });
  by('guessResult').textContent=c.shown?(rows[c.guess]===peak('total')?'猜中了。':'你选了 '+rows[c.guess].letter+' 田。')+'本次每穴产量最高的是 '+peak('total').letter+' 田。':'';
  if(!c.shown)return;
  const k=c.measure,winner=peak(k);
  document.querySelectorAll('[data-measure]').forEach((b,i)=>b.setAttribute('aria-pressed',String(Object.keys(measures)[i]===k)));
  by('yieldBars').innerHTML=rows.map(r=>`<div class="yieldBar"><span>${r.letter} · ${r.count} 株</span>
   <span><i style="width:${r[k]/10}%"></i></span><b>${r[k]} 克</b></div>`).join('');
  by('peak').textContent='本试验中，'+measures[k]+'最高的是 '+winner.letter+' 田（'+winner[k]+' 克）。'+(k==='total'?'再看平均每株，结果一样吗？':'这是每穴总量除以株数得到的平均值。');
  const valid=c.from!==c.to;
  by('cornEvidence').disabled=!valid;
  by('cornChange').textContent=valid?difference(k,c.from,c.to)+'。':'请选两组不同的留苗数。';
  const b=rows[c.to];
  by('calc').textContent=valid?b.letter+' 田 · '+b.pounds.toFixed(3)+' 磅 × 453.5924'+(k==='each'?' ÷ '+b.count:'')+' ≈ '+b[k]+' 克。':'';
 }
 by('prediction').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{c.guess=i;update();save()});
 by('revealCorn').onclick=()=>{
  if(c.guess<0){by('guessResult').textContent='先选一组，猜猜哪一穴收得最多。';return}
  c.shown=true;c.stage=last;render();update();save();
 };
 by('hideCorn').onclick=()=>{c.guess=-1;c.shown=false;c.measure='total';by('cornSaved').textContent='';ask();update();save()};
 by('cornStage').oninput=e=>{c.stage=+e.target.value;render();save()};
 document.querySelectorAll('[data-measure]').forEach((b,i)=>b.onclick=()=>{c.measure=Object.keys(measures)[i];update();save()});
 for(const key of ['from','to'])by(key+'Hill').onchange=e=>{c[key]=+e.target.value;update();save()};
 by('cornCsv').onclick=()=>csvFile('玉米留苗数.csv',exportRows());
 by('cornEvidence').onclick=()=>{
   const text=evidence(c.from,c.to);
   if(!text||!c.shown)return;
   addEvidence(d,'预测每穴产量最高的是 '+rows[c.guess].letter+' 田。'+text);
   by('cornSaved').textContent=by('saved').textContent;
 };
 function ask(){
  quiz(by('cornQuiz'),'从 A 田到 B 田，哪一项变多了？',['每穴产量','平均每株产量','两项都变多了'],0,
   '每穴收得更多，平均每株反而更少。','切换两个指标，分别读 A 田和 B 田的数值。');
 }
 showNote(d);ask();update();render();
 return ()=>beds.dispose();
}
