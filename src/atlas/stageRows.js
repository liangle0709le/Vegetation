import {checkLabel} from './fieldChecks.js';
import {labels,groups,categories} from './directory.js';
import sources from './sources.json';
import {schedules} from './stages.js';
import {criterion} from './criteria.js';

export {categories};
export function stageRows(){
 const rows=[['类别','作物','图鉴节点','观察特征（教学示意）','分期范围','参考文献','页码与阶段','原文','植物资料','田间判据代码','田间观察提示']];
 groups.forEach((group,k)=>group.forEach(id=>schedules[id].stages.forEach((_,i)=>{
   const s=criterion(id,i);
   rows.push([categories[k],labels[id],s.label,s.note,s.section,
    id==='sorghum'?'Kansas State University, Grain Sorghum Production Handbook C687':'Meier (ed.), Growth stages of mono- and dicotyledonous plants, BBCH Monograph (2018)',
    s.citation,s.url,sources[id]?.doc||'见冬小麦图鉴',checkLabel(s),s.check?.text||'']);
 })));
 return rows;
}
