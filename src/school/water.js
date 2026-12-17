import {by,options,link,links,switcher,mount,formText,csvFile,picks,bindChoices,quiz} from './common.js';
import {draft,put,notebook,makeDraft,addEvidence,showNote} from './notebook.js';
import {createBeds,fieldGrid} from './farm.js';
import {ids,description,fao56URL,fields,compare,pairs,waterRows,bean} from './waterData.js';
import {criterion} from '../atlas/criteria.js';
import {riceMethods} from '../atlas/fieldWater.js';
import {volumeAtDepth,sources} from './watering.js';
import './water.css';

const choices=ids.map(id=>[id,description(id).name]);
const pairLabels=pairs.map(([a,b])=>'ABCD'[a]+' 和 '+'ABCD'[b]);
const x=day=>40+(day-1)*4;
const y=day=>173-bean(day).kc*114;
const graph=`<svg viewBox="0 0 456 210" role="img" aria-label="干豆作物系数曲线，初期平稳，发育期升高，中期平稳，后期降低">
 ${[0,.5,1].map(k=>`<path stroke="#d4ded7" d="M40 ${173-k*114}h396"/><text x="30" y="${178-k*114}" text-anchor="end">${k}</text>`).join('')}
 ${[1,25,50,80,100].map(d=>`<path stroke="#d4ded7" stroke-dasharray="3 4" d="M${x(d)} 30V173"/><text x="${x(d)}" y="195" text-anchor="middle">${d}</text>`).join('')}
 <text x="5" y="18">Kc</text>
 ${[12,38,65,90].map(d=>`<text x="${x(d)}" y="19" text-anchor="middle">${bean(d).phase}</text>`).join('')}
 <path d="M${[1,25,50,80,100].map(d=>x(d)+' '+y(d)).join(' L')}" fill="none" stroke="#216847" stroke-linejoin="round" stroke-width="4"/>
 <path id="beanRule" stroke="#bb692f" stroke-dasharray="4 3"/>
 <circle id="beanDot" r="7" fill="#b35e1c" stroke="white" stroke-width="2"/></svg>`;
const figure=`<section class="paper beanStudy">
 <div><span class="eyebrow">干豆 · FAO 算例 28</span><h2>同一种作物，每天都一样吗？</h2>
 <p>横轴是生长天数，纵轴是作物系数 Kc。先看第 40 天，再看第 70 天，哪一天的系数大？</p>
 <div class="chips" id="beanDays">${picks([20,40,70,95].map(day=>'第 '+day+' 天'),-1,'bean')}</div>
 <p class="guide" id="beanAnswer" role="status"></p>
 <small>这条曲线只适用于这个 100 天的算例。不能用它推算其他作物的生长日期。</small></div>
 <div><div id="beanGraph">${graph}</div><input id="beanDay" type="range" min="1" max="100" aria-label="干豆生长天数"></div>
 </section>`;
const depthLesson=`<section class="paper depthLesson" id="depthLesson" hidden>
 <h2>水一样深，总量也一样吗？</h2>
 <p>把一天蒸散的水想象成铺在地上的一层水。每格代表 1 平方米，试着改变右边的面积。</p>
 <div class="waterSelect"><label>用哪块田的估算 <select id="depthBed"></select></label>
 <div class="chips" id="depthChoice" aria-label="右边的面积"></div></div>
 <div class="depthPair" id="depthPair"></div>
 <p id="depthMath" class="guide" aria-live="polite"></p>
 <div class="actions"><button id="takeVolume">记下换算 ＋</button><small id="volumeSaved" role="status"></small></div>
 <div class="check" id="volumeQuiz"></div>
 <details><summary>水深和体积</summary>
 <p>1 毫米 × 1 平方米 ＝ 0.001 立方米 ＝ 1 升 ＝ 1000 毫升。格子只表示面积。</p>
 <small>${link(sources.volume,'FAO · 田间水量 1.3.2')}　${link(sources.units,'NIST · 体积单位')}　${link(sources.balance,'FAO-56 · 图 43')}</small>
 </details>
 </section>`;
function cropNotes(crop){
 const s=criterion(crop.id,crop.index);
 return `<div><b>${crop.name} · Kc ${crop.kc.toFixed(2)}</b>
 <p>表 12 · ${crop.row}。${crop.midNote}</p>
 <p>${crop.description} ${link(crop.url,crop.ref)}</p>
 <a href="${links.atlas}?stage=${s.key}#${crop.id}">图鉴 · ${s.label} ↗</a>　${link(s.url,s.citation)}</div>`;
}
export function water(){
 const d=draft('water')||makeDraft('water',{left:'rice',right:'maize',pair:0,day:40,revealed:false});
 const c=d.config;
 c.area??=2;c.bed??=0;
 const areas=[1,2,4];
 mount('roots',`${switcher('water')}
 <div class="lead"><span class="eyebrow">四田对照 · 生长中期</span><h1>稻田蒸散一定更多吗？</h1>
 <p>水会从地面蒸发，也会从植株蒸腾。两部分合起来叫蒸散。把一天散失的水铺回原地，会有多深？</p></div>
 ${formText('我的猜想','guess',d.guess,'同样的天气下，我猜水稻和玉米……',1)}
 <section class="paper waterLesson">
  <div class="waterSelect">
   <label>A、C 田 <select id="waterLeft">${options(choices,c.left)}</select></label>
   <label>B、D 田 <select id="waterRight">${options(choices,c.right)}</select></label>
   <button id="waterReset">水稻与玉米</button>
  </div>
  <div class="waterBoard">
   <div id="farm">${fieldGrid}
    <div class="actions"><button id="allFarm">四田全景</button><small>拖动旋转 · 点田放大</small></div>
    <small id="farmError"></small><small>模型用于认作物。形态和水面不表示蒸散量。</small>
   </div>
   <div class="waterCompare">
    <h2>一天散失多少水？</h2>
    <p>用同一片标准草地作参照。假设 A、B 田的参考蒸散量为每天 4 毫米，C、D 田为每天 5 毫米。分别看看两种作物的估计值。</p>
    <button id="showWater" class="primary">看推算结果</button>
    <div id="waterResult" hidden>
     <div class="waterLegend"><b>蒸散量 · 毫米/天</b><span>竖线为参考蒸散量</span></div>
     <div id="waterBars"></div>
     <div class="chips" id="waterPairs">${picks(pairLabels,c.pair,'pair')}</div>
     <div class="guide" id="waterDiff" aria-live="polite"></div>
     <button class="primary" id="takeWater">记下证据 ＋</button> <small id="waterSaved" role="status"></small>
    </div>
   </div>
  </div>
  <p>这里比较的是标准条件下的蒸散估算。算浇水量，还要考虑降雨、土地里储存的水和灌溉损失。</p>
  <div class="check" id="waterQuiz"></div>
  <details id="waterSources"><summary>怎么算？查资料</summary>
   <p>作物蒸散量 ETc ＝ 作物系数 Kc × 参考蒸散量 ET₀。Kc 是没有单位的比值。Kc 为 1.20，表示作物田蒸散量约为参考草地的 1.20 倍。</p>
   <p>${link(fao56URL,'Allen 等（1998）· FAO-56 第 6 章')}。按式 58 和表 12 的中期系数计算，假定作物生长良好、供水充足。表值适用于半湿润气候，平均日最低相对湿度约 45%，离地 2 米处平均风速约 2 米/秒。</p>
   <p>${link('https://www.fao.org/4/X0490E/x0490e04.htm','第 1 章 · 参考草地与灌溉需水量')}　${link('https://www.fao.org/4/X0490E/x0490e0e.htm','第 8 章 · 根区水量平衡')}</p>
   <p>只借用例 24、25 中的参考蒸散量作为两个假设情境。原题计算的是初期，与本课的中期对照分开。模型不用于确定系数。下方干豆曲线按式 66、图 36 和例 28 计算。</p>
   <p>${link(riceMethods,'联合国粮农组织 · 稻作方式')}。水稻可以种在水田，也有靠降雨供水的旱稻。田面有积水，不能据此判断一天蒸散多少。</p>
   <div id="waterFacts"></div>
   <button id="waterCsv">下载 13 种作物对照表</button>
  </details>
 </section>${depthLesson}${figure}
 <div class="paper"><h2>每株实际浇了多少水？</h2><p>固定观察同一株，先量株高，再量浇入的水。比较一段时间的记录，看看谁长得多。</p>
 <a href="#soil">看看土壤存水 →</a>　<a href="#trial-water" id="waterExperiment">${draft('trial')?'继续原来的四田实验':'设计四田浇水实验'} →</a></div>${notebook()}`,'农田蒸散');
 const beds=createBeds(by('farm'));
 by('farm').querySelectorAll('.beds button').forEach(b=>b.append(document.createElement('output')));
 let rows;
 by('depthChoice').innerHTML=picks(areas.map(a=>a+' 平方米'),areas.indexOf(c.area),'area');
 function volume(){
   by('depthLesson').hidden=!c.revealed;
   if(!c.revealed)return;
   const f=rows[c.bed];
   by('depthBed').innerHTML=options(rows.map((r,i)=>[i,r.letter+' 田 · '+r.name+' · '+r.mm+' 毫米']),c.bed);
   [...by('depthChoice').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(areas[i]===c.area)));
   by('depthPair').innerHTML=[1,c.area].map(area=>{
     const {litres}=volumeAtDepth(f.hundredths,area);
     return `<div><div class="depthTiles" aria-hidden="true">${'<i></i>'.repeat(area)}</div>
       <small>${f.mm} 毫米 × ${area} 平方米</small><b>${litres.toFixed(2)} 升</b></div>`;
   }).join('');
   const amount=volumeAtDepth(f.hundredths,c.area);
   by('depthMath').textContent=`${f.letter} 田 · ${f.name}。右边 ${c.area} 平方米上的水共 ${amount.litres.toFixed(2)} 升，合 ${amount.ml} 毫升。这是整片面积对应的水量。`;
   by('volumeSaved').textContent='';
   put('water',d);
 }
 bindChoices(by('depthChoice'),'area',i=>{c.area=areas[i];volume()});
 by('depthBed').onchange=e=>{c.bed=+e.target.value;volume()};
 by('takeVolume').onclick=()=>{
   const f=rows[c.bed],v=volumeAtDepth(f.hundredths,c.area);
   addEvidence(d,`中期蒸散估算 · ${f.letter} 田${f.name}。Kc ${f.kc.toFixed(2)} × 参考蒸散 ${f.et0} 毫米/天。一天水深 ${f.mm} 毫米 × ${c.area} 平方米 ＝ ${v.litres.toFixed(2)} 升，合 ${v.ml} 毫升。不能当作每株浇水量。FAO-56 表 12、式 58 与 FAO 田间水量 1.3.2。`);
   by('volumeSaved').textContent=by('saved').textContent;
 };
 quiz(by('volumeQuiz'),'找到了整块地的蒸散量，能直接填进每株浇水量吗？',['可以直接填','还缺条件'],1,
   '对。还要看有多少株、下了多少雨、土里存了多少水，以及有多少水流走了。',
   '一个数说的是整块地，另一个说的是一株。再想想雨水和土壤。',{initial:c.volumeAnswer,onAnswer:i=>{c.volumeAnswer=i;put('water',d)}});
 function comparePair(){
   const result=compare(rows,c.pair);
   by('waterPairs').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===c.pair));
   by('farm').querySelectorAll('.beds button').forEach((b,i)=>{
     const f=rows[i],selected=pairs[c.pair].includes(i);
     b.classList.toggle('compareBed',c.revealed&&selected);
     const mark=b.querySelector('output');
     mark.hidden=!c.revealed;
     mark.textContent=f.mm+' 毫米/天';
     b.setAttribute('aria-label',f.letter+' 田'+f.name+'，参考蒸散量每天 '+f.et0+' 毫米'+
       (c.revealed?'，作物蒸散量每天 '+f.mm+' 毫米'+(selected?'，选中对照':''):'')+'，点按切换全景和特写');
   });
   by('waterBars').innerHTML=rows.map((r,i)=>`<div class="waterBar ${pairs[c.pair].includes(i)?'chosen':''}">
    <span>${r.letter} · ${r.name}</span><div aria-hidden="true"><i style="width:${r.hundredths/6}%"></i><em style="left:${100*r.et0/6}%"></em></div><b>${r.mm}</b></div>`).join('');
   by('waterDiff').innerHTML=`<strong>${result.difference}</strong> ${result.control}${pairs[c.pair].map(i=>{
     const f=rows[i];return `<div>${f.letter} 田　${f.kc.toFixed(2)} × ${f.et0} ＝ ${f.mm} 毫米/天</div>`;
   }).join('')}<small>作物系数 × 草地蒸散量 ＝ 作物蒸散量</small>`;
   by('waterSaved').textContent='';
   put(d.id,d);
 }
 function draw(){
   rows=fields(c.left,c.right);
   beds.update(rows.map(r=>({id:r.id,index:r.index,paddy:r.paddy,label:r.name})));
   by('showWater').hidden=c.revealed;
   by('waterResult').hidden=!c.revealed;
   by('waterFacts').innerHTML=rows.slice(0,c.left===c.right?1:2).map(cropNotes).join('');
   comparePair();volume();
 }
 by('waterLeft').onchange=e=>{c.left=e.target.value;draw()};
 by('waterRight').onchange=e=>{c.right=e.target.value;draw()};
 by('waterReset').onclick=()=>{
   c.left=by('waterLeft').value='rice';c.right=by('waterRight').value='maize';c.pair=0;c.bed=0;c.area=2;draw();
 };
 by('showWater').onclick=()=>{c.revealed=true;draw()};
 bindChoices(by('waterPairs'),'pair',n=>{c.pair=n;by('allFarm').click();comparePair()});
 by('takeWater').onclick=()=>{addEvidence(d,compare(rows,c.pair).record);by('waterSaved').textContent=by('saved').textContent};
 by('waterCsv').onclick=()=>csvFile('农田蒸散.csv',waterRows());
 quiz(by('waterQuiz'),'今天估算蒸散 4.80 毫米，明天一定要浇这么多吗？',['一定','还不能确定'],1,
  '对。雨水和土壤里的存水也能给作物供水。','如果今晚下了雨，明天还需要浇一样多吗？');
 function scrub(day){
   c.day=day;
   const s=bean(day);
   by('beanDay').value=day;
   by('beanAnswer').textContent=`第 ${day} 天 · ${s.phase} · Kc ${s.kc.toFixed(2)}`;
   by('beanDay').setAttribute('aria-valuetext',by('beanAnswer').textContent);
   by('beanDays').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',[20,40,70,95][i]===day));
   by('beanDot').setAttribute('cx',x(day));by('beanDot').setAttribute('cy',y(day));
   by('beanRule').setAttribute('d',`M${x(day)} 30V173`);
   put(d.id,d);
 }
 bindChoices(by('beanDays'),'bean',i=>scrub([20,40,70,95][i]));
 by('beanDay').oninput=e=>scrub(+e.target.value);
 showNote(d);draw();scrub(c.day);
 return ()=>beds.dispose();
}
