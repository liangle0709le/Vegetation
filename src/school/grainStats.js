// NBS Table 1, section II, grain rows. Preserve column order and published
// rounding. The pulses aggregate does not identify soybean.
export const grainUrl='https://www.stats.gov.cn/sj/zxfb/202512/t20251212_1962049.html';
export const grainSource='国家统计局《2025 年粮食产量数据的公告》表 1 · 二、分品种';
export const grainColumns=[['播种面积','千公顷'],['总产量','万吨'],['单产','公斤/公顷']];
export const grains=[
 {id:'rice',name:'稻谷',values:[29012.2,20904.1,7205.3]},
 {id:'wheat',name:'小麦',values:[23581.8,14007.2,5939.8]},
 {id:'maize',name:'玉米',values:[44960.8,30123.5,6700.0]}
];
export function grainLeader(i){
 if(!Number.isInteger(i)||!grainColumns[i])throw RangeError('Unknown grain metric');
 return grains.reduce((a,b)=>a.values[i]>b.values[i]?a:b);
}
export function grainRows(){
 return [['作物',...grainColumns.map(([title,unit])=>title+'（'+unit+'）'),'范围','资料','原表'],
  ...grains.map(g=>[g.name,...g.values.map(x=>x.toFixed(1)),'2025 年全国，单产为单位面积产量',grainSource,grainUrl])];
}
