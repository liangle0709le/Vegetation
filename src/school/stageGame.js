import {questions} from './stageQuestions.js';
import {labels} from '../atlas/directory.js';
import {by,link,links} from './common.js';

const letters=[...'ABCD'];
export const gamePanel=`<section id="stageGame" hidden>
 <div class="row wrap"><span class="eyebrow" id="stageRound"></span><button id="endStages">回到对照</button></div>
 <h2 tabindex="-1" id="stageQuestion"></h2>
 <div class="chips">${letters.map((l,i)=>`<button data-bed-answer="${i}">${l} 田</button>`).join('')}</div>
 <p id="stageFeedback" role="status"></p>
 <div class="actions"><button class="primary" id="nextStageRound" hidden>下一题</button><button id="stageHint">看提示</button></div>
 <details id="stageWords"><summary>用文字观察四块田</summary><div></div></details>
</section>`;

export function bindStageGame(view,{stop,render}){
 const game=by('stageGame'),start=by('playStages'),feedback=by('stageFeedback');
 const buttons=Array.from(game.querySelectorAll('[data-bed-answer]'));
 const next=by('nextStageRound'),hint=by('stageHint');
 let rounds,number;
 function toggle(active){
   for(const el of [start,by('plotControls'),by('plotExtras')])el.hidden=active;
   by('species').disabled=active;
   game.hidden=!active;
   if(active)by('stationLink').hidden=true;
 }
 function draw(reveal){
   const {fields}=rounds[number];
   view.update(fields.map(({id,index,label})=>({id,index,label:reveal?label:labels[id]})));
   view.focus(-1);
 }
 function ask(){
   const {target,fields}=rounds[number];
   by('stageRound').textContent=labels[target.id]+' · '+(number+1)+' / '+rounds.length;
   by('stageQuestion').textContent=`哪块田展示了“${target.label}”？`;
   feedback.textContent='';
   next.hidden=true;
   hint.hidden=false;
   buttons.forEach(b=>{b.disabled=false});
   by('stageWords').open=false;
   by('stageWords').querySelector('div').innerHTML=fields.map((f,i)=>`<p>${letters[i]} 田 · ${f.note}</p>`).join('');
   draw(false);
   by('stageQuestion').focus({preventScroll:true});
   by('farm').scrollIntoView({block:'start'});
 }
 function play(){
   stop();
   rounds=questions(by('species').value);
   number=0;
   toggle(true);
   ask();
 }
 start.onclick=play;
 hint.onclick=()=>{feedback.textContent='找一找，'+rounds[number].target.note+'。'};
 buttons.forEach((b,i)=>b.onclick=()=>{
   const {answer,fields,target}=rounds[number],choice=fields[i];
   if(i!==answer){
     feedback.textContent=`${letters[i]} 田是“${choice.label}”，${choice.note}。再找找看。`;
     return;
   }
   draw(true);
   buttons.forEach(button=>{button.disabled=true});
   const done=number===rounds.length-1;
   feedback.innerHTML=`对了，${letters[i]} 田是“${target.label}”。${target.note}。<br>${link(target.url,target.citation)} · ${link(links.atlas+'?stage='+target.key+'#'+target.id,'看单株')}`;
   next.textContent=done?'再来一轮':'下一题';
   next.hidden=false;
   hint.hidden=true;
   next.focus({preventScroll:true});
 });
 next.onclick=()=>{if(++number===rounds.length)play();else ask()};
 by('endStages').onclick=()=>{
   toggle(false);
   render();
   view.focus(-1);
   start.focus();
 };
}
