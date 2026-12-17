import {by,mount,switcher,link,links,variables,formText,csvFile,quiz} from './common.js';
import {draft,makeDraft,put,notebook,showNote,addEvidence} from './notebook.js';
import {fieldGrid,createBeds} from './farm.js';
import {criterion} from '../atlas/criteria.js';
import {benches,countAt,events,totals,bloomEvidence,bloomRows,paper,supplement,license} from './bloomData.js';
import {compareGroups} from './repeats.js';
import {groupChart,designLink} from './repeatView.js';
import './bloom.css';

export function bloom(){
 const d=draft('bloom')||makeDraft('bloom',{day:events[0]-1,mean:false});
 const c=d.config,first=events[0]-1,last=events.at(-1);
 const flower=criterion('rapeseed',3);
 mount('roots',`${switcher('bloom')}
 <div class="lead"><span class="eyebrow">甘蓝型油菜 · 澳大利亚珀斯 · 2009 年</span>
 <h1>白天长，开花就一定早吗？</h1>
 <p>温室里有四个试验台。A、B 台傍晚开灯延长见光时间，C、D 台只用自然光。每台选同一品系的两株，记下各自第一朵花开放的日子。</p></div>
 ${variables('每天见光的时长','油菜材料、播种日和温室','第一次开花用了几天')}
 ${formText('我的猜想','guess',d.guess,'补光的每一株，都会比自然光下的每一株早开花吗？',1)}
 <section class="paper fieldPage bloom">
 <div class="fieldLayout">
  <div id="farm">${fieldGrid}
   <div class="row wrap"><button id="allFarm">四田全景</button><b id="bloomDate"></b></div>
   <div class="scrub"><button id="earlier">上一次</button><input id="bloomDay" type="range" min="${first}" max="${last}" aria-label="试验天数"><button id="later">下一次</button></div>
   <small>每格一株。出现花株表示已到初花日，空格表示还没到。画面不表示花开了多久。</small>
   <div class="actions"><a href="${links.atlas}?stage=flower#rapeseed">放大看油菜花 ↗</a>
   <a href="#plots-rapeseed">看完整生育期 →</a></div>
  </div>
  <div class="fieldPanel">
   <div class="chips"><button id="bloomCount">数初花株数</button><button id="bloomMean">比平均天数</button></div>
   <div id="bloomSummary" aria-live="polite"></div>
   <h3>第一朵花在哪天开放？</h3>
   <div id="bloomTimes"></div>
   <small>每台按初花先后排列。实心点表示已到初花日。点数字回到那天。</small>
   <div class="actions"><button id="counterexample">找反例</button><button id="takeBloom" class="primary">记下证据 ＋</button></div>
   <div id="bloomSaved" role="status"></div>
   <p id="bloomClue" class="guide" role="status"></p>
  </div>
 </div>
 <section id="benchStudy" class="repeatBox" hidden>
  <h3>按株数，还是按台数？</h3>
  <p>补光组有四株，每两株共用一个试验台。</p>
  <div id="benchQuiz"></div>
  <div id="benchResult" hidden>
   <div id="benchChart"></div>
   <p id="benchClue"></p>
   <small>圆点代表每台两株的平均天数。各台株数相同，所以把两台的平均数再平均，结果与直接算四株相同。</small>
   <div class="actions"><button id="takeBenches">记下台间对照 ＋</button><small id="benchSaved" role="status"></small></div>
   <div class="actions"><small>${designLink()}</small><small>${link(supplement,'Nelson 等 · 表 S3')}</small></div>
  </div>
 </section>
 <div id="bloomQuiz"></div>
 <div id="heightQuiz"></div>
 <details><summary>试验与出处</summary>
 <p>西澳大学温室，2009 年 6 月 10 日播种。自然日照在播种时约 10 小时，第 101 天约 12 小时。补光组傍晚延长至 16 小时，试验第 157 天停止补光。两组的光源也有差别。不能从这项对照单独判断光的强弱怎样影响开花。本页最后一株在第 ${last} 天初花。</p>
 <p>从 ${link(paper,'Nelson 等（2014），PLOS ONE，试验设计')} 的 ${link(supplement,'表 S3')} 选出 Monty-028DH 的全部 8 条记录，读取 DTF 列。这里直接算每组 4 株的平均值。本页未采用论文图 S4 给出的亲本均值。每组只有两个独立试验台，同一台上的两株共用光照。</p>
 <p>A、B、C、D 分别对应 LD1、LD2、SD1、SD2。只用图鉴的开花模型标记初花事件，参照 ${link(flower.url,flower.citation)}。模型不复原原试验品系的外观。</p>
 <p>Nelson 等，2014。按 ${link(license,'CC BY 4.0')} 摘取、翻译并排序。下载表保留原台号、盆号和工作表行号。</p>
 <button id="bloomCSV">下载 8 株记录</button></details>
 <div class="actions"><a href="#lab-light">设计自己的四田实验 →</a></div>
 <small>在“追踪特征”选“开花”。你记下的是首次见到花的日期，可能比实际开花晚。</small>
 </section>${notebook()}`,'油菜初花');
 quiz(by('heightQuiz'),'有了初花天数，能说补光组长得更高吗？',['可以，开花早就是长得高','不能，还要测量株高'],1,
  '对。两组要在同一天用同样的方法量株高。','这张表比较初花时间，没有给出株高。');
 const beds=createBeds(by('farm'));
 const groups=totals(last);
 const early=Math.min(...groups[1].days);
 const later=Math.max(...groups[0].days);
 const means=benches.map(b=>b.plants.reduce((s,p)=>s+p.day,0)/b.plants.length);
 const comparison=compareGroups(benches.map(b=>b.group),means,'天');
 by('benchChart').innerHTML=groupChart(comparison,'天');
 const clue='补光组平均早 '+comparison.gap+' 天，但 B 台平均用 '+means[1]+' 天，比自然光的 C 台（'+means[2]+' 天）晚 '+(means[1]-means[2])+' 天。';
 by('benchClue').textContent=clue;
 quiz(by('benchQuiz'),'补光组有几个独立的试验台？',['1 个','2 个','4 个'],1,
   '对。A、B 两台各有两株。看看各台从播种到初花的平均天数。','找找 A、B 两台。同一台上的两株共用光照。');
 by('benchQuiz').addEventListener('click',e=>{
   const btn=e.target.closest('[data-choice]');
   if(btn)by('benchResult').hidden=btn.dataset.choice!=='1';
 });
 by('takeBenches').onclick=()=>{
   const detail=means.map((n,i)=>benches[i].letter+' 台 '+n+' 天').join('，');
   addEvidence(d,'甘蓝型油菜 Monty-028DH · 每组两台，每台两株。初花平均用时，'+detail+'。'+clue+'仅说明本次记录。Nelson 等（2014），表 S3。'+supplement);
   by('benchSaved').textContent=by('saved').textContent;
 };
 function render(){
   by('benchStudy').hidden=!c.mean;
   const n=countAt(c.day);
   by('bloomDate').textContent='试验第 '+c.day+' 天';
   by('bloomDay').value=c.day;
   by('bloomDay').setAttribute('aria-valuetext',by('bloomDate').textContent);
   by('earlier').disabled=c.day===first;
   by('later').disabled=c.day===last;
   by('bloomCount').setAttribute('aria-pressed',String(!c.mean));
   by('bloomMean').setAttribute('aria-pressed',String(c.mean));
   beds.update(benches.map((b,i)=>({id:'rapeseed',index:3,hill:2,bloomCount:n[i],label:(i<2?'补光':'自然光')+' '+n[i]+'/2'})));
   by('bloomSummary').innerHTML=totals(c.day).map(g=>`<div><b>${g.group}</b><strong>${c.mean?g.mean+' 天':g.count+' / 4 株'}</strong>
    <small>${c.mean?'（'+g.days.join(' + ')+'）÷ 4':'到第 '+c.day+' 天已初花'}</small></div>`).join('');
   by('bloomTimes').querySelectorAll('button').forEach(b=>{
     b.classList.toggle('reached',+b.dataset.day<=c.day);
     b.setAttribute('aria-pressed',String(+b.dataset.day===c.day));
   });
   by('bloomClue').textContent=c.mean?'延长日照组平均早 '+(groups[1].mean-groups[0].mean)+' 天。再找一株自然光下的油菜，它比某株补光的油菜更早开花吗？':
    c.day===early?'C 田有一株已经开花。此时 B 田有几株开过花？这能不能反驳“补光的每一株都更早”？':
    c.day>=102?'补光组都已到初花日。自然日照组有几株比 B 田更早？':'拖动滑轨，看看哪块田先出现花株。';
   by('bloomSaved').textContent='';put('bloom',d);
 }
 function seek(day){c.day=day;c.mean=false;render()}
 by('bloomTimes').innerHTML=benches.map(b=>`<div><b>${b.letter} · ${b.group}</b>${b.plants.map(p=>`<button data-day="${p.day}" aria-label="${b.letter} 田第 ${p.day} 天初花，原表第 ${p.row} 行">${p.day} 天</button>`).join('')}</div>`).join('');
 for(const b of by('bloomTimes').querySelectorAll('button'))b.onclick=()=>seek(+b.dataset.day);
 by('bloomDay').oninput=e=>seek(+e.target.value);
 by('earlier').onclick=()=>seek(events.filter(n=>n<c.day).at(-1)??first);
 by('later').onclick=()=>seek(events.find(n=>n>c.day)??last);
 by('bloomCount').onclick=()=>seek(c.day);
 by('bloomMean').onclick=()=>{c.mean=true;c.day=last;render()};
 by('counterexample').onclick=()=>{by('allFarm').click();seek(early)};
 by('takeBloom').onclick=()=>{
   addEvidence(d,bloomEvidence(c.day,c.mean));by('bloomSaved').textContent=by('saved').textContent;
 };
 by('bloomCSV').onclick=()=>csvFile('油菜初花.csv',bloomRows());
 quiz(by('bloomQuiz'),'这 8 株油菜的记录能支持哪句话？',['补光的每一株都更早','补光组平均更早','所有油菜都该补光'],1,
  'C 田有一株第 '+early+' 天开花，比 B 田第 '+later+' 天开花的那株更早。平均数不能代替每一株。',
  '先点“比平均天数”，再点“找反例”。留意“每一株”和“平均”的区别。');
 showNote(d);render();
 return ()=>beds.dispose();
}
