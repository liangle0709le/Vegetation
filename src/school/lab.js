import {csvFile,by,mount,options,formText,link,esc} from './common.js';
import {makeDraft,draft,put,notebook,showNote,addEvidence} from './notebook.js';
import {fieldGrid} from './fieldGrid.js';
import {plotView} from './plotView.js';
import {modes,plan,simulate,cropName} from './virtual.js';
import {categories,groups} from '../atlas/directory.js';
import {criterion} from '../atlas/criteria.js';
import './virtual.css';
import {tracks,trackRows,previous,previousRows} from './fieldTracks.js';
import {settings,sourceRows} from './fieldStudies.js';

const letters=[...'ABCD'];
export function lab(route='heat'){
 const [request,crop]=route.split('-');
 const mode=Object.hasOwn(modes,request)?request:'heat';
 const tracking=mode==='track',study=tracking||mode==='study';
 const target=study&&modes[mode].ids.includes(crop)?crop:modes[mode].ids[0];
 const m=tracking?{...modes.track,...tracks[target]}:study?{...modes.study,...settings(target)}:modes[mode];
 const key='sim-'+mode+(study?'-'+target:'');
 const d=draft(key)||makeDraft(key,plan(mode,target));
 // Old treatment indices belong to a different paper. Keep saved observations.
 if(tracking&&previous[target]&&d.trackSource!==m.url+'|'+m.label){
   d.config=plan(mode,target);
   d.trackSource=m.url+'|'+m.label;
 }
 try{if(d.config.mode!==mode||study&&d.config.id!==target)throw Error();simulate(d.config)}catch{d.config=plan(mode,target)}
 if(crop&&m.ids.includes(crop)&&d.config.id!==crop)d.config=plan(mode,crop);
 let c=d.config,state,timer;
 const loading=import('./farm.js').catch(()=>null);
 mount('lab',`<section class="virtual">
 <div class="simHead"><h1>自主实验室</h1><div class="simTypes" aria-label="选择实验">
 ${['heat','sow','seed','density','light','track','study','shape'].map(k=>[k,modes[k]]).map(([k,v])=>`<a href="#lab-${k}${study&&k!==mode&&['study','track'].includes(k)&&modes[k].ids.includes(target)?'-'+target:''}" ${k===mode?'aria-current="page"':''}>${v.label}</a>`).join('')}</div></div>
 <div class="simIntro"><h2>${m.title}</h2><span>${m.kind}</span></div>
 <div id="challenge" class="simGrid">
 <div id="farm">
 <div class="simTop"><b>四田对照</b><small>点田放大 · 拖动旋转</small><button id="allFarm">四田全景</button></div>
 ${fieldGrid}<div id="plotLoad" role="status">正在准备三维农田…</div><button id="retryLesson" hidden>重新加载</button><small id="farmError"></small>
 <div class="simClock"><button id="runTime">播放</button><button id="dayBack" aria-label="上一步">−</button><input type="range" min="0" id="labTime" aria-label="四田共同进度"><button id="dayNext" aria-label="下一步">＋</button><output id="nowTime"></output></div>
 ${tracking?'<div class="timeStops" id="timeStops"></div>':''}
 <div class="simEnds"><button id="rewind">回到起点</button><button id="jumpEnd">看到最后 →</button></div>
 </div>
 <div class="simDesk">
 <div class="simLine"><h3><i>1</i>${mode==='shape'?'选起始阶段':'只改'+m.label}</h3><label>作物 <select id="labCrop">${groups.map((g,i)=>`<optgroup label="${categories[i]}">${options(g.map(v=>[v,cropName(v)]),c.id)}</optgroup>`).join('')}</select></label></div>
 <p>${m.fixed}${tracking?' 滑轨每格是一个记录节点。':''}</p><small class="cropTip">${mode==='shape'?'<a id="conditionLink">换条件看这株作物 →</a>':'可选 40 种作物。点“实测回放”看各期记录。'}</small>
 <div class="simPicks">${letters.map((v,i)=>`<label>${v} 田<select id="treat${i}" aria-label="${v}田${m.label}"></select></label>`).join('')}</div>
 <div class="simTools"><button id="copyA">全部同 A</button><button id="resetLab">恢复示例</button></div>
 <h3><i>2</i>${mode==='shape'?'拖动进度，比形态':mode==='density'?'拖到成熟，比一比收成':study&&!tracking&&!m.clock?'点「看到最后」，比结果':'拖动时间，看四田变化'}</h3>
 <p id="compareTip" role="status"></p>
 <div id="simBars"></div>
 <button id="saveSim" class="startHere">记下这次对照 ＋</button><span id="simSaved" role="status"></span>
 </div></div>
 <details class="simMethod"><summary>${study?'看文献和适用范围':'这些变化是怎么算的？'}</summary><p>${m.explain}</p><p id="stageSource"></p><div id="simCitation"></div>
 <small>${m.visual?m.visual:m.crowns?'生菜按同期平均株高和冠幅绘制。':m.scale?'模型大小对应所比较的长度，叶、花、果只作示意。':tracking&&m.unit&&!m.event&&!m.height&&!['lily','cosmos','daisy','daffodil'].includes(target)?'田边量柱按数值比例绘制，植株只示意观察部位。':m.height?'结果按平均株高比例绘制。':'模型只示意生育阶段，不代表实测株高、株距或逐日变化。'}</small></details>
 <section class="simWrite"><h3><i>3</i>看看结果和猜想一样吗？</h3>
 ${formText('我的猜想','guess',d.guess,'我只改变了'+m.label+'，我猜……',1)}
 ${notebook()}</section>
 </section>`,'自主实验室');
 if(study){
   const button=document.createElement('button');
   button.textContent=tracking?'下载 40 种作物的观测记录':'下载 29 种作物的文献对照表';
   button.onclick=()=>tracking?csvFile('四田观测记录.csv',trackRows()):csvFile('四田文献对照.csv',sourceRows());
   by('simCitation').after(button);
   if(tracking&&previous[target]){
     const more=document.createElement('button');
     more.textContent='下载补充观测记录';
     more.onclick=()=>csvFile('补充观测-'+target+'.csv',previousRows(target));
     button.after(more);
   }
 }
 const view=plotView(by('farm'),loading);
 const save=()=>put(key,d);
 function stop(){clearInterval(timer);timer=null;by('runTime').textContent='播放'}
 function show(){
   state=simulate(c);c.at=state.t;
   const {scores,beds,max,t,time,metric}=state;
   view.update(beds);
   if(tracking){
     by('labTime').setAttribute('aria-valuetext',time);
     by('timeStops').querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===t)));
   }
   by('labTime').max=max;by('labTime').value=t;by('nowTime').textContent=time;
   if(tracking){
     const strip=by('timeStops'),active=strip.children[t];
     strip.scrollLeft=active.offsetLeft-(strip.clientWidth-active.offsetWidth)/2;
   }
   by('dayBack').disabled=t===0;by('dayNext').disabled=t===max;
   by('stageSource').textContent=state.note?'Dommitzsch 站 · 播种后的间隔（天） · '+state.note:'';
   const top=tracking?state.top:study?(m.unit==='%'?100:Math.max(...m.rows.map(r=>Number(r[1])||1))):mode==='heat'?2350:mode==='light'?2:mode==='shape'?state.max+1:Math.max(1,...scores);
   const same=new Set(c.values).size===1;
   by('compareTip').textContent=(m.hints?.[t]||'')+(same?'四田条件一样。只改 B 田，再和 A 田比较。':
     study?state.tip:mode==='shape'?'看叶、花和果实。点田放大，找一处变化。':mode==='heat'?'看绿条。热量攒到 2350，玉米就进入成熟期。':
     mode==='density'&&t<max?'先数每穴有几株。拖到成熟，看看哪块田每穴收得更多。':
     mode==='seed'?'幼苗表示已经出苗。空田上的黄点代表播下的种子。':
     mode==='light'?'每块田有两个位置。到达初花日，才显示开花的油菜。':
     mode==='sow'?'黄点代表种子。对照播后天数，看看哪块田先进入下一阶段。':'比较每穴和平均每株的收成，排名一样吗？');
   by('simBars').innerHTML=`<b>${metric}</b>`+beds.map((b,i)=>`<div><b>${letters[i]}</b><span><i style="width:${Math.min(100,100*(scores[i]??0)/top)}%"></i></span><strong>${study?esc(b.answer):scores[i]===null?(mode==='sow'?'未播种':mode==='density'?'待收获':'待出苗'):scores[i]+' '+m.unit}</strong><small>${esc(b.detail)}</small></div>`).join('');
   if(study){
     by('simCitation').innerHTML=link(m.url,m.credit)+(m.extraLinks||[]).map(([url,name])=>'　'+link(url,name)).join('')+'　'+link(criterion(c.id,Math.max(0,m.end)).url,'图鉴分期依据');
     by('simBars').classList.toggle('words',!m.unit);
     by('farm').querySelectorAll('.beds button').forEach((btn,i)=>{
       btn.classList.toggle('reading',scores[i]!=null);
       btn.style.setProperty('--reading',100*scores[i]/top+'%');
     });
   }
   if(mode==='shape')by('simCitation').innerHTML=beds.map((b,i)=>link(criterion(c.id,b.index).url,letters[i]+' 田 · '+b.stage)).join('　');
   by('simSaved').textContent='';
   if(t===max)stop();
 }
 function setup(){
   stop();view.focus(-1);
   if(tracking){
     by('timeStops').replaceChildren(...m.times.map((v,i)=>{
       const btn=document.createElement('button');
       btn.textContent=m.event?v+'天':v;
       btn.onclick=()=>seek(i);
       return btn;
     }));
   }
   const list=m.options(c.id);
   by('labCrop').value=c.id;
   if(!tracking)by('challenge').closest('.virtual').querySelector('.simTypes a[href^="#lab-track"]').href='#lab-track-'+c.id;
   if(mode==='shape')by('conditionLink').href='#lab-track-'+c.id;

   letters.forEach((_,i)=>{
     const select=by('treat'+i);
     select.innerHTML=options(list,c.values[i]);
     select.onchange=()=>{stop();c.values[i]=+select.value;view.focus(-1);show();save()};
   });
   by('simCitation').innerHTML=link(m.source(c.id),m.credit);
   show();
 }
 function seek(at){stop();c.at=at;show();save()}
 by('labCrop').onchange=e=>{
   const id=e.target.value;
   const next=m.ids.includes(id)?mode:'track';
   if(next!==mode||study){location.hash='lab-'+next+'-'+id;return}
   c=d.config=plan(mode,id);
   history.replaceState(history.state,'','#lab-'+mode+'-'+id);
   setup();save();
 };
 by('resetLab').onclick=()=>{c=d.config=plan(mode,c.id);setup();save()};
 by('copyA').onclick=()=>{c.values.fill(c.values[0]);setup();save()};
 by('dayBack').onclick=()=>seek(c.at-1);
 by('dayNext').onclick=()=>seek(c.at+1);
 by('labTime').oninput=e=>seek(+e.target.value);
 by('rewind').onclick=()=>seek(0);
 by('jumpEnd').onclick=()=>seek(state.max);
 by('runTime').onclick=()=>{
   if(timer){stop();save();return}
   if(c.at===state.max)seek(0);
   by('runTime').textContent='暂停';
   timer=setInterval(()=>{c.at+=Math.max(1,Math.round(state.max/100));show();save()},mode==='density'||mode==='shape'||study&&!m.clock?1250:165);
 };
 by('saveSim').onclick=()=>{
   stop();addEvidence(d,state.evidence);
   by('simSaved').textContent=by('saved').textContent;
 };
 setup();showNote(d);
 return ()=>{clearInterval(timer);view.dispose()};
}
