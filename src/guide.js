import {byKey,chapters} from './guideData.js';

const css=`
#farmHelp{width:min(490px,94vw);max-width:94vw;max-height:90dvh;overflow:auto;overscroll-behavior:contain;margin:auto;padding:0;background:#fffef8;color:#163e32;border:1px solid #c7d6c9;border-radius:20px;text-align:left;box-shadow:0 16px 60px #102d2860;font:16px/1.6 system-ui,"Microsoft YaHei",sans-serif;letter-spacing:0}
#farmHelp::backdrop{background:rgba(8,35,27,.56)}
#farmHelp *{box-sizing:border-box}
#farmHelp .helpTop,#farmHelp .helpFoot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 22px;background:#eaf3e7}
#farmHelp .helpTop{color:#26624b;font-weight:700;font-size:14px}
#farmHelp button,#farmHelp select{position:static;margin:0;background:white;color:#164b39;border:1px solid #98b3a4;border-radius:10px;padding:8px 14px;font:inherit;cursor:pointer;height:auto;min-height:38px;white-space:normal}
#farmHelp select{min-width:0;max-width:min(100%,210px);font-size:15px;padding:6px 8px}
#farmHelp button:focus-visible,#farmHelp select:focus-visible{outline:3px solid #ce8818;outline-offset:2px}
#farmHelp .helpBody{padding:17px 22px 4px}
#farmHelp h2{font:700 23px/1.35 system-ui;margin:0 0 14px;color:inherit}
#farmHelp ol{list-style:none;display:grid;gap:13px;margin:0;padding:0}
#farmHelp li{display:flex;gap:12px;align-items:flex-start;margin:0;font:inherit}
#farmHelp li b{flex:none;text-align:center;width:26px;border-radius:50%;color:white;background:#267252;font-size:14px;line-height:26px}
#farmHelp p{padding:11px 14px;background:#fbf0d8;border-radius:10px;color:#634615;font:inherit;margin:16px 0 5px}
#farmHelp .helpFoot{background:transparent;flex-wrap:wrap}
#farmHelp #helpGo{background:#16563e;color:white;font-weight:650;flex:1 0 auto}
#farmHelp #helpDismiss{padding:5px 12px}
[data-guide-focus]{outline:4px solid #c68112!important;outline-offset:3px}
@media(max-width:400px){#farmHelp{font-size:15px}#farmHelp .helpBody,#farmHelp .helpFoot,#farmHelp .helpTop{padding:12px 14px}#farmHelp .helpFoot{padding-top:0}#farmHelp select{max-width:100%;width:100%}#farmHelp .helpBody{padding-bottom:6px}}
@media print{#farmHelp,#how{display:none!important}}
`;

function context(page){
 if(page==='atlas')return new URLSearchParams(location.search).has('find')?'hunt':'atlas';
 if(page)return page;
 const name=location.hash.slice(1)||(new URLSearchParams(location.search).get('lesson')==='wheat'?'wheat':'home');
 if(name.startsWith('lab-'))return 'lab';
 if(name.startsWith('trial')&&document.getElementById('observed'))return 'record';
 if(name.startsWith('trial-soil'))return 'trial-soil';
 if(Object.hasOwn(byKey,name))return name;
 const key=['plot-lab','plots','legs','seasons','year','health','trial','green'].find(k=>name.startsWith(k+'-'));
 return key||'home';
}
const sets=[
 ['trial','record','trial-light','trial-water','trial-temperature','trial-soil','trial-method','trial-house','trial-food','report'],
 ['atlas','hunt','quiz']
];
export function openGuide(page){
 if(document.getElementById('farmHelp'))return;
 const start=context(page);
 const offline=document.documentElement.hasAttribute('data-offline');
 const entry=key=>{
   const file=name=>offline?name[0].toUpperCase()+name.slice(1)+'.html':name+'.html';
   if(['atlas','facilities','terms','classic'].includes(key))return file(key);
   if(key==='hunt')return file('atlas')+'?find=1#wheat';
   if(key==='quiz')return file('atlas')+'#wheat';
   if(key==='report')return '#notes';
   if(key==='record'||key.startsWith('trial-')&&!['trial-water','trial-temperature'].includes(key))return '#trial';
   return '#'+key;
 };
 const related=sets.find(set=>set.includes(start))||([ 'field','plot-lab','sprouts','root-lab','site-lab','density-lab','sow-lab','health','health-compare','green','legs','ladybird','notes' ].includes(start)?[start,'report']:[start]);
 const dialog=document.createElement('dialog');
 dialog.id='farmHelp';
 dialog.setAttribute('aria-labelledby','helpTitle');
 dialog.innerHTML='<div class="helpTop">新手教程 · 三步上手<button id="helpDismiss" autofocus>关闭</button></div><div class="helpBody" aria-live="polite"></div><div class="helpFoot"><button id="helpGo">去试试 →</button></div>';
 if(!document.getElementById('helpStyle')){
   const style=document.createElement('style');style.id='helpStyle';style.textContent=css;document.head.append(style);
 }
 const go=dialog.querySelector('#helpGo');
 let selector;
 function show(key){
   const [,title,where,...steps]=byKey[key];
   selector=where;dialog.dataset.lesson=key;
   if(start==='home')go.textContent=key===start?'去试试 →':'打开课程 →';
   const check=steps.pop();
   dialog.querySelector('.helpBody').innerHTML='<h2 id="helpTitle">'+title+'</h2><ol>'+steps.map((s,i)=>'<li><b aria-hidden="true">'+(i+1)+'</b>'+s+'</li>').join('')+'</ol><p><strong>想一想　</strong>'+check+'</p>';
   dialog.scrollTop=0;
 }
 if(start==='home'||related.length>1){
   const select=document.createElement('select');
   select.setAttribute('aria-label','切换教程');
   if(start==='home'){
     for(const [group,rows] of Object.entries(chapters)){
       const opt=document.createElement('optgroup');opt.label=group;
       for(const [key,title] of rows){
         if(offline&&key==='classic')continue;
         opt.append(new Option(key==='home'?'教程目录':title,key));
       }
       select.append(opt);
     }
   }else for(const key of related)select.add(new Option(byKey[key][1],key));
   select.value=start;
   select.onchange=()=>show(select.value);
   go.before(select);
 }
 show(start);
 document.body.append(dialog);
 const close=()=>dialog.close();
 dialog.querySelector('#helpDismiss').onclick=close;
 dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}};
 dialog.onclick=e=>{
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 };
 dialog.onclose=()=>{window.removeEventListener('hashchange',close);dialog.remove()};
 window.addEventListener('hashchange',close);
 go.onclick=()=>{
   const chosen=dialog.dataset.lesson;
   close();
   if(start==='home'&&chosen!=='home'){
     location.href=entry(chosen);return;
   }
   const el=selector.split(',').map(s=>document.querySelector(s)).find(node=>node?.getClientRects().length)
     ||document.querySelector('main h1');
   if(!el)return;
   el.setAttribute('data-guide-focus','');
   el.scrollIntoView({block:'center',inline:'nearest'});
   if(el.matches('button,a,select,canvas'))el.focus({preventScroll:true});
   setTimeout(()=>el.removeAttribute('data-guide-focus'),3200);
 };
 dialog.showModal();
}
