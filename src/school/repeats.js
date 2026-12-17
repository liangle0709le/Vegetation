import {tag,tagSuffix} from './plantTag.js';
import {checkDesign,initialFields} from './design.js';
import {value,measures} from './plotReadings.js';
import {groupWater} from './watering.js';
import {intervalSource} from './labRecords.js';

export const designSource='https://www.sare.org/publications/how-to-conduct-research-on-your-farm-or-ranch/basics-of-experimental-design/';
const letters='ABCD';
const ids=[0,1,2,3];

// Only draft the remaining empty cells. Never replace an existing third treatment.
export function drawTreatments(plan,random=Math.random){
 const key=plan.target,values=plan.values[key];
 const [a,b,c,d]=values.map(v=>String(v).trim());
 if(!a||!b||c||d)return null;
 const row=[a,b,a,b];
 const trial=checkDesign({...plan,values:{...plan.values,[key]:row}});
 if(trial.problem)return null;
 for(let i=row.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [row[i],row[j]]=[row[j],row[i]];
 }
 return row;
}

export function pairsOf(labels){
 if(labels.length!==4)return null;
 const groups=[...new Set(labels)].map(label=>({label,indices:ids.filter(i=>labels[i]===label)}));
 return groups.length===2&&groups.every(g=>g.indices.length===2)?groups:null;
}

// Four individual values share a scale. Compare in hundredths before dividing
// by two: a difference of 0.005 cm must not be silently rounded into a tie.
export function compareGroups(labels,values,unit){
 const pairs=pairsOf(labels);
 if(!pairs)return null;
 const groups=pairs.map(({label,indices})=>{
   const items=indices.map(i=>({i,letter:letters[i],n:values[i]}));
   const count=items.filter(v=>Number.isFinite(v.n)).length;
   const sum=count===2?items.reduce((s,v)=>s+Math.round(v.n*100),0):null;
   return {label,items,count,mean:sum===null?null:sum/200};
 });
 const all=groups.flatMap(g=>g.items);
 const missing=all.filter(v=>!Number.isFinite(v.n)).map(v=>v.letter);
 const valid=all.map(v=>v.n).filter(Number.isFinite);
 const extent=valid.length?[Math.min(...valid),Math.max(...valid)]:null;
 if(missing.length)return {groups,extent,problem:missing.join('、')+' 田缺测。等四田都有读数再比较两组。'};
 const [a,b]=groups;
 const gap=Math.abs(Math.round((a.mean-b.mean)*200))/200;
 const [higher,lower]=a.mean>b.mean?[a,b]:[b,a];
 const low=higher.items.reduce((x,y)=>x.n<y.n?x:y);
 const high=lower.items.reduce((x,y)=>x.n>y.n?x:y);
 const result=gap?higher.label+'组的平均值比'+lower.label+'组大 '+gap+' '+unit+'。':'两组平均值相同。';
 const example=!gap?'':low.n<=high.n?'但 '+low.letter+'（'+low.n+'）'+(low.n===high.n?'等于':'小于')+' '+high.letter+'（'+high.n+'）。':'';
 return {groups,extent,result,example,gap};
}

export function compareTrial(plan,span,key){
 const {ready,target}=checkDesign(plan);
 if(!ready||!span.length)return null;
 const labels=target.cells.map(v=>v+(target.unit||''));
 if(!pairsOf(labels))return null;
 const expected=initialFields(plan);
 if(span.some(r=>expected.some((f,i)=>f.id!==r.fields[i]?.id||f.condition!==r.fields[i]?.condition)))
   return {problem:'记录与方案不一致，请先核对作物和条件。'};
 const start=span[0],end=span.at(-1),gain=span.length>1;
 if(gain&&span.some(row=>ids.some(i=>tag(row.fields[i])!==tag(start.fields[i]))))
   return {problem:'这段时间换过植株，请从换株后开始比较变化量。'};
 const {unit,label}=measures.find(m=>m.key===key);
 const values=ids.map(i=>{
   const a=value(start.fields[i],key),b=value(end.fields[i],key);
   if(!Number.isFinite(a)||!Number.isFinite(b))return null;
   return gain?Math.round((b-a)*100)/100:b;
 });
 const r=compareGroups(labels,values,unit);
 const gaps=gain&&span.slice(1,-1).some(row=>row.fields.some(f=>!Number.isFinite(value(f,key))));
 const when=(gain?start.day+' 至 ':'')+end.day;
 const metric=label+(gain?'变化量':'');
 const water=plan.target==='water';
 const supply=water&&gain?groupWater(span,r.groups,target.cells):null;
 const timing=water?(gain?'按计划分组，浇入量不等于植株吸收量。':'按计划分组。当天测量后才浇水，不能用这次浇水解释之前的读数。'):'';
 const caution=timing+(gaps?'中途有缺测，只比两端。':'')+'每田只跟踪一株，结果只描述这四株。';
 const info={...r,when,metric,unit,caution,target:target.title,supply};
 if(r.problem)return info;
 const detail=r.groups.map(g=>g.label+'组（'+g.items.map(v=>v.letter+tagSuffix(end.fields[v.i])+' '+v.n).join('，')+'），平均 '+g.mean+' '+unit+'。').join('');
 return {...info,summary:when+' · '+target.title+' · '+metric+'。'+detail+r.result+r.example+(supply?.text||'')+caution,
   source:intervalSource(span,ids,key,!!supply)};
}
