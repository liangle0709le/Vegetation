import {by,mount,switcher,options,picks,bindChoices,formText,link,links,quiz,csvFile} from './common.js';
import {draft,makeDraft,put,notebook,showNote,addEvidence} from './notebook.js';
import {fieldGrid,createBeds} from './farm.js';
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
import {trial,four,leader,metrics,units,seasons,sites,rates,format,context,across,contrast,evidence,canopyRows,article,dataURL,licence,definition,source} from './canopyData.js';
import './canopy.css';

const letters='ABCD';
const phases=['flower','full'].map(key=>schedules.wheat.stages.findIndex(s=>s.key===key));
const menu=(id,label,values,index)=>`<label>${label} <select id="${id}">${options(values.map((v,i)=>[i,v]),index)}</select></label>`;
const initial=()=>({season:0,site:1,excluded:120,prediction:-1,metric:0,pair:[2,3]});
function plot(fields,m){
 const max=Math.ceil(Math.max(...fields.flatMap(f=>f.samples[m]))/(m?1000:1))*(m?1000:1);
 const pct=v=>100*v/max;
 return `<b>${metrics[m]}${m?'（千克/公顷）':''}</b>
 <div class="leafScale"><span>0</span><span>${max/2}</span><span>${max}</span></div>`+
 fields.map((f,i)=>`<div class="leafPlot">
  <b>${letters[i]} · ${f.code}</b>
  <div class="leafTrack" aria-hidden="true">
   <i style="width:${pct(f.means[m])}%"></i>
   ${f.samples[m].map((v,j)=>`<em style="left:${pct(v)}%;top:${3+j*10}px"></em>`).join('')}
  </div><strong>${format(f.means[m],m)}</strong></div>`).join('')+
 '<small>横条和数字是均值。三个点是三次重复，分行画以免重叠。</small>';
}
function tiles(v){
 // A schematic for the equivalence per square metre, not a crop density.
 const hundredths=Math.round(v*100);
 return Array.from({length:Math.ceil(hundredths/100)},(_,i)=>
   `<i><em style="width:${Math.min(100,hundredths-i*100)}%"></em></i>`).join('');
}
function repeats(f,m){
 const values=f.samples[m];
 return `<div><b>${f.code}</b><span>${values.map(x=>format(x,m)).join('　')}</span>
 <small>第 ${m?4:2} 张表 · ${f.first}–${f.last}</small></div>`;
}
export function canopy(){
 const d=draft('canopy')||makeDraft('canopy',initial()),c=d.config;
 const save=()=>put('canopy',d);
 mount('roots',`${switcher('canopy')}
 <div class="lead"><span class="eyebrow">冬小麦 · KN199 · 田间试验</span>
 <h1>叶面积大，收成就高吗？</h1>
 <p>把一平方米地上所有叶子的单面面积加起来。合计几平方米，叶面积指数就是几。叶片可以重叠，所以这个数能大于 1。</p></div>
 <section class="paper fieldPage canopy">
 <div class="actions">
  ${menu('canopySite','地点',sites,c.site)}${menu('canopySeason','生长季',seasons,c.season)}
  <label>暂不放入四田 <select id="canopySkip">${options(rates.map(n=>[n,'N'+n]),c.excluded)}</select></label>
  <button id="canopyReset">回到新乐</button>
 </div>
 <p>同一地、同一季、同一品种，改变施氮量。N 后的数字是试验中每公顷施入的氮量（千克）。</p>
 <div class="fieldLayout">
  <div id="farm">
   <div class="row wrap"><b id="canopyStage"></b><button id="allFarm">四田全景</button></div>
   ${fieldGrid}
   <small id="canopyUnit"></small><small id="canopyRef"></small><small id="farmError" role="status"></small>
  </div>
  <div class="fieldPanel">
   <div class="chips" id="canopyModes" hidden>${picks(['开花 · 叶面积','成熟 · 产量'],c.metric,'canopymetric')}</div>
   <div id="canopyGraph" aria-live="polite"></div>
   <details id="canopySamples"><summary>看三次读数</summary><div id="canopyValues"></div></details>
   <div id="canopyPredict"><b>猜猜哪组平均产量最高？</b>
    <div class="chips">${picks(['A 田','B 田','C 田','D 田'],-1,'canopyguess')}</div>
   </div>
   <p class="guide" id="canopyResult" role="status" hidden></p>
   <button id="canopyAgain" hidden>重新猜</button>
  </div>
 </div>
 ${formText('我的猜想','guess',d.guess,'我先看了哪组的叶面积？为什么选它？',1)}
 <div id="canopyReview" hidden>
  <div class="actions"><b>比两组</b>
   <select id="canopyFrom" aria-label="第一组"></select>和<select id="canopyTo" aria-label="第二组"></select>
   <button id="canopyPair">看 N240 和 N300</button>
  </div>
  <div id="canopyCompare" aria-live="polite"></div>
  <div class="actions"><button id="canopySave" class="primary">记下证据 ＋</button><small id="canopySaved" role="status"></small></div>
  <details id="otherSites"><summary>换个地点，结论还成立吗？</summary>
   <div id="siteDifferences"></div><div id="siteCheck"></div>
   <button id="saveSites">记下三地对照 ＋</button><small id="sitesSaved" role="status"></small>
  </details>
  <div id="canopyQuiz" class="check"></div>
  <details id="canopyAll"><summary>全部五组</summary>
   <table><caption id="canopyCaption"></caption><thead><tr><th>处理</th><th>叶面积指数</th><th>产量（千克/公顷）</th></tr></thead>
   <tbody id="canopyTable"></tbody></table>
   <p>各列是三次重复的均值。浅色行是暂未放入四田的一组。</p>
  </details>
 </div>
 <details id="canopySources"><summary>试验与来源</summary>
  <p>${link(article,source)}。每个处理有三个重复小区。开花期每小区选 20 株测叶面积，成熟期另取 2 平方米测产，籽粒产量按含水量 13% 折算。原文图 2 和图 4 的误差线为一个标准差。这里直接画出各次读数。</p>
  <p>N0 表示试验中施氮量为零。</p>
  <p>${link(dataURL,'S1 数据')}第 2、4 张表，摘录两个生长季、三个地点的 KN199。两张表按组比较，不按行推断是同一小区。先用原读数算均值，指数显示两位小数，产量取整。试验用量不作为施肥建议。</p>
  <p>${link(definition,'FAO-56 第 2 章 · 叶面积指数')}　${link(licence,'CC BY 4.0 · 数据经翻译、摘录和计算')}</p>
  <div class="actions"><button id="canopyCsv">下载 180 个读数</button><a href="#harvest">对照穗数与收成 →</a><a href="${links.atlas}#wheat">看冬小麦 ↗</a></div>
 </details>
 </section>${notebook()}`,'叶面积与收成');
 const beds=createBeds(by('farm'),null,{wheatMarker:true});
 const badges=[...by('farm').querySelectorAll('.beds button')].map(button=>{
   const badge=document.createElement('div');badge.className='leafTiles';badge.setAttribute('aria-hidden','true');
   button.append(badge);return badge;
 });
 let fields;
 function compare(){
   const [a,b]=c.pair.map(i=>fields[i]);
   by('canopySave').disabled=a===b;by('canopySaved').textContent='';
   by('otherSites').hidden=a===b;
   by('sitesSaved').textContent='';
   if(a===b){by('canopyCompare').textContent='请选择不同的两组。';return}
   const rows=across(c.season,a.n,b.n);
   const heading=seasons[c.season]+' · '+b.code+' 减 '+a.code;
   const delta=(v,m)=>(v>0?'+':'')+format(v,m);
   const signs=new Set(rows.map(r=>Math.sign(r.deltas[0])));
   const same=signs.size===1;
   const proof=rows.map(({site,x,y,deltas})=>site+'（'+x.first+'–'+x.last+'、'+y.first+'–'+y.last+'）叶面积指数差 '+delta(deltas[0],0)+'，产量差 '+delta(deltas[1],1)+' 千克/公顷。').join('');
   by('siteDifferences').innerHTML=`<p><b>${heading}</b></p><small>每行只比同一地点的两组显示均值。正数表示前一组更高，负数表示更低。</small>
     <table><thead><tr><th>地点</th><th>叶面积指数差</th><th>产量差<br>千克/公顷</th></tr></thead><tbody>${rows.map(({site,deltas})=>
       `<tr><th scope="row">${site}</th><td>${delta(deltas[0],0)}</td><td>${delta(deltas[1],1)}</td></tr>`).join('')}</tbody></table>`;
   quiz(by('siteCheck'),'只看叶面积指数差，三个地点的正负号一样吗？',['一样','不一样'],same?0:1,
     (same?'这三个地点方向相同。':'同一季、同两个处理，换地点后方向变了。')+'再看看产量差。只凭这些记录不能确定原因。',
     '只看中间一列，逐行读出正号和负号。');
   by('saveSites').onclick=()=>{
     addEvidence(d,source+'。'+heading+'，按显示均值比较。'+proof+'S1 第 2、4 表。'+dataURL+' · CC BY 4.0 '+licence);
     by('sitesSaved').textContent=by('saved').textContent;
   };
   const extent=f=>`${f.code} 为 ${format(Math.min(...f.samples[1]),1)}–${format(Math.max(...f.samples[1]),1)}`;
   const lo=Math.floor(Math.min(...a.samples[1],...b.samples[1])/100)*100;
   const hi=Math.ceil(Math.max(...a.samples[1],...b.samples[1])/100)*100;
   const x=v=>100*(v-lo)/(hi-lo);
   const dots=f=>`<div class="grainRow"><b>${f.code}</b><div class="grainAxis" aria-hidden="true">
     ${f.samples[1].map((n,j)=>`<i style="left:${x(n)}%;top:${j*10+2}px"></i>`).join('')}
     <em style="left:${x(f.means[1])}%"></em></div><strong>${format(f.means[1],1)}</strong></div>`;
   by('canopyCompare').innerHTML=`<p><b>${contrast(a,b)}</b>按显示值比较。</p>
    <div class="grainZoom"><b>放大看产量（千克/公顷）</b>
    <div class="grainTicks"><span>${lo}</span><span>${(lo+hi)/2}</span><span>${hi}</span></div>
    ${dots(a)}${dots(b)}
    <small>圆点是三次读数，竖线和右侧数字是均值。横轴从 ${lo} 开始。</small>
    <p>三次读数的范围　${extent(a)}，${extent(b)}。</p></div>
    <p class="guide">只看均值，不能断定哪组一定更好。${context(a,b)}</p>`;
 }
 function paint(){
   const groups=trial(c.season,c.site),reveal=c.prediction>=0,m=c.metric;
   fields=four(groups,c.excluded);
   const stage=phases[m],info=criterion('wheat',stage);
   by('canopyStage').textContent=sites[c.site]+' · '+seasons[c.season]+' · '+info.label;
   by('canopyUnit').textContent=m?'田块数字表示每公顷收获的麦粒重量，单位为千克。':'每块田取 1 平方米地来比。每个满格代表 1 平方米叶面积，半格就是半平方米。';
   fields.forEach((f,i)=>{
     const value=format(f.means[m],m);
     badges[i].hidden=!!m;
     badges[i].innerHTML=m?'':tiles(f.means[0]);
     badges[i].parentElement.setAttribute('aria-label',letters[i]+' 田，'+f.code+'，'+metrics[m]+' '+value+(m?' 千克每公顷':''));
   });
   by('canopyRef').innerHTML='图鉴模型只表示生育期。点田放大，拖动旋转。 '+link(info.url,info.citation);
   beds.update(fields.map((f,i)=>({id:'wheat',index:stage,label:f.code+' · '+format(f.means[m],m)})));
   by('canopyGraph').innerHTML=plot(fields,m);
   by('canopyValues').innerHTML=`<small>${metrics[m]}（${units[m]}）</small>`+fields.map(f=>repeats(f,m)).join('');
   by('canopyModes').hidden=by('canopyReview').hidden=by('canopyAgain').hidden=by('canopyResult').hidden=!reveal;
   by('canopyPredict').hidden=reveal;
   [...by('canopyModes').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===m)));
   if(reveal){
     const name=i=>letters[i]+' 田（'+fields[i].code+'）';
     by('canopyResult').textContent=`你选了${name(c.prediction)}。四组中，${name(leader(fields,0))}的叶面积指数最高，${name(leader(fields,1))}的平均产量最高。`;
     ['canopyFrom','canopyTo'].forEach((id,j)=>by(id).innerHTML=options(fields.map((f,i)=>[i,name(i)]),c.pair[j]));
     by('canopyPair').hidden=[240,300].includes(c.excluded);
     by('canopyCaption').textContent=sites[c.site]+' · '+seasons[c.season]+' · KN199';
     by('canopyTable').innerHTML=groups.map(f=>`<tr class="${f.n===c.excluded?'omitted':''}"><th>${f.code}</th><td>${format(f.means[0],0)}</td><td>${format(f.means[1],1)}</td></tr>`).join('');
     compare();
   }
   save();
 }
 function reset(){
   c.prediction=-1;c.metric=0;c.pair=[2,3];beds.focus(-1);paint();
 }
 for(const [id,key] of [['canopySite','site'],['canopySeason','season'],['canopySkip','excluded']]){
   by(id).onchange=e=>{c[key]=+e.target.value;reset()};
 }
 by('canopyReset').onclick=()=>{
   Object.assign(c,initial());by('canopySite').value=c.site;by('canopySeason').value=c.season;by('canopySkip').value=c.excluded;reset();
 };
 bindChoices(by('canopyPredict'),'canopyguess',i=>{c.prediction=i;c.metric=1;beds.focus(-1);paint()});
 bindChoices(by('canopyModes'),'canopymetric',i=>{c.metric=i;paint()});
 by('canopyAgain').onclick=reset;
 ['canopyFrom','canopyTo'].forEach((id,j)=>by(id).onchange=e=>{c.pair[j]=+e.target.value;compare();save()});
 by('canopyPair').onclick=()=>{c.pair=[2,3];paint()};
 by('canopyCsv').onclick=()=>csvFile('冬小麦叶面积与产量.csv',canopyRows());
 by('canopySave').onclick=()=>{
   addEvidence(d,evidence(c));by('canopySaved').textContent=by('saved').textContent;
 };
 quiz(by('canopyQuiz'),'两组的平均产量不同，能说其中一组每次都收得更多吗？',
   ['能，均值就够了','还要看每次的读数'],1,'对。均值概括这一组，不能代替每次读数。',
   '点开“看三次读数”，每次读数都一样大吗？',{initial:c.quiz,onAnswer:i=>{c.quiz=i;save()}});
 showNote(d);paint();return ()=>beds.dispose();
}
