import {by,mount,formText,link,picks,bindChoices,quiz,csvFile} from './common.js';
import {draft,makeDraft,notebook,showNote,addEvidence,put} from './notebook.js';
import {legView} from './legView.js';
import {ladyModel} from '../atlas/ladyModel.js';
import {stages,names,sources,ladyRows,lesson} from './ladyData.js';
import './health.css';

export function ladybird(){
 const d=draft('ladybird')||makeDraft('ladybird',{stage:0,done:[]});
 const c=d.config;
 mount('home',`<div class="row wrap lead"><div><a href="#health">← 作物病虫害</a>
 <h1>七星瓢虫小时候什么样？</h1></div><a href="#green">绿色防控 →</a></div>
 ${formText('我的猜想','guess',d.guess,'小瓢虫一出生，背上就有七个斑点吗？',1)}
 <section class="paper scout legStudy lady">
 <div>
 <div class="scope"><canvas tabindex="0" id="ladyCanvas" aria-label="七星瓢虫三维模型，方向键旋转，空格逐个查看，回车选中" role="img"></canvas><span id="ladyPart"></span></div>
 <div class="actions"><button id="ladyReset">复位</button><button id="ladyTurn">看侧面</button>
 <label class="lensZoom">放大<input id="ladyZoom" type="range" min="1" max="2" value="1" step=".1"></label></div>
 <p class="guide" id="ladyHint" role="status"></p>
 <small>拖动旋转 · 悬停看部位 · 不同阶段分别放大</small>
 </div>
 <div>
 <div class="row wrap"><h2>生活史</h2><b id="ladyProgress"></b></div>
 <input type="range" min="0" max="3" id="ladySlide" aria-label="七星瓢虫发育阶段">
 <div id="ladyStops" class="chips">${picks(stages.map(s=>s.label),c.stage,'lady')}</div>
 <h3 id="ladyPrompt"></h3>
 <p class="muted">点模型或部位名称。也可以按空格浏览，回车作答。</p>
 <div class="chips" id="ladyParts"></div>
 <p class="guide" id="ladyFeedback" role="status"></p>
 <div class="actions"><button id="ladyClue">提示</button><button class="primary" id="ladyNext">下一阶段 →</button>
 <button id="ladySave">记下证据 ＋</button></div>
 <small id="ladyNotice" role="status"></small>
 <details class="legSources"><summary>观察依据</summary><div id="ladyRefs"></div>
 <p>形态参照七星瓢虫与瓢虫类资料。模型中的卵数、大小和斑纹仅作示意。滑轨不表示天数。</p>
 <button id="ladyCsv">下载观察题与出处</button></details>
 </div></section>
 <section class="paper"><div class="check" id="ladyQuiz"></div>
 <div id="ladyDiet" hidden>
   <p>另一种昆虫 <i>Episyrphus balteatus</i> 是食蚜蝇。研究者分别记录过${link('https://doi.org/10.1371/journal.pone.0072997','幼虫捕食蚜虫')}和${link('https://doi.org/10.1371/journal.pone.0310572','成虫访花')}。</p>
   <div class="check" id="dietCheck"></div>
   <a href="#visits">访花次数能说明什么？ →</a>
 </div>
 <p id="ladyStory" hidden>${lesson} ${link(sources.family[3],'康奈尔大学 · 瓢虫')}</p>
 <div class="actions"><a href="#health-aphid">回到黄瓜叶背 →</a><a href="#legs-aphid">和蚜虫比足数 →</a></div></section>
 ${notebook()}`,'七星瓢虫');
 const canvas=by('ladyCanvas'),slider=by('ladySlide');
 const current=()=>stages[c.stage];
 function info(name,submitted){
   const s=current();
   by('ladyPart').textContent=names[name]||name||s.label;
   by('ladyHint').textContent=s.parts[name]||'观察形状，找一找身体有哪些部分。';
   by('ladyParts').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(name===b.dataset.part)));
   if(!submitted||!name||c.done.includes(c.stage))return;
   if(name!==s.target){by('ladyFeedback').textContent='这里是'+(names[name]||name)+'。'+s.hint;return}
   c.done.push(c.stage);put(d.id,d);feedback();
 }
 const view=legView(canvas,info,ladyModel);
 function feedback(){
   const s=current(),completed=c.done.includes(c.stage);
   by('ladyProgress').textContent='已找到 '+c.done.length+' / 4';
   by('ladyFeedback').textContent=completed?'找到了！'+s.focus:'找到后，看看它和上一个阶段有什么不同。';
   if(!completed&&c.stage===0)by('ladyFeedback').textContent='先找卵，再去看幼虫。';
   by('ladyNext').hidden=!completed||c.done.length===4;
   by('ladyNext').textContent=c.stage===3||c.done.includes(c.stage+1)?'找还没完成的阶段 →':'下一阶段 →';
   by('ladySave').hidden=!completed;
   by('ladyClue').hidden=completed;
   by('ladyStory').hidden=c.done.length!==4;
   by('ladyStops').querySelectorAll('button').forEach((b,i)=>{
     b.textContent=(c.done.includes(i)?'✓ ':'')+stages[i].label;
     b.setAttribute('aria-pressed',String(i===c.stage));
   });
 }
 function reset(){by('ladyZoom').value=1;view.face(false)}
 function change(n){
   c.stage=n;put(d.id,d);
   const s=current();
   slider.value=n;slider.setAttribute('aria-valuetext',s.label);
   by('ladyPrompt').textContent=s.q;
   by('ladyNotice').textContent='';
   by('ladyParts').innerHTML=Object.keys(s.parts).map(k=>`<button data-part="${k}">${names[k]||k}</button>`).join('');
   by('ladyParts').querySelectorAll('button').forEach(b=>b.onclick=()=>{
     const part=b.dataset.part;
     reset();
     if(part.startsWith('足')||part==='腹部'&&s.id==='adult')view.face(true);
     else if(part==='附着处'||s.id==='egg')view.side();
     view.highlight(part);
   });
   by('ladyRefs').innerHTML=s.refs.map(k=>{const [school,title,section,url]=sources[k];return `<p>${link(url,school+' · '+title)}<br><small>${section}</small></p>`}).join('');
   view.load(s.id);reset();if(n===0)view.side();
   info('',false);feedback();
 }
 slider.oninput=()=>change(+slider.value);
 bindChoices(by('ladyStops'),'lady',change);
 by('ladyReset').onclick=reset;
 by('ladyTurn').onclick=()=>{by('ladyZoom').value=1;view.side()};
 by('ladyZoom').oninput=e=>view.magnify(+e.target.value);
 by('ladyNext').onclick=()=>{
   const next=stages.findIndex((_,i)=>i>c.stage&&!c.done.includes(i));
   const target=next<0?stages.findIndex((_,i)=>!c.done.includes(i)):next;
   if(target>=0)change(target);
   if(canvas.getBoundingClientRect().top<0)canvas.scrollIntoView({block:'nearest'});
 };
 by('ladyClue').onclick=()=>{by('ladyFeedback').textContent=current().hint};
 by('ladySave').onclick=()=>{
   if(!c.done.includes(c.stage))return;
   const s=current();
   addEvidence(d,'七星瓢虫 · '+s.label+'（模型观察）。'+s.focus+' 依据见 '+s.refs.map(k=>sources[k][0]+'《'+sources[k][1]+'》').join('、')+'。');
   by('ladyNotice').textContent=by('saved').textContent;
 };
 by('ladyCsv').onclick=()=>csvFile('七星瓢虫观察题.csv',ladyRows());
 quiz(by('ladyQuiz'),'哪两个阶段都能捕食蚜虫？',['卵和蛹','幼虫和成虫','蛹和成虫'],1,
   '对。幼虫和成虫外形不同，都能捕食蚜虫。','想一想，哪两个阶段能用足移动去找食物？');
 by('ladyQuiz').addEventListener('click',e=>{
   if(e.target.closest('[data-choice="1"]'))by('ladyDiet').hidden=false;
 });
 quiz(by('dietCheck'),'两个阶段都能吃蚜虫，就说明它们吃的东西完全一样吗？',
   ['能，两者都吃蚜虫','不能，只找到了共同的一种食物'],1,
   '对。还要分别观察其他食物。一次捕食也不能说明它在农田里的所有作用。','知道两份食谱里都有一道菜，就能说整份食谱一样吗？');
 showNote(d);change(c.stage);
 return ()=>view.dispose();
}
