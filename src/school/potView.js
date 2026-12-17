import {by,options,esc,link,links} from './common.js';
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
import {cropKey,stagesFor,pairNote,lettuceGuide,leafCheck} from './potStages.js';
import './potView.css';

const letters='ABCD';
export function potView(root,f,update){
 const groups=Array.from({length:f.count},(_,i)=>i);
 let view,loading=false,stopped=false,models=[],crop,day;
 root.innerHTML=`<div class="row wrap"><h3>当天的样子</h3><b id="potDay"></b></div>
 <p id="potHelp" class="muted"></p>
 <div id="potContent">
 <small id="potInterval"></small>
 <div class="potSeek"><button id="earlier">上次</button><input id="potTime" aria-label="切换观察日" type="range" min="0" step="1"><button id="later">下次</button></div>
 <div class="potLayout">
 <div id="potModels">
  <div class="beds">${groups.map(i=>`<button type="button" disabled><canvas></canvas><span>${letters[i]} 组</span></button>`).join('')}</div>
  <div class="actions"><button id="allFarm">看全部</button><small>点图放大 · 左右拖动旋转</small></div>
  <small id="farmError" role="status"></small><button id="retryPots" hidden>重试</button>
 </div>
 <div>
 <div id="potChoices">${groups.map(i=>`<div><label for="phase${i}"><b>${letters[i]} 组</b> <small id="read${i}"></small></label>
   <select id="phase${i}" aria-label="${letters[i]} 组观察形态"></select><small id="cue${i}"></small></div>`).join('')}</div>
 <small id="lettuceGuide" hidden></small>
 <details id="potSources"><summary>怎样辨认？</summary><div></div></details>
 <div id="shapeNote" role="status"></div>
 </div></div></div>`;
 const buttons=[...root.querySelectorAll('.beds button')];
 const modelRoot=by('potModels');
 const time=by('potTime');
 async function load(){
   if(view||loading||stopped)return;
   loading=true;
   const status=by('farmError');
   by('retryPots').hidden=true;status.textContent='正在加载模型…';
   try{
     const {createBeds}=await import('./farm.js');
     if(stopped||!models.length)return;
     view=createBeds(modelRoot,null,{single:true});
     status.textContent='';
     view.update(models);
   }catch{
     if(!stopped){
       view?.dispose();view=null;
       status.textContent='模型暂不可用，仍可填写记录。';by('retryPots').hidden=false;
     }
   }finally{loading=false}
 }
 by('retryPots').onclick=load;
 groups.forEach(i=>{
   by('phase'+i).onchange=e=>{
     const row=f.rows.find(r=>+r.day===f.selected);
     if(!row||!crop)return;
     row.stages??=Array(f.count).fill('');
     row.stages[i]=e.target.value;
     if(!row.stages.some(Boolean))delete row.stages;
     update();
   };
 });
 function sync(rows,r,unit,error){
   const id=cropKey(f.crop);
   const reason=!id?'图鉴里还没有这种作物。照常记录读数即可。':error?'检查上方记录后再选形态。':!r?'填好第几天，就能对照图鉴记录各组形态。':'';
   by('potContent').hidden=!!reason;
   by('potDay').textContent=reason?'':f.crop.trim()+' · 第 '+r.day+' 天';
   by('potHelp').textContent=reason||'对照实物选形态，不确定就留空。株高和叶数看实测。';
   if(reason){
     if(view){view.dispose();view=null}
     models=[];day=null;
     return '';
   }
   const pos=rows.indexOf(r);
   by('potInterval').textContent='第 '+(pos+1)+' / '+rows.length+' 次观察'+(pos?' · 距上次 '+(r.day-rows[pos-1].day)+' 天':'');
   const go=i=>{f.selected=rows[i].day;update()};
   time.max=rows.length-1;time.value=pos;time.disabled=rows.length<2;
   time.setAttribute('aria-valuetext','第 '+r.day+' 天');
   time.oninput=()=>go(+time.value);
   by('earlier').disabled=pos===0;by('later').disabled=pos===rows.length-1;
   by('earlier').onclick=()=>go(pos-1);by('later').onclick=()=>go(pos+1);
   const stages=stagesFor(f,r.day);
   if(crop!==id){
     by('lettuceGuide').hidden=id!=='lettuce';
     by('lettuceGuide').textContent=id==='lettuce'?lettuceGuide:'';
     const steps=schedules[id].stages.map((_,i)=>criterion(id,i));
     const list=options([['','未记录'],...steps.map(s=>[s.key,s.label])],'');
     for(const i of groups)by('phase'+i).innerHTML=list;
     by('potSources').querySelector('div').innerHTML=steps.map(s=>`<p><b>${s.label}</b> · ${s.note} ${link(s.url,s.citation)}</p>`).join('')+
       `<a href="${links.atlas}#${id}">看${esc(f.crop.trim())}图鉴 →</a>`;
   }
   const empty=stages.every(s=>!s);
   modelRoot.hidden=empty;
   by('potContent').classList.toggle('noModel',empty);
   models=groups.map(i=>{
     const stage=stages[i],v=r.values[i];
     by('phase'+i).value=stage?.key??'';
     by('read'+i).textContent=v===null?'未测':v+' '+unit;
     const hint=leafCheck(id,f.metric,stage,v);
     by('cue'+i).textContent=hint||stage?.note||'';
     by('cue'+i).classList.toggle('recheck',!!hint);
     buttons[i].disabled=!stage;
     buttons[i].classList.toggle('unknown',!stage);
     return {id,index:stage?.index??-1,label:stage?.label??'未记录'};
   });
   if(view){
     const lostFocus=buttons.some(b=>b.disabled&&!b.hidden)&&buttons.some(b=>b.hidden);
     view.update(models,day!==r.day||crop!==id||lostFocus);
   }else if(!empty)load();
   day=r.day;crop=id;
   const note=f.pair[0]===f.pair[1]?'':pairNote(stages,r.values,...f.pair);
   by('shapeNote').textContent=note;
   return note;
 }
 return {sync,dispose(){stopped=true;view?.dispose()}};
}
