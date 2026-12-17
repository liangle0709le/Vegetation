import {fao56,fao56URL} from '../atlas/fao56.ts';
import {cultivation} from '../atlas/fieldWater.js';
import {labels as cropNames} from '../atlas/directory.js';
import {schedules} from '../atlas/stages.js';
export {fao56URL};

// The shape is an illustration for recognising the species. No date or
// coefficient is inferred from a BBCH stage or from the 3D model.
const shapes={rice:'head',wheat:'head',maize:'flower',rapeseed:'flower',cotton:'young',
 soybean:'young',eggplant:'young',tomato:'young',strawberry:'grow',cucumber:'young',
 pear:'grow',apple:'grow',peach:'grow'};
const midNotes={
 rapeseed:'中期范围 1.00–1.15，课堂取 1.10。',cotton:'中期范围 1.15–1.20，课堂取 1.15。',
 maize:'取籽粒玉米这一行。',cucumber:'取鲜食黄瓜这一行。'
};
export const ids=Object.keys(fao56);
export const reference=[4,5]; // FAO-56, chapter 6 examples 24 and 25, ET0 only.
export function description(id){
 const source=fao56[id],index=schedules[id].stages.findIndex(s=>s.key===shapes[id]);
 if(!source||index<0)throw Error('Missing crop or illustration');
 return {id,name:cropNames[id],index,stage:schedules[id].stages[index],kc:source.values[1],
  row:source.row,condition:source.condition,
  midNote:midNotes[id]||(['apple','peach','pear'].includes(id)?source.condition:'取表中中期值。'),...cultivation(id)};
}
export function fields(left,right){
 return reference.flatMap((et0,r)=>[left,right].map((id,i)=>{
   const crop=description(id);
   const hundredths=Math.round(crop.kc*100)*et0;
   return {...crop,letter:'ABCD'[r*2+i],et0,hundredths,mm:(hundredths/100).toFixed(2)};
 }));
}
export const pairs=[[0,1],[2,3],[0,2],[1,3]];
export function compare(values,pair){
 const [a,b]=pairs[pair].map(i=>values[i]);
 const delta=b.hundredths-a.hundredths;
 const difference=delta===0?'两田一样多。':
   (delta>0?b.letter:a.letter)+' 田多 '+(Math.abs(delta)/100).toFixed(2)+' 毫米/天。';
 const control=a.et0===b.et0?
   (a.id===b.id?'两田条件相同。':'参考蒸散量相同，比较作物。'):
   '作物相同，比较参考蒸散量。';
 const describe=f=>f.letter+' 田'+f.name+'，'+f.kc.toFixed(2)+' × '+f.et0+' ＝ '+f.mm+' 毫米/天';
 return {difference,control,record:'FAO-56 表 12、式 58 · 中期推算。'+control+describe(a)+'。'+describe(b)+'。'+difference+'估计的是蒸散量，不能直接用作浇水量。'};
}
export function waterRows(){
 return [['作物','FAO-56 表 12 原文行','中期 Kc（无量纲）','表 12 取值说明（含其他时段）','ET₀ 4 时 ETc（毫米/天）','ET₀ 5 时 ETc（毫米/天）','推算依据','原文','栽培举例','栽培依据','链接'],
  ...ids.map(id=>{
   const [first,,second]=fields(id,id);
   return [first.name,first.row,first.kc.toFixed(2),first.condition,first.mm,second.mm,
     'FAO-56 第 6 章式 58。借例 24、25 的 ET₀ 作课堂假设，非实测或灌溉量。',fao56URL,first.description,first.ref,first.url];
  })];
}

// Example 28, Figure 36. A separate dry-bean example, not a calendar for the atlas.
export function bean(day){
 if(!Number.isInteger(day)||day<1||day>100)throw RangeError('FAO-56 Example 28: days 1–100');
 const phase=day<=25?'初期':day<=50?'发育期':day<=80?'中期':'后期';
 const kc=day<=25 ? 0.15 : day<=50 ? 0.15+(day-25)/25*(1.19-.15):day<=80?1.19:1.19+(day-80)/20*(.35-1.19);
 return {day,phase,kc};
}
