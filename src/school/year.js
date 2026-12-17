import {names,date,citations} from '../atlas/almanac.js';
import {by,links,mount,quiz,switcher,link,picks,bindChoices,formText,csvFile} from './common.js';
import {schedules} from '../atlas/stages.js';
import {fieldGrid,createBeds} from './farm.js';
import {sites,windowFor,stateOn,eventLink,rotationEvidence,rotationRows,termRows} from './rotation.js';
import {draft,makeDraft,put,notebook,showNote,addEvidence} from './notebook.js';
import './year.css';

const pairs=[[0,1],[0,2],[2,3],[0,3]];
const pairNames=['A、B 栾城两年','A、C 两地','C、D 扬中两年','A、D 同年两地'];
export function year(){
 const d=draft('year')||makeDraft('year',{autumn:false,relative:false,offset:11,pair:0});
 const c=d.config;
 const selected=/^#year-([012])-([0-3])$/.exec(location.hash);
 if(selected){
   const site=+selected[1],step=sites[site].steps[+selected[2]];
   c.autumn=step.order>=2;c.relative=false;c.pair=site===2?1:0;
   const view=windowFor(c.autumn,false);c.offset=view.offset(view.rows[site],step);
   // A dial link sets the initial day only. Refresh should restore later work.
   history.replaceState(null,'','#year');
 }
 mount('roots',`${switcher('year')}
 <div class="lead"><div class="eyebrow">河北栾城 · 江苏扬中</div><h1>上一茬收完，过几天再种？</h1>
 <p>栾城收麦后播玉米，扬中收麦后插秧。拖动滑轨，看看哪块田先种上了下一茬。</p></div>
 ${formText('我的猜想','guess',d.guess,'同一地点，每年的换茬间隔都一样吗？',1)}
 <section class="paper fieldPage rotation">
  <div class="row wrap">
   <div id="period" class="chips">${picks(['夏收后','秋收后'],Number(c.autumn),'season')}</div>
   <div id="align" class="chips">${picks(['相同月日','收后相同天数'],Number(c.relative),'align')}</div>
  </div>
  <div class="fieldLayout">
   <div id="farm">${fieldGrid}
    <div class="row wrap"><button id="allFarm">四田全景</button><b id="farmDay" aria-live="polite"></b></div>
    <div class="scrub"><button id="backDay">前一天</button><input type="range" id="when" min="0" aria-label="换茬进度"><button id="nextDay">后一天</button></div>
    <small>收前用成熟植株标记作物，收获当天显示收后田面。金点表示已播种，秧苗表示已移栽，斜纹表示缺记录。模型不推算长势。</small>
    <small id="farmError" role="status"></small>
   </div>
   <div class="fieldPanel"><h2>田里发生了什么？</h2>
    <div id="farmRows"></div>
    <small>点农事可回到当天。移栽日是秧苗进入大田的日子，育苗更早。</small>
   </div>
  </div>
  <p id="dateHint" class="guide"></p>
  <h2>数一数，隔了几天？</h2>
  <div id="sets" class="chips">${picks(pairNames,c.pair,'area')}</div>
  <div id="lanes"></div>
  <small>每格一天。从“收”之后的第一格数到“种”。收获当天算第 0 天。</small>
  <section id="gap" class="check"></section>
  <section id="think"></section>
  <div class="actions"><button id="takeYear" class="primary">记下两田证据 ＋</button><span id="yearFeedback" role="status"></span></div>
  <details><summary>记录与出处</summary>
   <p>河北栾城　${link(citations.maize[1],citations.maize[0])}。江苏扬中　${link(citations.rice[1],citations.rice[0])}。每块田代表一组地点和年份。同地两年的记录不一定来自同一小区。</p>
   <p>原文提供播种、移栽和收获日，没有逐日出苗、成熟或株高记录。金点只标记播种，不代表实测播深、株距或出苗率。</p>
   <p>节气按香港天文台当年公历日期划分，每段从节气当天到下一节气前一天。D 田只记录到 2011 年 11 月 29 日收稻，下一茬日期未知。节气盘中展示有完整播收记录的 A、B、C 三组。</p>
   <div class="actions"><button id="rotationCSV">下载播收表</button><button id="termsCSV">下载节气表</button></div>
  </details>
 </section>${notebook()}`,'换茬时间');
 const beds=createBeds(by('farm'),null,{wheatMarker:true});
 const markers=[...by('farm').querySelectorAll('.beds button')];
 let frame;
 const press=(id,n)=>by(id).querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
 function observe(){
   const {rows,last}=frame;
   const current=rows.map(r=>stateOn(r,c.autumn,c.relative,c.offset));
   by('farmDay').textContent=c.relative?'收后第 '+c.offset+' 天':date(current[0].at);
   by('when').value=c.offset;by('when').setAttribute('aria-valuetext',by('farmDay').textContent);
   by('backDay').disabled=!c.offset;by('nextDay').disabled=c.offset===last;
   const models=current.map(({crop,state,label,at,term},i)=>{
     markers[i].classList.toggle('unknown',state==='unknown');
     by('rowDate'+i).textContent=date(at)+' · '+term;
     by('task'+i).textContent=label;
     by('rotation'+i).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.at===c.offset)));
     const before=state==='before';
     const seeded=crop&&crop!=='rice'&&!before;
     const index=!crop||seeded?-1:before?schedules[crop].stages.length-1:0;
     return {id:crop??'wheat',index,label,paddy:crop==='rice',variant:seeded?'sowing':undefined};
   });
   beds.update(models);
   by('dateHint').textContent=current.some(s=>s.state==='unknown')?
     'D 田已经收稻。资料没写下一次什么时候种，无法判断此后田里有什么。':
     c.relative?'四田各从自己的收获日算起。现在相隔的天数相同，日历日期可能不同。':
     '四田对齐到同一月日。年份不同，所在的节气也可能不同。';
   by('yearFeedback').textContent='';put('year',d);
 }
 function seek(n){c.offset=Math.min(frame.last,Math.max(0,n));observe()}
 function compare(){
   press('sets',c.pair);
   const rows=pairs[c.pair].map(i=>frame.rows[i]);
   const days=rows.map(r=>r.gap),length=Math.max(...days)+1;
   by('lanes').innerHTML=rows.map(({site,cut,plant,gap})=>{
     const href=eventLink(sites.indexOf(site),cut);
     const grid=gap===null?'<p class="unreported">后茬日期未记录</p>':`<div class="strip" style="--n:${length}" aria-hidden="true">${Array.from({length},(_,k)=>`<i class="${!k?'cut':k===gap?'seed':k>gap?'off':''}">${!k?'收':k===gap?'种':k<gap?k:''}</i>`).join('')}</div>`;
     return `<div class="lane"><div class="row wrap"><h3>${site.letter} 田 · ${site.site} ${site.year}</h3>
      ${href?`<a href="${links.terms}${href}">查节气盘 ↗</a>`:''}</div>${grid}
      <p>${date(cut.when)}${cut.label}（${names[cut.term]}）${plant?' → '+date(plant.when)+plant.label+'（'+names[plant.term]+'）':''}</p></div>`;
   }).join('');
   const missing=days.includes(null);
   quiz(by('gap'),'哪块田的换茬间隔更长？',[...rows.map(r=>r.site.letter+' 田'),'一样长','资料不足'],missing?3:days[0]===days[1]?2:days[0]>days[1]?0:1,
     missing?'D 田缺少后茬种植日，所以不能比较。':rows.map(r=>r.site.letter+' 田相隔 '+r.gap+' 天').join('，')+'。用种植日减收获日。',
     missing?'两块田都有种植日期吗？':'从“收”的下一格数起，数到“种”这一格。');
   const same=rows[0].site.site===rows[1].site.site;
   quiz(by('think'),same?'同一个地方，每年都得隔这么久吗？':'能把两地的差别都归给地点吗？',['可以','不能'],1,
     same?'两年的记录不能代表所有年份。天气、品种和管理都可能变化。':'两地的作物和种植方式也不同。','想想还有什么条件会改变。');
   by('yearFeedback').textContent='';put('year',d);
 }
 function reset(){
   frame=windowFor(c.autumn,c.relative);
   press('period',Number(c.autumn));press('align',Number(c.relative));
   by('when').max=frame.last;
   by('farmRows').innerHTML=frame.rows.map((row,i)=>{
     const {site,cut,plant}=row;
     return `<section id="rotation${i}"><div class="row wrap"><b>${site.letter} · ${site.site} ${site.year}</b><span id="rowDate${i}"></span></div>
     <div class="actions"><b id="task${i}"></b>${[cut,plant].map(step=>step?`<button data-at="${frame.offset(row,step)}">${date(step.when)}${step.label}</button>`:'<small>后茬未记录</small>').join('')}</div></section>`;
   }).join('');
   by('farmRows').querySelectorAll('button').forEach(b=>b.onclick=()=>{by('allFarm').click();seek(+b.dataset.at)});
   by('allFarm').click();seek(c.offset);compare();
 }
 bindChoices(by('sets'),'area',i=>{c.pair=i;compare()});
 bindChoices(by('period'),'season',n=>{c.autumn=!!n;c.offset=c.relative?2:c.autumn?6:11;reset()});
 bindChoices(by('align'),'align',n=>{c.relative=!!n;c.offset=c.relative?2:c.autumn?6:11;reset()});
 by('when').oninput=e=>seek(+e.target.value);
 by('nextDay').onclick=()=>seek(c.offset+1);
 by('backDay').onclick=()=>seek(c.offset-1);
 by('rotationCSV').onclick=()=>csvFile('四田播收.csv',rotationRows());
 by('termsCSV').onclick=()=>csvFile('节气起止.csv',termRows());
 by('takeYear').onclick=()=>{
   addEvidence(d,rotationEvidence(c.autumn,c.relative,c.offset,pairs[c.pair]));
   by('yearFeedback').textContent=by('saved').textContent;
 };
 showNote(d);reset();
 return ()=>beds.dispose();
}
