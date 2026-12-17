import type {FieldCrop as CropType} from '../school/fieldPlan.js';
import type {PlotId,PlotTerrainType,WeatherType} from '../types/simulation';
import type {DisasterType} from '../engine/disasters';
import {ground} from '../atlas/fieldShape.js';
import {stageList} from './atlasCrop';
import {names,reference,date,annualTable} from '../atlas/almanac.js';

// Only visual choices belong here. No agronomic thresholds, calculated
// health, probabilities, productivity, damage factors or calendar predictions.
export const appearance = {plain:'原貌',spots:'叶斑',visitors:'小动物',lean:'倾斜',yellow:'黄叶'};
export interface Field {
 plotId: PlotId;
 plotName: string;
 terrainType: PlotTerrainType;
 cropType: CropType;
 irrigated: boolean;
 fertilizer: number;
 atlasPhase: number;
 lifted?: boolean;
 display: keyof typeof appearance;
}
export interface Sandbox {
 solarTermIndex:number;
 solarTermName:string;
 timeOfDay:number;
 weather:WeatherType;
 rainfall:number;
 sunlight:number;
 plots:[Field,Field,Field,Field];
}

export { groups,CROP_METADATA,TERRAIN_METADATA } from '../school/fieldPlan.js';
export const SOLAR_TERMS=names.map((name:string,index:number)=>({
 name,index,season:'春夏秋冬'[Math.floor(index/6)],stamp:date(reference[index],true),
 source:annualTable(new Date(reference[index]*86400000).getUTCFullYear())
}));
export const DISASTERS:Record<DisasterType,{name:string,icon:string,weather?:WeatherType}>={
 sandstorm:{name:'沙尘暴',icon:'🌪️',weather:'cloudy'},haze:{name:'雾霾',icon:'🌫️',weather:'cloudy'},
 typhoon:{name:'台风',icon:'🌀',weather:'rainy'},stormSurge:{name:'风暴潮',icon:'🌊',weather:'rainy'},
 earthquake:{name:'地震',icon:'🫨'},locust:{name:'蝗群',icon:'🦗'}
};
export function selectTerm(index:number){
 return {solarTermIndex:index,solarTermName:SOLAR_TERMS[index].name};
}
export function selectedPhase(crop:CropType,index:number){
 const last=stageList(crop).length-1;
 if(!Number.isInteger(index)||index<0||index>last)throw Error('Unknown atlas phase for '+crop);
 return {atlasPhase:index};
}
function field(plotId:PlotId,cropType:CropType,terrainType:PlotTerrainType,key='full'):Field{
 const atlasPhase=stageList(cropType).findIndex(s=>s.key===key);
 return {plotId,plotName:['西北','东北','西南','东南'][plotId]+' '+(plotId+1)+' 号田',cropType,terrainType,
   ...selectedPhase(cropType,atlasPhase),irrigated:terrainType==='paddy',fertilizer:50,display:'plain'};
}
export function undergroundBeds():Sandbox['plots']{
 const crops:CropType[]=['potato','carrot','peanut','radish'];
 return crops.map((id,i)=>({...field(i as PlotId,id,'dryland'),lifted:true})) as Sandbox['plots'];
}
export function initialSandbox():Sandbox{
 return {...selectTerm(15),timeOfDay:10.5,weather:'sunny',rainfall:45,sunlight:85,
   plots:[field(0,'maize','dryland'),field(1,'rapeseed','greenhouse','flower'),field(2,'rice','paddy'),field(3,'wheat','mulch')]};
}
export function changeField(plot:Field,patch:Partial<Omit<Field,'plotId'|'plotName'>>):Field{
 const next={...plot,...patch};
 if(patch.cropType&&patch.cropType!==plot.cropType){
  next.atlasPhase=patch.atlasPhase??0;
  next.display='plain';
  next.lifted=false;
 }
 selectedPhase(next.cropType,next.atlasPhase);
 return next;
}

export function canLift(crop:CropType,phase:number){
 return ground(crop,stageList(crop)[phase].key)!==null;
}
export function compareRows(plots:Sandbox['plots'],source:Field,kind:'stage'|'appearance'){
 const looks:Field['display'][]=['plain','spots','visitors','yellow'];
 return plots.map(({plotId,plotName})=>({...source,plotId,plotName,
   display:kind==='stage'?'plain':looks[plotId],
   atlasPhase:kind==='stage'?Math.round(plotId*(stageList(source.cropType).length-1)/3):source.atlasPhase,
 })) as Sandbox['plots'];
}


export const settingFactors=[
   ['cropType','作物'],['terrainType','田块类型'],['irrigated','灌溉'],['fertilizer','施肥档位']
 ] as const;
export function compareSettings(a:Field,b:Field){
 const changed=settingFactors.filter(([key])=>a[key]!==b[key]).map(([,label])=>label);
 const same=settingFactors.filter(([key])=>a[key]===b[key]).map(([,label])=>label);
 const stage=a.cropType!==b.cropType?'作物不同，阶段不能按序号比较。':
   a.atlasPhase!==b.atlasPhase?'起始阶段不同。研究种植条件时，先选同一阶段。':'';
 const look=a.display!==b.display?'外观由你选择，不能用它判断哪项条件造成了变化。':'';
 const advice=changed.length>1?'想知道哪一项起作用，先让其他条件相同。':
   !changed.length?(stage||look?'四项都相同。':'四项都相同。想研究灌溉，可以只改一块田的开关。'):
   stage?'':changed[0]==='施肥档位'?'实验要另记实际施肥量。':
   changed[0]==='灌溉'?'实验要另记每次的水量和时间。':
   '还要分别测量温度、水分等条件。';
 return {changed,same,stage,look,advice};
}
