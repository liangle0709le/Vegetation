import './school.css';
import {loadPlots} from './plotLoader.js';
import {catalog} from './topics.js';
import {by,links,mount,offline} from './common.js';
import {grain,cutaway} from './art.js';

function home(){
 mount('home',`<section class="hero explore">
 <div class="welcome">
 <span class="tagline"><svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true"><circle cx="16" cy="16" r="8" fill="#ffb831"/><path d="M16 1v3m0 24v3M1 16h3m24 0h3M5 5l3 3m16 16 3 3M5 27l3-3M24 8l3-3" stroke="#de7712" stroke-width="2.4" stroke-linecap="round"/></svg>二十四节气 · 农业小课堂</span>
 <h1>从一株菜，<br>读懂<em>一块田<svg viewBox="0 0 220 18" aria-hidden="true"><path d="M4 14Q83 -2 215 9" fill="none" stroke="#ffb931" stroke-linecap="round" stroke-width="8"/></svg></em></h1>
 <p>点一点农场里的标记，看看作物怎样长大。</p>
 <div class="launch"><a href="#first" class="primary">四田第一课 <span aria-hidden="true">→</span></a><a href="#roots">生菜根系实验</a></div>
 </div>
 <div class="island" role="group" aria-label="探索小农场">
 <a href="${links.atlas}#wheat" aria-label="从麦田进入冬小麦图鉴">麦田</a>
 <a href="${links.houses}" aria-label="从温室进入农业设施">温室</a>
 <a href="#roots" aria-label="从菜地进入生菜根系实验">菜地</a>
 </div></section>
 <div class="row findRow"><h2 class="layer"><span>01</span>认识农业</h2><a href="${links.atlas}?find=1#wheat">三维找一找 →</a></div>
 <section class="books">
 ${[[links.atlas,'作物图鉴','观察生育期'],
   [links.houses,'农业设施','拆解温室'],
   [links.terms,'节气与农事','转动节气盘'],['#health','病虫害','翻看叶背']]
   .map(([url,title,desc])=>`<a href="${url}"><div><h3>${title}</h3><p>${desc}</p><span aria-hidden="true">↗</span></div></a>`).join('')}
 </section>
 <div class="row findRow"><h2 class="layer"><span>02</span>专题对照</h2><a href="#topics">查找专题 →</a></div>
 ${catalog()}
 <h2 class="layer"><span>03</span>自主实验室</h2>
 <div class="lower">
 <a href="#lab" class="labcard"><div><h3>四田实验 →</h3><p>改气温，看玉米怎样长大。</p></div>${cutaway(2)}</a>
 <a href="#lab-seed" class="labcard"><div><h3>土温与出苗 →</h3><p>换土温，看看哪块田先出苗。</p></div>${grain()}</a>
 <a href="#lab-track-rose" class="labcard"><div><h3>四田看生长 →</h3><p>选作物，拖动时间轴，看四田实测变化。</p></div></a>
 </div>
 <div class="utilities"><a href="#sheets">课堂探究单</a><a href="#teacher">教师备课</a>${offline?'':'<a href="./classic.html">自由沙盘 ↗</a>'}</div>`,'农业小课堂');
}


// A route only starts fetching its own lesson when opened. Late imports from
// a previous route must not mount a viewer after the student navigates away.
const lessons={
 first:['四田第一课',()=>import('./first.js'),m=>m.first()],
 topics:['专题对照',()=>import('./directory.js'),m=>m.directory()],
 lab:['自主实验室',()=>import('./lab.js'),(m,id)=>m.lab(id),'lab'],
 notes:['观察本',()=>import('./notebook.js'),m=>m.notes(),'notes'],
 teacher:['教师备课',()=>import('./teacher.js'),m=>m.teacher(),'home'],
 sheets:['课堂探究单',()=>import('./sheets.js'),m=>m.sheets(),'home'],
 roots:['栽培方式',()=>import('./roots.js'),m=>m.roots(false)],
 'root-lab':['生菜实验',()=>import('./roots.js'),m=>m.roots(true),'lab'],
 wheat:['冬小麦播期',()=>import('./wheat.js'),m=>m.wheat(false)],
 'sow-lab':['播期实验',()=>import('./wheat.js'),m=>m.wheat(true),'lab'],
 year:['换茬时间',()=>import('./year.js'),m=>m.year()],
 field:['亲手测量',()=>import('./field.js'),m=>m.field(),'lab'],
 seasons:['四地物候',()=>import('./seasons.js'),(m,id)=>m.seasons(false,id)],
 'site-lab':['四站观察',()=>import('./seasons.js'),m=>m.seasons(true),'lab'],
 soil:['土壤存水',()=>import('./soil.js'),m=>m.soil()],
 water:['农田蒸散',()=>import('./water.js'),m=>m.water()],
 sprouts:['四田出苗日记',()=>import('./sprouts.js'),m=>m.sprouts(),'lab'],
 seed:['土温与出苗',()=>import('./seed.js'),m=>m.seed()],
 frost:['果树与晚霜',()=>import('./frost.js'),m=>m.frost()],
 thermal:['平均气温',()=>import('./temperature.js'),m=>m.temperature()],
 climate:['温室温差',()=>import('./climate.js'),m=>m.climate()],
 lettuce:['温室生菜',()=>import('./lettuce.js'),m=>m.lettuce()],
 bloom:['油菜初花',()=>import('./bloom.js'),m=>m.bloom()],
 history:['玉米株高',()=>import('./history.js'),m=>m.maizeHistory()],
 visits:['访花与传粉',()=>import('./visits.js'),m=>m.visits()],
 canopy:['叶面积与收成',()=>import('./canopy.js'),m=>m.canopy()],
 harvest:['麦穗与收成',()=>import('./harvest.js'),m=>m.harvest()],
 density:['玉米密度',()=>import('./density.js'),m=>m.density(false)],
 'density-lab':['玉米密度',()=>import('./density.js'),m=>m.density(true),'lab'],
 health:['病虫害观察',()=>import('./health.js'),(m,id)=>m.health(id),'home'],
 green:['绿色防控',()=>import('./health.js'),(m,id)=>m.green(id)],
 ladybird:['七星瓢虫',()=>import('./lady.js'),m=>m.ladybird(),'home'],
 legs:['数一数足',()=>import('./legs.js'),(m,id)=>m.legs(id),'home'],
 plots:['四田生育期',loadPlots,(m,id)=>m.plots(false,id)],
 trial:['四田实验',()=>import('./planner.js'),(m,id)=>m.trialPage(id),'lab'],
 'plot-lab':['四田观察',loadPlots,(m,id)=>m.plots(true,id),'lab']
};
// Restore the originating link only on a return to this history entry.
document.addEventListener('click',e=>{
 const a=e.target.closest('.topics a,.lower a,.hero a,.missions a');
 if(a&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)
   history.replaceState({...history.state,originLink:a.hash,offset:scrollY},'');
});
function focusPage(){
 const {originLink,offset}=history.state||{};
 const link=originLink&&Array.from(document.querySelectorAll('.topics a,.lower a,.hero a,.missions a')).find(a=>a.hash===originLink&&a.offsetWidth);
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
 const lesson=new URLSearchParams(location.search).get('lesson');
 const name=location.hash.slice(1)||(lesson==='wheat'?'wheat':'home');
 const [,key,id]=/^#year-[012]-[0-3]$/.test(location.hash)?[null,'year']:/^(trial|seasons|plots|plot-lab|legs|health|green|lab)-([a-z]+(?:-[a-z]+)?)$/.exec(name)||[null,name];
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

