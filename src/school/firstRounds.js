import {sample,record,series} from './maizeWeeks.js';
import {compareChanges} from './changes.js';

// Both readings in a pair are seven days apart within each year.
// The second round deliberately reverses the relationship between rank and gain.
function round(indices,end){
 const task=compareChanges(indices.map(i=>{
   const a=sample(i,end-1),b=sample(i,end);
   return {i,year:a.year,from:a.short,to:b.short,before:a.cm,after:b.cm};
 }),'厘米');
 const names=indices.map(i=>series[i].letter+' 田');
 const proof=indices.map(i=>record(i,end)).join(' ')+task.detail+task.result;
 return {end,task,names,proof,correct:task.rows[0].gain>task.rows[1].gain?0:1};
}
export const lessons=[round([2,3],10),round([0,1],1)];
