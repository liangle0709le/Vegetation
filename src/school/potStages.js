import {labels} from '../atlas/directory.js';
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';

// A choice identifies an observed shape, never a date or a reading.
export const potCrops=Object.values(labels);
export const cropKey=name=>Object.keys(labels).find(id=>labels[id]===name.trim());
export const hasStages=row=>row.stages?.some(Boolean)??false;
export function stageAt(id,row,i){
 const key=row?.stages?.[i];
 if(!key||!schedules[id])return null;
 const index=schedules[id].stages.findIndex(stage=>stage.key===key);
 return index<0?null:{...criterion(id,index),id,index};
}
export function stagesFor(f,day){
 const id=cropKey(f.crop),entry=f.rows.find(row=>+row.day===day);
 return Array.from({length:f.count},(_,i)=>stageAt(id,entry,i));
}
export function stageRecord(f,rows){
 if(!f.rows.some(hasStages))return null;
 const id=cropKey(f.crop),byDay=new Map(f.rows.map(row=>[+row.day,row]));
 const sources=new Map();
 const days=rows.map(({day})=>[day,...Array.from({length:f.count},(_,i)=>{
   const stage=stageAt(id,byDay.get(day),i);
   if(!stage)return '未记录';
   const {key,label,note,citation,url}=stage;
   sources.set(key,[label,note,citation,url]);
   return label;
 })]);
 return {days,refs:[...sources.values()]};
}
export function stageTable(record,labels){
 if(!record)return [];
 return [['学生观察形态（图鉴示意）',...labels],...record.days,
   ['形态','观察线索','分期参考','来源'],...record.refs];
}
// Read the BBCH table for heading lettuce only. Leaf count here is a
// student's current count; it never assigns, advances or blocks a stage.
export const lettuceGuide='结球生菜的展叶和莲座都在叶片发育期，图鉴把它们分开观察。最里面两片新叶不再展开时，叶球开始形成。';
export function leafCheck(id,metric,stage,value){
 if(id!=='lettuce'||metric!==1||value===null||value!==0||!['leaf','rosette'].includes(stage?.key))return '';
 return '真叶数记为 0。再看看展开的是子叶还是真叶。';
}
export function pairNote(stages,values,a,b){
 if(!stages[a]&&!stages[b])return '';
 const detail=[a,b].map(i=>'ABCD'[i]+' 组'+(stages[i]?.label??'未记录')).join('，');
 let prompt='';
 if(stages[a]&&stages[b]&&values[a]!=null&&values[b]!=null){
   if(stages[a].key===stages[b].key&&values[a]!==values[b])prompt='同一形态，读数也会不同。';
   if(stages[a].key!==stages[b].key&&values[a]===values[b])prompt='读数一样，观察到的形态却不同。再看一眼关键部位。';
 }
 return '自选形态 · '+detail+'。'+prompt;
}
