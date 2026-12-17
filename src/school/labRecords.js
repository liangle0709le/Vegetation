import {stageSummary} from './plotReadings.js';
import {identity,tagSuffix} from './plantTag.js';
// Remember exactly what was cited. Equal dates alone cannot identify a revision.
import {dailyPour,poured} from './watering.js';
import {airReport} from './airChecks.js';
import {watchSource,sightLabel} from './milestone.js';
export const isJournal=d=>d.id==='plots'||d.id==='trial';
// Cite the selected pair, including the first shared reading used for gains.
// Later observations outside the cited span do not invalidate earlier evidence.
function shapeRevision(f,pair,day){
 const row=f.rows.find(r=>+r.day===day);
 const choices=pair.map(i=>row?.stages?.[i]||'');
 return choices.some(Boolean)?[choices]:[];
}
export function potSource(f,pair,day){
 const rows=f.rows.filter(r=>+r.day>0&&+r.day<=day&&pair.every(i=>r.values[i]!==''))
   .sort((a,b)=>a.day-b.day);
 const points=rows.length?[rows[0],rows.at(-1)].map(r=>[+r.day,...pair.map(i=>+r.values[i])]):[];
 const revision=JSON.stringify([f.crop.trim(),f.factor,f.factor===4?f.custom.trim():'',f.same.trim(),f.count,
   f.metric,pair.map(i=>f.names[i].trim()),points,
   // Older drafts with no chosen stages keep their original signature.
   ...shapeRevision(f,pair,day)]);

 return {kind:'pots',day,pair:[...pair],revision};
}
// Only endpoints enter the arithmetic. Intervening changes in identity,
// treatment or missingness can still change the validity of the comparison.
export function intervalSource(rows,pair,key,water=false){
 const start=rows[0]?.day,end=rows.at(-1)?.day;
 const revision=JSON.stringify(rows.map(r=>[r.day,...pair.map(i=>{
   const f=r.fields[i],raw=String(f[key]??'').trim();
   return [f.id,f.condition.trim(),raw===''?null:r.day===start||r.day===end?Number(raw):true,...(water&&r.day!==end?[poured(f)]:[]),...identity(f)];
 })]));
 return {kind:'interval',start,end,pair,key,revision,...(water?{water}:{})};
}
// Only the selected pair and visits up to this date can support this citation.
export function sproutSource(c,end=c.day,pair=c.pair){
 const rows=c.logs.filter(r=>r.day<=end);
 const revision=JSON.stringify([c.id,c.sown,c.same.trim(),pair.map(i=>c.temps[i]),
   rows.map(r=>[r.day,...pair.map(i=>[r.fields[i].seen,r.fields[i].temp.trim()])])]);
 return {kind:'sprouts',end,pair:[...pair],revision};
}
// Only inspect the fields actually cited. A missing date cannot be opened,
// and old drafts without a usable signature must not guess a replacement.
export function revisionIssue(d,i){
 if(!isJournal(d))return null;
 const s=d.citations?.[i],logs=d.config.logs;
 if(!s)return null;
 const diff=(x,y)=>JSON.stringify(x)!==JSON.stringify(y);
 const mark=(day,index,what)=>({day,text:day+' · '+'ABCD'[index]+' 田'+what+'有变动。'});
 const removed=day=>({text:day+' 的记录已删除。'});
 try{
   const before=JSON.parse(s.revision);
   if(!Array.isArray(before))return null;
   const dates=s.kind==='interval'||s.kind==='watch';
   if(!dates){
     const row=logs.find(r=>r.day===s.day);
     if(!row)return removed(s.day);
     const labels={id:'作物',plantTag:'株号',condition:'条件',height:'株高',leaves:'真叶数',seen:'特征观察',poured:'浇水量',air:'气温',index:'阶段',stageSeen:'阶段来源'};
     for(const [j,f] of row.fields.entries()){
       const key=Object.keys(labels).find(k=>diff(before[j][k],f[k]));
       if(key)return mark(s.day,j,labels[key]);
     }
     return null;
   }
   const watch=s.kind==='watch';
   if(!watch&&!s.pair)return null;
   const rows=logs.filter(r=>(watch||r.day>=s.start)&&r.day<=s.end);
   if(!rows.length&&before.length)return removed(before[0][0]);
   const now=JSON.parse((watch?watchSource(rows,s.key):intervalSource(rows,s.pair,s.key,s.water)).revision);
   const byDay=new Map(now.map(row=>[row[0],row]));
   for(const [day,...fields] of before){
     if(!byDay.has(day))return removed(day);
     const current=byDay.get(day);
     byDay.delete(day);
     for(const [j,old] of fields.entries()){
       const next=current[j+1];
       if(!diff(old,next))continue;
       const water=s.water&&day!==s.end;
       const label=watch?'特征观察':s.key==='height'?'株高':'真叶数';
       const what=old[0]!==next[0]?'作物':old[1]!==next[1]?'条件':
         old[water?4:3]!==next[water?4:3]?'株号':old[2]!==next[2]?label:'浇水量';
       return mark(day,watch?j:s.pair[j],what);
     }
   }
   const day=byDay.keys().next().value;
   return day?{day,text:day+' 新增了观察记录。'}:null;
 }catch{return null}
}
export function outdated(d,i){
 const source=d.citations?.[i];
 if(d.id==='sprouts')return source?.kind!=='sprouts'||sproutSource(d.config,source.end,source.pair).revision!==source.revision;
 if(d.id==='field')return source?.kind!=='pots'||potSource(d.config,source.pair,source.day).revision!==source.revision;
 if(!isJournal(d))return false;
 if(source?.kind==='watch'){
   const rows=d.config.logs.filter(row=>row.day<=source.end);
   return source.key!==d.config.design?.watch||!rows.length||rows.at(-1).day!==source.end||
     watchSource(rows,source.key).revision!==source.revision;
 }
 if(source?.kind==='interval'){
   const rows=d.config.logs.filter(r=>r.day>=source.start&&r.day<=source.end);
   return (source.pair?intervalSource(rows,source.pair,source.key,source.water).revision:JSON.stringify(rows))!==source.revision;
 }
 // Older entries did not distinguish an atlas default from a field observation.
 if(/^\d{4}-\d\d-\d\d · 自填观察/.test(d.evidence?.[i]))return true;
 if(!source)return /^\d{4}-\d\d-\d\d · (四田记录|图鉴形态对照)/.test(d.evidence?.[i]);
 const row=d.config.logs.find(row=>row.day===source.day);
 return !row||JSON.stringify(row.fields)!==source.revision;
}
export function attach(d,text,row){
 const existing=d.evidence.indexOf(text);
 if(existing<0&&d.evidence.length>=8)return '本轮已记 8 条。可以先移除不用的证据。';
 if(existing>=0&&(!row||!outdated(d,existing)))return '这条证据已经记下了。';
 const index=existing<0?d.evidence.length:existing;
 d.evidence[index]=text;
 if(row){
   d.citations??=[];
   d.citations[index]=row.kind==='sprouts'||row.kind==='pots'||row.kind==='interval'||row.kind==='watch'?row:
    {day:row.day,revision:JSON.stringify(row.fields)};
 }
 return '已记下第 '+(index+1)+' 条证据。';
}
export function archived(d,date,report){
 const record={id:d.id,date,guess:d.guess,evidence:[...d.evidence],finding:d.finding,next:d.next};
 if(report)record.report=structuredClone(report);
 return record;
}
export function reportText(r){
 if(!r.report)return '';
 if(r.report.kind==='sprouts')return ['','出苗日记 · 学生填写',r.report.note,...r.report.csv.map(row=>row.join(' / '))].join('\n');
 if(r.report.kind==='pots')return ['','种植观察 · 学生填写',...r.report.csv.map(row=>row.map(cell=>cell??'未测').join(' / '))].join('\n');
 const {plan,logs}=r.report;
 const lines=['','四田记录 · 学生填写'];
 if(plan)lines.push(plan.name+' · '+plan.start+' · 只改'+plan.target,
   '条件 / A / B / C / D',...plan.rows.map(row=>row.join(' / ')));
 if(plan?.watch)lines.push('追踪 · '+plan.watch.label+' · '+plan.watch.note+' · '+plan.watch.citation+' '+plan.watch.url);
 for(const log of logs){
   lines.push(log.day);
   if(plan?.water)lines.push('测量后每株实际浇水 · '+dailyPour(log));
   if(plan?.period)lines.push('实测气温（℃） · 按计划时刻排列',...airReport(log,plan.period,plan.targets));
   log.fields.forEach((f,i)=>lines.push('ABCD'[i]+' 田 · '+[f.name+tagSuffix(f),f.condition,stageSummary(f,f.label),
    (f.height??'未测')+' 厘米',(f.leaves??'未测')+' 片',...(plan?.watch?[sightLabel(f)]:[]),f.citation,f.url].join(' / ')));
 }
 return lines.join('\n');
}
