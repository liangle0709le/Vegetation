import {stories} from './termStories.js';
import {names,fields,crops,prompts,season,period,observation,date,annualTable,citations,compareTerm} from './almanac.js';
import {criterion} from './criteria.js';
import {landscape} from './landscape.js';

const el=id=>document.getElementById(id);
const dial=el('dial'), circle=el('terms'), cases=el('cases');
const calendar=fields.map(season);
let index,site,order;
const button=(root,label,action)=>{
 const b=document.createElement('button');
 b.textContent=label;
 b.type='button';
 b.onclick=action;
 root.append(b);
 return b;
};
function mark(root,n){
 [...root.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
}
fields.forEach(({site:place,year},n)=>button(cases,place+' · '+year,()=>select(n,index)));
names.forEach((name,i)=>{
 const a=i*Math.PI/12;
 const b=button(circle,name,()=>select(site,i));
 b.style.left=50+42.1*Math.sin(a)+'%';
 b.style.top=50-42.1*Math.cos(a)+'%';
});
function advance(delta){
 const to=(index+delta+24)%24;
 select(site,to);
 if(circle.contains(document.activeElement))circle.children[to].focus({preventScroll:true});
}
el('prev').onclick=()=>advance(-1);
el('next').onclick=()=>advance(1);
dial.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();advance(e.key==='ArrowRight'?1:-1);
 }
};
// Handle ring gestures here so a swipe cannot suppress the next tap on a page link.
circle.addEventListener('touchstart',e=>{
 if(e.touches.length===1&&e.cancelable)e.preventDefault();
},{passive:false});
let dragging=false;
function track(e){
 const box=dial.getBoundingClientRect();
 const x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5;
 if(Math.hypot(x,y)<.32)return;
 const i=(Math.round(Math.atan2(x,-y)*12/Math.PI)+24)%24;
 if(i!==index)select(site,i);
}
dial.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('#art'))return;
 dragging=true;dial.setPointerCapture(e.pointerId);track(e);
};
dial.onpointermove=e=>{if(dragging&&e.isPrimary)track(e)};
dial.onlostpointercapture=()=>{dragging=false};
const atlasLink=el('model').getAttribute('href');
const schoolLink=el('compareYear').getAttribute('href');
const line=el('line');
const actions=Array.from({length:4},(_,j)=>button(line,'',()=>{
 select(site,calendar[site].steps[j].term,j);
 if(dial.getBoundingClientRect().top<0)dial.scrollIntoView({block:'start'});
}));
function locationKey(){return [site,index,...(order==null?[]:[order])].join('-')}
function showDates(){
 const pair=compareTerm(fields[site].year,index);
 const {year,otherYear,start,other,difference}=pair;
 const choices=el('dateOptions');
 el('dateQuestion').textContent=names[index]+'在哪一年的公历日期更早？';
 choices.replaceChildren();
 el('dateResult').textContent='';
 for(const [id,y] of [['recordTable',year],['referenceTable',otherYear]]){
   const a=el(id);a.href=annualTable(y);a.textContent=y+' ↗';
 }
 const correct=difference>0?0:difference<0?1:2;
 const result=difference===0?'两年的月日相同。':(correct?otherYear:year)+' 年早 '+Math.abs(difference)+' 天。';
 const options=[date(start,true),date(other,true),'同月同日'];
 options.forEach((label,i)=>button(choices,label,()=>{
   mark(choices,i);
   choices.dataset.pass=String(i===correct);
   el('dateResult').textContent=i===correct?result:'只比月、日，先不看年份。';
 }));
}
function render(){
 const cal=calendar[site],field=fields[site],p=period(cal,index,order);
 const [stage,action,fact]=observation(p,index);
 mark(cases,site);mark(circle,index);
 showDates();
 const seasonName='春夏秋冬'[Math.floor(index/6)];
 el('term').textContent=names[index];
 el('day').textContent=seasonName+' · '+date(p.start)+'起';
 el('scene').innerHTML=landscape(index,p.crop,stage==='full'||stage==='fill');
 el('scene').setAttribute('aria-label',p.grain+'田示意图');
 el('termName').textContent=names[index];
 el('range').textContent=date(p.start,true)+' — '+date(p.end,index===21);
 el('meaning').textContent=stories[names[index]];
 el('fieldName').textContent=field.site+' · '+field.year+' 年';
 el('caseNote').textContent=field.year+' 年，'+field.site+'的这块试验田收了小麦和'+crops[cal.summer]+'。其他地方、其他年份的播收时间可能不同。';

 el('example').textContent=p.chosen?p.chosen.label+' · 示例':'形态示例';
 el('compareYear').href=schoolLink+'#year'+(p.chosen?'-'+site+'-'+p.chosen.order:'');
 const [harvest,plant,reap,sow,last]=cal.events;
 const summer=crops[cal.summer],rice=cal.summer==='rice';
 const active=p.chosen?Math.ceil(p.chosen.order/2):Math.floor(p.count/2);
 const sequence=['wheat',cal.summer,'wheat'];
 const next=[
   date(plant)+(rice?'插秧，种水稻':'播夏玉米')+'，和收小麦相隔 '+(plant-harvest)+' 天。',
   date(reap)+'收'+summer+'，隔了 '+(sow-reap)+' 天，'+date(sow)+'又播下小麦。',
   '这茬小麦在'+date(last,true)+'收获。再种什么，这份记录没写。'
 ];
 el('following').textContent=next[active];
 const tasks=[
   date(harvest)+'，农民收割了这块田里的小麦。',
   date(plant)+(rice?'，把育好的水稻秧苗移到田里，这就叫插秧。':'，农民在收过小麦的田里播下玉米种子。'),
   date(reap)+'，农民收获了'+summer+'。',
   date(sow)+'，农民播下小麦。麦苗要在田里过冬。'
 ];
 const info=p.chosen?tasks[p.chosen.order]:p.gap?p.text:
   '这块田里种着'+p.grain+'。'+date(cal.events[p.count],true)+'收获。';
 el('headline').textContent=p.here.length===2&&order==null?p.title:p.chosen?p.chosen.label:p.title;
 el('look').textContent=p.chosen?'':'观察任务 · '+fact;
 el('explain').textContent=field.site+' · '+info;

 sequence.forEach((crop,j)=>{
   const step=[0,1,3][j];
   const node=el('sequence').children[j]||button(el('sequence'),'',()=>select(site,calendar[site].steps[step].term,step));
   node.dataset.crop=crop;
   node.setAttribute('aria-pressed',String(active===j));
   node.setAttribute('aria-label',crops[crop]+'，查看'+cal.steps[step].label+'的节气');
   node.textContent=crops[crop];
 });
 const ref=criterion(p.crop,prompts[p.crop].findIndex(r=>r[0]===stage));
 el('stageRef').href=ref.url;el('stageRef').textContent=ref.citation+' ↗';
 el('fact').textContent=fact+(p.chosen?.planting&&p.crop!=='rice'?'播下的是种子，出苗还要等一段时间。':'');
 el('model').textContent=p.grain+'模型示例 · '+action+' ↗';
 el('model').href=atlasLink+'?stage='+stage+'&from='+locationKey()+'#'+p.crop;

 for(const step of cal.steps){
   const b=actions[step.order];
   b.textContent=step.label;
   const d=document.createElement('small');d.textContent=date(step.when);b.append(d);
   b.setAttribute('aria-pressed',String(step===p.chosen));
   b.title=names[step.term];
 }
 const start=p.chosen?.order??(cal.steps.filter(s=>s.term<index).length-1);
 line.style.setProperty('--progress',Math.max(0,start)/3*100+'%');
 const [citation,url]=citations[field.summer];
 el('paper').href=url;
 el('paper').textContent=field.site+' · '+citation;
 el('years').replaceChildren();
 for(const y of [field.year,field.year+1]){
   const a=document.createElement('a');
   a.href=annualTable(y);
   a.textContent=y+' 年';el('years').append(a,'　');
 }

}
function quiz(n){
 const {summer,events,steps}=calendar[site];
 const rice=summer==='rice';
 const dayCount=events[1]-events[0];
 const days=['2 天','7 天','12 天'];
 // Use the two recorded Luancheng sowings, even when the dial shows Yangzhong.
 const maize=calendar.slice(0,2);
 const offsets=maize.map(c=>c.events[1]-c.bounds[8]);
 const tests=[
 ['麦收后，这块田接着种什么？',['夏玉米','小麦','水稻'],rice?2:0,date(events[1])+(rice?'移栽了水稻秧苗。':'播下了玉米。')],
 ['从麦收到下一茬种下，相隔几天？',days,days.indexOf(dayCount+' 天'),date(events[0])+'到'+date(events[1])+'相隔 '+dayCount+' 天。'],
 ['这块田在哪个节气播下小麦？',['寒露','小雪','秋分'],['寒露','小雪','秋分'].indexOf(names[steps[3].term]),date(events[3])+'在'+names[steps[3].term]+'这段时间里。'],
 ['哪一茬在地里过了冬？',['水稻','小麦','夏玉米'],1,'小麦从'+date(events[3],true)+'一直长到'+date(events[4],true)+'。'],
 ['只知道芒种日期，能确定栾城哪天播玉米吗？',['能','不能'],1,
  '栾城 2011 年在芒种后 '+offsets[0]+' 天播玉米，2012 年在芒种后 '+offsets[1]+' 天播。']
 ];
 const [question,options,answer,why]=tests[n];
 el('question').textContent=question;
 if(n===4){
   for(const c of maize){
     const line=document.createElement('small');
     line.className='sowEvidence';
     line.textContent='栾城 '+date(c.bounds[8],true)+'芒种，'+date(c.events[1])+'播玉米';
     el('question').append(line);
   }
   const source=document.createElement('a');
   source.href=citations.maize[1];source.textContent=citations.maize[0]+' ↗';
   source.target='_blank';source.rel='noreferrer';source.className='sowEvidence';
   el('question').append(source);
 }
 el('answers').replaceChildren();el('feedback').textContent='';
 el('more').hidden=true;
 options.forEach((label,k)=>button(el('answers'),label,()=>{
   const pass=k===answer;
   [...el('answers').children].forEach((b,i)=>b.className=k!==i?'':pass?'yes':'retry');
   el('feedback').textContent=pass?'答对了！'+why:n===4?'算一算两年从芒种到播玉米各隔了几天。':'再看看上面的播收记录。';
   el('more').hidden=!pass;
 }));
 el('more').textContent=n===tests.length-1?'再来一次':'下一题 →';
 el('more').onclick=()=>{quiz((n+1)%tests.length);el('answers').firstChild.focus({preventScroll:true})};
}
function select(s,i,event){
 const selected=calendar[s].steps[event]?.term===i?event:undefined;
 if(site===s&&index===i&&order===selected)return;
 const changed=site!==s;
 site=s;index=i;order=selected;
 history.replaceState(null,'','#'+locationKey());
 render();
 if(changed)quiz(0);
}
function route(){
 const match=/^#([012])-(\d{1,2})(?:-([0-3]))?$/.exec(location.hash);
 if(match&&Number(match[2])<24)select(+match[1],+match[2],match[3]===undefined?undefined:+match[3]);
 else select(0,8);
}
window.addEventListener('hashchange',route);route();


document.getElementById('how').onclick=()=>import('../guide.js').then(m=>m.openGuide('terms'));
