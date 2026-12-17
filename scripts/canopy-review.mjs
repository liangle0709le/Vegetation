// A crop-specific peak cannot be inferred from the general FAO range or
// from one observation at flowering. Retain all original review statuses.
import {definition,dataURL,trial,format,sites,seasons,source,licence} from '../src/school/canopyData.js';
export function reviewPeak(id,value){
 const wheat=id==='wheat';
 const example=trial(1,0).find(f=>f.n===240);
 const scope=wheat?
  `Zhang 等（2021）S1 第 2 表 ${example.first}–${example.last}，藁城 2019–2020 年 KN199 的 N240 处理开花期均值 ${format(example.means[0],0)}。这是特定处理的开花期读数，不能当作其他品种的全季峰值。`:
  id==='maize'?'图 8 的玉米绿叶面积指数随生长季变化，只说明趋势。':'';
 return {
   ref:'FAO-56 第 2 章，式 5 下方和图 8'+(wheat?'；Zhang 等（2021）S1 第 2 表':''),
   url:definition+(wheat?' '+dataURL:''),
   note:`旧模型把 ${value} 作为叶面积指数曲线的基准峰值，还乘以胁迫等因子。FAO 提到许多长成的作物常见 3 至 5，但依品种、密度、生育期而变，不能用这个范围判定本条。${scope}原参考 [35][36] 未指明该值的标定表，仍缺对应试验依据。`
 };
}

export function wheatChecks(profile,plot){
 const head=['生长季','地点','品种','处理','S1 第 2、4 表范围','开花期叶面积指数均值','旧模型峰值参数（未核）',
  '实收均值 kg/ha（含水量 13%）','实收均值 kg/亩（含水量 13%）','旧作物表 kg/亩（未核）','旧沙盘 kg/亩（未核）','计算与口径','文献','数据','许可'];
 const scope='两表各自取三次重复的均值，未逐行配对。按 1 公顷等于 15 亩用原均值换算，最后取两位小数。开花期不能代表全季峰值，旧产量未标明同一含水量、品种和栽培条件。';
 const rows=[];
 seasons.forEach((season,i)=>sites.forEach((site,j)=>{
   for(const f of trial(i,j)){
     const [leaf,grain]=f.means;
     rows.push([season,site,'KN199',f.code,f.first+'–'+f.last,format(leaf,0),profile.maxLai,
       grain.toFixed(2),(grain/15).toFixed(2),profile.baseYield,plot.baseYield,scope,source,dataURL,licence]);
   }
 }));
 return [head,...rows];
}

export function wheatScope(field){
 const peak=field==='maxLai';
 const values=seasons.flatMap((_,i)=>sites.flatMap((_,j)=>trial(i,j).map(f=>
   Number((peak?f.means[0]:f.means[1]/15).toFixed(2)))));
 return {url:dataURL,ref:'Wheat-scope.csv · S1 第 '+(peak?'2':'4')+' 表',
   note:'Zhang 等（2021）KN199 的 30 个处理组合，'+(peak?'开花期叶面积指数':'13% 含水量实收产量')+
       '均值范围 '+Math.min(...values)+' 至 '+Math.max(...values)+(peak?'':' kg/亩')+'。仅作对照，不能标定旧值。'};
}
