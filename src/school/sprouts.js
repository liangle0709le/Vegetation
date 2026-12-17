import {by,mount,esc,link,options,formText,csvFile} from './common.js';
import {makeDraft,draft,showNote,notebook,addEvidence,put,registerReport} from './notebook.js';
import {sproutSource,outdated} from './labRecords.js';
import {observationMethod} from './milestone.js';
import {seedlingStage} from '../atlas/seedlingRefs.js';
import {labels} from '../atlas/directory.js';
import {seedIds,soilTemps,source,credit} from './seedData.js';
import {letters,states,sign,newDiary,dateOK,visit,age,dayAt,timeline,issue,sproutEvidence,diaryReport} from './sproutData.js';
import {plotView} from './plotView.js';
import {fieldGrid} from './fieldGrid.js';
import './seed.css';
import './sprouts.css';

export function sprouts(){
 const loading=import('./farm.js').catch(()=>null);
 const prev=draft('sprouts'),seed=draft('seed');
 const d=prev||makeDraft('sprouts',newDiary(seed),seed?.guess??'');
 const c=d.config;
 const save=()=>put(d.id,d);
 const menu=letters.map((v,i)=>[i,v+' 田']);
 mount('lab',`<a class="back" href="#lab">← 自主实验室</a>
 <div class="lead"><span class="eyebrow">四田出苗日记</span><h1>先看到，就一定先出苗吗？</h1>
 <p>每块田选一处播种点，贴上字母。四田同一天播种，尽量在相同时刻看同一个位置，测同一深度的土温。</p></div>
 <section class="paper sproutPlan">
 <div class="row wrap"><label>作物 <select id="diaryCrop">${options(seedIds.map(id=>[id,labels[id]]),c.id)}</select></label>
 <label>播种日期 <input type="date" id="sown" min="0001-01-01" max="9999-12-31" value="${esc(c.sown)}"></label></div>
 <p id="sproutSign" class="guide"></p>
 ${formText('我的猜想','guess',d.guess,'我猜土温不同，出苗会……',1)}
 ${formText('哪些条件保持相同？','sproutSame',c.same,'如品种、播种深度、土壤和浇水量',1)}
 <small id="diaryOrigin">${prev?'已恢复原日记，保留你的作物与记录。':seed?'带入了专题的作物、参考土温和猜想。实测栏由你填写。':'参考档位来自“土温与出苗”，实测土温可以不同。'}</small>
 </section>
 <section class="paper seedLesson diary">
 <div class="row wrap"><label>观察日期 <input type="date" id="visitDay" min="0001-01-01" max="9999-12-31"></label>
 <button id="openVisit" class="primary">添加或查看</button>
 <select id="diaryDates" aria-label="已有观察日期" hidden></select></div>
 <p id="entryHint" role="status"></p>
 <div id="diaryContent" hidden>
 <div class="seedLayout">
 <div id="farm">
 <div class="row wrap"><h2 id="diaryDay"></h2><button id="allFarm">四田全景</button></div>
 <div class="scrub"><button id="dayBack" aria-label="前一天">−</button><input type="range" min="0" id="diarySeek" aria-label="回看播后天数"><button id="dayForward" aria-label="后一天">＋</button></div>
 ${fieldGrid}
 <p id="plotLoad" role="status">正在加载，可以先记观察。</p><button id="retryLesson" hidden>重新加载</button>
 <p class="muted">幼苗只标记这天填了“已见出苗”。空田表示还没见到，灰格表示没有明确记录。点田块放大，左右拖动旋转。</p>
 </div>
 <div class="seedPanel">
 <h2 id="entryDate"></h2>
 <div id="visitInputs">
 <div class="diaryRow"><b>田</b><b>出苗了吗？</b><b>土温 ℃</b></div>
 ${letters.map((l,i)=>`<div class="diaryRow"><b>${l}</b>
 <select id="seenSeed${i}" aria-label="${l} 田出苗观察">${options(states,'')}</select>
 <input id="soilRead${i}" aria-label="${l} 田实测土温" maxlength="8" inputmode="decimal" placeholder="未测"></div>`).join('')}
 <small>当天没看就选“未观察”。土温没测就留空，一次读数只代表当时。</small>
 <div class="actions"><button id="eraseVisit">删除当天记录</button></div>
 </div>
 <div id="visitGap" hidden><p>这天没有记录，不能推断有没有出苗。</p><button id="fillVisit">补记这天</button></div>
 </div></div>
 <p id="visitError" role="alert"></p>
 <div class="row wrap"><h2>两田对照</h2>
 <div class="actions"><label>比较 <select id="compareA">${options(menu,c.pair[0])}</select></label>
 <label>和 <select aria-label="第二块田" id="compareB">${options(menu,c.pair[1])}</select></label></div></div>
 <div id="dayStrip" aria-label="按记录回看两田"></div>
 <h3 id="diaryUntil"></h3><div id="seedCompare"></div>
 <p id="orderResult" class="guide" aria-live="polite"></p>
 <div class="actions"><button id="citeVisit" class="primary">记下证据 ＋</button>
 <button id="visitCsv">下载全部记录</button><span role="status" id="visitSaved"></span></div>
 </div>
 <details id="diaryRefs"><summary>对照资料与方法</summary>
 <p>资料对照只引用${link(source,credit)}第二张表。播深 1.27 厘米，品种未说明。参考土温可以换档，实测值不会跟着改。不能用一次测温解释出苗早晚。</p>
 <p>观察状态参考${link(observationMethod,'美国国家物候网 · 观察问答')}。播种当天记为第 0 天。幼苗沿用图鉴示意，图中的叶片可能已经展开，刚露土就要记录。</p></details>
 <div class="actions"><a href="#seed">土温与出苗 →</a><a id="diaryStages">看生育期 →</a></div>
 </section>${notebook()}`,'四田出苗日记');
 const view=plotView(by('farm'),loading,{single:true});
 const beds=[...by('farm').querySelectorAll('.beds button')];
 let active,stale='';
 const revisions=()=>d.evidence.map((_,i)=>+outdated(d,i)).join('');
 function refreshNote(){
   if(stale!==revisions()){stale=revisions();showNote(d)}
 }
 function feature(){
   const s=sign(c.id);
   by('sproutSign').innerHTML='看到'+s.feature+'，就记为“已见出苗”。　'+link(s.url,s.cite)+
     (seedlingStage(c.id,0)?'　模型画的是子叶展开后。<a href="#plots-cotyledons">比较子叶 →</a>':'');
   by('diaryStages').href='#plots-'+c.id;
 }
 function paint(){
   const {fields,now,conclusion,complete}=timeline(c);
   active=now;
   const problem=issue(c);
   by('visitError').textContent=problem;by('visitSaved').textContent='';
   beds.forEach((b,i)=>b.dataset.seed=fields[i].missing?'missing':fields[i].index===0?'seen':'waiting');
   view.update(fields);
   const strip=by('dayStrip'),left=strip.scrollLeft;
   strip.innerHTML=c.logs.map(r=>`<button data-log-day="${esc(r.day)}" aria-pressed="${c.day===r.day}">
     <b>第 ${age(c.sown,r.day)} 天</b>${c.pair.map(i=>{
      const seen=r.fields[i].seen;
      return `<span data-state="${esc(seen)}">${letters[i]} · ${states.find(([key])=>key===seen)[1]}</span>`;
     }).join('')}</button>`).join('');
   strip.scrollLeft=left;
   by('diaryUntil').textContent='截至 '+c.day;
   by('seedCompare').innerHTML=c.pair.map(i=>{
     const f=fields[i];
     return `<div class="diaryCompare"><div><strong>${f.letter} 田 · 自填</strong><p>${f.summary}</p></div>
       <div><label>资料 <select aria-label="${f.letter} 田参考土温" data-ref-bed="${i}">${options(soilTemps.map(t=>[t,t+' ℃']),f.ref.temp)}</select></label>
       <p>${f.ref.status}</p></div></div>`;
   }).join('');
   by('seedCompare').querySelectorAll('select').forEach(s=>s.onchange=()=>{
     const i=+s.dataset.refBed;c.temps[i]=+s.value;paint();
     by('seedCompare').querySelector('[data-ref-bed="'+i+'"]').focus({preventScroll:true});
   });
   by('orderResult').textContent=problem?'请先核对观察记录。':conclusion;
   by('visitCsv').disabled=!!problem;
   by('citeVisit').disabled=!!problem||!complete||!now;
   if(!now)by('visitSaved').textContent='选有记录的一天取证。';
   save();refreshNote();
 }
 function draw(){
   const any=c.logs.length>0;
   by('diaryCrop').disabled=any;
   by('diaryContent').hidden=by('diaryDates').hidden=!any;
   by('diaryContent').inert=false;
   by('visitDay').min=c.sown||'0001-01-01';
   if(!any){by('entryHint').textContent='选好日期后，添加第一次观察。';save();refreshNote();return}
   by('entryHint').textContent='修改会自动保存。拖动滑轨可以回看和补记。';
   const n=age(c.sown,c.day),max=age(c.sown,c.logs.at(-1).day);
   const slider=by('diarySeek');
   slider.max=max;slider.value=n;slider.disabled=!max;
   slider.setAttribute('aria-valuetext',c.day+' 播后第 '+n+' 天');
   by('dayBack').disabled=!n;by('dayForward').disabled=n===max;
   by('diaryDay').textContent='播后第 '+n+' 天';
   by('entryDate').textContent=by('visitDay').value=c.day;
   by('diaryDates').innerHTML=options([['','已记日期'],...c.logs.map(r=>[r.day,r.day])],c.day);
   by('diaryDates').firstElementChild.disabled=true;
   if(!c.logs.some(r=>r.day===c.day))by('diaryDates').selectedIndex=0;
   for(const [j,id] of ['compareA','compareB'].entries())for(const o of by(id).options)o.disabled=+o.value===c.pair[1-j];
   paint();
   const strip=by('dayStrip'),selected=strip.querySelector('[aria-pressed=true]');
   if(selected)strip.scrollLeft=selected.offsetLeft-(strip.clientWidth-selected.offsetWidth)/2;
   by('visitInputs').hidden=!active;by('visitGap').hidden=!!active;
   if(active)active.fields.forEach((f,i)=>{
     by('seenSeed'+i).value=f.seen;by('soilRead'+i).value=f.temp;
   });
 }
 function open(day){
   const problem=visit(c,day);
   if(problem){by('entryHint').textContent=problem;return}
   draw();
 }
 function go(day){c.day=day;draw()}
 by('sown').onchange=e=>{
   const day=e.target.value;
   if(!dateOK(day)||c.logs.some(r=>r.day<day)){
     by('entryHint').textContent='播种日期必须有效，且不能晚于已有观察。';e.target.value=c.sown;return;
   }
   if(c.logs.length&&day!==c.sown&&!confirm('修改播种日期会重算全部天数，已有证据需要重新核对。继续吗？')){
     e.target.value=c.sown;return;
   }
   c.sown=day;if(c.day&&day>c.day)c.day=c.logs[0].day;
   draw();
 };
 by('diaryCrop').onchange=e=>{c.id=e.target.value;feature();save();refreshNote()};
 by('sproutSame').oninput=e=>{c.same=e.target.value;save();refreshNote()};
 by('dayStrip').onclick=e=>{
   const chosen=e.target.closest('[data-log-day]');if(!chosen)return;
   go(chosen.dataset.logDay);
   by('dayStrip').querySelector('[aria-pressed=true]').focus({preventScroll:true});
 };
 by('visitDay').oninput=e=>{
   if(!c.logs.length)return;
   const changed=e.target.value!==c.day;
   by('diaryContent').inert=changed;
   by('entryHint').textContent=changed?'点“添加或查看”再填写这一天。':'修改会自动保存。拖动滑轨可以回看和补记。';
 };
 by('openVisit').onclick=()=>open(by('visitDay').value);
 by('diaryDates').onchange=e=>go(e.target.value);
 by('fillVisit').onclick=()=>open(c.day);
 by('eraseVisit').onclick=()=>{
   if(!active||!confirm('删除 '+c.day+' 的四田记录？引用它的证据需要重新核对。'))return;
   c.logs=c.logs.filter(r=>r.day!==c.day);c.day=c.logs.at(-1)?.day??'';draw();
 };
 by('diarySeek').oninput=e=>go(dayAt(c.sown,+e.target.value));
 by('dayBack').onclick=()=>go(dayAt(c.day,-1));
 by('dayForward').onclick=()=>go(dayAt(c.day,1));
 letters.forEach((l,i)=>{
   by('seenSeed'+i).onchange=e=>{active.fields[i].seen=e.target.value;paint()};
   by('soilRead'+i).oninput=e=>{active.fields[i].temp=e.target.value;paint()};
 });
 ['compareA','compareB'].forEach((id,j)=>by(id).onchange=e=>{c.pair[j]=+e.target.value;draw()});
 by('citeVisit').onclick=()=>{
   addEvidence(d,sproutEvidence(c),sproutSource(c));stale=revisions();by('visitSaved').textContent=by('saved').textContent;
 };
 by('visitCsv').onclick=()=>csvFile('四田出苗日记.csv',diaryReport(c).csv);
 registerReport(d,()=>issue(c)?{problem:issue(c)}:{report:diaryReport(c)});
 feature();draw();showNote(d);stale=revisions();
 return ()=>view.dispose();
}
