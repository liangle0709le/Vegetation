import climate from '../components/nanjing.json';
import { WHEAT } from '../engine/cultivars.ts';

export const colors=['#106548','#ad5313','#2d6499','#834692'];
export const terms=['寒露','霜降','立冬','小雪'];
export const standard=[0,16,31,45];
export const dates=climate.time;
export const base=WHEAT.baseTemp;
export const weatherUrl='https://archive-api.open-meteo.com/v1/archive?latitude=32.06&longitude=118.8&start_date=2023-10-08&end_date=2024-02-29&daily=temperature_2m_mean&timezone=Asia%2FShanghai&models=era5';
export const climateRef='https://ijpp.gau.ac.ir/article_1267_5516bc51d137246e9188c8ee29092420.pdf';
// Integer tenths make close readings and ties reproducible, even across a leap day.
const temp=climate.temperature_2m_mean;
const cumulative=[0];
for(const t of temp)cumulative.push(cumulative[cumulative.length-1]+Math.max(0,Math.round((t-base)*10)));
// Salazar-Gutierrez et al. (2013), pp. 754–755, tables 5 and 6.
// AGS2020 planting to heading. These study means never drive the model.
export const headingStudy={base:3.1,zeroHeat:1553,estimatedHeat:1131,days:142};
const aboveZero=[0];
for(const t of temp)aboveZero.push(aboveZero.at(-1)+Math.max(0,Math.round(t*10)));
export function zeroBase(sow,at){
  if(!Number.isInteger(sow)||!Number.isInteger(at)||sow<0||at<sow||at>=temp.length)return null;
  return {added:(aboveZero[at+1]-aboveZero[at])/10,heat:(aboveZero[at+1]-aboveZero[sow])/10};
}
export const shortDate=i=>dates[i].slice(5).replace('-','/');
export const endIndex=(sows,age)=>dates.length-1-(age?Math.max(...sows):0);
export function readDay(sow,age,index){
  const at=age?sow+index:index;
  if(at<sow||at>=dates.length)return null;
  return {at,count:at-sow+1,mean:temp[at],added:(cumulative[at+1]-cumulative[at])/10,
    heat:(cumulative[at+1]-cumulative[sow])/10};
}
export function readings(sows,age,index){
  return sows.map(s=>readDay(s,age,index));
}
export function contrast(a,b,x,y,unit,precision=1){
  const diff=Number((x-y).toFixed(precision));
  if(!diff)return `${a}和${b}的读数相同。`;
  return `${diff>0?a:b}比${diff>0?b:a}多 ${Math.abs(diff).toFixed(precision)} ${unit}。`;
}
export const methods=[
 ['土培','根扎在土壤里，从土壤中的水分吸收溶解的矿质养分。'],
 ['基质培','根固定在疏松的材料里。水和养分可以通过滴灌送到根旁。'],
 ['水培','根直接接触营养液。图中是一层沿着槽底流动的营养液。'],
 ['气雾培','根悬在空气里。喷头把营养液变成细小的液滴，喷到根上。']
];
// Cross-sections are teaching views of the root environment, not exact
// reproductions of the full experimental equipment.
export function rootTip(study,i){
 if(study===1&&i===2)return '根接触营养液。这项试验给营养液通气，图中的气泡表示通气。';
 if(i===1)return study===0?'根扎在泥炭和珍珠岩里，滴灌管把营养液送到根旁。':'这项试验用花盆装基质。材料疏松，能支撑根。';
 return methods[i][1];
}
// Separate publications. Do not combine treatments or imply missing soil/aeroponic data.
// Arrays are keyed by method index, with no extrapolation for unmeasured systems.
export const studies=[
 {name:'无土栽培',source:'Li 等（2018）表 1、表 2',url:'https://doi.org/10.3390/horticulturae4040035',
  common:'同一品种、同一座文洛型玻璃温室、相同的营养液配方。',
  detail:'装置见第 2.1 节，栽培安排见第 2.2 节。只取 Dasusheng 生菜一组。基质为泥炭与珍珠岩，水培用营养液膜技术。三种装置的供液方式和空间布局也不同。鲜重取表 1 的均值。根总长取表 2 的均值，文中方法写取 5 株测根，表注写 9 株，这里不引用样本量。',
  metrics:[
    {name:'地上部鲜重',unit:'克',digits:1,values:[null,49.2,88.8,37.8],se:[null,2.34,9.47,2.67],group:[null,'b','a','b'],table:1,explain:'刚收下、去掉表面水分的茎和叶一起称，里面还含着水。'},
    {name:'根总长',unit:'厘米',digits:0,values:[null,724,581,3043],se:[null,126,113,231],group:[null,'b','b','a'],table:2,explain:'把每条根和分枝的长度加起来。总长很大，根也能装在小容器里。'},
    {name:'根鲜重',unit:'克',digits:2,values:[null,6.92,8.78,8.67],se:[null,.43,1.24,1.20],group:[null,'b','a','a'],table:1,explain:'去掉表面水分后称根。水培和气雾培只差 0.11 克，原文没有检出两组间的显著差异。'}
  ]},
 {name:'含土培的试验',source:'Hameed 等（2022）第 2.1、4 节与图 2',url:'https://doi.org/10.3390/metabo12050444',
  common:'同一品种、同一温室、相同氮源比例、同在处理第 49 天称重。',
  detail:'上海交通大学温室盆栽试验。只取 Yidali 生菜，铵态氮占 25%、硝态氮占 75% 的处理。不同系统的供肥条件有差别。土培使用花盆，结果不能直接推到露天农田。',
  metrics:[{name:'地上部鲜重',unit:'克',digits:1,values:[61.5,45.9,80.0,null],explain:'第 49 天的茎叶鲜重。另一项研究的品种和试验条件不同，两组不能拼成一次排名。'}]}
];
export const rootChallenges=[
 [
  ['哪一组用喷头把营养液变成小液滴？',3,'看根的两侧，找对着根的喷头。'],
  ['哪一组有浅浅一层营养液沿槽流动？',2,'观察槽底的箭头。'],
  ['哪一组能看到滴灌管和白色的珍珠岩？',1,'找一找根旁的白色颗粒。']
 ],
 [
  ['哪一组的营养液里画着气泡？',2,'观察根周围的蓝色液体。'],
  ['哪一组用盆装土，不能代表露天大田？',0,'找一找根和土壤接触的那组。'],
  ['哪一组在这次试验里没有测量数据？',3,'看哪张卡片写着“仅看结构”。']
 ]
];
export function letterResult(metric,a,b){
 if(!metric.group?.[a]||!metric.group[b]||a===b)return '';
 return metric.group[a]===metric.group[b]?'原文把两组标为同一字母，未检出显著差异。':'原文的分组字母不同，检出了显著差异。';
}
export const studyRows=(s,m)=>studies[s].metrics[m].values.flatMap((x,i)=>x===null?[]:[i]);
// Use the first date with paired measurements, even when earlier rows are incomplete.
export function growth(rows,day,a,b){
 const measured=rows.filter(r=>r.day<=day&&[a,b].every(i=>Number.isFinite(r.values[i])));
 const start=measured[0],end=measured[measured.length-1];
 if(measured.length<2||end.day!==day||a===b)return null;
 return {start,gains:[a,b].map(i=>Number((end.values[i]-start.values[i]).toFixed(1)))};
}
export const maxDay=3650;
export function observations(rows,count){
 const complete=[],errors=[],seen=new Set();
 rows.forEach(({day,values},i)=>{
   if(day===''&&values.slice(0,count).every(v=>v===''))return;
   const d=Number(day);
   if(day===''||!Number.isInteger(d)||d<1||d>maxDay||seen.has(d)){
     errors.push('第 '+(i+1)+' 行需要填写不重复的观察天数（1 至 '+maxDay+'）。');return;
   }
   seen.add(d);
   const points=values.slice(0,count).map(v=>v===''?null:Number(v));
   if(points.some(x=>x!==null&&(!Number.isFinite(x)||x<0||x>10000))){
     errors.push('第 '+(i+1)+' 行有读数超出记录范围。');return;
   }
   complete.push({day:d,values:points});
 });
 return {rows:complete.sort((a,b)=>a.day-b.day),errors};
}


// APSIM-Wheat 7.5 documentation pp. 5–6, eqs. 4 and 7. This classroom
// approximation uses ERA5 mean air temperature as a proxy for crown temperature.
// Keep it separate from the 3.1 °C planting-to-heading exercise.
export function wheatThermal(t){
 return t<=0||t>=34?0:t<=26?t:26*(34-t)/8;
}
export const apsimRef='https://www.apsim.info/wp-content/uploads/2019/09/WheatDocumentation.pdf';
export const emergenceTarget=40+1.5*40;
export function emergenceDetails(sow,at){
 if(at<sow||sow<0||at>=temp.length)return null;
 let sum=0;
 for(let day=sow;day<=at;day++){
   sum+=wheatThermal(temp[day]);
   if(sum>=emergenceTarget-1e-9)return {first:day,total:sum};
 }
 return {first:null,total:sum};
}
export function emergence(sow,at){
 return emergenceDetails(sow,at)?.first!=null;
}
