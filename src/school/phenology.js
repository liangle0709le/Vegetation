import data from './observations.json' with {type:'json'};
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';

export const source=data;
export const names={wheat:'冬小麦',maize:'玉米',rapeseed:'冬油菜',sunflower:'向日葵',apple:'早熟苹果',pear:'早熟梨',cherry:'早熟甜樱桃',grape:'早熟葡萄'};
export const initialPhase={wheat:18,maize:65,rapeseed:5,sunflower:5,apple:6,pear:6,cherry:6,grape:6};
export const stationName=id=>data.stations[String(id).padStart(5,'0')];
export const stationCode=id=>String(id).padStart(5,'0');
const sow=['播种',null,'当地记录到第一块田开始播种。'];
const harvest=['收获',null,'观察区记录了收获。收获是农事活动。'];
const orchard={
 5:['初花','flower','第一批花已完全开放。'],
 6:['盛花','flower','约一半的花完全开放。'],
 7:['花末','flower','约 95% 的花已落瓣。花瓣脱落后，可见花萼。'],
 29:['可采','full','首批果实已经可以采摘。']
};
// Only listed observations can select a model. Typical atlas forms do not
// measure the proportion of organs on the sampling date.
const lookup={
 wheat:{
  10:sow,12:['出苗','sprout','麦苗破土，约有 1 厘米高。'],
  15:['拔节','stem','约一半植株明显伸长，能摸到地面以上的第一个茎节。'],
  18:['抽穗','head','约一半麦秆的穗尖从叶鞘侧面露出。'],
  19:['乳熟','fill','有些麦粒已长到最终大小，仍然柔软、呈绿色。'],
  21:['黄熟','full','约一半麦穗上已有麦粒转黄，容易从穗上脱落。'],24:harvest
 },
 maize:{
  10:sow,12:['出苗','sprout','玉米幼苗破土，约有 1 厘米高。'],
  67:['拔节','stem','茎秆伸长，能辨认地面以上的茎节。'],
  65:['抽雄','head','约一半植株的茎顶露出了雄穗。'],
  19:['乳熟','fill','第一批玉米粒已长到最终大小。'],
  21:['黄熟','full','约一半籽粒外部变硬，颜色转黄。'],24:harvest
 },
 rapeseed:{
  10:sow,12:['出苗','sprout','两片心形子叶破土。'],
  14:['莲座','rosette','约一半植株长出第四片边缘有锯齿的真叶。'],
  17:['现蕾','bud','约一半植株的主茎顶端可见花蕾。'],
  5:['初花','flower','约 5% 的黄色花朵已完全开放。'],
  22:['成熟','dry','多数油菜籽的一侧已变黑。'],24:harvest
 },
 sunflower:{
  10:sow,12:['出苗','sprout','幼苗顶破土面，开始伸长。'],
  16:['展叶','leaf','约一半植株的第一对真叶展开。'],
  17:['现蕾','bud','约一半植株在顶端幼叶间可以看见花蕾。'],
  5:['初花','opening','部分花盘的外圈已能看到花药。'],24:harvest
 },
 apple:{...orchard,3:['芽开','sprout','最先萌动的芽裂开，露出绿色。'],
  29:['可采','full','首批果实出现品种特有的颜色，轻抬或转动就能摘下。']},
 pear:{...orchard,29:['可采','full','首批果实轻抬或转动就能摘下。']},
 cherry:{...orchard,29:['可采','full','首批果实着色，已可开始采摘。']},
 grape:{
  3:['萌芽','sprout','芽开始裂开，露出绿色。'],
  5:['初花','flower','约 5% 的花已经开放，花冠帽脱落。'],
  6:['盛花','flower','约一半的花已开放，花冠帽脱落。'],
  7:['花末','flower','约 95% 的花序已开完花。图中保留穗轴和花梗。'],
  42:['始熟','grow','约四分之一的果粒开始变软、变浅。图中用浅色标出部分果粒。'],
  30:['采收',null,'葡萄园记录了采摘。']
 }
};
const serial=iso=>Date.parse(iso)/86400000;
export const short=iso=>iso.slice(5).replace('-','/');
export const iso=day=>new Date(day*86400000).toISOString().slice(0,10);
export function phases(id){
 return data.crops[id].phases.map(([number,german,bbch])=>{
  const [label,key,detail]=lookup[id][number];
  const index=key?schedules[id].stages.findIndex(s=>s.key===key):-1;
  if(key&&index<0)throw Error('No matching atlas model for '+id+' '+number);
  const variant=data.crops[id].group==='crops'?'':({5:'opening',7:'spent',42:'ripening'})[number]||'';
  return {number,german,bbch,label,key,index,detail,variant};
 });
}
export function stationOptions(id){
 return data.crops[id].periods.map(([station])=>[station,stationName(station)]);
}
export function timeline(id,stations,relative=false){
 const events=phases(id);
 const records=data.crops[id].periods;
 if(stations.length!==4||new Set(stations).size!==4)throw Error('Choose four distinct sites');
 const fields=stations.map((station,i)=>{
   const dates=records.find(([s])=>station===s)?.[1];
   if(!dates)throw Error('Site is not available for '+id);
   const start=serial(dates[0]);
   const points=dates.map((date,j)=>{
     const day=serial(date);
     return {...events[j],date,day,offset:day-start,at:relative?day-start:day};
   });
   return {station,name:stationName(station),letter:'ABCD'[i],points};
 });
 const steps=[...new Set(fields.flatMap(f=>f.points.map(p=>p.at)))].sort((a,b)=>a-b);
 const atTime=at=>fields.map(f=>{
   const event=f.points.findLast(p=>p.at<=at);
   const onDay=event?.at===at;
   return {...f,event,onDay,variant:event?.variant,index:event?.index??-1,label:event?(onDay?'● ':short(event.date)+' ')+event.label:'暂无记录'};
 });
 return {id,events,fields,steps,relative,atTime};
}
export function results(t,number){
 const observations=t.fields.map(f=>f.points.find(p=>p.number===number));
 const times=observations.map(p=>p.at),first=Math.min(...times),last=Math.max(...times);
 const letters=day=>t.fields.filter((_,i)=>times[i]===day).map(f=>f.letter).join('、');
 return {observations,first,last,earliest:letters(first),latest:letters(last),gap:last-first};
}
// The earliest calendar record need not have the shortest elapsed time.
// Use the same four observations in both comparisons and retain tied stations.
export function compareClocks(t,number){
 const {observations}=results(t,number);
 if(number===t.events[0].number)return '';
 const first=t.events[0].label;
 const leader=key=>{
   const min=Math.min(...observations.map(p=>p[key]));
   const sites=observations.flatMap((p,i)=>p[key]===min?[t.fields[i].letter]:[]);
   return {name:sites.join('、'),value:min};
 };
 const day=leader('day'),elapsed=leader('offset');
 return day.name+' 站最早记录到'+observations[0].label+'（'+iso(day.value)+'）。从'+first+'算起，'+elapsed.name+
   ' 站用时最短（'+elapsed.value+' 天）。'+(day.name===elapsed.name?'两种比法得到的站点相同。':'起点不同，答案也可能不同。');
}
export function evidence(t,number){
 const {observations,gap}=results(t,number);
 const start=t.events[0].label;
 const rows=observations.map((p,i)=>t.fields[i].letter+' 站 '+stationCode(t.fields[i].station)+' '+p.date+'（距'+start+' '+p.offset+' 天）');
 return names[t.id]+' · '+observations[0].label+'。'+rows.join('，')+'。按'+(t.relative?'距'+start+'的天数':'日历日期')+'比较，最大差值为 '+gap+' 天。'+compareClocks(t,number)+'DWD v007，对象 '+data.crops[t.id].object+'，阶段 '+number+'。';
}
export function downloads(){
 const rows=[['作物','站号','观察站','对象编号','阶段编号','观测阶段','德文原名','观测日期','距首项天数','DWD 参考 BBCH','观察要点','图鉴示意','图鉴分期','图鉴文献','QN','QB','观察记录','阶段定义','站名资料','出处','许可']];
 for(const [id,entry] of Object.entries(data.crops)){
   const list=phases(id);
   for(const [station,dates] of entry.periods)dates.forEach((date,i)=>{
    const p=list[i],model=p.index<0?null:criterion(id,p.index);
    rows.push([names[id],stationCode(station),stationName(station),entry.object,p.number,p.label,p.german,date,
      serial(date)-serial(dates[0]),p.bbch,p.detail,model?.label||'农事活动',model?.citation||'',model?.url||'',
      10,1,entry.file,entry.definitions,data.metadata,data.credit,data.license]);
   });
 }
 return rows;
}
