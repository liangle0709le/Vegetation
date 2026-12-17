import {by,esc,link,links,mount,options,picks,bindChoices,formText,csvFile,switcher,quiz} from './common.js';
import {notebook,addEvidence,draft,makeDraft,put,showNote} from './notebook.js';
import {fieldGrid,createBeds} from './farm.js';
import {criterion} from '../atlas/criteria.js';
import {source,names,initialPhase,stationCode,stationOptions,timeline,results,compareClocks,evidence,downloads,iso,short} from './phenology.js';
import './seasons.css';

const letters=[...'ABCD'];
const defaults=id=>({id,stations:stationOptions(id).slice(0,4).map(([s])=>s),number:initialPhase[id],relative:false,at:null,focus:1});
function valid(c){
 if(!c||!Object.hasOwn(names,c.id)||!Array.isArray(c.stations))return false;
 const sites=stationOptions(c.id);
 return c.stations.length===4&&new Set(c.stations).size===4&&c.stations.every(id=>sites.some(([s])=>s===id))
  &&source.crops[c.id].phases.some(([p])=>p===c.number)&&Number.isInteger(c.focus)&&c.focus>=0&&c.focus<4;
}
const fmt=(n,relative)=>relative?n+' 天':iso(n).replaceAll('-','/');
export function seasons(lab,id){
 const selected=Object.hasOwn(names,id)?id:'wheat';
 const saved=lab&&draft('seasons');
 const d=saved||makeDraft('seasons',defaults(selected));
 if(!valid(d.config))d.config=defaults(selected);
 const c=d.config;
 const save=()=>{if(lab)put('seasons',d)};
 let t,summary,timer;
 mount(lab?'lab':'roots',`${lab?'<a href="#lab" class="back">← 自主实验室</a>':switcher('seasons')}
 <div class="row wrap plotHead"><h1>${lab?'四站观察':'四地物候'}</h1>
 <label>作物 <select id="seasonCrop">${options(Object.entries(names),c.id)}</select></label></div>
 <p>物候记录告诉我们，哪里、哪天看到了什么变化。四块田各代表德国的一个观察区。</p>
 ${lab?formText('我的猜想','guess',d.guess,'同一天播种的冬小麦，会在同一天抽穗吗？',1):''}
 <section class="paper fieldPage seasons">
 <div class="row wrap seasonModes"><div class="chips"><button id="byDate">同一日期</button><button id="byElapsed"></button></div>
 <a id="allStages">看完整生育期 →</a></div>
 <div class="fieldLayout">
  <div id="farm">${fieldGrid}
   <div class="row wrap timeHeading"><button id="allFarm">四田全景</button><strong id="seasonNow"></strong><button id="seasonPlay">播放</button></div>
   <div class="scrub"><button id="seasonPrev" aria-label="上一条记录">上一条</button><input id="seasonTime" aria-label="观察进度" type="range" min="0"><button id="seasonNext" aria-label="下一条记录">下一条</button></div>
   <small id="farmError" role="status"></small>
   <p class="muted">● 当天有记录。其余田保留上一次记录的形态。斜纹表示还没有记录。点田块放大，拖动旋转。</p>
  </div>
  <div class="fieldPanel">
   <h2 id="eventTitle"></h2>
   <div class="seasonRows">${letters.map((l,i)=>`<div class="seasonRow">
    <div><b>${l}</b>${lab?`<select id="site${i}" aria-label="${l} 田观察站"></select>`:`<span id="site${i}"></span>`}
    <button data-see="${i}"></button></div>
    <button class="seasonTrack" data-track="${i}"></button>
   </div>`).join('')}</div>
   <small id="lineKey"></small>
   <div id="siteCard" class="guide" aria-live="polite"></div>
  </div>
 </div>
 <section class="compareEvents">
  <div class="row wrap"><h2 id="dateQuestion"></h2><label>对照 <select id="eventPick"></select></label></div>
  <div id="seasonGuess" class="chips"></div>
  <div id="seasonAnswer" role="status"></div>
  <div id="eventDates" hidden></div>
  <p id="clockCompare" class="guide" hidden></p>
  <button id="otherClock" hidden></button>
  ${lab?'<button class="primary" id="takeDates" hidden>记下四站证据 ＋</button><small id="savedDates" role="status"></small>':
  '<a class="primary" id="trySites" href="#site-lab">换站再试 →</a>'}
 </section>
 <div id="seasonCheck"></div>
 <details><summary>日期和模型依据</summary><div id="dateSources"></div>
 <p>德国气象局（DWD）气候数据中心，年度物候观察 v007，2026 年 12 月 14 日取数。选取 2025 年生长季中所列节点齐全、质量检查完成且无异议标记的站点记录（QN 10、QB 1）。冬小麦和冬油菜从 2024 年秋播起算。原表滚动更新，本课保留摘录。</p>
 <p>同一观察区不一定是同一块实地。天气、品种、观察人员和样株都可能不同。模型只示意器官，不能用来量株高或数开花比例。花末用落瓣后的花枝示意。BBCH 是按外形描述生育进程的分期方法，DWD 对照码与图鉴示意可能有细微差异。</p>
 <p>${link(source.metadata,'站点表')} · ${link(source.terms,'使用条款')} · ${link(source.license,'CC BY 4.0')}。原始资料经筛选、翻译、计算日期差并配图。</p>
 <button id="siteCsv">下载 276 条记录</button></details>
 </section>${lab?notebook():''}`,'四地物候');

 const beds=createBeds(by('farm'));
 const plots=[...by('farm').querySelectorAll('.beds button')];
 const trackButtons=[...document.querySelectorAll('[data-track]')];
 const seeButtons=[...document.querySelectorAll('[data-see]')];
 function stop(){
   clearInterval(timer);timer=null;by('seasonPlay').textContent='播放';
 }
 function pause(){
   if(timer==null)return;
   stop();by('seasonPlay').textContent='继续';
 }
 function visibility(){if(document.hidden)pause()}
 document.addEventListener('visibilitychange',visibility);
 by('farm').querySelector('.beds').addEventListener('pointerdown',pause);
 function pickStation(i){
   if(plots[i].hidden)by('allFarm').click();
   c.focus=i;
 }
 function seek(n){
   c.at=t.steps[Math.max(0,Math.min(t.steps.length-1,n))];paint();
 }
 function resetAnswer(){
   by('seasonGuess').innerHTML=picks(letters.map(l=>l+' 站'),-1,'earliest');
   by('clockCompare').hidden=by('otherClock').hidden=true;
   by('eventDates').hidden=true;by('seasonAnswer').textContent='';
   if(lab){by('takeDates').hidden=true;by('savedDates').textContent=''}
   bindChoices(by('seasonGuess'),'earliest',answer=>{
    stop();
    const hit=summary.observations[answer].at===summary.first;
    const unit=c.relative?'用时最短':'记录最早';
    by('seasonGuess').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===answer)));
    by('seasonAnswer').textContent=(hit?'答对了。':'看看四站的读数。')+(summary.gap?
      summary.earliest+' 站'+unit+'，与 '+summary.latest+' 站相差 '+summary.gap+' 天。':'四站相同。');
    by('eventDates').hidden=false;
    const comparison=compareClocks(t,c.number);
    by('clockCompare').textContent=comparison;
    by('clockCompare').hidden=by('otherClock').hidden=!comparison;
    by('otherClock').textContent=c.relative?'改比日期':'改比用时';
    if(lab)by('takeDates').hidden=false;
    jump(summary.observations.findIndex(p=>p.at===summary.first));
   });
 }
 function jump(i){
   stop();pickStation(i);c.at=summary.observations[i].at;paint();
 }
 function rebuild(keepTime=false){
   stop();
   t=timeline(c.id,c.stations,c.relative);
   const item=source.crops[c.id],first=t.events[0].label;
   summary=results(t,c.number);
   if(!keepTime||!t.steps.includes(c.at))c.at=summary.observations[c.focus].at;
   const phase=summary.observations[0];
   by('seasonCrop').value=c.id;
   by('byDate').setAttribute('aria-pressed',String(!c.relative));
   by('byElapsed').setAttribute('aria-pressed',String(c.relative));
   by('byElapsed').textContent=first+'后相同天数';
   by('allStages').href='#plots-'+c.id;
   by('eventPick').innerHTML=options(t.events.filter((_,i)=>!c.relative||i>0).map(e=>[e.number,e.label]),c.number);
   by('dateQuestion').textContent=c.relative?'从'+first+'到'+phase.label+'，哪一站用时最短？':'哪一站最早记录到'+phase.label+'？';
   by('eventTitle').textContent=c.relative?'距各站'+first+'的天数':'各站最近记录';
   by('seasonTime').max=t.steps.length-1;
   const start=t.steps[0],end=t.steps.at(-1);
   by('lineKey').textContent='圆点是记录，竖线是当前位置。点线选记录，滑轨按记录逐条切换。';
   t.fields.forEach((f,i)=>{
    const station=by('site'+i);
    if(lab){
      station.innerHTML=options(stationOptions(c.id),f.station);
      for(const o of station.options)o.disabled=+o.value!==f.station&&c.stations.includes(+o.value);
    }else station.textContent=f.name;
    const b=trackButtons[i];
    b.setAttribute('aria-label',f.letter+' 站观察记录，按回车切换下一项');
    b.innerHTML=f.points.map(p=>`<i style="left:${(p.at-start)/(end-start)*100}%" title="${p.date+' '+p.label}"></i>`).join('');
   });
   by('eventDates').innerHTML=summary.observations.map((p,i)=>`<button data-sample-date="${i}"><b>${letters[i]} · ${phase.label}</b><span>${p.date}</span>${c.number===t.events[0].number?'':`<small>${first} ${t.fields[i].points[0].date}</small><small>相隔 ${p.offset} 天</small>`}</button>`).join('');
   bindChoices(by('eventDates'),'sample-date',jump);
   by('dateSources').innerHTML=`<p>${names[c.id]} · 对象 ${item.object}。${link(item.file,'观察记录')} · ${link(item.definitions,'物候定义')} ·
   ${link(item.file.slice(0,item.file.lastIndexOf('/')+1)+'DESCRIPTION_obsgermany-phenology-annual_reporters-'+item.group+'-recent_en.pdf','记录方法')}。</p>
   <p>${t.fields.map(f=>f.letter+' · '+stationCode(f.station)+' '+esc(f.name)).join('　')}</p>`;
   resetAnswer();paint();
 }
 function paint(){
   const n=t.steps.indexOf(c.at),now=fmt(c.at,c.relative);
   by('seasonNow').textContent=c.relative?t.events[0].label+'后 '+now:now;
   by('seasonTime').value=n;by('seasonTime').setAttribute('aria-valuetext',by('seasonNow').textContent);
   by('seasonPrev').disabled=!n;by('seasonNext').disabled=n===t.steps.length-1;
   const snapshot=t.atTime(c.at);
   snapshot.forEach((f,i)=>{
    const p=f.event;
    const b=seeButtons[i];
    b.textContent=p?(f.onDay?'● ':'')+short(p.date)+' '+p.label:'暂无记录';
    b.setAttribute('aria-pressed',String(i===c.focus));
    plots[i].classList.toggle('unreported',!p);
    plots[i].classList.toggle('currentSite',i===c.focus);
    const tr=trackButtons[i];
    tr.style.setProperty('--cursor',(c.at-t.steps[0])/(t.steps.at(-1)-t.steps[0])*100+'%');
    [...tr.children].forEach((el,j)=>el.classList.toggle('passed',f.points[j].at<=c.at));
   });
   const f=snapshot[c.focus],p=f.event;
   const ref=p&&p.index>=0?criterion(c.id,p.index):null;
   const expanded=ref?.key==='sprout'&&ref.code==='10'&&p.label==='出苗';
   by('siteCard').innerHTML=`<b>${f.letter} · ${esc(f.name)}</b>${p?`<p>${p.date} · ${p.label}${f.onDay?'':'（上次记录）'}。${p.detail}</p>
    ${expanded?'<p class="guide">记录的是破土。模型把子叶展开，方便看清轮廓。<a href="#plots-fieldseeds">比较子叶 →</a></p>':''}
    <small>DWD ${source.crops[c.id].object} / ${p.number}${p.bbch?' · BBCH '+p.bbch:''}</small>
    ${ref?`<div><a href="${links.atlas}?stage=${ref.key}#${c.id}">图鉴 · ${ref.label} ↗</a>　${link(ref.url,'分期依据')}</div>`:''}`:'<p>还没到本站第一条记录。不能据此判断地里有没有作物。</p>'}`;
   try{beds.update(snapshot.map(f=>({id:c.id,index:f.index,label:f.label,variant:f.variant})))}
   catch{by('farmError').textContent='三维田块暂不可用，仍可查看时间线。'}
   save();
 }
 function move(dir){
   const i=t.steps.indexOf(c.at);
   seek(i+dir);
 }
 by('seasonCrop').onchange=e=>{
   Object.assign(c,defaults(e.target.value));by('allFarm').click();rebuild();
 };
 by('eventPick').onchange=e=>{c.number=+e.target.value;rebuild()};
 function changeMode(relative){
   if(c.relative===relative)return;
   c.relative=relative;
   if(relative&&c.number===t.events[0].number)c.number=initialPhase[c.id];
   rebuild();
 }
 by('byDate').onclick=()=>changeMode(false);
 by('byElapsed').onclick=()=>changeMode(true);
 by('otherClock').onclick=()=>{
   changeMode(!c.relative);
   by('dateQuestion').scrollIntoView({block:'center'});
   by('seasonGuess').querySelector('button').focus({preventScroll:true});
 };
 by('seasonTime').oninput=e=>{stop();seek(+e.target.value)};
 by('seasonNext').onclick=()=>{stop();move(1)};
 by('seasonPrev').onclick=()=>{stop();move(-1)};
 by('seasonPlay').onclick=()=>{
   if(timer!=null){pause();return}
   if(c.at===t.steps.at(-1))seek(0);
   by('seasonPlay').textContent='暂停';
   timer=setInterval(()=>{move(1);if(c.at===t.steps.at(-1))stop()},1600);
 };
 by('siteCsv').onclick=()=>csvFile('四地物候.csv',downloads());
 seeButtons.forEach((b,i)=>b.onclick=()=>{stop();pickStation(i);paint()});
 plots.forEach((b,i)=>b.addEventListener('click',()=>{pause();c.focus=i;paint()}));
 trackButtons.forEach((b,i)=>b.onclick=e=>{
   stop();pickStation(i);
   const points=t.fields[i].points;
   const box=b.getBoundingClientRect();
   const target=t.steps[0]+(e.clientX-box.left)/box.width*(t.steps.at(-1)-t.steps[0]);
   const nearest=points.reduce((a,p)=>Math.abs(a.at-target)<=Math.abs(p.at-target)?a:p);
   const next=points.find(p=>p.at>c.at)||points[0];
   c.at=e.detail?nearest.at:next.at;paint();
 });
 if(lab){
   letters.forEach((_,i)=>by('site'+i).onchange=e=>{
     const site=+e.target.value;
     if(!c.stations.includes(site)&&stationOptions(c.id).some(([s])=>site===s)){
       c.stations[i]=site;pickStation(i);
     }
     rebuild();
   });
   by('takeDates').onclick=()=>{
     addEvidence(d,evidence(t,c.number));by('savedDates').textContent=by('saved').textContent;
   };
   showNote(d);
 }else{
   if(draft('seasons'))by('trySites').textContent='继续上次观察 →';
   by('trySites').onclick=()=>{
     stop();
     if(!draft('seasons'))put('seasons',makeDraft('seasons',{...c,stations:[...c.stations]}));
   };
 }
 quiz(by('seasonCheck'),'两个站的记录日期不同，可以直接说是气温造成的吗？',
   ['可以，只要种的是同一种作物','还要核对品种、天气和管理条件'],1,
   '日期能说明谁先谁后。要找原因，还要比较其他条件。','种同一种作物，品种和管理也可能不同。');
 rebuild(true);
 return ()=>{document.removeEventListener('visibilitychange',visibility);stop();beds.dispose()};
}
