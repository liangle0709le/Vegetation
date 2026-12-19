import './school.css';
import {by,links,mount} from './common.js';

function home(){
 mount('home',`<section class="hero explore">
 <div class="welcome">
 <span class="tagline"><svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true"><circle cx="16" cy="16" r="8" fill="#ffb831"/><path d="M16 1v3m0 24v3M1 16h3m24 0h3M5 5l3 3m16 16 3 3M5 27l3-3M24 8l3-3" stroke="#de7712" stroke-width="2.4" stroke-linecap="round"/></svg>认识农业 · 三维小课堂</span>
 <h1>从一株菜，<br>读懂<em>一块田<svg viewBox="0 0 220 18" aria-hidden="true"><path d="M4 14Q83 -2 215 9" fill="none" stroke="#ffb931" stroke-linecap="round" stroke-width="8"/></svg></em></h1>
 <p>点一点麦田、温室和菜地，开始观察。</p>
 <div class="launch"><a href="${links.atlas}" class="primary">看作物图鉴 <span aria-hidden="true">→</span></a><a href="${links.houses}">看农业设施</a></div>
 </div>
 <div class="island" role="group" aria-label="探索小农场">
 <a href="${links.atlas}#wheat" aria-label="从麦田进入冬小麦图鉴">麦田</a>
 <a href="${links.houses}" aria-label="从温室进入农业设施">温室</a>
 <a href="#health" aria-label="从菜地观察病虫害">菜地</a>
 </div></section>
 <div class="row findRow"><h2 class="layer">认识农业</h2><a href="${links.atlas}?find=1#wheat">三维找一找 →</a></div>
 <section class="books">
 ${[[links.atlas,'作物图鉴','观察 45 种作物'],
   [links.houses,'农业设施','拆解 11 种设施'],
   ['#health','病虫害','认病斑，辨益虫']]
   .map(([url,title,desc])=>`<a href="${url}"><div><h3>${title}</h3><p>${desc}</p><span aria-hidden="true">↗</span></div></a>`).join('')}
 </section>`,'农业小课堂');
}

const lessons={
 health:['病虫害观察',()=>import('./health.js'),(m,id)=>m.health(id),'home'],
 ladybird:['七星瓢虫',()=>import('./lady.js'),m=>m.ladybird(),'home'],
 legs:['数一数足',()=>import('./legs.js'),(m,id)=>m.legs(id),'home'],
};
// Restore the originating link only on a return to this history entry.
document.addEventListener('click',e=>{
 const a=e.target.closest('.books a,.hero a,header nav a');
 if(a&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)
   history.replaceState({...history.state,originLink:a.hash,offset:scrollY},'');
});
function focusPage(){
 const {originLink,offset}=history.state||{};
 const link=originLink&&Array.from(document.querySelectorAll('.books a,.hero a,header nav a')).find(a=>a.hash===originLink&&a.offsetWidth);
 if(link){
   window.scrollTo(0,offset);
   link.focus({preventScroll:true});
   link.scrollIntoView({block:'nearest'});
 }else{
   const title=document.querySelector('main h1')||by('app');
   title.tabIndex=-1;
   title.focus({preventScroll:true});
 }
}
let dispose;
function route(){
 dispose?.();dispose=undefined;
 window.scrollTo(0,0);
 const name=location.hash.slice(1)||'home';
 const [,key,id]=/^(legs|health)-([a-z]+)$/.exec(name)||[null,name];
 if(!Object.hasOwn(lessons,key)&&name!=='home')history.replaceState(null,'',location.pathname);
 if(Object.hasOwn(lessons,key)){
   let ended=false,cleanup;
   const [title,load,show,tab='roots']=lessons[key];
   mount(tab,'<p role="status">正在准备'+title+'…</p>',title);
   load().then(mod=>{
     if(!ended){cleanup=show(mod,id);focusPage()}
   }).catch(e=>{
     console.error(e);
     if(!ended){
       mount(tab,'<p role="alert">课程加载失败，请检查网络。</p><button id="retryLesson">重新加载</button>',title);
       by('retryLesson').onclick=()=>location.reload();
     }
   });
   dispose=()=>{ended=true;cleanup?.()};
 }else {home();focusPage()}
}
window.addEventListener('hashchange',route);
window.addEventListener('pagehide',()=>{dispose?.();dispose=undefined});
window.addEventListener('pageshow',e=>{if(e.persisted)route()});
route();

