import {labels,groups} from '../atlas/directory.js';
export {groups};
import {schedules} from '../atlas/stages.js';

function names(rows){
 return Object.fromEntries(Object.entries(rows).map(([k,label])=>[k,{label}]));
}
export const CROP_METADATA=names(labels);
export const TERRAIN_METADATA=names({
 paddy:'水田',dryland:'旱地高畦',mulch:'覆膜地',greenhouse:'塑料大棚',solar_greenhouse:'日光温室',
 glass_greenhouse:'文洛型玻璃温室',multispan_film_greenhouse:'连栋薄膜温室',pc_sheet_greenhouse:'阳光板温室',
 sawtooth_greenhouse:'锯齿形温室',photovoltaic_greenhouse:'光伏温室',geodesic_dome_greenhouse:'穹顶温室'
});

// Only qualitative, scoped examples here. Never apply them as a plot modifier.
export const landGuide={
 paddy:{question:'稻田要一直有水吗？',answer:'水田里的水层能帮助压住杂草。有的稻田在施肥前会排水，之后再灌水。',
   ref:'FAO · 稻田灌溉，第 4.1、4.4 节',url:'https://www.fao.org/4/t7202e/t7202e07.htm'},
 dryland:{question:'下大雨时，畦顶的水往哪走？',answer:'畦顶略微隆起，水就能向两侧流进沟里。还要看沟的坡度，才能判断排水是否顺畅。',
   ref:'FAO · 沟灌，第 3.2 节，图 30',url:'https://www.fao.org/4/s8684e/s8684e04.htm'},
 mulch:{question:'地膜能帮土壤留住水吗？',answer:'覆盖地膜能减少土表水分蒸发。想知道膜下的土有多湿，还得测土壤里的水分。',
   ref:'FAO 56 · 第 10 章，地表覆盖',url:'https://www.fao.org/4/X0490E/x0490e0g.htm'}
};
export const housePages={
 greenhouse:'plastic-arch',solar_greenhouse:'solar',glass_greenhouse:'glass',
 multispan_film_greenhouse:'multispan-film',pc_sheet_greenhouse:'pc-sheet',
 sawtooth_greenhouse:'sawtooth',photovoltaic_greenhouse:'photovoltaic',geodesic_dome_greenhouse:'geodesic-dome'
};

// Share a small, allowlisted plan. Symptoms, risk assumptions, notebook
// entries, dates and measurements are deliberately absent.
export function fieldLink(fields){
 const plan=fields.map(f=>[f.cropType,f.atlasPhase,f.terrainType,Number(f.irrigated),f.fertilizer].join('.'));
 return './index.html?plots='+plan.join('~')+'#plot-lab';
}

export function unpack(raw){
 if(typeof raw!=='string'||!raw||raw.length>300)return null;
 const parts=raw.split('~');
 if(parts.length!==4)return null;
 const fields=[];
 for(const part of parts){
  const match=/^([a-z]+)\.(\d)\.([a-z_]+)\.([01])\.(100|[1-9]?\d)$/.exec(part);
  if(!match)return null;
  const [,id,phase,terrain,water,level]=match;
  if(!Object.prototype.hasOwnProperty.call(CROP_METADATA,id)||
    !Object.prototype.hasOwnProperty.call(TERRAIN_METADATA,terrain)||!schedules[id].stages[+phase])return null;
  fields.push({id,index:+phase,terrain,water:water==='1',level:+level});
 }
 return fields;
}

export function planSummary(fields){
 const changed=[],same=[];
 for(const [key,title] of [['id','作物'],['index','阶段'],['terrain','田块类型'],['water','灌溉'],['level','施肥档位']]){
  if(key==='index'&&changed.includes('作物'))continue;
  const equal=fields.every(f=>f[key]===fields[0][key]);
  (equal?same:changed).push(title);
 }
 const advice=changed.includes('作物')?'不同作物的阶段不能按序号直接相比。':
  changed.length===0?'设置相同。试着只改一个条件再比较。':
  changed.length>1?'同时改变了多项，不能单独判断其中一项的作用。':
  changed[0]==='阶段'?'这是形态对照，不能据此判断生长速度。':
  '只改变一项设置。要验证它的作用，还需要重复观察并记录读数。';
 return {same,changed,advice};
}

export function toDraft(fields){
 return fields.map(({id,index,terrain,water,level})=>({
  id,index,condition:TERRAIN_METADATA[terrain].label+' · '+(water?'开闸':'关闸')+' · 施肥档位 '+level
 }));
}
