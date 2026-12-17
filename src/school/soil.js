import {by,options,mount,switcher,picks,bindChoices,formText,link,links,quiz,csvFile} from './common.js';
import {notebook,makeDraft,draft,showNote,put,addEvidence} from './notebook.js';
import {fieldGrid,createBeds} from './farm.js';
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
import {profiles,soils,reference,matches,soilFields,soilComparison,soilRows} from './rootWater.js';
import {layerOf,layerRecord,count,stepCm,depthCm} from './soilLayers.js';
import {soilSection} from './soilSection.js';
import './water.css';
import './soil.css';

const choices=soils.map((s,i)=>[i,s.name]);
const labels=matches.map(([a,b])=>'ABCD'[a]+' 和 '+'ABCD'[b]);
const stages=Object.fromEntries(Object.entries(profiles).map(([id,crop])=>[
 id,schedules[id].stages.findIndex(s=>s.key===crop.stage)
]));
function cropSource(id){
 const stage=criterion(id,stages[id]);
 return `<p>${link(links.atlas+'?stage='+stage.key+'#'+id,profiles[id].name+' · '+stage.label)}　${link(stage.url,stage.citation)}</p>`;
}
function soilMath(f,mode){
 return `<div><b>${f.letter} 田 · ${f.name} · ${f.soil.name}</b>
 <p>每米土层的有效水量</p>
 <p>（${f.soil.fc}% − ${f.soil.wp}%）× 1000 ＝ ${f.perMetre} 毫米</p>
 <p>根深取 ${f.metres} 米。</p>
 <p>${f.perMetre} × ${f.metres} ＝ ${f.total} 毫米</p>
 ${mode?`<p>易利用部分约占 ${Math.round(100*f.p)}%。<br>${f.total} × ${f.p.toFixed(2)} ≈ ${f.ready} 毫米</p>`:''}</div>`;
}
// Compare equal volumes of soil, independently of the two root depths above.
function retention(available){
 const scale=Math.max(...soils.map(s=>s.fc));
 return soils.map(s=>{
   const kept=s.fc*10,held=s.wp*10;
   return `<div class="soilStrip"><b>${s.name}</b>
    <div aria-hidden="true"><i style="width:${100*s.fc/scale}%">
      <em style="width:${100*s.wp/s.fc}%"></em></i></div>
    <span>${available?kept+' − '+held+' ＝ <b>'+(kept-held)+'</b>':kept} 毫米</span></div>`;
 }).join('');
}
export function soil(){
 const d=draft('soil')||makeDraft('soil',{left:0,right:1,pair:0,mode:0,reveal:false});
 const c=d.config;
 c.layer??=profiles.tomato.depth*10/stepCm;
 c.section??=false;
 mount('roots',`${switcher('soil')}
 <div class="lead"><span class="eyebrow">四田对照 · FAO 算例 36</span>
 <h1>根能从土里取多少水？</h1>
 <p>一场雨后，多余的水会慢慢流走。留下来的水有些被土粒抓得很紧，根很难取出来。从三种土里选两种。先看两块番茄田，哪种土能给根提供更多水？</p></div>
 ${formText('我的猜想','guess',d.guess,'我猜壤砂土和粉土相比……',1)}
 <section class="paper waterLesson soilStudy">
 <div class="waterSelect"><label>A、C 田 <select id="soilLeft">${options(choices,c.left)}</select></label>
 <label>B、D 田 <select id="soilRight">${options(choices,c.right)}</select></label>
 <button id="resetSoil">回到示例</button></div>
 <div id="soilViews" class="chips" hidden>${picks(['整片根区','逐层看土'],+c.section,'soilview')}</div>
 <div class="waterBoard">
  <div id="farm">${fieldGrid}<div class="actions"><button id="allFarm">四田全景</button><small>拖动旋转 · 点田放大</small></div>
   <small id="farmError"></small><small id="groundKey">植株用来认作物。土类看标签，模型大小不代表根深或水量。</small>
   <div id="sliceControls" hidden>
    <div class="sliceStep"><button id="shallower">上一层</button>
     <label>距地表 <output id="sliceDepth" for="layer"></output></label>
     <button id="deeper">下一层</button></div>
    <input id="layer" type="range" min="0" max="${count-1}" value="${c.layer}" aria-label="从地表向下选土层">
    <div class="sliceScale" aria-hidden="true">${Array.from({length:count},(_,i)=>'<span>'+((i+1)*stepCm)+'</span>').join('')}</div>
    <small>滑轨数字是每层底部的深度，单位为厘米。</small>
   </div></div>
  <section id="slicePanel" hidden>
   <h2>这一层算进去吗？</h2>
   <p>每格 ${stepCm} 厘米，最深画到 ${depthCm} 厘米。白尺标出算例根深，金框标出选中的一层。毫米数表示这一层计入的有效水量。</p>
   <div id="sliceReadings" aria-live="polite"></div>
   <p class="guide" id="sliceFinding"></p>
   <div class="actions"><button class="primary" id="takeSlice">记下这层 ＋</button><small id="sliceSaved" role="status"></small></div>
   <details><summary>怎样算一层？</summary>
    <p>假设每块田从上到下土质相同。按 FAO-56 式 82，把根区按 ${stepCm} 厘米等分。根区外的土层不计入，那里仍可能有水。</p>
    <div id="sliceMath"></div>
   </details>
   <div id="sliceQuiz" class="check"></div>
  </section>
  <div id="wholeZone"><h2>根区的水</h2>
   <p>根能利用的那部分水，叫总有效水。其中比较容易吸收、还不影响蒸腾的部分，叫易利用水。</p>
   <button id="showSoil" class="primary">看四田水量</button>
   <div id="soilResults" hidden>
    <div class="chips" id="soilMode">${picks(['总有效水','易利用水'],c.mode,'soilmetric')}</div>
    <div id="soilBars"></div>
    <small>单位为毫米。深蓝是易利用部分，整条是总有效水。</small>
    <div id="soilPairs" class="chips">${picks(labels,c.pair,'soilpair')}</div>
    <div class="guide" id="soilAnswer" aria-live="polite"></div>
    <div class="actions"><button id="takeSoil" class="primary">记下证据 ＋</button><small id="soilSaved" role="status"></small></div>
   </div>
  </div>
 </div>
 <p class="guide">这里算的是土层能提供多少水。今天还剩多少、要不要浇水，还得看降雨、排水和土壤里的实际水分。</p>
 <section id="retention" hidden>
   <h2>留得多，根就能用得多吗？</h2>
   <p>这次都取 1 米厚的土层。多余的水排走后，看看哪种土留住的水最多。</p>
   <div id="retentionSwitch" class="chips">${picks(['排水后留下的水','根能利用的水'],c.available?1:0,'retained')}</div>
   <div id="soilStrips" aria-live="polite"></div>
   <p id="stripKey"></p>
   <div id="retentionQuiz" class="check"></div>
 </section>
 <div id="soilQuiz" class="check"></div>
 <details id="soilDetails"><summary>怎么算？查资料</summary>
 <div id="soilMath"></div>
 <div id="soilOverview" hidden><h3>三种土，六组算例</h3>
 <table><caption>整片根区的水量（毫米）</caption><thead><tr><th>作物</th><th>土壤</th><th>总有效水</th><th>易利用水</th></tr></thead>
 <tbody>${soilRows().slice(1).map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[8]}</td><td>${r[9]}</td></tr>`).join('')}</tbody></table></div>
 <p>多余的水排走后，土里留住的水量称为田间持水量。植物持续萎蔫、无法恢复时，土里仍有水。两者的含水量之差乘以土层厚度，可以估算有效水量。</p>
 <p>${link(reference,'FAO-56 第 8 章 · 例 36')}，按式 82、83 和表 19、22。沿用算例中长成的番茄和玉米的根深与易利用比例。易利用水量四舍五入到整毫米。土层、天气和根系发育都会影响实际结果。</p>
 ${cropSource('tomato')}${cropSource('maize')}
 <button id="soilCsv">下载六组算例</button></details>
 <section id="soilTransfer" hidden><h2>只换土，怎么种？</h2>
 <p id="soilPlanIntro"></p>
 <div class="actions"><a href="#trial-soiltomato">用番茄做实验 →</a><a href="#trial-soilmaize">用玉米做实验 →</a></div>
 </section>
 <div class="actions"><a href="#water">比较农田蒸散 →</a><a href="#trial-water">四田浇水实验 →</a></div>
 </section>${notebook()}`,'土壤存水');
 const view=createBeds(by('farm'),null,{profile:soilSection()}),buttons=[...by('farm').querySelectorAll('.beds button')];
 buttons.forEach(b=>b.append(document.createElement('output')));
 let rows;
 function showRetention(){
   by('retention').hidden=by('soilTransfer').hidden=!c.reveal;
   by('soilPlanIntro').textContent=draft('trial')?
    '你还有一份四田草稿。打开实验会继续原方案。':
    `${soils[c.left].name}和${soils[c.right].name}各两田。选一种作物，把土壤名称带到自主实验室。`;
   by('soilStrips').classList.toggle('split',!!c.available);
   by('soilStrips').innerHTML=retention(c.available);
   by('stripKey').textContent=c.available?
    '斜线是植物永久萎蔫时土里仍有的水。减去这部分，蓝色就是总有效水。':
    '蓝色表示田间持水量对应的水深。切换到“根能利用的水”再比一次。';
   [...by('retentionSwitch').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(!!c.available))));
 }
 bindChoices(by('retentionSwitch'),'retained',i=>{c.available=!!i;showRetention();put('soil',d)});
 quiz(by('retentionQuiz'),'同样厚的粉土和粉质黏土，哪种的总有效水更多？',['粉土','粉质黏土'],0,
   '对。每米粉土有 170 毫米有效水，粉质黏土有 120 毫米，相差 50 毫米。',
   '粉质黏土留的水多，植物永久萎蔫时土里剩下的水也多。比一比减法的结果。',
   {initial:c.retentionQuiz,onAnswer:i=>{c.retentionQuiz=i;put('soil',d)}});
 function drawLayer(){
   const section=c.reveal&&c.section;
   const slices=rows.map(f=>layerOf(f,c.layer)),range=slices[0].range;
   by('soilViews').hidden=by('soilOverview').hidden=!c.reveal;
   by('sliceControls').hidden=by('slicePanel').hidden=!section;
   by('wholeZone').hidden=by('soilMath').hidden=section;
   by('groundKey').textContent=section?'根深按长成的植株设定。颜色仅区分是否在根区内，植株大小不代表根深。':'植株用来认作物。土类看标签，模型大小不代表根深或水量。';
   [...by('soilViews').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===+section)));
   view.update(rows.map((f,i)=>({id:f.id,index:stages[f.id],label:f.name+' · '+f.soil.name,
     ...(section?{limit:slices[i].limit,layer:c.layer}:{})})));
   if(!section)return;
   by('layer').value=c.layer;by('layer').setAttribute('aria-valuetext',range);
   by('sliceDepth').textContent=range;
   by('shallower').disabled=c.layer===0;by('deeper').disabled=c.layer===count-1;
   by('sliceSaved').textContent='';
   by('sliceReadings').innerHTML=rows.map((f,i)=>{
     const s=slices[i],b=buttons[i],value=s.inside?s.mm+' 毫米':'根区外';
     b.classList.remove('compareBed');
     b.querySelector('output').textContent=value;
     b.setAttribute('aria-label',`${f.letter} 田${f.name} · ${f.soil.name}，根深 ${s.limit} 厘米，${range}，${value}`);
     return `<div><b>${f.letter} · ${f.name}</b><span>根深 ${s.limit} 厘米</span><strong>${value}</strong></div>`;
   }).join('');
   by('sliceFinding').textContent=slices[0].inside?
     '这一层都在根区内。同种土的两田，这一层计入的有效水量相同。再向下看。':
     '这层只计入玉米的根区。番茄的白尺已到头，下面的土仍可能有水。';
   by('sliceMath').innerHTML=slices.map((s,i)=>`<p>${rows[i].letter} 田 · ${rows[i].soil.name}　${s.inside?rows[i].perMetre+' × '+stepCm/100+' ＝ '+s.mm+' 毫米':'根区外，未计入'}</p>`).join('');
 }
 function setLayer(i){c.layer=i;drawLayer();put('soil',d)}
 by('layer').oninput=e=>setLayer(+e.target.value);
 by('shallower').onclick=()=>setLayer(c.layer-1);
 by('deeper').onclick=()=>setLayer(c.layer+1);
 bindChoices(by('soilViews'),'soilview',i=>{c.section=!!i;show()});
 by('takeSlice').onclick=()=>{
   addEvidence(d,layerRecord(rows,c.layer));by('sliceSaved').textContent=by('saved').textContent;
 };
 quiz(by('sliceQuiz'),'从地表向下 80 到 100 厘米这一层，算进哪种作物的根区？',
  ['只有玉米','两种都算'],0,'对。这里按玉米 120 厘米、番茄 80 厘米的有效根深算。',
  '看白尺。番茄这道算例只算到 80 厘米。',{initial:c.sliceQuiz,onAnswer:i=>{c.sliceQuiz=i;put('soil',d)}});
 function show(){
   showRetention();
   const result=soilComparison(rows,c.pair,c.mode);
   by('soilResults').hidden=!c.reveal;by('showSoil').hidden=c.reveal;
   for(const [id,index] of [['soilMode',c.mode],['soilPairs',c.pair]]){
     [...by(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   }
   const pair=matches[c.pair];
   by('soilBars').innerHTML=rows.map((f,i)=>{
     const amount=c.mode?f.ready:f.total,chosen=pair.includes(i);
     const b=buttons[i],output=b.querySelector('output');
     output.hidden=!c.reveal;output.textContent=amount+' 毫米';
     b.classList.toggle('compareBed',chosen&&c.reveal);
     b.setAttribute('aria-label',f.letter+' 田'+f.name+' · '+f.soil.name+(c.reveal?' · '+result.metric+amount+' 毫米':''));
     return `<div class="soilBar ${chosen?'chosen':''}"><span>${f.letter} · ${f.name}</span>
       <div aria-hidden="true"><i style="width:${f.total/204*100}%"><em style="width:${f.ready/f.total*100}%"></em></i></div>
       <b>${amount}</b></div>`;
   }).join('');
   by('soilAnswer').innerHTML=`<b>${result.metric} · ${result.result}</b><br>${result.control}`;
   by('soilMath').innerHTML=c.reveal?pair.map(i=>soilMath(rows[i],c.mode)).join(''):'';
   by('soilSaved').textContent='';drawLayer();put('soil',d);
 }
 function update(){
   for(const [id,key,other] of [['soilLeft','left','right'],['soilRight','right','left']]){
     const el=by(id);el.value=c[key];
     [...el.options].forEach((o,j)=>o.disabled=j===c[other]);
   }
   rows=soilFields(c.left,c.right);
   view.focus(-1);show();
 }
 by('soilLeft').onchange=e=>{c.left=+e.target.value;update()};
 by('soilRight').onchange=e=>{c.right=+e.target.value;update()};
 by('resetSoil').onclick=()=>{Object.assign(c,{left:0,right:1,pair:0,mode:0,available:false,section:false,layer:profiles.tomato.depth*10/stepCm});update()};
 by('showSoil').onclick=()=>{c.reveal=true;show()};
 bindChoices(by('soilMode'),'soilmetric',i=>{c.mode=i;show()});
 bindChoices(by('soilPairs'),'soilpair',i=>{c.pair=i;view.focus(-1);show()});
 by('takeSoil').onclick=()=>{
   addEvidence(d,soilComparison(rows,c.pair,c.mode).record);by('soilSaved').textContent=by('saved').textContent;
 };
 quiz(by('soilQuiz'),'要单独比较两种土壤，哪两块田合适？',['A 和 B','A 和 C'],0,
  '对。A、B 都种番茄，根深都按 0.8 米算。','A、C 土壤相同，种的作物却不同。',{initial:c.quiz,onAnswer:i=>{c.quiz=i;put('soil',d)}});
 by('soilCsv').onclick=()=>csvFile('土壤存水.csv',soilRows());
 showNote(d);update();return ()=>view.dispose();
}
