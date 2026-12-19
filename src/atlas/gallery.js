// The school gallery includes observation-only species outside the simulation.
import {groups as original,crops as base} from './catalog.js';
import {schedules as plans,stageSource as originalSource} from './stages.js';
import {criterion as originalCriterion} from './criteria.js';
import {plantTasks as tasks} from './plantTasks.js';
import {additions} from './galleryData.js';

export const groups=original.map(g=>g.slice()), crops={...base}, schedules={...plans}, plantTasks={...tasks};
for(const [id,{group,article,plan,tasks}] of Object.entries(additions)){
 groups[group].push(id);
 crops[id]=article;
 schedules[id]=plan;
 plantTasks[id]=tasks;
}
export const stageSource=id=>additions[id]?.ref??originalSource(id);
export function criterion(id,index){
 if(!additions[id])return originalCriterion(id,index);
 const [url,citation]=stageSource(id);
 return {...schedules[id].stages[index],section:'形态观察，不表示生长天数',citation,url,check:null};
}
