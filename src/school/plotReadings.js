import {tag,identity,tagLabel,samePlant} from './plantTag.js';
// These are observations entered by the student. A stage never produces a
// height, leaf count or date, and no reading drives a guessed atlas phase.
import {poured,hasPour} from './watering.js';
import {airStats,airHours,airTime,airContrast} from './airChecks.js';
import {checked,sightLabel} from './milestone.js';
export const measures=[
 {key:'height',label:'株高',unit:'厘米'},
 {key:'leaves',label:'展开的真叶数',unit:'片'}
];
export function value(field,key){
 const raw=String(field[key]??'').trim();
 if(!raw)return null;
 if(!(key==='height'?/^(?:\d{1,5}(?:\.\d{1,2})?|\.\d{1,2})$/:/^\d{1,5}$/).test(raw))return NaN;
 return Number(raw);
}
export function validate(fields,period=null){
 for(const [index,f] of fields.entries()){
   const label='ABCD'[index]+' 田';
   if(tag(f)&&!/^[1-9][0-9]{0,2}$/.test(tag(f)))return label+'新株号请填 1 到 999 的整数，原株留空。';
   if(Number.isNaN(poured(f)))return label+'浇水量请填非负数，最多七位整数和两位小数。';
   if(period){const {issue}=airStats(f,period);if(issue)return label+' '+issue}
   if(Number.isNaN(value(f,'height')))return label+'株高请填非负数，最多五位整数和两位小数。';
   if(Number.isNaN(value(f,'leaves')))return label+'真叶数请填不超过五位的非负整数。';
 }
 return '';
}
export const measured=fields=>fields.some(f=>measures.some(m=>value(f,m.key)!==null));
export const stageOrigin=f=>f.stageSeen===true?'对照实物':'图鉴示意';
export const stageSummary=(f,label)=>stageOrigin(f)+' · '+label;
export const observedAny=fields=>fields.some(f=>f.stageSeen===true)||hasReading(fields);
export const hasReading=fields=>measured(fields)||checked(fields)||hasPour(fields)||fields.some(f=>f.air&&Object.keys(f.air).length>0);
export const recorded=(c,row)=>!!row&&row.day===c.day&&JSON.stringify(row.fields)===JSON.stringify(c.fields);
// Preserve a day's starting crop, stage and treatment independently of readings.
export const setupOf=fields=>JSON.stringify(fields.map(f=>[f.id,f.index,f.condition.trim(),...identity(f)]));
export function unsaved(c){
 const row=c.logs.find(r=>r.day===c.day);
 return row?!recorded(c,row):observedAny(c.fields)||(c.startSetup!=null&&setupOf(c.fields)!==c.startSetup);
}
export function summary(f){
 return measures.flatMap(({key,label,unit})=>{
   const n=value(f,key);
   return Number.isFinite(n)?[label+' '+n+' '+unit]:[];
 }).join('，');
}
const plantReadings=['height','leaves','seen','poured'];
function clearPlant(f){
 delete f.stageSeen;
 for(const key of plantReadings)delete f[key];
}
export function changePlant(f,next,approve){
 if(next===tag(f))return false;
 const hasValues=plantReadings.some(k=>String(f[k]??'').trim()!=='');
 if(hasValues&&!approve())return false;
 clearPlant(f);
 if(next)f.plantTag=next;else delete f.plantTag;
 return true;
}
export function resetReadings(fields){
 for(const f of fields){clearPlant(f);delete f.air}
}
export function seriesFor(logs,key){
 if(!logs.length)return null;
 const start=Date.parse(logs[0].day);
 const days=logs.map(row=>(Date.parse(row.day)-start)/86400000);
 const series=logs[0].fields.map((_,i)=>{
   const line=[];
   for(let j=0;j<logs.length;j++){
     const f=logs[j].fields[i],prev=logs[j-1]?.fields[i];
     if(prev&&(!samePlant(f,prev)||f.condition.trim()!==prev.condition.trim()))line.push(null);
     const raw=value(f,key);
     line.push(Number.isFinite(raw)?{x:days[j],y:raw}:null);
   }
   return line;
 });
 return {days,series,start};
}
export function nearest(days,x){
 return days.reduce((best,day,i)=>Math.abs(day-x)<Math.abs(days[best]-x)?i:best,0);
}
export function asCSV(logs,describe,watch=null,period=null,water=false,targets=null){
 const rows=[['日期','田块','作物','自填条件','阶段与来源','分期依据','文献','自测株高（厘米）','自数展开真叶（片）']];
 if(water)rows[0].push('测量后实际浇水（毫升/株）');
 if(watch)rows[0].push('追踪特征','当天观察','追踪依据','追踪文献');
 if(period&&targets)rows[0].push('所测均温减计划气温（℃）');
 if(period)rows[0].push(...airHours(period).map(h=>airTime(h)+' 实测气温（℃）'),'所测平均气温（℃）','所测气温极差（℃）');
 const tagged=logs.some(log=>log.fields.some(f=>tag(f)));
 if(tagged)rows[0].push('田内植株');
 for(const log of logs){
   const check=period&&targets?airContrast(log,period,targets):null;
   log.fields.forEach((f,i)=>{
     const {name,label,citation,url}=describe(f);
     rows.push([log.day,'ABCD'[i],name,f.condition,stageSummary(f,label),citation,url,...measures.map(({key})=>value(f,key)??''),
       ...(water?[poured(f)??'']:[]),
       ...(watch?[watch.label+' · '+watch.note,sightLabel(f),watch.citation,watch.url]:[])]);
     if(period){
       if(targets)rows.at(-1).push(check?.delta[i]??'');
       const stats=airStats(f,period);
       rows.at(-1).push(...stats.values.map(v=>v??''),stats.mean??'',stats.spread??'');
     }
     if(tagged)rows.at(-1).push(tagLabel(f));
   });
 }
 return rows;
}
export function comparePair(record,key,a,b){
 const first=record.fields[a],second=record.fields[b];
 if(a===b)return '请选择两块不同的田。';
 if(first.id!==second.id)return 'ABCD'[a]+' 田和 '+'ABCD'[b]+' 田作物不同，无法单独比较种植条件的影响。';
 const x=value(first,key),y=value(second,key);
 if(!Number.isFinite(x)||!Number.isFinite(y))return '当日两块田的读数不全，先看其他日期。';
 const {unit,label}=measures.find(m=>m.key===key);
 const gap=Math.abs(Math.round((x-y)*100)/100);
 const A='ABCD'[a],B='ABCD'[b];
 const result=gap?(x>y?A:B)+' 田比 '+(x>y?B:A)+' 田'+(key==='height'?'高 ':'多 ')+gap+' '+unit:A+' 田和 '+B+' 田读数相同';
 const conditions=first.condition.trim()&&second.condition.trim();
 const note=!conditions?'有田块没有写条件。':first.condition.trim()===second.condition.trim()?'两块田记录的条件相同。':'仅凭这次观察，还不能确定原因。';
 return record.day+' · '+label+'，'+result+'。'+note;
}
