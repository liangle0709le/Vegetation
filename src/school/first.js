import {by,link,mount,picks,bindChoices,quiz} from './common.js';
import {createBeds,fieldGrid} from './farm.js';
import {sample,papers,series} from './maizeWeeks.js';
import {lessons} from './firstRounds.js';
import {changeTable} from './changeTable.js';
import {addEvidence,draft,makeDraft,notebook,put,showNote,registerReport} from './notebook.js';
import './first.css';

export function first(){
 const d=draft('first')||makeDraft('first',{step:0,solved:[false,false]});
 const c=d.config;
 // Migrate in-progress drafts from before the prediction lock.
 if(c.step>0||c.solved[0])c.revealed=true;
 mount('roots',`<div class="lead"><span class="eyebrow">四田第一课 · 玉米</span>
 <h1>长得高，一周内也长得更多吗？</h1>
 <p>同一地点，四个年份。每块田代表一年，模型按当次抽样的平均株高缩放。</p></div>
 <section class="paper fieldPage firstLesson">
 <div class="fieldLayout">
  <div id="farm">${fieldGrid}
   <div class="row wrap"><button id="allFarm">四田全景</button>
    <div id="firstTime" class="chips"><button id="before">起点</button><button id="after">终点</button></div>
   </div>
   <small>点田块放大，拖动旋转。株高单位为厘米。</small>
  </div>
  <section class="fieldPanel" aria-labelledby="stepTitle">
   <div class="eyebrow" id="progress"></div>
   <h2 id="stepTitle" tabindex="-1"></h2>
   <div id="stepBody"></div>
   <p role="status" id="feedback"></p>
   <div class="actions"><button class="primary" id="advance"></button><button id="back">上一步</button></div>
  </section>
 </div>
 <details><summary>数据来源</summary>
 <p>德国波佩尔斯多夫，Badischer 玉米，1875 至 1878 年。A、B 田比较六月的一周，C、D 田比较八月的一周。每次计算都用同一年中相隔七天的两次抽样。原表来自 ${link(papers.data,'agridat · kreusler.maize')}，见 ${link(papers.guide,'采样说明')}和 <a href="#history">52 条记录</a>。四年采样日期不同，样株可能更换。模型只表示株高比例，不能用来推断物候日期。</p></details>
 </section>
 <div id="reflection" hidden><div class="lead"><h2>回看猜想</h2><p id="initial"></p>
 <p>用两轮数据解释，你会保留还是修改原来的判断？</p></div>${notebook()}</div>
 <div class="actions"><a href="#history">看完整曲线 →</a><a href="#lab">设计四田实验 →</a></div>`,'四田第一课');
 const beds=createBeds(by('farm'));
 const lesson=()=>lessons[c.step>=2?1:0];
 function display(start,reset=false){
   const week=lesson().end-(start?1:0);
   by('before').setAttribute('aria-pressed',String(start));
   by('after').setAttribute('aria-pressed',String(!start));
   by('stepBody').className=start?'viewStart':'viewEnd';
   beds.update(series.map((_,i)=>{
     const {cm}=sample(i,week);
     return {id:'maize',index:1,cm,label:cm+' cm'};
   }),reset);
 }
 by('before').onclick=()=>display(true);
 by('after').onclick=()=>display(false);
 const ready=()=>c.step===0?!!d.guess:c.step===3?c.limit===1:c.solved[c.step-1];
 function save(){
   put('first',d);
   by('advance').disabled=!ready();
 }
 function show(focus=false){
   const {step}=c,{task,names,correct,proof}=lesson();
   const body=by('stepBody'),feedback=by('feedback');
   by('progress').textContent=['01 · 预测','02 · 验证','03 · 换一组','04 · 解释'][step];
   by('stepTitle').textContent=['只看终点，先猜一猜','比较 C、D 田','再比 A、B 田','能确定什么？'][step];
   by('back').hidden=step===0;
   by('advance').textContent=['看两次读数','换一组试试','解释结果','写下结论'][step];
   by('firstTime').hidden=step===0;
   by('reflection').hidden=step!==3||c.limit!==1;
   feedback.textContent='';
   if(step===0){
     const options=['C 田','D 田','一样多','还无法判断'];
     body.innerHTML='<p>C、D 两田中，你猜哪一田过去一周的平均株高增加得更多？</p><div class="chips">'+picks(options,c.guess)+'</div>';
     if(c.revealed){
       body.querySelectorAll('button').forEach(b=>b.disabled=true);
       feedback.textContent='已保留你的第一次判断。最后可以写下新想法。';
     }
     if(!c.revealed)bindChoices(body,'choice',i=>{
       c.guess=i;d.guess='只看终点，我的判断是“'+options[i]+'”。';
       body.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
       feedback.textContent='已记下猜想。再看看七天前的记录。';save();
     });
   }else if(step<3){
     body.innerHTML=changeTable(task,true)+'<p>七天内，哪一田的平均株高增加得更多？</p><div class="chips">'+picks([...names,'一样多'],-1)+'</div>';
     const answer=i=>{
       body.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
       if(i!==correct){
         feedback.textContent='再试一次。先分别算出每行的差，再比这两个差。';return;
       }
       c.solved[step-1]=true;
       body.querySelectorAll('td strong').forEach((cell,j)=>cell.textContent=task.rows[j].gain);
       body.querySelectorAll('button').forEach(b=>b.disabled=true);
       feedback.textContent=task.result+' 读数已记入证据。';
       if(!d.evidence.includes(proof))addEvidence(d,proof);
       save();
     };
     if(c.solved[step-1])answer(correct);
     else body.querySelectorAll('td strong').forEach(cell=>cell.textContent='？');
     bindChoices(body,'choice',answer);
   }else{
     quiz(body,'根据这些记录，哪句话有依据？',['D 田每一株都长高了','这两轮中，终点较高的一组只有一轮增加得更多','一定是降雨造成了差别'],1,
       '第一轮 C 田较高，D 田增加得更多。第二轮 A 田较高，增加得也更多。',
       '记录的是抽样平均值，采样可能换株，也没有单独比较降雨。',{initial:c.limit,onAnswer:i=>{
         c.limit=i;by('reflection').hidden=i!==1;save();
       }});
     by('initial').textContent=d.guess;
     showNote(d);
   }
   display(false,true);save();
   if(focus){
     by('stepTitle').focus({preventScroll:true});
     by('farm').scrollIntoView({block:'start'});
   }
 }
 registerReport(d,()=>lessons.every(l=>d.evidence.includes(l.proof))?{}:{problem:'请回到前两轮，补齐两组读数。'});
 by('advance').onclick=()=>{
   if(!ready())return;
   if(c.step===3){by('finding').focus();return}
   c.revealed=true;c.step++;show(true);
 };
 by('back').onclick=()=>{if(c.step>0){c.step--;show(true)}};
 show();
 return ()=>beds.dispose();
}
