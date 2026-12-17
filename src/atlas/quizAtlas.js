import {cards} from './quizCards.js';
import {markup,startQuiz} from './quizUI.js';
import {plantTasks} from './plantTasks.js';
import {schedules} from './stages.js';

// Use a question whose target is available at this exact model stage.
export const steps={rice:0,wheat:2,maize:0,rapeseed:0,cotton:2,soybean:2,eggplant:2,tomato:2,strawberry:2,cucumber:0};
export function mountQuiz(current,inspect){
 const dialog=document.createElement('dialog');
 dialog.id='quizModal';dialog.setAttribute('aria-label','田间辨一辨');
 const host=document.createElement('div');
 dialog.append(host);document.body.append(dialog);
 const root=host.attachShadow({mode:'open'});
 const entry=document.querySelector('#quizStart'),stage=document.querySelector('#stage');
 const guide=document.createElement('div'),resume=document.createElement('button');
 guide.id='quizGuide';guide.hidden=true;stage.after(guide);
 resume.id='quizResume';resume.textContent='回到答题';
 let focus;
 function look(id){
   focus=root.querySelector('#inspect');
   dialog.close();
   document.querySelector('#stopFind')?.click();
   const [key,,question]=plantTasks[id][steps[id]];
   const label=schedules[id].stages.find(s=>s.key===key).label;
   inspect(id,key);
   guide.replaceChildren(label+' · '+question,resume);
   guide.hidden=false;entry.hidden=true;
   resume.focus({preventScroll:true});
   stage.scrollIntoView({block:'center'});
 }
 function open(){
   guide.hidden=true;entry.hidden=false;
   dialog.showModal();
   if(!root.firstChild){
     root.innerHTML=markup;
     root.querySelector('#close').onclick=()=>dialog.close();
     const first=cards.findIndex(c=>c.id===current());
     const round=first>0?[...cards.slice(first),...cards.slice(0,first)]:cards;
     startQuiz(root,round,look);
     entry.textContent='继续答题';
   }else (focus?.isConnected?focus:root.querySelector('h1')).focus();
 }
 root.addEventListener('focusin',()=>{focus=root.activeElement});
 entry.onclick=resume.onclick=open;
 return ()=>{guide.hidden=true;entry.hidden=false};
}
