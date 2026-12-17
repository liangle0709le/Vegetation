// Blank entries in a whole row mean an explicit commitment to keep that
// condition the same. All entered numbers belong to the student's plan.
import {soils} from './rootWater.js';
export const conditions=[
 {key:'light',title:'每日光照',unit:'小时',min:0,max:24},
 {key:'water',title:'每日每株浇水',unit:'毫升',min:0},
 {key:'temperature',title:'平均气温',unit:'℃'},
 {key:'food',title:'每株用肥',unit:'克',min:0},
 {key:'method',title:'栽培方式',values:['土培','基质培','水培','气雾培']},
 {key:'soil',title:'土壤',values:[...soils.map(s=>s.name),'土样甲','土样乙']},
 {key:'house',title:'栽培环境',values:['露地','塑料大棚','日光温室','玻璃温室']}
];
import {airLabel} from './airChecks.js';
export const tempTimes=['daily','four','class'].map(k=>[k,airLabel(k)]);
export function temperatureMethod(plan){
 if(plan?.target!=='temperature')return null;
 return tempTimes.find(([key])=>key===plan.tempTimes)?.[1]??null;
}
export function blankDesign(id){
 return {id,stage:0,target:'light',confirmed:false,
  values:Object.fromEntries(conditions.map(row=>[row.key,['','','','']]))};
}
// Copy only the labels. The source example describes adult crops, not a
// starting stage, watering schedule, or observed outcome for this trial.
export function soilDesign(id,source){
 const plan=blankDesign(id);
 plan.target='soil';
 const a=soils[source?.left??0],b=soils[source?.right??1];
 if(a&&b&&a!==b)plan.values.soil=[a.name,b.name,a.name,b.name];
 plan.values.method.fill('土培');
 return plan;
}
export function checkDesign(plan){
 const changed=[],same=[],rows=[],issues=[];
 for(const item of conditions){
   const {key,title,unit,values,min,max}=item;
   // Trials saved before the soil row was added have no such entry.
   const entries=(plan.values[key]??['','','','']).map(v=>String(v).trim());
   if(entries.every(x=>!x)){
     if(key===plan.target)issues.push('填写四田的'+title+'。');
     else same.push(title);
     rows.push({key,title,unit,cells:Array(4).fill('约定相同')});
     continue;
   }
   const cells=entries.map((v,i)=>{
     const name='ABCD'[i]+' 田的'+title;
     if(!v){issues.push('补全 '+name+'。');return ''}
     if(values){
      if(!values.includes(v))issues.push('请重新选择 '+name+'。');
      return v;
     }
     if(!/^-?(?:\d{1,7}(?:\.\d{1,2})?|\.\d{1,2})$/.test(v)||Number(v)<min||Number(v)>max){
       issues.push(name+(key==='light'?'应在 0 到 24 小时之间。':min===0?'应为非负数，最多两位小数。':'请填数字，最多两位小数。'));
       return v;
     }
     return String(Number(v));
   });
   const varies=new Set(cells).size>1;
   (varies?changed:same).push(title);
   rows.push({key,title,unit,cells,varies});
 }
 const soil=plan.target==='soil'||plan.values.soil?.some(Boolean);
 if(soil){
   const method=rows.find(r=>r.key==='method');
   if(plan.values.method.every(v=>!v))method.cells.fill('土培');
   else if(method.cells.some(v=>v!=='土培'))issues.push('填写了土壤，四田都要用土培。');
 }
 const target=rows.find(r=>r.key===plan.target);
 if(!issues.length){
   if(!target)issues.push('请重新选择研究条件。');
   else if(!target.varies)issues.push('四田的'+target.title+'相同。请给至少一块田设置不同的值。');
   const extra=rows.filter(r=>r.key!==plan.target&&r.varies);
   if(extra.length)issues.push('还改变了'+extra.map(r=>r.title).join('、')+'。请把这些行调成相同。');
 }
 return {rows,changed,same,target,problem:issues.join(' '),ready:!issues.length&&plan.confirmed===true};
}
export function initialFields(plan){
 const {ready,target}=checkDesign(plan);
 if(!ready)throw Error('Incomplete experiment design');
 return target.cells.map(v=>({id:plan.id,index:plan.stage,condition:target.title+' '+v+(target.unit||'')}));
}
export function tableRows(plan){
 const rows=checkDesign(plan).rows.filter(r=>r.key!=='soil'||plan.target==='soil'||plan.values.soil?.some(Boolean)).map(r=>[r.title+(r.unit?'（'+r.unit+'）':''),...r.cells]);
 const times=temperatureMethod(plan);
 if(times)rows.push(['每天测温',...Array(4).fill(times)]);
 return rows;
}
