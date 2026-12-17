import {fields,sites,patrolRecord} from './patrol.js';
import {healthRows} from './healthRows.js';
import {switcher,by,link,links,mount,picks,bindChoices,quiz,formText,csvFile} from './common.js';
import {draft,makeDraft,showNote,notebook,addEvidence,put} from './notebook.js';
import {healthViewer,healthSpecimen} from './healthModel.js';
import {createBeds,fieldGrid} from './farm.js';
import {schedules} from '../atlas/stages.js';
import {cases,references,decisions,evidencePairs} from './healthData.js';
import {labels as cropNames} from '../atlas/directory.js';
import './health.css';

const refs=keys=>keys.map(key=>{
 const [url,school,title,section]=references[key];
 return `<p>${link(url,school+' · '+title)}<br><small>${section}</small></p>`;
}).join('');
const crop=item=>cropNames[item.crop];
const selections=[[2,0,1],[1,4,3],[3,4,2],[1,3,2],[4,3,1],[0,1,5],[1,6,0]];
export function health(initial){
 const d=draft('health')||makeDraft('health',{item:0,correct:[]});
 if(initial==='compare')return compareLeaves(d);
 const c=d.config;
 const selected=cases.findIndex(s=>s.id===initial);
 if(selected!==-1)c.item=selected;
 mount('home',`<div class="row wrap lead"><div><span class="eyebrow">认识农业 · 三维观察</span><h1>作物病虫害</h1></div>
 <div class="actions"><a href="#health-compare">黄瓜叶对比 →</a><button id="toCut">看叶片剖面</button><a href="#legs">数一数足 →</a><a href="#ladybird">七星瓢虫 →</a><a href="#green">绿色防控 →</a></div></div>
 <div class="row wrap"><div class="chips" id="samples"></div><small id="progress"></small></div>
 <section class="paper scout">
 <div class="lens">
  <div id="samplePair">
   <div class="scope"><canvas id="sample" role="img" tabindex="0" aria-describedby="moveHint"></canvas><span id="caption"></span></div>
   <div class="scope" id="plainScope" hidden><canvas id="plain" role="img" tabindex="0" aria-describedby="moveHint"></canvas><span id="plainCaption"></span></div>
  </div>
  <button id="peek" aria-pressed="false" aria-controls="samplePair" hidden>看正常样本</button>
  <div class="actions" id="faces"></div>
  <label class="lensZoom">放大<input type="range" id="magnification" min="1" max="4" step=".1" value="1"><output id="power">1.0×</output></label>
  <small id="moveHint">拖动或按方向键旋转 · 局部放大示意</small>
  <div id="spotCheck" hidden>
   <b>哪幅有异常线索？</b>
   <div class="actions">${picks(['甲','乙'],-1,'whichside')}<button id="reshuffle">再来一次</button></div>
   <p id="spotResult" role="status"></p>
  </div>
 </div>
 <div class="challenge">
  <span id="counter" class="eyebrow"></span><h2 id="target"></h2>
  <p id="clue" class="guide"></p>
  <p id="normalHelp" class="guide" role="status" hidden>先比较两幅模型。回到观察样本后再作答或记录。</p>
  <div id="sampleQuestions"><h3>你看到了什么？</h3>
  <div id="evidenceChoices"></div><p id="hint" role="status"></p>
  <div id="conclusion" hidden><h3>最符合哪一种？</h3><div id="names" class="chips"></div><p id="feedback" role="status"></p></div>
  <div id="explain" hidden></div></div>
  <details id="reference"><summary>查看依据</summary><div id="refs"></div></details>
  <div class="actions"><button id="previous">上一例</button><button id="forward">下一例 →</button><a id="atlas">看图鉴 ↗</a><a id="countFeet" hidden>放大数足 →</a></div>
 </div></section>
 <details class="paper" id="leafCut"><summary>叶片透光，就一定有洞吗？</summary>
   <div id="leafExercise"></div></details>
 <details class="paper" id="journal"><summary>写观察记录</summary>
 ${formText('我的猜想','guess',d.guess,'看到白色，我猜……',1)}
 ${notebook()}</details>
 <aside class="muted">课堂模型用来练习观察。真实作物可能同时出现多种问题。请用照片和记录向老师求证，不触摸未知虫体或病斑。</aside>`,'作物病虫害');
 const view=healthViewer(by('sample'));
 let control=false,split=false,answer=0,found=false;
 const seen=()=>c.spotted??=[];
 function spotCount(){by('progress').textContent='已辨认 '+c.correct.length+' / '+cases.length+'　找不同 '+seen().length+' / '+cases.length}
 // Keep the reference at the same scale without giving away its side.
 function preview(on){
   by('samplePair').classList.toggle('preview',on);
   by('peek').setAttribute('aria-pressed',String(on));
   by('peek').textContent=on?'回到甲乙':'看正常样本';
   by('plainCaption').textContent=on?'正常样本':'甲乙'[1-answer]+(found?' · 正常对照':'');
   by('plain').setAttribute('aria-label',(on?'正常样本':'甲乙'[1-answer])+' · '+by('target').textContent+'三维模型');
   by('spotCheck').hidden=!split||on;
   by('sampleQuestions').hidden=on||(split&&!found);
 }
 by('peek').onclick=()=>preview(by('peek').getAttribute('aria-pressed')!=='true');
 by('samplePair').parentElement.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&split&&by('peek').getAttribute('aria-pressed')==='true'){
     preview(false);by('peek').focus();
   }
 });
 function setPosition(){
   answer=Math.random()<.5?0:1;
   by('samplePair').classList.toggle('plainFirst',!!answer);
   for(const [id,caption,i] of [['sample','caption',answer],['plain','plainCaption',1-answer]]){
     const label='甲乙'[i];
     by(caption).textContent=label;
     by(id).setAttribute('aria-label',label+' · '+by('target').textContent+'三维模型');
   }
   for(const b of by('spotCheck').querySelectorAll('[data-whichside]'))b.setAttribute('aria-pressed','false');
   by('spotResult').textContent='两幅一起转动。'+cases[c.item].where;
   found=false;
   by('sampleQuestions').hidden=true;
   by('conclusion').hidden=by('explain').hidden=true;
   by('hint').textContent=by('feedback').textContent='';
   for(const b of by('sampleQuestions').querySelectorAll('button'))b.setAttribute('aria-pressed','false');
   by('reference').open=false;
 }
 function pairMode(on){
   const item=cases[c.item];
   split=on;found=false;
   by('peek').hidden=by('plainScope').hidden=!on;
   preview(false);
   by('samplePair').classList.toggle('split',on);
   by('control').hidden=on;
   by('spot').textContent=on?'单幅观察':'找不同';
   by('spot').setAttribute('aria-pressed',String(on));
   by('clue').hidden=on;
   view.pair(item,on?by('plain'):null);
   if(on)setPosition();
   else{
     by('caption').textContent='观察样本 '+(c.item+1);
     by('sample').setAttribute('aria-label',crop(item)+'三维样本。'+item.where);
     by('sampleQuestions').hidden=false;
   }
 }
 bindChoices(by('spotCheck'),'whichside',i=>{
   if(!split||found)return;
   for(const b of by('spotCheck').querySelectorAll('[data-whichside]'))b.setAttribute('aria-pressed',String(+b.dataset.whichside===i));
   const item=cases[c.item];
   if(i!==answer){by('spotResult').textContent='再比一比。'+item.where;return}
   found=true;
   if(!seen().includes(c.item))seen().push(c.item);
   spotCount();put('health',d);
   by('caption').textContent='甲乙'[i]+' · 观察样本';
   by('plainCaption').textContent='甲乙'[1-i]+' · 正常对照';
   by('spotResult').textContent='找到了。选择一条能说明差异的线索。';
   by('sampleQuestions').hidden=false;
 });
 by('reshuffle').onclick=()=>{if(split)setPosition()};
 function resetZoom(){by('magnification').value=1;by('power').textContent='1.0×'}
 function face(id){
   resetZoom();view.face(id);
   by('faces').querySelectorAll('[data-face]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.face===id)));
 }
 function progress(){
   spotCount();
   by('samples').innerHTML=picks(cases.map((s,i)=>(c.correct.includes(i)?'✓ ':'')+(i+1)+' '+crop(s)),c.item,'case');
   bindChoices(by('samples'),'case',i=>{c.item=i;draw()});
 }
 function draw(){
   progress();
   const item=cases[c.item],fruit=item.id==='rot';
   let checked=false;
   const sign=selections[c.item],names=[sign[2],sign[0],sign[1]];
   by('counter').textContent='样本 '+(c.item+1)+' / '+cases.length;
   by('target').textContent=crop(item)+(fruit?'果实':'叶片');
   by('clue').textContent=item.where;
   by('sample').setAttribute('aria-label',crop(item)+'三维样本。'+item.where);
   by('hint').textContent=by('feedback').textContent='';
   by('conclusion').hidden=by('explain').hidden=true;
   by('explain').replaceChildren();
   by('reference').open=false;by('refs').innerHTML=refs(item.refs);
   by('countFeet').hidden=!['aphid','mite','fly'].includes(item.id);
   by('countFeet').href='#legs-'+item.id;
   by('atlas').href=links.atlas+'?stage='+(fruit?'full':'leaf')+'#'+item.crop;
   by('previous').disabled=c.item===0;
   by('forward').textContent=c.item===cases.length-1?'绿色防控 →':'下一例 →';
   by('faces').innerHTML=`<button data-face="all">全貌</button><button data-face="front">${fruit?'果侧':'叶面'}</button><button data-face="back">${fruit?'果底':'叶背'}</button><button id="control">正常对照</button><button id="spot" aria-pressed="false">找不同</button>`;
   by('faces').querySelectorAll('[data-face]').forEach(b=>b.onclick=()=>face(b.dataset.face));
   function showSample(){
     view.load(item,control);
     by('caption').textContent=control?'正常对照':'观察样本 '+(c.item+1);
     by('control').setAttribute('aria-pressed',String(control));
     by('control').textContent=control?'返回样本':'正常对照';
     by('spot').disabled=control;
     by('normalHelp').hidden=!control;
     by('sampleQuestions').hidden=control;
     by('sampleQuestions').querySelectorAll('button').forEach(b=>b.disabled=control||(b.id==='saveSign'&&!checked));
     by('clue').hidden=control;
     by('sample').setAttribute('aria-label',crop(item)+(control?'正常对照':'三维样本。'+item.where));
   }
   by('evidenceChoices').innerHTML=picks(sign.map(i=>cases[i].sign),-1,'sign');
   by('names').innerHTML=picks(names.map(i=>cases[i].name),-1,'identify');
   control=false;showSample();face(item.part==='叶背'||fruit?'back':'front');
   if(split)pairMode(true);
   by('control').onclick=()=>{if(!split){control=!control;showSample()}};
   by('spot').onclick=()=>{if(!control)pairMode(!split)};
   function select(group,value){
     document.querySelectorAll('[data-'+group+']').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset[group]===value)));
   }
   bindChoices(by('evidenceChoices'),'sign',i=>{
     if(control||(split&&!found))return;
     select('sign',i);
     const ok=sign[i]===c.item;
     if(split)by('spotResult').textContent=ok?'线索找对了。':'找到了。再看看两幅图的差别。';
     by('hint').textContent=ok?'这条线索与样本相符。':'再对照一下。'+item.where;
     by('conclusion').hidden=!ok;
     by('explain').hidden=true;
     by('feedback').textContent='';select('identify',-1);
   });
   bindChoices(by('names'),'identify',i=>{
     if(control||(split&&!found)||by('conclusion').hidden)return;
     select('identify',i);
     const ok=names[i]===c.item;
     if(split)by('spotResult').textContent=ok?'已完成对照。':'线索找对了。';
     by('feedback').textContent=ok?'':item.contrast;
     by('explain').hidden=!ok;
     if(!ok)return;
     if(!c.correct.includes(c.item))c.correct.push(c.item);
     put('health',d);progress();
     checked=false;
     by('explain').innerHTML=`<h3>${item.name} · ${item.group}</h3><p>${item.look}</p><p>${item.action}</p>
       <div id="evidenceCheck"></div>
       <div class="actions"><button id="saveSign" class="primary" disabled>记下证据 ＋</button>
       <span id="recorded" role="status">先选出能直接看见的线索。</span></div>`;
     const check=by('evidenceCheck');
     const [observed,read,why]=evidencePairs[item.id];
     const direct=Math.random()<.5?0:1;
     quiz(check,'哪一句是直接看到的？',direct?[read,observed]:[observed,read],direct,
       '找对了。'+why,'这句话是查资料得出的。'+why,{
         onAnswer:i=>{
           checked=i===direct;
           by('saveSign').disabled=!checked;
           by('recorded').textContent=checked?'可以记录了。':'再看一眼模型。';
         }
       });
     if(item.id==='mildew'||item.id==='downy'){
       const powder=item.id==='mildew';
       const other=document.createElement('a');
       other.href=powder?'#health-downy':'#health-mildew';
       other.textContent=powder?'比较黄瓜霜霉病 →':'比较笋瓜白粉病 →';
       other.onclick=e=>{
         // A chip can change the active example without changing the URL.
         if(location.hash!==other.hash)return;
         e.preventDefault();c.item=cases.findIndex(s=>'#health-'+s.id===other.hash);
         draw();by('samples').scrollIntoView({block:'start'});
       };
       check.append(other);
     }
     by('saveSign').onclick=()=>{
       if(!checked||control||by('sampleQuestions').hidden||by('explain').hidden||by('conclusion').hidden)return;
       const paired=split&&found?'并排对照 · '+'甲乙'[answer]+' 为观察样本，'+'甲乙'[1-answer]+' 为正常对照。':'';
       addEvidence(d,paired+`模型观察 · ${crop(item)}${item.part}，${observed}。对照判断 · 与${item.name}的典型表现相符。资料说明 · ${read}。依据见 ${item.refs.map(k=>references[k][2]).join('、')}。`);
       by('journal').open=true;by('recorded').textContent=by('saved').textContent;
     };
   });
 }
 by('magnification').oninput=e=>{view.magnify(+e.target.value);by('power').textContent=(+e.target.value).toFixed(1)+'×'};
 by('previous').onclick=()=>{c.item--;draw()};
 by('forward').onclick=()=>{
   if(c.item===cases.length-1){location.hash='green';return}
   c.item++;draw();
   if(innerWidth<780)by('samples').scrollIntoView({block:'start'});
 };
 const cut=by('leafCut');
 by('toCut').onclick=()=>{cut.open=true;cut.querySelector('summary').focus();cut.scrollIntoView({block:'start'})};
 let stopCut,loading=false;
 cut.ontoggle=async()=>{
   if(!cut.open){stopCut?.();stopCut=null;return}
   if(loading)return;
   loading=true;
   const box=by('leafExercise');
   box.textContent='正在准备叶片剖面…';
   try{
     const {exercise}=await import('./leafCut.js');
     if(cut.open&&cut.isConnected)stopCut=exercise(box,d);
   }catch(err){console.error(err);box.textContent='加载失败，收起后可重新打开。'}
   finally{loading=false}
 };
 showNote(d);draw();
 return ()=>{cut.ontoggle=null;stopCut?.();view.dispose()};
}

function compareLeaves(d){
 mount('home',`<div class="row wrap lead"><div><span class="eyebrow">病虫害 · 三维对照</span><h1>黄瓜叶对比</h1></div>
 <a href="#health">返回单个样本 →</a></div>
 <section class="paper scout">
 <div class="lens">
  <div class="chips" id="leafSides">${picks(['看叶面','看叶背'],0,'side')}</div>
  <div id="samplePair" class="split">
   <div class="scope"><canvas id="sample" role="img" tabindex="0" aria-describedby="moveHint"></canvas><span>甲</span></div>
   <div class="scope" id="plainScope"><canvas id="plain" role="img" tabindex="0" aria-describedby="moveHint"></canvas><span>乙</span></div>
  </div>
  <label class="lensZoom">放大<input type="range" id="magnification" min="1" max="4" step=".1"><output id="power"></output></label>
  <div class="actions"><button id="orient">摆正</button><button id="againPair">重新出题</button></div>
  <small id="moveHint">拖动或按方向键，两幅同步转动。小动物已放大，只比形态。</small>
 </div>
 <div class="challenge">
  <h2 id="pairTitle"></h2><p id="pairHint" class="guide"></p>
  <div id="leafQuestion"></div>
  <div id="pairResult" hidden><div id="leafReason"></div><p id="leafFinding"></p>
   <button id="keepLeaf" class="primary">记下证据 ＋</button>
   <span id="leafSaved" role="status"></span></div>
  <details id="leafSources"><summary>查看依据</summary><div id="leafRefs"></div></details>
 </div></section>
 <details class="paper" id="journal"><summary>写观察记录</summary>
 ${formText('我的猜想','guess',d.guess,'我想先比较……',1)}${notebook()}</details>
 <aside class="muted">两组是独立的教学样本。真实叶片可能同时有多种异常，仅凭模型不能确诊。</aside>`,'黄瓜叶对比');
 const view=healthViewer(by('sample')),slider=by('magnification');
 let back=false;
 function zoom(value){
   slider.value=value;by('power').textContent=Number(value).toFixed(1)+'×';view.magnify(+value);
 }
 slider.oninput=()=>zoom(slider.value);
 function orient(){view.face(back?'back':'front');zoom(back?4:1.2)}
 by('orient').onclick=orient;
 function draw(){
   const ids=back?['aphid','mite']:['downy','mite'];
   const signs=back?['腹部后方有一对小管','身体两侧都能看到足']:['黄斑的边沿着叶脉','叶面散布浅色小点'];
   const order=Math.random()<.5?[0,1]:[1,0];
   const pair=order.map(i=>({...cases.find(c=>c.id===ids[i]),compareVeins:!back}));
   const side=back?'叶背':'叶面';
   by('leafSides').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===+back)));
   view.load(pair[0],false);view.pair(pair[1],by('plain'),false);orient();
   for(const [i,id] of ['sample','plain'].entries())by(id).setAttribute('aria-label','甲乙'[i]+' · 黄瓜'+side+'三维样本');
   by('pairTitle').textContent=back?'找小管，数足':'看斑点的边界';
   by('pairHint').textContent=back?'先看腹部后方，再数一侧有几条足。触角不算足。':'一边是细小的浅色点，另一边的黄斑有棱角。沿着叶脉看一看。';
   by('leafSources').open=false;
   by('leafRefs').innerHTML=refs([...new Set(ids.flatMap(id=>cases.find(c=>c.id===id).refs))]);
   const observation=order.map((n,i)=>'甲乙'[i]+'图中，'+signs[n]).join('。')+'。';
   const finding=pair.map((c,i)=>'甲乙'[i]+'与'+c.name+'的典型表现相符').join('，')+'。';
   by('pairResult').hidden=true;
   by('leafSaved').textContent='';
   const other='甲乙'[order.indexOf(1)];
   const limit=back?other+'图中央的成螨有四对足。仅凭足数还不能认定是叶螨。':'仅凭叶面的小点无法判断原因，还要观察叶背。';
   by('leafFinding').textContent=finding;
   const resetReason=()=>{
     by('keepLeaf').disabled=by('leafFinding').hidden=true;
     by('leafSaved').textContent='';
     quiz(by('leafReason'),back?other+'图中央的小动物有几对足？':other+'图里有浅色小点，下一步怎么做？',
       back?['三对','四对']:['观察叶背还有什么','直接认定是叶螨'],back?1:0,
       '对。'+limit,back?'看身体一侧，沿着足找到它和身体相连的位置，再数一次。':'小点是线索，还需要更多证据。',
       {onAnswer:i=>{
         by('keepLeaf').disabled=by('leafFinding').hidden=i!==(back?1:0);
         by('leafSaved').textContent='';
       }});
   };
   quiz(by('leafQuestion'),back?'哪一幅能看到一对腹管？':'哪一幅的黄斑受叶脉限制？',
     ['甲','乙'],order.indexOf(0),'对。'+observation,back?'放大后找腹部后方，别把头部的触角算进去。':'沿着黄斑边缘找叶脉，再比较细小的浅色点。',
     {onAnswer:i=>{by('pairResult').hidden=order[i]!==0;resetReason()}});
   by('keepLeaf').onclick=()=>{
     if(by('pairResult').hidden||by('keepLeaf').disabled)return;
     addEvidence(d,'黄瓜'+side+'模型对比 · '+observation+'对照判断 · '+finding+limit+'依据见 '+pair.map(c=>references[c.refs[0]][2]).join('、')+'。');
     by('journal').open=true;by('leafSaved').textContent=by('saved').textContent;
   };
 }
 bindChoices(by('leafSides'),'side',i=>{back=!!i;draw()});
 by('againPair').onclick=draw;
 showNote(d);draw();
 return ()=>view.dispose();
}

export function green(){
 const d=draft('green')||makeDraft('green',{face:'all',found:[],checked:[],responses:{}});
 const c=d.config;
 const save=()=>put('green',d);
 mount('roots',`${switcher('green')}
 <div class="lead"><a href="#health" class="eyebrow">病虫害观察 ↗</a><h1>看到小虫就要赶走吗？</h1></div>
 <div class="guide">先看清发生了什么，记录位置和变化，再判断是否需要干预。天敌能帮助我们控制一些害虫。</div>
 <section class="paper fieldLayout patrol">
  <div id="farm">${fieldGrid}<div class="actions"><button id="allFarm">四田全景</button><small>点田块放大，左右拖动旋转</small></div><span id="farmError"></span></div>
  <div><span class="eyebrow">四田巡查 · 番茄</span><h2>哪里出现了变化？</h2>
  <p>A 田作对照。四田的作物、生育期和视角相同。依次查看三个部位，找出与 A 田不同的地方。</p>
  <div id="patrolCount" role="status"></div>
  <div id="patrolFaces" class="chips">${picks(sites.map(s=>s.name),0,'site')}</div>
  <p class="guide" id="patrolTask" role="status"></p>
  <div id="patrolChoices" class="chips"></div><p class="reading" id="patrolResult" role="status" hidden></p>

  <div id="patrolProof" hidden>
   <h3>哪一句是直接看到的？</h3>
   <div id="claims"></div><p class="guide" id="claimWhy" role="status"></p>
   <div class="actions"><button id="logSign" class="primary" hidden>记下证据 ＋</button><button id="nextFace" hidden>下一处 →</button></div>
   <small id="patrolSaved" role="status"></small>
  </div>
  <small>模型演示只改变可见特征。仅凭一幅图，无法判断成因、发病率或产量。</small>
  </div></section>
 <details id="journal" class="paper"><summary>写巡查记录</summary>
 ${formText('我的猜想','guess',d.guess,'叶片和果底都有褐斑，原因会一样吗？',1)}
 ${notebook()}</details>
 <section class="paper"><h2>同一种现象，换个角度看</h2>
 <div class="pairs">${[[1,3,'都是白色'],[2,4,'都在叶背'],[0,5,'都是褐斑'],[1,6,'斑纹有何不同？']].map(([i,j,title])=>`<article><h3>${title}</h3>${[i,j].map(n=>`<a href="#health-${cases[n].id}">${crop(cases[n])} · ${cases[n].name} ↗<small>${cases[n].cue}</small></a>`).join('')}</article>`).join('')}</div></section>
 <div class="actions"><a class="primary" href="#ladybird">看看七星瓢虫的幼虫 →</a></div>
 <h2>你会怎么做？</h2>
 ${decisions.map((_,i)=>`<section class="paper"><div id="check${i}"></div>${decisions[i].ref==='citrus'?'<div class="actions"><a href="'+links.atlas+'#citrus">看柑橘植株 ↗</a>'+link(references.citrus[0],'取食关系出处')+'</div>':''}</section>`).join('')}
 <details class="paper"><summary>资料与出处</summary>${refs(Object.keys(references))}<button id="exportHealth">下载观察依据</button></details>
 <div class="actions"><a href="#health">再看三维样本</a><a href="#notes">观察本 →</a></div>`,'绿色防控');
 const view=createBeds(by('farm'),key=>healthSpecimen(cases.find(c=>c.id===(key==='control'?'early':key)),key==='control',true));
 const index=schedules.tomato.stages.findIndex(s=>s.key==='full');
 function progress(n){
   const finished=sites.filter(s=>s.id&&c.found.includes(s.id)).length;
   const checks=sites.filter(s=>s.id&&c.checked.includes(s.id)).length;
   by('patrolCount').textContent=(finished===3?'三处都找到了':'已找到 '+finished+' / 3')+' · 已辨认线索 '+checks+' / 3';
   by('patrolFaces').querySelectorAll('button').forEach((b,i)=>{
     b.textContent=(c.found.includes(sites[i].id)?'✓ ':'')+sites[i].name;
     b.setAttribute('aria-pressed',String(i===n));
   });
 }
 function focus(n){
   const site=sites[n];
   c.face=site.face;
   view.update(fields.map((caseId,i)=>({id:'tomato',index,label:i===0?'正常对照':'番茄',caseId,face:site.face})));
   by('patrolTask').textContent=site.question;
   by('patrolResult').hidden=by('patrolProof').hidden=true;
   by('patrolSaved').textContent='';
   progress(n);
   const found=c.found.includes(site.id),answer=fields.indexOf(site.id)-1;
   by('patrolChoices').innerHTML=n?picks(['B 田','C 田','D 田'],found?answer:-1,'patrol'):'';
   function explain(){
     const item=cases.find(s=>s.id===site.id);
     by('patrolResult').hidden=by('patrolProof').hidden=false;
     by('patrolResult').innerHTML=`${'BCD'[answer]} 田 · ${site.name}　<a href="#health-${site.id}">放大观察 →</a>`;
     const checked=c.checked.includes(site.id);
     by('claims').innerHTML=picks(site.claims,checked?site.answer:-1,'claim');
     const next=sites.findIndex(s=>s.id&&!c.checked.includes(s.id)&&s.id!==site.id);
     by('nextFace').textContent=next<0?'写记录 →':'下一处 →';
     by('nextFace').onclick=()=>{
       if(next<0){
         by('journal').open=true;
         by('guess').focus();
       }else{
         by('patrolFaces').querySelector('[data-site="'+next+'"]').click();
         by('farm').scrollIntoView({block:'start'});
       }
     };
     function reveal(ok){
       by('logSign').hidden=by('nextFace').hidden=!ok;
       by('claimWhy').textContent=ok?site.limit+' 这与'+item.name+'的表现相符。':'';
     }
     reveal(checked);
     bindChoices(by('claims'),'claim',i=>{
       const ok=i===site.answer;
       by('claims').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
       reveal(ok);
       if(!ok)by('claimWhy').textContent='再想想，哪句话只描述眼前的形状、颜色或位置？';
       else if(!c.checked.includes(site.id)){c.checked.push(site.id);progress(n);save()}
     });
     by('logSign').onclick=()=>{
       if(by('logSign').hidden||by('patrolProof').hidden)return;
       addEvidence(d,patrolRecord(site));
       by('patrolSaved').textContent=by('saved').textContent;
       by('journal').open=true;
     };
   }
   if(found)explain();
   bindChoices(by('patrolChoices'),'patrol',i=>{
     by('patrolSaved').textContent='';
     by('patrolChoices').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
     if(i!==answer){
       by('patrolResult').hidden=false;
       by('patrolProof').hidden=true;
       by('patrolResult').textContent='换一块田，对照 A 田找找差别。';
       return;
     }
     if(!c.found.includes(site.id)){c.found.push(site.id);save()}
     progress(n);explain();
   });
 }
 bindChoices(by('patrolFaces'),'site',n=>{by('allFarm').click();focus(n);save()});
 focus(Math.max(0,sites.findIndex(s=>s.face===c.face)));
 showNote(d);
 decisions.forEach(({q,options,answer,why,ref},i)=>{
   const root=by('check'+i);
   quiz(root,q,options,answer,'判断有依据。'+why,'再想一想。'+why,{
     initial:c.responses[ref],
     onAnswer:choice=>{c.responses[ref]=choice;save()}
   });
 });
 by('exportHealth').onclick=()=>csvFile('病虫害观察依据.csv',healthRows());
 return ()=>view.dispose();
}
