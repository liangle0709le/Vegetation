import {reading,seedIds,soilTemps,source as seedPaper} from './seedData.js';
import {rows,source as densityPaper} from './maizeDensity.js';
import {benches,supplement} from './bloomData.js';
import {timeline,stationOptions,source as dwd} from './phenology.js';
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
import {labels,groups} from '../atlas/directory.js';

import {tracks,playTrack} from './fieldTracks.js';
import {studies,replay} from './fieldStudies.js';
const reference='https://corn.agronomy.wisc.edu/Management/L011.aspx';
const stages=schedules.maize.stages;
const heatSteps=[[0,-1,'已播种'],[125,0,'出苗'],[470,1,'六叶期'],[1250,3,'吐丝'],[2350,5,'成熟']];
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>i+a);
const day=n=>'第 '+n+' 天';
const planted=index=>index<0?'sowing':'';
export const modes={
 track:{label:'实测回放',ids:Object.keys(tracks),options:id=>tracks[id].rows.map(([name],i)=>[i,name]),source:id=>tracks[id].url},
 study:{label:'文献对照',ids:Object.keys(studies),options:id=>studies[id].rows.map(([name],i)=>[i,name]),source:id=>studies[id].url},
 shape:{label:'生育阶段',title:'同一种作物，长大后哪里变了？',ids:groups.flat(),values:[0,1,2,3],at:0,
   options:id=>schedules[id].stages.map((s,i)=>[i,s.label]),fixed:'给四块田选起始阶段。每走一步，各田前进一个阶段，到最后一阶段停下。',kind:'图鉴形态演示',metric:'图鉴阶段序号',unit:'',
   source:id=>criterion(id,0).url,credit:'作物图鉴分期依据',
   explain:'这里比较形态，一个阶段不等于一天。没有试验依据时，不用环境参数推算生长速度。'}, 
 heat:{label:'气温',title:'气温不同，玉米会一起成熟吗？',ids:['maize'],values:[12,16,20,25],at:90,max:180,
   options:()=>range(12,28).map(v=>[v,v+' ℃']),fixed:'同一天播种，水肥、光照相同。只改每天的平均气温。',kind:'积温推演',metric:'累计热量',unit:'GDU',
   source:()=>reference,credit:'威斯康星大学 · 玉米生长发育，表 2',
   explain:'每天最高、最低温设为日均温上下各 2 ℃。按华氏积温公式，每天增加（平均气温 ℃ − 10）× 1.8 GDU。累计达到 125、470、1250、2350 时分别展示出苗、六叶期、吐丝、成熟。六叶期用茎秆伸长模型示意。只显示已跨过的节点，不估算株高和产量。恒温是课堂假设，180 天为演示窗口。'},
 sow:{label:'播种时间',title:'同一天看，早播和晚播差在哪？',ids:['maize','wheat','rapeseed','sunflower'],values:[0,10,20,30],at:22,
   options:()=>range(0,8).map(i=>[i*5,i?'晚 '+i*5+' 天':'最早一天']),fixed:'同一种作物，用同一套生长节奏。只改播种日。',kind:'播期推演',metric:'播后天数',unit:'天',
   source:id=>dwd.crops[id].file,credit:'德国气象局 DWD · Dommitzsch 物候记录',
   explain:'把同一站的实测阶段间隔整体平移，比较播种先后造成的苗龄差。假设天气和生长速度不随播期改变。只在记录的节点换模型，中间保持上一阶段。不能据此推荐播期。'},
 seed:{label:'土温',title:'土越暖，种子就越早出苗吗？',ids:seedIds,values:[15,20,25,35],at:7,
   options:id=>soilTemps.filter(t=>reading(id,t).days!==null).map(t=>[t,t+' ℃']),fixed:'同一种作物，播深都是 1.27 厘米。只改土温。',kind:'出苗试验回放',metric:'出苗用时',unit:'天',
   source:()=>seedPaper,credit:'俄勒冈州立大学推广站 · 出苗天数表',
   explain:'取有出苗天数的土温列。幼苗表示已到出苗日，不代表当天的大小。资料没有后续生长记录，本实验只比出苗。'},
 density:{label:'种植密度',title:'一穴种得越多，收成就越多吗？',ids:['maize'],values:[2,4,6,8],at:2,max:stages.length-1,
   options:()=>rows.map(r=>[r.count,r.count+' 株']),fixed:'同一玉米品种、同一生育期。只改每个种植位置的株数。',kind:'密度试验回放',metric:'每穴收获量',unit:'克',
   source:()=>densityPaper.doi,credit:'Carmer 玉米密度试验 · WF9×C103',
   explain:'模型按图鉴阶段展示每穴株数，不推测密度改变了生长速度。成熟时显示 1963 年试验的每穴收获量，由磅换算为克。'},
 light:{label:'补光',title:'延长日照，油菜都能早点开花吗？',ids:['rapeseed'],values:[0,1,2,3],at:90,max:136,
   options:()=>benches.map((b,i)=>[i,(i<2?'补光':'自然光')+(i%2+1)]),fixed:'同日播种，每组两株。选补光或自然光下的两组记录。',kind:'初花试验回放',metric:'已到初花',unit:'株',
   source:()=>supplement,credit:'Nelson 等（2014）· 补充表 S3',
   explain:'珀斯温室，补光延长至 16 小时，两组的光源也不同。只画已到初花日的植株，空位表示尚未到初花日。重复选同一组是在看同一份记录。'}
};
export const cropName=id=>id==='rapeseed'?'油菜':labels[id];
export function plan(mode,id=modes[mode].ids[0]){
 const m=modes[mode],choices=m.options(id).map(([n])=>n);
 if(mode==='track')return {mode,id,values:choices.length===2?[0,0,1,1]:[0,1,2,Math.min(choices.length-1,3)],at:tracks[id].event?2:tracks[id].points?Math.floor(tracks[id].times.length/2):0};
 if(mode==='study')return {mode,id,values:choices.length===2?[0,0,1,1]:choices.length===3?[0,1,2,2]:[0,1,2,3],at:studies[id].clock==='rose'?63:studies[id].clock?8:0};
 if(mode==='shape')return {mode,id,values:[0,1,Math.max(1,choices.length-2),choices.length-1],at:0};
 return {mode,id,values:m.values.map((n,i)=>choices.includes(n)?n:choices[i%choices.length]),at:m.at};
}
const sowTracks=new Map();
function track(id){
 if(!sowTracks.has(id))sowTracks.set(id,timeline(id,stationOptions(id).slice(0,4).map(([s])=>s),true).fields[0].points);
 return sowTracks.get(id);
}
export function simulate({mode,id,values,at}){
 const m=modes[mode],choices=new Map(m.options(id));
 if(!m.ids.includes(id)||values.length!==4||!values.every(v=>choices.has(v))||!Number.isInteger(at))throw Error('Invalid field plan');
 if(mode==='track')return playTrack(id,values,at);
 if(mode==='study')return replay(id,values,at);
 const points=mode==='sow'?track(id):null;
 const max=mode==='shape'?choices.size-1:m.max??(points?points.at(-1).offset+40:Math.max(...values.map(v=>reading(id,v).days)));
 const t=Math.min(Math.max(0,at),max);
 const beds=values.map(v=>{
   let index,value,stage,variant='',hill,bloomCount,detail='';
   if(mode==='shape'){
     index=Math.min(v+t,max);value=index+1;stage=choices.get(index);detail=schedules[id].stages[index].note;
   }else if(mode==='heat'){
     value=Math.round((v-10)*18*t)/10;
     [,index,stage]=heatSteps.findLast(([min])=>value>=min);
     variant=planted(index);
     detail='预计第 '+Math.ceil(23500/((v-10)*18))+' 天达到成熟积温';
     if((v-10)*18*max<23500)detail='180 天内未达到成熟积温';
   }else if(mode==='sow'){
     const current=points.findLast(p=>p.offset<=t-v);
     index=current?.index??-1;value=t<v?null:t-v;
     stage=current?.label||'未播种';variant=current?.number===10?'sowing':'';
     detail=stage;
   }else if(mode==='seed'){
     value=reading(id,v).days;index=t>=value?0:-1;variant=planted(index);stage=index===0?'已出苗':'未出苗';detail=stage;
   }else if(mode==='density'){
     index=t;hill=v;stage=stages[t].label;
     value=t===max?rows.find(r=>r.count===v).total:null;
     detail=value===null?'到成熟期看收成':'平均每株约 '+rows.find(r=>r.count===v).each+' 克';
   }else{
     index=3;hill=2;value=bloomCount=benches[v].plants.filter(p=>p.day<=t).length;
     stage=value+'/2 株初花';detail='初花日 · '+benches[v].plants.map(p=>p.day).join('、')+' 天';
   }
   return {id,index,hill,bloomCount,value,variant,stage,detail,label:mode==='shape'?stage:choices.get(v)+' · '+stage};
 });
 const time=mode==='shape'?'第 '+t+' 步':mode==='density'?stages[t].label:day(t);
 const note=points?points.map(p=>p.label+' '+p.offset+' 天').join(' → '):'';
 const score=b=>mode==='seed'?b.value<=t?b.value:null:b.value;
 const scores=beds.map(score);
 const metric=mode==='seed'?'已出苗用时':m.metric;
 const evidence=[cropName(id)+' · '+m.kind+' · '+time,...beds.map((b,i)=>'ABCD'[i]+' 田 '+b.label+(scores[i]==null?'':'，'+metric+' '+scores[i]+' '+m.unit)),m.fixed,m.explain,m.source(id)].join('。');
 return {beds,scores,time,t,max,note,evidence,metric};
}
