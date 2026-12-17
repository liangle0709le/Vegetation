import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
function shuffle(items,random){
 for(let i=items.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [items[i],items[j]]=[items[j],items[i]];
 }
 return items;
}

// Each stage is the target once. Draw other stages of the same crop as foils.
export function questions(id,random=Math.random){
 const stages=schedules[id].stages.map((_,index)=>({id,index,...criterion(id,index)}));
 return shuffle(stages,random).map(target=>{
   const rest=shuffle(stages.filter(x=>x!==target),random).slice(0,3);
   const fields=shuffle([target,...rest],random);
   return {target,fields,answer:fields.indexOf(target)};
 });
}
