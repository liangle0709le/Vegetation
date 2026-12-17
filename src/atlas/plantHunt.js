import {plantTasks} from './plantTasks.js';
import {crops,groups} from './catalog.js';
import {schedules} from './stages.js';
import {criterion} from './criteria.js';
import {categories} from './stageRows.js';

const wheat={awn:'麦芒',flag:'旗叶',sheath:'叶鞘'};
const indexOf=(id,key)=>schedules[id].stages.findIndex(s=>s.key===key);
const botany=id=>crops[id].source?.doc||'https://forages.oregonstate.edu/regrowth/how-does-grass-grow/grass-structures';
export function taskRows(){
 const rows=[['类别','作物','题号','观察阶段','问题','提示','答案','分期范围','分期依据','分期原文','植物资料','通识 · 营养器官','通识 · 繁殖器官']];
 groups.forEach((group,i)=>group.forEach(id=>plantTasks[id].forEach(([key,part,q,hint],n)=>{
   const s=criterion(id,indexOf(id,key));
   rows.push([categories[i],crops[id].name,n+1,s.label,q,hint,wheat[part]||part,s.section,s.citation,s.url,botany(id),
    'https://extension.oregonstate.edu/gardening/techniques/vegetative-plant-parts',
    'https://extension.oregonstate.edu/gardening/techniques/reproductive-plant-parts']);
 })));
 return rows;
}

export const pollenTasks=[
 ['flower','花药','雄花的哪里产生花粉？','看下方只有细花梗的花，找花心里橙黄色的部分。'],
 ['flower','柱头','蜜蜂带来花粉，落在哪里才算传粉？','找到下方像小瓜的雌花，再看花心。'],
 ['flower','子房','花还开着，哪里已经像个小瓜？','转到侧面，看雌花和花梗之间。'],
 ['young','果实','坐果后，哪一部分由子房发育而来？','沿着果柄找膨大的幼瓜。']
];
export const hasPair=id=>id==='cucumber'||id==='pumpkin';
export const pollenSource=id=>'https://extension.umd.edu/resource/growing-'+(id==='cucumber'?'cucumbers':'pumpkins')+'-home-garden';

// The activity lives across model reloads. Only a deliberate answer advances it.
export function plantHunt(change,reset){
 const el=id=>document.getElementById(id);
 const entry=el('plantFind'),box=document.createElement('section');
 const pollenButton=document.createElement('button');
 pollenButton.id='pollenFind';pollenButton.hidden=true;pollenButton.textContent='传粉观察';
 entry.before(pollenButton);
 box.id='hunt';
 box.setAttribute('aria-label','模型找一找');
 box.innerHTML=`<div class="prompt"><strong></strong><button id="stopFind">退出</button></div>
 <p role="status"></p><div class="findActions"><button id="jumpPhase"></button>
 <button id="clue">提示</button><button id="retryView">看全貌</button>
 <button id="goNext">下一题 →</button><a id="visit"></a><button id="again">再来一次</button></div>`;
 const get=s=>box.querySelector(s);
 const info=get('p'),clue=get('#clue'),forward=get('#goNext'),visit=get('#visit'),jump=get('#jumpPhase'),again=get('#again'),all=get('#retryView');
 const saved=new Map();
 let crop,phase,parts,state,enabled,pollen,needReveal=false;
 const tasks=()=>pollen?pollenTasks:plantTasks[crop];
 function mode(kind){
   pollen=kind==='pollen'&&hasPair(crop);
   enabled=pollen||kind==='1';
   entry.hidden=enabled;
   pollenButton.hidden=enabled||!hasPair(crop);
   const id=pollen?crop+'-pollen':crop;
   if(!saved.has(id))saved.set(id,{n:0,result:''});
   state=saved.get(id);
 }
 function place(){
   if(enabled)(document.body.classList.contains('expanded')?el('view'):document.querySelector('.visuals')).prepend(box);
 }
 function prompt(){
   const list=tasks();
   const [stage,,question,hint]=list[state.n];
   const target=indexOf(crop,stage),label=schedules[crop].stages[target].label;
   const onStage=phase===target,done=!!state.result,last=state.n===list.length-1;
   get('strong').textContent=`${state.n+1} / ${list.length}　${label} · ${question}`;
   info.textContent=state.result||(onStage?'点模型或部位名称作答。':'拖动滑轨，回到「'+label+'」。');
   jump.textContent='去'+label;
   jump.hidden=onStage;
   jump.onclick=()=>change(target);
   all.hidden=true;
   clue.hidden=done||!onStage;
   clue.onclick=()=>{info.textContent=hint};
   forward.hidden=!done||last;
   again.hidden=visit.hidden=!done||!last;
   if(done&&last){
     const next=crop==='wheat';
     visit.href=next?document.querySelector('header a[href*="acilities"]').getAttribute('href')+'?find=1#solar':
       document.querySelector('header a.brand').getAttribute('href')+'#plots-'+crop;
     visit.textContent=next?'接着找 · 日光温室 →':'看四田 →';
   }
 }
 function reveal(){
   if(box.isConnected&&!document.body.classList.contains('expanded')&&box.getBoundingClientRect().top<0)
     box.scrollIntoView({block:'start'});
 }
 function move(n){
   state.n=n;state.result='';
   const target=indexOf(crop,tasks()[n][0]);
   if(target!==phase){needReveal=true;change(target)}
   else {reset();prompt()}
   reveal();
 }
 function toggle(on,kind='1'){
   const url=new URL(location.href);
   if(on)url.searchParams.set('find',kind);
   else url.searchParams.delete('find');
   history.replaceState(null,'',url);
   const trigger=pollen?pollenButton:entry;
   mode(on?kind:null);
   if(on){
     if(pollen){
       const step=indexOf(crop,tasks()[state.n][0]);
       if(step!==phase){needReveal=true;change(step);return}
     }
     reset();place();prompt();
     if(!document.body.classList.contains('expanded'))box.scrollIntoView({block:'nearest'});
   }
   else{box.remove();reset();trigger.focus({preventScroll:true})}
 }
 all.onclick=()=>{reset();all.hidden=true};
 forward.onclick=()=>move(state.n+1);
 again.onclick=()=>move(0);
 entry.onclick=()=>toggle(true);
 pollenButton.onclick=()=>toggle(true,'pollen');
 get('#stopFind').onclick=()=>toggle(false);
 function bind(id,i,labels){
   crop=id;phase=i;parts=labels;
   mode(new URLSearchParams(location.search).get('find'));
   if(!enabled){needReveal=false;box.remove();return}
   place();prompt();
   if(needReveal){needReveal=false;reveal()}
 }
 function answer(key){
   if(!enabled||state.result)return;
   const [stage,target,,hint]=tasks()[state.n];
   if(phase!==indexOf(crop,stage))return;
   const part=parts[key];
   if(!part){info.textContent='没有点到部位。放大一点再试。';reveal();return false}
   if(key!==target){all.hidden=false;info.textContent='这里是'+part.name+'。'+hint;reveal();return false}
   state.result='找到了！'+part.name+'。'+part.info;
   if(pollen&&key==='柱头')state.result='花药 → 柱头。花粉落在柱头上，完成了传粉。传粉后不一定能受精。';
   if(pollen&&key==='果实')state.result='找到了幼瓜！子房能发育成果实。'+(crop==='cucumber'?'有的黄瓜品种不经传粉也能结果。':'只有雄花的花梗上不会长出瓜。');
   prompt();reveal();
 }
 function explained(key){
   if(!enabled||!state.result)return false;
   const [stop,part]=tasks()[state.n];
   return part===key&&phase===indexOf(crop,stop);
 }
 function wait(){
   enabled=false;box.remove();
   entry.hidden=false;pollenButton.hidden=true;
 }
 return {place,bind,answer,explained,wait};
}

