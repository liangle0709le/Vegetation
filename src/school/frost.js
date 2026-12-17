import {by,mount,switcher,link,options,formText,picks,csvFile} from './common.js';
import {makeDraft,draft,showNote,notebook,addEvidence,put} from './notebook.js';
import {createBeds,fieldGrid} from './farm.js';
import {source,credit,fruitName,fruitIds,compareFrost,temp,frostTable,rate} from './frostData.js';
import './frost.css';

const letters='ABCD';
const caption=key=>'持续 30 分钟 · 受冻死亡 '+rate(key)+'%';
const selectFruit=(id,other)=>options(fruitIds.filter(n=>n!==other).map(n=>[n,fruitName(n)]),id);
const choices=(pair,i)=>`<section>
 <label>${letters.slice(i*2,i*2+2)} 组 <select id="fruit${i}">${selectFruit(pair[i],pair[1-i])}</select></label>
 <small id="kind${i}"></small></section>`;
export function frost(){
 const d=draft('frost')||makeDraft('frost',{trees:['apple','cherry'],key:'t10'});
 const c=d.config;
 mount('roots',`${switcher('frost')}
 <div class="lead"><span class="eyebrow">果树 · 低温试验</span>
 <h1>花开了，就更怕冻吗？</h1>
 <p>每种树先看花蕾，再看初花。对照同一种树的两个阶段，看看哪个阶段在没那么冷时就达到相同的受冻比例。</p></div>
 ${formText('我的猜想','guess',d.guess,'我猜花蕾和刚开的花相比……',1)}
 <section class="paper frost">
 <div class="frostPair">${[0,1].map(i=>choices(c.trees,i)).join('')}</div>
 <div class="frostLayout">
 <div id="farm">${fieldGrid}<div class="actions"><button id="frostZoom" aria-pressed="true">看整枝</button><button id="allFarm">看全部</button><small>点图放大 · 左右拖动旋转</small></div>
 <small id="farmError" role="status"></small>
 <small>图鉴示意花蕾和初花。原表品种见上方，不一定和图鉴品种相同。</small></div>
 <div class="frostPanel">
 <h2>低温持续 30 分钟</h2>
 <p>选同一个受冻比例，再比温度。<span id="rateHelp"></span></p>
 <div id="frostRate" class="chips">${picks(['10%','90%'],c.key==='t10'?0:1,'rate')}</div>
 <div id="frostQuestion"></div><div id="freezeValues" hidden>
 <div id="freezeScale"></div><small>越往右越暖。−2 ℃ 比 −3 ℃ 高。</small>
 <div id="freezeReadout" aria-live="polite"></div>
 <button class="primary" id="takeFrost">记下证据 ＋</button> <small id="frostSaved" role="status"></small>
 </div></div></div>
 <details id="frostSources"><summary>原表与分期</summary>
 <p>${link(source,credit)}。这些温度来自控温试验，表示相应阶段的花蕾或花受冻死亡达到指定比例时的温度。果园里的气温和枝条温度可能不同。不能据此推算整树死亡、减产幅度或当地预报。</p>
 <div id="fruitRefs"></div>
 <button id="frostCsv">下载八条记录</button></details>
 <div class="actions"><a href="#thermal">平均气温 →</a><a href="#plots-apple">果树生育期 →</a></div></section>
 ${notebook()}`,'果树与晚霜');
 const view=createBeds(by('farm'),null,{single:true});
 let pairs,fields,close=true;
 function showFlowers(){
   view.update(fields.map(f=>({
     ...f,face:close?'blossom':'all',variant:f.shape.key==='flower'?'opening':undefined,
     label:f.name+' · '+(f.shape.key==='bud'?'花蕾':'初花')
   })),true);
 }
 by('frostZoom').onclick=()=>{
   close=!close;by('frostZoom').textContent=close?'看整枝':'看花朵';
   by('frostZoom').setAttribute('aria-pressed',String(close));showFlowers();
 };
 function setTrees(){
   by('rateHelp').textContent=rate(c.key)+'% 表示每 100 个被观察的花蕾或花，预计有 '+rate(c.key)+' 个冻死。';
   pairs=c.trees.map(id=>compareFrost(id,c.key));
   fields=pairs.flatMap(p=>[p.bud,p.bloom]);
   for(const i of [0,1]){
     by('fruit'+i).innerHTML=selectFruit(c.trees[i],c.trees[1-i]);
     by('kind'+i).textContent=pairs[i].bud.variety;
   }
   by('fruitRefs').innerHTML=fields.map((f,i)=>`<p>${letters[i]} · ${f.fruit} · ${f.stage}　图鉴${f.shape.label} · ${link(f.shape.url,f.shape.citation)}</p>`).join('');
   showFlowers();
   put('frost',d);ask();
 }
 function ask(){
   by('freezeValues').hidden=true;
   by('frostSaved').textContent='';
   by('frostQuestion').innerHTML=`<h3>${pairs[0].bud.name}哪组在更高的温度下就达到 ${rate(c.key)}%？</h3>
   <div class="chips">${picks(['A 花蕾','B 初花','一样高'],-1,'frostguess')}</div>`;
   for(const b of by('frostQuestion').querySelectorAll('button'))b.onclick=()=>reveal(+b.dataset.frostguess);
 }
 function reveal(guess){
   const key=c.key;
   by('freezeValues').hidden=false;
   const answer=pairs[0].answer;
   by('frostQuestion').innerHTML=`<p class="guide">${guess===answer?'猜对了。':'再看负数的位置。'}${answer?'B 组初花':'A 组花蕾'}的温度更高。</p>`;
   by('freezeScale').innerHTML=`<b>${caption(key)}</b>${fields.map((f,i)=>`<div class="frostLine"><span>${letters[i]} ${f.shape.key==='bud'?'花蕾':'初花'}</span>
     <div><i style="left:${100+f[key]}%"></i></div><strong>${temp(f[key])}</strong></div>`).join('')}
     <div class="frostLine"><span></span><div class="frostTicks"><span>−10</span><span>−5</span><span>0 ℃</span></div></div>`;
   const same=pairs[0].answer===pairs[1].answer;
   const result=same?'这两组比较结果方向相同。换一种果树，或者换一个受冻比例再看。':'两种树的结果正好相反。只看一种树，不能替另一种下结论。';
   by('freezeReadout').innerHTML=pairs.map(p=>`<p>${p.summary}</p>`).join('')+`<p class="guide">${result}</p>`;
   const text='控温试验 · '+caption(key)+'。'+pairs.map(p=>p.summary).join('')+'不代表果园预报。'+credit+'。';
   by('takeFrost').onclick=()=>{addEvidence(d,text);by('frostSaved').textContent=by('saved').textContent};
 }
 for(const i of [0,1])by('fruit'+i).onchange=e=>{c.trees[i]=e.target.value;setTrees()};
 const rates=by('frostRate').querySelectorAll('button');
 rates.forEach((b,i)=>b.onclick=()=>{
   const k=i?'t90':'t10';
   if(c.key===k)return;
   c.key=k;rates.forEach(v=>v.setAttribute('aria-pressed',String(v===b)));setTrees();
 });
 by('frostCsv').onclick=()=>csvFile('Fruit-frost.csv',frostTable());
 setTrees();showNote(d);
 return ()=>view.dispose();
}
