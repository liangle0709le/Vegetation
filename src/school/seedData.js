import {criterion} from '../atlas/criteria.js';
import {labels} from '../atlas/directory.js';

// J. F. Harrington, second table, not the germination limits in table one.
// Keep the original Fahrenheit headings and the two non-numeric cells distinct.
export const source='https://extension.oregonstate.edu/catalog/soil-temperature-conditions-vegetable-seed-germination';
export const credit='Harrington · 俄勒冈州立大学推广站 · 2013 年发布，2024 年复核';
export const maizeSource='http://www.dznky.cn/index.php?id=1623';
const F=[32,41,50,59,68,77,86,95,104];
const few='Little or no germination',unknown='Not tested';
const data={
 tomato:['Tomato',[few,few,43,14,8,6,6,9,few]],
 maize:['Corn',[few,few,22,12,7,4,4,3,few]],
 lettuce:['Lettuce',[49,15,7,4,3,2,2,few,few]],
 cucumber:['Cucumber',[few,few,few,13,6,4,3,3,unknown]],
 eggplant:['Eggplant',[unknown,unknown,unknown,13,8,5,unknown,unknown,unknown]],
 carrot:['Carrot',[few,51,17,10,7,6,6,8,few]],
 radish:['Radish',[unknown,29,11,6,4,3,3,unknown,unknown]],
 pea:['Pea',[unknown,36,13,9,7,6,6,unknown,unknown]]
};
export const soilTemps=F.map(f=>(f-32)*5/9);
export const seedIds=Object.keys(data);
export const example=()=>({id:'tomato',temps:[15,20,25,35],day:0});
export function reading(id,temp){
 const i=soilTemps.indexOf(temp);
 if(!Object.hasOwn(data,id)||i<0)throw RangeError('No source row or column');
 const [crop,values]=data[id],raw=values[i];
 const days=typeof raw==='number'?raw:null;
 return {id,name:labels[id],crop,temp,f:F[i],raw,days,
   status:days!==null?days+' 天':raw===few?'极少或未发芽':'未试验'};
}
export function compareSeeds({id,temps,day}){
 if(temps.length!==4||new Set(temps).size!==4)throw RangeError('Choose four different soil temperatures');
 const items=temps.map(t=>reading(id,t));
 const dates=[...new Set(items.map(r=>r.days).filter(n=>n!==null))].sort((x,y)=>x-y);
 const max=dates.at(-1)??0;
 if(!Number.isInteger(day)||day<0||day>max)throw RangeError('Day outside table');
 const beds=items.map(r=>{
   const reached=r.days!==null&&r.days<=day;
   const msg=r.days===null?r.status:reached?'第 '+r.days+' 天出苗':'待出苗';
   return {...r,reached,index:reached?0:-1,label:r.temp+' ℃ · '+msg};
 });
 const numeric=items.filter(r=>r.days!==null).sort((a,b)=>a.temp-b.temp);
 const first=items.filter(r=>r.days===dates[0]).map(r=>r.temp+' ℃').join('、');
 const gap=numeric.length===1?'只有 '+first+' 有出苗天数，不能比较早晚。':first?'有天数记录的组中，'+first+' 最早，第 '+dates[0]+' 天。':'这四组都没有出苗天数，换个土温试一试。';
 // Prefer an actual reversal to an equal pair. Only compare measured points.
 let counter='';
 for(const warm of numeric)for(const cool of numeric){
   if(warm.temp>cool.temp&&warm.days>cool.days)
    counter=warm.temp+' ℃ 比 '+cool.temp+' ℃ 暖，出苗反而晚了 '+(warm.days-cool.days)+' 天。';
 }
 if(!counter&&numeric.length>=2){
   const a=numeric[0],b=numeric.at(-1);
   counter=b.temp+' ℃ 和 '+a.temp+' ℃ 相比，'+(a.days===b.days?'出苗一样早。':'出苗早了 '+(a.days-b.days)+' 天。');
 }
 return {beds,dates,max,summary:gap+counter};
}
export function seedNote(c){
 const {beds}=compareSeeds(c);
 return labels[c.id]+' · 播深 1.27 厘米 · 土温与出苗用时。'+beds.map(r=>r.temp+' ℃ '+r.status).join('，')+'。仅限原表条件。'+credit+'，第二张表。'+source;
}
export function seedRows(){
 return [['作物','原表行名','原表土温 °F','土温 ℃','播深 英寸','原表单元格','出苗天数','记录说明','原表位置','出处','原文','图鉴示意','分期依据','分期原文'],
  ...seedIds.flatMap(id=>soilTemps.map(t=>{
    const r=reading(id,t),stage=criterion(id,0);
    return [r.name,r.crop,r.f,r.temp,0.5,r.raw,r.days??'',r.days===null?r.status:'有天数记录',
      '第二张表 · Days to appearance of seedlings',credit,source,stage.label,stage.citation,stage.url];
  }))];
}
