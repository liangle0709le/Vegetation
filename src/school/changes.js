import {tag} from './plantTag.js';
import {value,measures} from './plotReadings.js';


const letters='ABCD';
const diff=(a,b)=>Math.round((b-a)*100)/100;
export const signed=n=>(n>0?'+':'')+n;

// One shared arithmetic rule for real historical means and student measurements.
export function compareChanges(pair,unit){
 const rows=pair.map(r=>({...r,gain:diff(r.before,r.after)}));
 const leader=key=>rows[0][key]===rows[1][key]?null:rows[0][key]>rows[1][key]?rows[0]:rows[1];
 const last=leader('after'),gain=leader('gain');
 const result=(last?'末次读数较大的是 '+letters[last.i]+' 田':'末次读数相同')+'，'+
   (gain?'变化量较大的是 '+letters[gain.i]+' 田':'变化量相同')+'。';
 const detail=rows.map(r=>letters[r.i]+' 田 '+r.after+' − '+r.before+' = '+signed(r.gain)+' '+unit).join('，')+'。';
 return {rows,result,detail,unit};
}
export function interval(logs,start,end,key,a,b){
 if(start<0||end<=start||!logs[start]||!logs[end])return {problem:'选一个更早的起点，再用滑轨选结束日期。'};
 if(a===b)return {problem:'请选两块不同的田。'};
 const span=logs.slice(start,end+1),first=span[0],last=span.at(-1);
 const {label,unit}=measures.find(m=>m.key===key);
 if(last.fields[a].id!==last.fields[b].id)return {problem:'两田作物不同。换成同一种作物再比变化。'};
 const pair=[];
 for(const i of [a,b]){
   const f=first.fields[i];
   if(span.some(r=>r.fields[i].id!==f.id||r.fields[i].condition.trim()!==f.condition.trim()))
     return {problem:letters[i]+' 田在这段时间换过作物或条件。请缩短时段。'};
   if(span.some(r=>tag(r.fields[i])!==tag(f)))
     return {problem:letters[i]+' 田换过植株。请选同一株的两次记录。'};
   const before=value(f,key),after=value(last.fields[i],key);
   if(!Number.isFinite(before)||!Number.isFinite(after))
     return {problem:letters[i]+' 田在起点或终点缺少'+label+'读数。换个日期或指标。'};
   pair.push({i,before,after});
 }
 const result=compareChanges(pair,unit);
 const gaps=span.some(r=>pair.some(({i})=>!Number.isFinite(value(r.fields[i],key))));
 const caution=[gaps?'中途缺测，只比较两端。':'',result.rows.some(r=>r.gain<0)?'负号表示读数变小。':'',
   pair.some(({i})=>!first.fields[i].condition.trim())?'条件未记全。':'',
   '只说明这两株的变化，不能确定原因。'].join('');
 return {...result,span,caution,label,days:(Date.parse(last.day)-Date.parse(first.day))/86400000};
}
