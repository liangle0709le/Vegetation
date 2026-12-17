import {by,mount,link,links,formText,csvFile,quiz,switcher,picks,bindChoices} from './common.js';
import {draft,makeDraft,put,addEvidence,notebook,showNote} from './notebook.js';
import {counts,rates,names,guesses,taxa,plant,nets,leaders,paper,attribution,findings,evidence,visitRows} from './visitData.js';
import './visits.css';

// Draw group symbols only. They encode the series, not relative size or anatomy.
const icon=i=>{
 const wing=[
  'M20 19Q6 -4 3 8Q1 18 12 21Q4 22 8 32L11 38L12 32Q21 33 20 19',
  'M20 13L2 26Q5 33 15 26L12 33Q20 34 20 21Z',
  'M20 16C-2 0 0 26 16 22C2 25 13 35 20 24Z'
 ][i];
 return `<svg viewBox="0 0 42 42" aria-hidden="true" class="flowerGuest"><g fill="currentColor"><path d="${wing}"/><path d="${wing}" transform="translate(42 0)scale(-1 1)" /></g><g fill="#213c34" stroke="#213c34" stroke-linecap="round"><path d="M21 14L16 6M21 14L26 6"/><ellipse cx="21" cy="23" rx="${[1.6,3.2,5][i]}" ry="11"/><circle cx="21" cy="12" r="2.5"/></g></svg>`;
};
export function visits(){
 const d=draft('visits')||makeDraft('visits',{year:2010,prediction:-1,step:0,seen:[]});
 const c=d.config;
 const axisMax=Math.max(...Object.values(counts).flatMap(v=>v.slice(0,3)));
 const save=()=>put('visits',d);
 mount('roots',`${switcher('visits')}
 <div class="lead"><span class="eyebrow">日本岐阜 · 访花观察</span>
 <h1>来得最多，传粉贡献就最大吗？</h1>
 <p>研究人员观察一种开白花的植物，记录三类昆虫来了多少次，再用不同网孔挡住部分访客，看花朵结果、胚珠长成种子的比例怎样变化。</p></div>
 <div class="visitStudy">
 <section class="paper">
  <div class="row wrap"><h2>谁来得最多？</h2><div class="chips" id="visitYear">${picks(['2009 年','2010 年'],c.year-2009,'year')}</div></div>
  <small>每年观察 27.5 小时，样地面积 4 平方米。</small>
  <div id="visitBars" aria-live="polite"></div>
  <p id="visitTotal"></p>
  <small>同一只昆虫飞来两次，也记两次。两年的植株数量不同。</small>
 </section>
 <section class="paper" id="visitTrial">
  <div id="visitGuess">
   <h2>谁对结籽贡献最大？</h2>
   <p>如果只看访问次数，你会怎么判断？</p>
   <div class="chips">${picks(guesses,-1,'visitor')}</div>
  </div>
  <div id="visitStudy" hidden>
   <div class="row wrap"><h2>2010 年网罩试验</h2><button id="visitReset">重猜</button></div>
   <div class="chips" id="visitSteps">${picks(['先挡凤蝶','再挡天蛾'],c.step,'net')}</div>
   <table><caption>平均访花次数（次/小时）</caption><thead id="visitHead"></thead><tbody id="visitRates"></tbody></table>
   <small id="visitConditions"></small>
   <p class="guide" role="status" id="visitOutcome"></p>
  </div>
 </section></div>
 <section class="paper" id="visitReflection" hidden>
  <p id="visitReview"></p><div class="check" id="visitQuiz"></div>
  ${formText('我的猜想','guess',d.guess,'我开始怎么想？看过两组对照后，想法变了吗？',1)}
  <div class="actions"><button class="primary" id="saveVisits">记下证据 ＋</button><span id="visitNotice" role="status"></span></div>
 </section>
 <div class="actions"><a href="${links.atlas}?find=pollen#cucumber">三维找花药和柱头 →</a><a href="#ladybird">观察七星瓢虫 →</a>
 <button id="visitCSV">下载访花记录</button></div>
 <details><summary>研究与来源</summary>
  <p>${link(paper,attribution)}。材料为 <i>${plant}</i>，示意图标不用于辨种。${names.map((n,i)=>n+'（<i>'+taxa[i]+'</i>）').join('、')}。</p>
  <p>表 1 记录 2009 年两株和 2010 年三株的自然访花次数。表 3 来自另一次观察，每个处理录像 14 小时，页面摘录每小时平均次数。两表的读数不能直接相减。</p>
  <p>结实比较只用图 3 和结果部分的 2010 年结论。研究支持凤蝶和木蜂在这里的传粉作用，不能据此给所有作物的访花昆虫排名。按原文 CC BY 许可摘录、翻译并绘制图表。</p>
 </details>${notebook()}`,'访花与传粉');
 function show(){
  const row=counts[c.year],best=leaders(c.year);
  by('visitBars').innerHTML=names.map((n,i)=>`<div class="visitRow g${i}">${icon(i)}<span>${n}</span><span class="visitTrack"><i style="width:${100*row[i]/axisMax}%"></i></span><b>${row[i]} 次</b></div>`).join('');
  by('visitTotal').textContent='三类合计 '+row[3]+' 次。'+names[best]+'最多。';
  for(const b of by('visitYear').children)b.setAttribute('aria-pressed',String(+b.dataset.year===c.year-2009));
  const visible=c.prediction>=0;
  by('visitGuess').hidden=visible;
  by('visitStudy').hidden=!visible;by('visitReflection').hidden=!visible||c.seen.length<2;
  by('visitNotice').textContent='';
  if(visible){
   const j=c.step;
   for(const b of by('visitSteps').children)b.setAttribute('aria-pressed',String(+b.dataset.net===j));
   by('visitHead').innerHTML=`<tr><th>访客</th><th>${nets[j]}</th><th>${nets[j+1]}</th></tr>`;
   by('visitRates').innerHTML=names.map((n,i)=>`<tr class="g${i}"><th>${icon(i)}${n}</th>${[j,j+1].map(k=>`<td>${rates[k][i].toFixed(2)}</td>`).join('')}</tr>`).join('');
   by('visitConditions').textContent=j?'大网孔 100 毫米，小网孔 25 毫米。两组都观察到了木蜂。':'大网孔为 100 毫米。天蛾和木蜂仍能访花。';
   by('visitOutcome').textContent=findings[j]+(c.seen.length<2?' 点“再挡天蛾”继续。':'');
   by('visitReview').textContent='看过 '+c.guessYear+' 年的次数后，你选择了“'+guesses[c.prediction]+'”。2010 年天蛾来得最多，挡住它后却没看出明确差异。';
  }
  save();
 }
 bindChoices(by('visitYear'),'year',i=>{c.year=2009+i;show()});
 bindChoices(by('visitGuess'),'visitor',i=>{c.prediction=i;c.guessYear=c.year;c.step=0;c.seen=[0];show()});
 bindChoices(by('visitSteps'),'net',i=>{c.step=i;if(!c.seen.includes(i))c.seen.push(i);show()});
 by('visitReset').onclick=()=>{c.prediction=-1;c.seen=[];show()};
 by('visitCSV').onclick=()=>csvFile('访花记录.csv',visitRows());
 by('saveVisits').onclick=()=>{
  const s=evidence(c.guessYear,c.prediction,c.seen);
  if(s){addEvidence(d,s);by('visitNotice').textContent=by('saved').textContent}
 };
 quiz(by('visitQuiz'),'再挡住天蛾后，没有看出明确差异。能说天蛾从来不传粉吗？',
  ['能，这次没差异就够了','不能，只能说这次没看出明确差异'],1,
  '对。谁来过、来了几次和帮助结了多少种子，是不同的问题。','这次试验只研究一种植物，也没有逐只测量昆虫的贡献。');
 showNote(d);show();
}
