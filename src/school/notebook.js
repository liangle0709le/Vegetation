import {labels} from '../atlas/directory.js';
import {by,mount,esc,formText,download} from './common.js';

import {attach,revisionIssue,outdated,archived,isJournal,reportText} from './labRecords.js';
const reports=new WeakMap(),replay=new WeakMap();
export const registerReplay=(draft,open)=>replay.set(draft,open);
export function releaseJournal(draft){replay.delete(draft);reports.delete(draft)}
export const registerReport=(draft,collect)=>reports.set(draft,collect);
const key='digital-field.records.v1';
let local=true;
let db={drafts:{},records:[]};
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved&&Array.isArray(saved.records)&&saved.drafts)db=saved;
}catch{local=false}
function save(){
 try{localStorage.setItem(key,JSON.stringify(db));local=true}
 catch{local=false}
 if(by('saveStatus'))by('saveStatus').textContent=message();
}
function message(){return local?'草稿保存在本机浏览器。共用设备用完后请清除自己的记录。':'当前只能临时保存，请在关闭页面前下载。'}
export const savedLocally=()=>local;
export const draft=id=>db.drafts[id];
export const put=(id,value)=>{db.drafts[id]=value;save()};
export const titles={...Object.fromEntries(Object.entries(labels).map(([id,name])=>['sim-track-'+id,name+'实测回放'])),...Object.fromEntries(Object.entries(labels).map(([id,name])=>['sim-study-'+id,name+'文献对照'])),'sim-shape':'四田形态观察','sim-light':'油菜补光对照','sim-density':'每穴株数对照','sim-seed':'土温与出苗对照','sim-sow':'播种时间推演','sim-heat':'玉米气温推演',first:"四田第一课",sprouts:'四田出苗日记',seed:'土温与出苗',frost:'果树与晚霜',canopy:'叶面积与收成',soil:'土壤存水',thermal:'平均气温',green:'番茄四田巡查',visits:'访花与传粉',harvest:'麦穗与收成',year:'换茬时间',bloom:'油菜初花',ladybird:'七星瓢虫',water:'农田蒸散',climate:'温室温差',lettuce:'温室生菜',trial:'四田实验',seasons:'四站观察',history:'玉米株高',density:'玉米留苗数',roots:'生菜的根与茎叶',wheat:'冬小麦播期',field:'我的种植观察',plots:'四田生育期',health:'病虫害观察'};
const routes={...Object.fromEntries(Object.keys(labels).map(id=>['sim-track-'+id,'lab-track-'+id])),...Object.fromEntries(Object.keys(labels).map(id=>['sim-study-'+id,'lab-study-'+id])),'sim-shape':'lab-shape','sim-light':'lab-light','sim-density':'lab-density','sim-seed':'lab-seed','sim-sow':'lab-sow','sim-heat':'lab-heat',first:"first",sprouts:'sprouts',seed:'seed',frost:'frost',canopy:'canopy',soil:'soil',thermal:'thermal',green:'green',visits:'visits',harvest:'harvest',year:'year',bloom:'bloom',ladybird:'ladybird',water:'water',climate:'climate',lettuce:'lettuce',trial:'trial',seasons:'site-lab',history:'history',density:'density-lab',roots:'root-lab',wheat:'sow-lab',field:'field',plots:'plot-lab',health:'health'};
export const notebook=()=>`<section id="note" class="paper"></section>`;
export function makeDraft(id,config,guess=''){
 return {id,config,guess,evidence:[],finding:'',next:''};
}
export const status=()=>`<small id="saveStatus">${message()}</small>`;
export function addEvidence(d,text,row=null){
 const notice=attach(d,text,row);
 put(d.id,d);showNote(d,notice);
}
function output(d){
 return [titles[d.id],d.date||'','我的猜想',d.guess,'观察证据',...d.evidence.map((t,i)=>(i+1)+'. '+savedEvidence(d,t)),'我的解释',d.finding,'下一步',d.next].join('\n')+reportText(d);
}
export function showNote(d,notice=''){
 if(!by('note'))return;
 const observation=d.id==='health'||d.id==='green';
 by('note').innerHTML=`<div class="row"><h2>我的证据 · ${d.evidence.length}</h2><span role="status" id="saved">${notice}</span></div>
  ${d.evidence.length?d.evidence.map((t,i)=>`<div class="evidence"><p>${outdated(d,i)?'<b class="stale">原记录已更改、删除或版本未核对。请移除后重新取证。</b><br>':''}${esc(t)}</p><button data-remove="${i}" aria-label="移除第 ${i+1} 条证据">移除</button></div>`).join(''):(observation?'<p class="muted">用“记下证据”留下观察线索。</p>':'<p class="muted">用“记下证据”留下两个对象在同一标准下的读数。</p>')}
  ${formText('我发现了什么？','finding',d.finding,d.id==='first'?'我原来猜……，两组各增加……厘米，所以我现在认为……':d.id==='canopy'?'对照均值和一次重复读数，我会保留或改写原来的猜想，因为……':observation?'我看到了……，这让我想到……，还不能确定……':'引用两项读数，说明它们是否支持你的猜想。')}
  ${formText('下一次想验证什么？','next',d.next,observation?'我还想观察哪个部位，或查哪份记录？':'我想只改变……，看看……',1)}
  <p id="reportIssue" role="status"></p><div class="row wrap"><button class="primary" id="finish">存入观察本</button><span id="missing" role="status"></span><a href="#notes">查看记录 →</a></div>${status()}`;
 by('note').querySelectorAll('.evidence').forEach((box,i)=>{
   const stale=box.querySelector('.stale');
   if(!stale)return;
   const issue=revisionIssue(d,i);
   if(!issue)return;
   stale.textContent=issue.text+' 请核对原记录，或移除后重新取证。';
   if(!issue.day||!replay.has(d))return;
   const button=document.createElement('button');
   button.type='button';button.textContent='回看当天';
   button.dataset.reviewDay=issue.day;
   button.onclick=()=>replay.get(d)(issue.day);
   stale.after(button);
 });
 const check=()=>{
   const missing=[!d.guess.trim()?'猜想':'',!d.evidence.length?'证据':'',!d.finding.trim()?'发现':'',!d.next.trim()?'下一步':''].filter(Boolean);
   if(d.evidence.some((_,i)=>outdated(d,i)))missing.push('有效证据');
   by('missing').textContent=missing.length?'还缺'+missing.join('、'):'';
   by('finish').disabled=!!missing.length;
 };
 for(const id of ['guess','finding','next'])if(by(id))by(id).oninput=()=>{
   d[id]=by(id).value;put(d.id,d);check();
 };
 by('note').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
   d.citations?.splice(+b.dataset.remove,1);d.evidence.splice(+b.dataset.remove,1);put(d.id,d);showNote(d);
 });
 by('finish').onclick=()=>{
   if(d.evidence.some((_,i)=>outdated(d,i))){showNote(d);return}
   const result=reports.get(d)?.()||{};
   if(result.problem){by('reportIssue').textContent=result.problem;return}
   const record=archived(d,new Date().toLocaleDateString('zh-CN'),result.report);
   if(!db.records.some(r=>output(r)===output(record)&&JSON.stringify(r.report)===JSON.stringify(record.report)))db.records.unshift(record);
   save();location.hash='notes';
 };
 check();
}
function draftTile(id){
 const d=draft(id);
 const stale=d.evidence.some((_,i)=>outdated(d,i));
 const parts=[['猜想',d.guess?.trim()],['证据',d.evidence.length&&!stale],['发现',d.finding?.trim()],['下一步',d.next?.trim()]];
 const missing=parts.find(([,ok])=>!ok);
 const logged=(id==='sprouts'||isJournal(d))&&d.config.logs?.length;
 const measured=logged||id==='field'&&d.config.rows.some(r=>r.values.some(Boolean)||r.stages?.some(Boolean));
 const stored=db.records.some(r=>r.id===id);
 const hint=stale?'回去核对证据':missing?'还要补上“'+missing[0]+'”':stored?'已有结果，可继续观察':'回到实验，存入观察本';
 return `<div class="draftTile"><a href="#${routes[id]}">
 <h3>${titles[id]}</h3><small>${d.evidence.length} 条证据${logged?' · '+logged+' 次记录':''}${stored?' · 已存过结果':''}</small>
 <div class="progressParts">${parts.map(([label,ok])=>`<span class="${ok?'ready':''}">${ok?'✓ ':''}${label}</span>`).join('')}</div>
 <strong>${hint} →</strong></a>
 <button data-clear="${id}">${measured?'清除草稿和自测数据':'清除草稿'}</button></div>`;
}
function resultCard(r,i){
 return `<article class="paper resultCard" id="result-${i}" tabindex="-1">
 <div class="resultTop"><h2>${titles[r.id]}</h2><span>${esc(r.date)} · ${r.evidence.length} 条证据</span></div>
 <div class="discovery"><h3>我的发现</h3><p>${esc(r.finding)}</p></div>
 <div class="reflections"><div><h3>我的猜想</h3><p>${esc(r.guess)}</p></div><div><h3>下一步</h3><p>${esc(r.next)}</p></div></div>
 ${r.id==='first'?`<div data-gain-chart="${i}"></div>`:''}
 <h3>观察证据</h3><ol class="proof">${r.evidence.map((v,j)=>{
   const value=savedEvidence(r,v);
   return `<li><div><p id="proof-${i}-${j}" class="${value.length>120?'shortProof':''}">${esc(value)}</p>${value.length>120?`<button class="proofToggle" aria-expanded="false" aria-controls="proof-${i}-${j}">展开完整证据 ↓</button>`:''}</div></li>`
 }).join('')}</ol>
 ${r.report?`<div data-report="${i}">正在生成观察图表…</div>`:''}
 <div class="actions noPrint recordTools"><button data-file="${i}">下载文字记录</button><button data-delete="${i}">删除</button></div></article>`;
}
export function notes(){
 const open=Object.keys(titles).filter(id=>draft(id));
 const total=db.records.length;
 mount('notes',`<section class="outing diary"><div><h1>观察本</h1>
 <p class="noPrint">${total?'先看自己的发现，再用证据核对猜想。':open.length?'接着上次的实验，把发现存进来。':'从第一次观察开始，记下你的发现。'}</p>
 <div class="startLine noPrint">
 ${total?'<button class="startHere" data-jump="resultsTitle">实验结果 · '+total+' ↓</button>':''}
 ${open.length?'<button class="startHere" data-jump="draftTitle">继续实验 · '+open.length+' ↓</button>':''}
 ${!open.length&&!total?'<a class="startHere" href="#first">从四田第一课开始 →</a>':''}
 <a href="#lab">去自主实验室 →</a></div></div></section>
 <div class="records"><div class="journalInfo noPrint">${status()}${total?'<button id="print">打印记录</button>':''}</div>
 ${total?`<div class="shelf noPrint"><h2 id="resultsTitle" tabindex="-1">实验结果</h2>
 ${total>1?`<label>找记录 <select id="locateRecord"><option value="">选一份记录</option>${db.records.map((r,i)=>`<option value="${i}">${i+1}. ${titles[r.id]} · ${esc(r.date)} · ${esc(r.finding.slice(0,14))}</option>`).join('')}</select></label>`:''}</div>
 ${db.records.map(resultCard).join('')}`:''}</div>
 <aside class="noPrint">${open.length?`<div class="shelf"><h2 id="draftTitle" tabindex="-1">继续实验</h2></div>
 <p class="muted">点卡片回到实验。打勾的部分已经填过了。</p>
 <div class="draftShelf">${open.map(draftTile).join('')}</div>`:''}</aside>
 ${!total?`<div class="shelf"><h2>怎样存一份记录？</h2></div>
 <div class="noteSteps">
 <section><h3><i>1</i>写下猜想</h3><p>选一个实验，先写下你猜会发生什么。</p></section>
 <section><h3><i>2</i>记下证据</h3><p>找到能放在一起比的读数，点“记下证据”。</p></section>
 <section><h3><i>3</i>保存发现</h3><p>写下发现和下一步，点“存入观察本”。</p></section></div>`:''}`,'观察本');
 function locate(id){
   const el=by(id);
   el.focus({preventScroll:true});
   el.scrollIntoView({block:'start'});
 }
 document.querySelectorAll('.diary [data-jump]').forEach(b=>b.onclick=()=>locate(b.dataset.jump));
 const picker=by('locateRecord');
 if(picker)picker.onchange=()=>{if(picker.value){locate('result-'+picker.value);picker.value=''}};
 document.querySelectorAll('.proofToggle').forEach(button=>button.onclick=()=>{
   const expanded=button.getAttribute('aria-expanded')==='true';
   button.setAttribute('aria-expanded',!expanded);
   by(button.getAttribute('aria-controls')).classList.toggle('shortProof',expanded);
   button.textContent=expanded?'展开完整证据 ↓':'收起证据 ↑';
 });
 const charts=[...document.querySelectorAll('[data-gain-chart]')];
 if(charts.length)import('./firstRounds.js').then(({lessons})=>{
   for(const chart of charts){
     if(!chart.isConnected)continue;
     const evidence=db.records[+chart.dataset.gainChart].evidence;
     if(!lessons.every(l=>evidence.includes(l.proof)))continue;
     const max=Math.max(...lessons.flatMap(l=>l.task.rows.map(r=>r.gain)));
     chart.innerHTML=`<h3>一周长了多少？</h3><div class="gainPairs">${lessons.map(({task,names})=>
       `<div>${task.rows.map((r,j)=>`<div class="gainLine"><b>${names[j]}</b><div><i style="width:${100*r.gain/max}%"></i></div><strong>+${r.gain} 厘米</strong></div>`).join('')}<small>${task.result}</small></div>`).join('')}</div>
       <p class="muted">每块田代表一个年份。比较的是两次抽样的平均株高。</p>`;
   }
 }).catch(()=>{for(const chart of charts)chart.textContent='请在观察证据里查看两次株高。'});
 if(by('print'))by('print').onclick=()=>window.print();
 const slots=[...document.querySelectorAll('[data-report]')];
 if(slots.length){
   const print=by('print');print.disabled=true;
   import('./fieldReport.js').then(({fieldReport})=>{
     for(const slot of slots)if(slot.isConnected)fieldReport(slot,db.records[+slot.dataset.report]);
   }).catch(()=>{
     for(const slot of slots)if(slot.isConnected)slot.textContent='图表暂不可用。请下载文字记录查看完整数据。';
   }).finally(()=>{print.disabled=false});
 }
 function confirmButton(b,fn){
   b.onclick=()=>{b.textContent='确认删除？';b.onclick=()=>{fn();save();notes()}};
 }
 document.querySelectorAll('[data-clear]').forEach(b=>confirmButton(b,()=>delete db.drafts[b.dataset.clear]));
 document.querySelectorAll('[data-delete]').forEach(b=>confirmButton(b,()=>db.records.splice(+b.dataset.delete,1)));
 document.querySelectorAll('[data-file]').forEach(b=>b.onclick=()=>{
   const r=db.records[+b.dataset.file];download(titles[r.id]+'.txt',output(r));
 });
}


function savedEvidence(record,text){
 if(isJournal(record)&&/^\d{4}-\d\d-\d\d · 自填观察/.test(text))
  return '旧记录未区分实物与图鉴阶段。'+text;
 return text;
}
