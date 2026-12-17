import {methods,studies,studyRows,contrast,rootTip,letterResult,rootChallenges} from './data.js';
import {by,mount,switcher,variables,picks,bindChoices,link,links,quiz,options,formText,csvFile} from './common.js';
import {criterion} from '../atlas/criteria.js';
import {cutaway} from './art.js';
import {notebook,showNote,makeDraft,draft,put,addEvidence} from './notebook.js';

function exportStudy(s,selected){
 const rows=[['研究','试验材料','栽培方式','指标','单位','均值','标准误','显著性分组','原表或节','原文']];
 for(const metric of s.metrics){
   for(const i of selected){
     if(metric.values[i]==null)continue;
     rows.push([s.source,metric.group?'Dasusheng':'Yidali · 处理第 49 天 · 铵态氮 25%、硝态氮 75%',methods[i][0],metric.name,metric.unit,
       metric.values[i].toFixed(metric.digits),metric.se?.[i]?.toFixed(metric.digits?2:0)??'未摘录',
       metric.group?.[i]??'未摘录',metric.table?'表 '+metric.table:'第 2.1 节、图 2',s.url]);
   }
 }
 csvFile('生菜-'+s.name+'.csv',rows);
}
const clue='生菜的根越长，茎叶就越重吗？';
export function roots(lab){
 const d=lab&&draft('roots')||makeDraft('roots',{study:0,metric:0,left:2,right:3,show:false});
 const cfg=d.config;
 let viewer,loading,closed=false,phase=2,close=false,attach,unavailable=false;
 function fallback(){
   if(closed)return;
   unavailable=true;
   viewer?.dispose();viewer=null;
   by('rootTools').hidden=true;
   document.querySelectorAll('.rootImage canvas').forEach(c=>c.hidden=true);
   by('tip').textContent='三维暂不可用，点剖面图查看说明。';
 }
 function refreshView(){
   if(unavailable){fallback();return}
   if(viewer)attach();
   else if(!loading){
     loading=import('./rootModel.js').then(m=>{
       if(closed)return;
       viewer=m.createRootView();attach();
     }).catch(fallback);
   }
 }
 function save(){if(lab)put('roots',d)}
 function load(){
 const {study,metric,left,right}=cfg;
 const source=studies[study],m=source.metrics[metric],rows=studyRows(study,metric);
 const observation=!lab&&!cfg.show&&!study?source.metrics[1]:m;
 const selected=lab?[left,right]:rows;
 const vals=selected.map(i=>m.values[i]);
 const opts=rows.map(i=>[i,methods[i][0]]);
 const one=i=>m.values[i].toFixed(m.digits)+' '+m.unit;
 const title=study?'土培、水培、基质培，哪组茎叶更重？':clue;
 const prompt=study?'猜猜哪组茎叶最重。':'把一株菜所有根的长度加起来，猜猜哪组最长。';
 mount(lab?'lab':'roots',`${lab?'<a class="back" href="#lab">← 自主实验室</a>':switcher('roots')}
 <div class="lead"><span class="eyebrow">生菜 · ${lab?'选择两组，比较同一个指标':'看根怎样吸收水和养分'}</span><h1>${lab?'栽培方式怎样影响生菜？':title}</h1></div>
 <div class="row wrap"><div class="chips" id="study">${picks(studies.map(s=>s.name),study,'study')}</div>
 <div class="links"><a href="${links.atlas}#lettuce">看生菜 ↗</a><a href="${links.houses}#glass">走进温室 ↗</a></div></div>
 <div class="rootTools row wrap" id="rootTools">
 <div class="chips" role="group" aria-label="图鉴形态">${picks(['展叶','莲座'],phase-1,'rosette')}</div>
 <div class="chips"><button id="closeRoot" aria-pressed="${close}">近看根系</button><button id="resetRoot">视角复位</button></div>
 </div>
 <div id="rootChallenge" hidden><strong id="rootQuestion"></strong><span id="rootAnswer" role="status"></span>
 <button id="moreRoot" hidden></button></div>
 <div class="plants rootBeds">${methods.map(([name],i)=>`<button data-plant="${i}" aria-pressed="false">
 <div class="rootImage"><canvas hidden aria-hidden="true"></canvas>${cutaway(i)}</div>
 <span>${lab&&selected.includes(i)?'AB'[selected.indexOf(i)]+' · ':''}${name}</span>
 <small>${!rows.includes(i)?'仅看结构':lab&&!selected.includes(i)?'未选':cfg.show?one(i):'有测量数据'}</small></button>`).join('')}</div>
 <div class="guide" id="tip" role="status">左右拖动，一起转动四组。点根、叶片或装置看作用。</div>
 <div class="rootMeta"><p class="rootCaption">图中的根数和大小只作示意。</p>
 <button id="findRoot" aria-expanded="false" aria-controls="rootChallenge">找一找</button></div>
 ${variables('栽培系统',source.common,observation.name+'（'+observation.unit+'）')}
 ${lab?`<div class="formline">${['left','right'].map((id,i)=>`<label>${'AB'[i]} 组 <select id="${id}">${options(opts,cfg[id])}</select></label>`).join('')}</div>
 ${formText('我的猜想','guess',d.guess,'我预计哪一组的哪项读数更大？为什么？')}
 <p id="pairError" role="status">${left===right?'两组方法相同。换一种方法再比较。':''}</p>`:''}
 <section class="paper" id="results">
  ${cfg.show?'':lab?'<button id="reveal" class="primary">查看读数 →</button>':`<h2>${prompt}</h2><div id="predict" class="chips">${picks(rows.map(i=>methods[i][0]),-1,'guess')}</div>`}
 </section>
 ${lab?notebook():`<div class="row wrap follow"><a href="#root-lab" class="primary" id="copy">复制到自主实验室 →</a><a href="#wheat">下一课 · 冬小麦播期 →</a></div>`}
 <details><summary>试验与资料来源</summary><p>${link(source.url,source.source)}。${source.detail}</p><p>图鉴采用一个代表品种，论文保留原试验材料。每次只读一项试验，不能把两篇论文的数字拼成四组对照。营养液是含有植物所需矿质养分的水溶液，水培和气雾培都可以使用它。</p></details>`,'栽培方式');
 bindChoices(by('study'),'study',s=>{
   if(study===s)return;
   const ids=studyRows(s,0);
   Object.assign(cfg,{study:s,metric:0,left:ids[0],right:ids[2],show:false,guess:null});save();load();
 });
 const questions=rootChallenges[study];
 let task=-1,solved=false;
 const ask=i=>{
   task=i;solved=false;
   by('rootQuestion').textContent=task<0?'':(task+1)+' / '+questions.length+'　'+questions[task][0];
   by('rootChallenge').hidden=task<0;
   by('findRoot').setAttribute('aria-expanded',String(task>=0));
   by('findRoot').textContent=task<0?'找一找':'退出找一找';
   by('moreRoot').hidden=true;
   by('rootAnswer').textContent=task<0?'':'点一组作答。';
 };
 by('findRoot').onclick=()=>{
   ask(task<0?0:-1);
   if(task>=0)by('rootChallenge').scrollIntoView({block:'nearest'});
 };
 by('moreRoot').onclick=()=>ask(task===questions.length-1?-1:task+1);
 function choose(i){
   if(task<0||solved)return;
   const [,answer,hint]=questions[task];
   solved=i===answer;
   by('rootAnswer').textContent=solved?'找到了！'+methods[i][0]+'。'+(rows.includes(i)?rootTip(study,i):'没测这一组，不能把它记成零。'):hint;
   by('moreRoot').hidden=!solved;
   by('moreRoot').textContent=task===questions.length-1?'完成':'下一题';
 }
 const explain=(i,detail)=>{
   by('tip').textContent=methods[i][0]+' · '+(detail||rootTip(study,i))+(rows.includes(i)?'':' 本次试验没有这一组，不能把缺少的数值记作零。');
   document.querySelectorAll('[data-plant]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 };
 document.querySelectorAll('[data-plant]').forEach((b,i)=>{
   b.onclick=()=>{explain(i);choose(i)};b.onpointerenter=e=>{if(e.pointerType==='mouse')explain(i)};b.onfocus=()=>explain(i);
 });
 function draw(){
   const info=criterion('lettuce',phase);
   document.querySelector('.rootCaption').innerHTML=info.label+' · '+info.note+'　'+link(info.url,info.citation)+'。图鉴形态仅供观察，根数、大小和读数无对应关系。';
   viewer.attach([...document.querySelectorAll('.rootImage canvas')],study,phase,close,explain,choose);
 }
 attach=draw;refreshView();
 bindChoices(by('rootTools'),'rosette',i=>{
   phase=i+1;
   document.querySelectorAll('[data-rosette]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   by('tip').textContent=criterion('lettuce',phase).note+'。比较两种形态，看看叶片数量和排列有什么变化。';
   if(viewer)draw();
 });
 by('closeRoot').onclick=e=>{close=!close;e.currentTarget.setAttribute('aria-pressed',String(close));if(viewer)draw()};
 by('resetRoot').onclick=()=>{close=false;by('closeRoot').setAttribute('aria-pressed','false');viewer?.reset();if(viewer)draw()};
 if(lab){
   for(const id of ['left','right'])by(id).onchange=e=>{
     cfg[id]=+e.target.value;cfg.show=false;save();load();by(id).focus({preventScroll:true});
   };
   if(by('reveal')){
     by('reveal').disabled=left===right;
     by('reveal').onclick=()=>{cfg.show=true;save();load();by('results').scrollIntoView({block:'nearest'})};
   }
   showNote(d);
 }else{
   bindChoices(by('results'),'guess',i=>{
     cfg.guess=rows[i];cfg.metric=study?0:1;cfg.show=true;load();by('results').scrollIntoView({block:'nearest'});
   });
   by('copy').onclick=()=>{
     if(draft('roots'))return;
     const pair=cfg.guess!=null&&![cfg.left,cfg.right].includes(cfg.guess)?{left:cfg.guess,right:cfg.right}:{};
     const next=makeDraft('roots',{...cfg,...pair},cfg.guess==null?'':'我猜'+methods[cfg.guess][0]+(study?'的茎叶最重。':'的根总长最大。'));
     put('roots',next);
   };
   if(draft('roots'))by('copy').textContent='继续上次实验 →';
 }
 if(!cfg.show)return;
 const scale=Math.max(...m.values.filter(v=>v!==null));
 const difference=contrast(methods[left][0],methods[right][0],m.values[left],m.values[right],m.unit,m.digits);
 const winner=methods[selected[vals.indexOf(Math.max(...vals))]][0];
 by('results').innerHTML=`<div class="row wrap"><h2>${m.name} · ${m.unit}</h2>${study?'':`<div class="chips" id="metric">${picks(source.metrics.map(x=>x.name),metric,'metric')}</div>`}</div>
 <p class="muted">${m.explain}</p>
 <div class="bars">${selected.map((v,j)=>`<div><strong>${lab?'AB'[j]+' · ':''}${methods[v][0]}</strong><div class="track"><i style="width:${100*vals[j]/scale}%;background:${['#9b5b38','#996713','#236c98','#207357'][v]}"></i></div><b>${one(v)}</b></div>`).join('')}</div>
 <p class="reading">${lab?difference+letterResult(m,left,right):('本次试验的'+m.name+'均值以'+winner+'最高。'+(cfg.guess==null?'':'你刚才猜'+methods[cfg.guess][0]+(study?'的茎叶最重。':'的根总长最大。')))}</p>
 ${m.group?`<details class="rootStats"><summary>均值有差，能说两组不同吗？</summary>
 <p>${link(source.url,'Li 等，表 '+m.table)} · 原表用“均值 ± 标准误”表示读数。标准误反映均值估计的不确定性。</p>
 <div class="rootLetters">${selected.map(i=>`<span>${methods[i][0]}　${m.values[i].toFixed(m.digits)} ± ${m.se[i].toFixed(m.digits===0?0:2)} ${m.unit}　<b>${m.group[i]}</b></span>`).join('')}</div>
 <p>只比较这一项。相同字母表示这次试验没有检出显著差异，不能断定两组完全一样。不同字母表示检出了显著差异。</p>
 <div id="lettersQuiz"></div></details>`:''}
 <div class="actions"><button id="rootCsv">下载试验读数</button>
 ${link(source.url,m.table?'Li 等，表 '+m.table:'Hameed 等，第 2.1 节')}</div>
 ${lab?'<button id="take" class="primary">记下证据 ＋</button><span id="taken" role="status"></span>':'<div class="check" id="check"></div>'}`;
 by('rootCsv').onclick=()=>exportStudy(source,selected);
 if(m.group){
   const a=lab?left:[1,1,2][metric],b=lab?right:[3,2,3][metric];
   const same=m.group[a]===m.group[b];
   quiz(by('lettersQuiz'),methods[a][0]+'和'+methods[b][0]+'的'+m.name+'，原文检出显著差异了吗？',
     ['检出了','没有检出'],Number(same),letterResult(m,a,b),'先看两组旁边的字母是否一样。');
 }
 bindChoices(by('results'),'metric',i=>{cfg.metric=i;save();load();document.querySelector('[data-metric="'+i+'"]').focus({preventScroll:true})});
 if(lab)by('take').onclick=()=>{
   const text=`改变栽培系统。${source.common}${m.name}均值为 A 组${methods[left][0]} ${one(left)}，B 组${methods[right][0]} ${one(right)}。${difference}${letterResult(m,left,right)}${source.source} ${source.url}`;
   addEvidence(d,text);by('taken').textContent=by('saved').textContent;
 };
 else if(study)quiz(by('check'),'可以说露天田里的土培生菜一定比水培轻吗？',['可以','证据不够'],1,'对。这里是温室盆栽，只测了特定条件下的生菜。','想一想，这次试验有没有在露天大田测量？');
 else quiz(by('check'),'切换指标再判断，哪句话有数据支持？',['根越长，茎叶一定越重','两项排第一的组不同'],1,'气雾培的根总长最大，水培的茎叶鲜重最大。比较前要先说清看哪个指标。','分别点“根总长”和“地上部鲜重”，看看最长的条形是不是同一组。');
 }
 load();
 return ()=>{closed=true;viewer?.dispose()};
}

