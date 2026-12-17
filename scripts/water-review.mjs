// FAO-56 table 22. These are comparison references only. They do not
// calibrate the legacy five soil-moisture targets or forecast growth.
import {sources} from '../src/school/watering.js';
export const maizeClimate='http://www.dznky.cn/index.php?id=1623';
export const depletion={
 rice:['Rice','0.5-1.0','0.20'],
 wheat:['Winter Wheat','1.5-1.8','0.55'],
 maize:['Maize, Field (grain) (field corn)','1.0-1.7','0.55'],
 rapeseed:['Rapeseed, Canola','1.0-1.5','0.60'],
 soybean:['Soybeans','0.6-1.3','0.50'],
 cotton:['Cotton','1.0-1.7','0.65'],
 eggplant:['Egg Plant','0.7-1.2','0.45'],
 tomato:['Tomato','0.7-1.5','0.40'],
 strawberry:['Strawberries','0.2-0.3','0.20'],
 cucumber:['Cucumber - Fresh Market','0.7-1.2','0.50'],
 pear:['Apples, Cherries, Pears','1.0-2.0','0.50'],
 apple:['Apples, Cherries, Pears','1.0-2.0','0.50'],
 peach:['Apricots, Peaches, Stone Fruit','1.0-2.0','0.50']
};
export function reviewWater(id,values){
 const [row,root,p]=depletion[id];
 const maize=id==='maize';
 const extra=maize?'德州市农业科学研究院《玉米气候指标》（2011）1.1、2.1、3.1 提到播种时田间持水量的 60%～70%、苗期约 60%、拔节至孕穗约 70%、抽穗至开花约 80%。灌浆段写土壤含水量，分母与分期不能直接套用。':'';
 const scope=id==='rice'?'脚注 4 特指相对饱和含水量的比例。':'指蒸散约 5 毫米/天时，根区总有效水中可在水分胁迫前耗去的比例。';
 return {
   ref:'FAO-56 · 第 8 章表 22、式 82 和 83'+(maize?'；原参考 [8]《玉米气候指标》':''),
   url:sources.balance+(maize?' '+maizeClimate:''),
   note:`旧模型五档目标依次为 ${values.join('、')}（%），按固定 100 毫米容量换算。${extra}表 22 的 ${row} 给出最大有效根深 ${root} 米，p 为 ${p}，${scope}p 和蒸散系数 Kc 都不能证明五档田间持水量百分比。缺同一条件和分期下的完整依据。`
 };
}
