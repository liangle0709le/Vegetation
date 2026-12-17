import {criterion} from '../atlas/criteria.js';
import {schedules} from '../atlas/stages.js';
import {labels} from '../atlas/directory.js';

export const chapter='https://www.fao.org/4/y7223e/y7223e0a.htm';
export const source=chapter+'#bm10.8';
export const credit='FAO《霜冻防护》卷一，第 4 章表 4.7，转引 Proebsting 和 Mills（1978）';
// Original rows in tenths of °C. Keep the table's cultivar and stage names
// distinct from the atlas cultivar and its coarser morphology.
export const frostRows=[
 ['apple','Apples','First pink',-28,-59],['apple','Apples','First bloom',-23,-39],
 ['pear','Pears (Bartlett)','First white',-43,-94],['pear','Pears (Bartlett)','First bloom',-32,-69],
 ['peach','Peaches (Elberta)','First pink',-41,-92],['peach','Peaches (Elberta)','First bloom',-33,-59],
 ['cherry','Cherries (Bing)','First white',-27,-49],['cherry','Cherries (Bing)','First bloom',-28,-41]
];
export const fruitIds=[...new Set(frostRows.map(r=>r[0]))];
const phases={'First white':'花蕾初露白','First pink':'花蕾初露粉','First bloom':'初花'};
export function observation(row){
 const [id,fruit,stage,t10,t90]=row;
 const key=stage==='First bloom'?'flower':'bud';
 const index=schedules[id].stages.findIndex(s=>s.key===key);
 const shape=criterion(id,index);
 const variety=fruit.match(/\((.+)\)/)?.[1]||'表中未注明品种';
 return {id,index,fruit,stage,label:phases[stage],name:labels[id],variety,shape,t10,t90};
}
export const fruitName=id=>labels[id];
export const temp=v=>(v/10).toFixed(1)+' ℃';
export const rate=key=>key==='t10'?10:90;
export function compareFrost(id,key){
 const [bud,bloom]=frostRows.filter(r=>r[0]===id).map(observation);
 const delta=bloom[key]-bud[key];
 return {bud,bloom,delta,answer:delta>0?1:0,
   summary:bud.name+'（'+bud.variety+'）'+bud.label+' '+temp(bud[key])+'，初花 '+temp(bloom[key])+'。初花比花蕾'+(delta>0?'高':'低')+' '+temp(Math.abs(delta))+'。'};
}
export function frostTable(){
 return [['果树','原表行','品种','阶段','原表阶段','持续分钟','受冻死亡 10% / ℃','受冻死亡 90% / ℃','温度资料','原表','图鉴形态示意','分期依据','分期原文'],
  ...frostRows.map(row=>{
   const f=observation(row);
   return [f.name,f.fruit,f.variety,f.label,f.stage,30,f.t10/10,f.t90/10,credit,source,f.shape.label,f.shape.citation,f.shape.url];
  })];
}
