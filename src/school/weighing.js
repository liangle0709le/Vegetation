import {by} from './common.js';
import {dates,format,group,weighPair} from './lettuceData.js';

// Projected HTML buttons stay keyboard accessible in both rendering paths.
export function weighing(config,record){
 const panel=by('weighPanel'),pins=by('samplePins'),toggle=by('pinToggle');
 function labels(visible){
   pins.hidden=!visible;
   toggle.textContent=visible?'隐藏编号':'显示编号';
   toggle.setAttribute('aria-pressed',String(visible));
 }
 toggle.onclick=()=>labels(pins.hidden);
 let identity,rows=[],room,week,chosen=[],guess=null;
 function draw(){
   for(const [i,pin] of [...pins.children].entries()){
     pin.setAttribute('aria-pressed',String(chosen.includes(rows[i])));
   }
   const complete=chosen.length===2;
   const outcome=complete&&guess!==null?weighPair(room,week,chosen.map(r=>r[0]),guess):null;
   const cards=chosen.map(r=>`<span><b>${r[3]}</b> ${format(r[4])} 厘米${outcome?' · '+format(r[5])+' 克':''}</span>`).join('');
   panel.innerHTML=`<div class="weighTitle"><strong>${room} 室 · ${complete?'比冠幅和鲜重':chosen.length?'再选一株':'点两个编号'}</strong>
    <button id="newPair">重选</button></div>
    ${chosen.length?'<div class="weighValues">'+cards+'</div>':'<small>先看冠幅，猜哪株更重，再查当天的称重记录。</small>'}
    <div id="weighAction" role="status">${outcome?
    `<strong>${outcome.correct?'猜对了。':'看差值。'}${outcome.result}</strong>${outcome.inference}
     <div class="actions"><button class="primary" id="weighSave">记下这两株 ＋</button><small id="weighNote">只比较同日同室的两株。</small></div>`:
    complete?`<div class="actions"><b>猜一猜</b>${[chosen[0][3]+' 更重',chosen[1][3]+' 更重','一样重'].map((s,i)=>`<button data-weigh="${i}">${s}</button>`).join('')}</div>`:''}</div>`;
   by('newPair').onclick=()=>{labels(true);select([]);pins.firstElementChild?.focus({preventScroll:true})};
   for(const b of panel.querySelectorAll('[data-weigh]'))b.onclick=()=>{
     guess=+b.dataset.weigh;draw();by('weighSave').focus({preventScroll:true});
   };
   if(outcome)by('weighSave').onclick=e=>{
     record(outcome.note);
     by('weighNote').textContent=by('saved').textContent;
     e.currentTarget.disabled=true;
   };
 }
 function select(pair){chosen=pair;guess=null;draw()}
 function show(focus,points){
   const next=focus<0?'':focus+'/'+config.rooms[focus]+'/'+config.week;
   if(next!==identity){
     identity=next;
     room=config.rooms[focus];week=config.week;
     rows=focus<0?[]:group(room,week).samples;
     panel.hidden=toggle.hidden=!rows.length;
     labels(!!rows.length);
     panel.replaceChildren();pins.replaceChildren();
     if(!rows.length)return;
     rows.forEach(r=>{
       const pin=document.createElement('button');
       pin.type='button';pin.textContent=r[3];pin.dataset.sample=r[3];
       pin.setAttribute('aria-label',dates[week]+' '+room+' 室 '+r[3]+' 冠幅 '+format(r[4])+' 厘米');
       pin.onclick=()=>select(chosen.includes(r)?chosen.filter(v=>v!==r):[...chosen.slice(-1),r]);
       pins.append(pin);
     });
     select([]);
   }
   // Keep the selected plants, the prediction and focus during camera motion.
   points.forEach(([x,y],i)=>{
     const pin=pins.children[i];
     pin.style.left=(x*100)+'%';pin.style.top=(y*100)+'%';
   });
 }
 show.selectPair=(a,b)=>{
   const pair=[a,b].map(tag=>rows.find(r=>r[3]===tag));
   if(pair.every(Boolean)){labels(true);select(pair)}
 };
 return show;
}
