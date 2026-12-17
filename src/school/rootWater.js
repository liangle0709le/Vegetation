// FAO-56 ch. 8, Example 36. Only the two crops represented in the school atlas.
// The original exercise uses fixed p per crop and rounds RAW to whole mm.
import {sources} from './watering.js';
export const reference=sources.balance;
export const profiles={
 tomato:{name:'番茄',depth:8,p:40,stage:'young'},
 maize:{name:'玉米',depth:12,p:55,stage:'fill'}
};
export const soils=[
 {name:'壤砂土',source:'Loamy sand',fc:15,wp:6},
 {name:'粉土',source:'Silt',fc:32,wp:15},
 {name:'粉质黏土',source:'Silty clay',fc:35,wp:23}
];
export const matches=[[0,1],[2,3],[0,2],[1,3]];
export function soilWater(id,index){
 if(!Object.hasOwn(profiles,id)||!Number.isInteger(index)||!soils[index])throw RangeError('Unknown FAO-56 combination');
 const crop=profiles[id],soil=soils[index];
 const perMetre=(soil.fc-soil.wp)*10;
 const total=perMetre*crop.depth/10;
 return {id,soil,name:crop.name,metres:crop.depth/10,p:crop.p/100,perMetre,total,ready:Math.round(total*crop.p/100)};
}
export function soilFields(left,right){
 if(left===right)throw RangeError('Choose two different soils');
 return ['tomato','tomato','maize','maize'].map((id,i)=>({...soilWater(id,i%2?right:left),letter:'ABCD'[i]}));
}
export function soilComparison(rows,pair,mode){
 const [a,b]=matches[pair].map(i=>rows[i]);
 const metric=mode?'易利用水量':'总有效水量';
 const key=mode?'ready':'total';
 const same=a.id===b.id;
 const control=same?`同种作物，根深都取 ${a.metres} 米。只换土壤。`:
  `同为${a.soil.name}。换了作物，算例取的根深${mode?'和易利用比例':''}也变了。`;
 const lines=[a,b].map(f=>`${f.letter} 田${f.name} · ${f.soil.name} ${f[key]} 毫米`);
 const delta=Math.abs(a[key]-b[key]);
 const result=delta?`${a[key]>b[key]?a.letter:b.letter} 田多 ${delta} 毫米。`:'两田相同。';
 const record='FAO-56 第 8 章例 36 · '+metric+'。'+control+lines.join('，')+'。'+result+'仅为算例，不表示今天应浇的水量。'+reference;
 return {control,lines,result,record,metric};
}
export function soilRows(){
 return [['作物','土壤','例 36 原文土类','假设根深（米）','田间持水量（体积比）','萎蔫点（体积比）','每米土层总有效水量（毫米）','易利用比例 p','总有效水量（毫米）','易利用水量（毫米）','依据','原文'],
  ...Object.keys(profiles).flatMap(id=>soils.map((s,i)=>{
   const r=soilWater(id,i);
   return [r.name,s.name,s.source,r.metres,s.fc/100,s.wp/100,r.perMetre,r.p,r.total,r.ready,
   'FAO-56 第 8 章例 36，式 82、83。按算例固定 p，易利用水量取整。不能作为灌溉量。',reference];
  }))];
}
