// Review the old assumptions without promoting them to measurements. A
// documented phenomenon is not sufficient support for a simulator coefficient.
import {readFileSync} from 'node:fs';
import {principles,fao} from '../src/atlas/houseSources.js';
import {landGuide} from '../src/school/fieldPlan.js';
import {paper,sample,sameHour,days,locations,attribution,license} from '../src/school/roomData.js';
export const header=['旧字段位置','原对象','旧值','结论','代码中怎样用','查证范围','原理或反例','链接'];
const cited=(n,topic)=>['FAO 217 · 第 '+n+' 页 · '+topic,fao+'#page='+(n+16)];
const soil=cited(129,'土壤水分传感器');
const heat=cited(74,'式 2 与表 1 · 温差与热损失');
const water=cited(128,'基质持水性与灌溉');
const before=sample(3,12),after=sample(3,21);
const delta=p=>Math.round((p.measurements[0][1]-p.measurements[0][0])*10)/10;
const night=sameHour(21,0,1);
const examples=['4TU · 第二次试验 · Weather 和 reference 的 GreenhouseClimate，Sheet1 第 '+before.row+'、'+after.row+' 行及 39 天的 21 时记录',paper];
const landSource=id=>[landGuide[id].ref,landGuide[id].url];
const notes=JSON.parse(readFileSync(new URL('./terrain-notes.json',import.meta.url)));
export const notesHeader=['旧字段位置','对象','历史原句（停用）','当前文字','审核状态','复核位置','英文定位片段（分段摘取）','原句的证据限制','来源'];
const descriptions={
 paddy:[landSource('paddy'),'该章介绍稻田水层抑草和排水后复灌。未验证热效应、恒定水层或其他作物的适用范围。'],
 dryland:[landSource('dryland'),'图 30 说明圆弧畦顶有利于雨水排出。畦沟数量、方向、适种范围和防渍效果仍须按现场条件核实。'],
 mulch:[landSource('mulch'),'可核对塑料地膜减少土表蒸发，滴灌时尤其明显。文献未给出旧表银黑膜在特定地点和深度可增温约 2 ℃ 的依据。'],
 greenhouse:[principles.side,'可核对卷起式侧窗。未核对造价、具体材料、适种范围或延季天数。'],
 solar_greenhouse:[principles.north,'可核到北墙蓄放热的研究。不能据此保证任何地区严冬都无需供暖。'],
 glass_greenhouse:[principles.venlo,'可核到文洛型屋顶通风研究。不能据此确认玻璃透光率、自动控制效果和方位。'],
 multispan_film_greenhouse:[principles.arch,'可核到连栋拱顶、薄膜和钢结构。未核对土地利用率或经济规模。'],
 pc_sheet_greenhouse:[principles.pc,'表 3 列出两层聚碳酸酯板光学示例，不能核定抗雹、传热或整座温室的光照分布。'],
 sawtooth_greenhouse:[principles.saw,'可核到锯齿形温室自然通风研究。开窗状态、网和地域适用性需另核。'],
 photovoltaic_greenhouse:[principles.solar,'可核到农业与光伏共用场地。收益、作物反应和设备布局需实地核对。'],
 geodesic_dome_greenhouse:[principles.dome,'只核到测地线穹顶的几何结构研究。不能推出耐风雪、保温或采光均匀性。']
};
const assumptions={
 moistureBonus:[soil,'土壤水分加值','原字段为土壤模拟量。空气相对湿度不能验证土壤含水量或加值。'],
 retention:[water,'降水乘数','不同介质持水性有差异。没有雨量、覆盖和水量收支证据可确定原系数。'],
 lightTransmittance:[principles.pc,'辐射与外观乘数','表 3 是指定材料、厚度的漫射可见光透过率，不等于整棚辐射比例。不能由某种材料直接定值。'],
 ventilationScore:[principles.air,'通风评分','风和温差参与通风。实测开窗百分比不是通风评分，没有对应换算关系。'],
 envStability:[heat,'环境评分与外观乘数','热损失计算考虑传热系数、表面积和温差，没有据此推导稳定性评分的依据。']
};
export function review(table,k,field,value){
 const greenhouse=!['paddy','dryland','mulch'].includes(k);
 const file=field==='note'?'agronomyData.ts':table==='TERRAIN_AGRO'?'trialEngine.ts':'phenologyEngine.ts';
 let source,use,note;
 if(field==='note'||field==='desc'){
   const [[,url],scope]=descriptions[k],entry=notes[k];
   const prior=field==='note'?entry.priorNote:entry.priorDesc;
   const state=value===entry[field]?'修订后有据':'待核';
   const ref=entry.location;
   use=file+' · '+(state==='待核'?'说明已变动或未提供，须复核':'仅支持修订后的说明');
   note=scope+' 不能据此核定旧模拟系数。原句见 Terrain-notes.csv。';
   const row=[table+'['+k+'].'+field,entry.name,prior,value,state,ref,entry.terms.join(' / '),scope,url];
   return {use,note,ref,url,state,row};
 }else if(field==='tempBonus'){
   use=table==='TERRAIN_AGRO'?
     '旧试验按日给平均、最高和最低气温加同一个值'+(greenhouse?'。autoVent 成立且日均温超过 18 ℃ 时改用 1.5 ℃。':'。'):
     '旧沙盘给环境气温加值'+(greenhouse?'。健康计算中，温室加值后超过 28 ℃ 时另按通风评分修正。':'。');
   if(greenhouse)use+='这些阈值和加值都是旧代码假设。';
   source=greenhouse?examples:landSource(k);
   note=greenhouse?'荷兰参考室温差在 5 月 5 日 12 时为 '+delta(before).toFixed(1)+' ℃，21 时为 '+delta(after).toFixed(1)+' ℃。39 天里 21 时参考室'+night.counts+'试验未对应此型号，也不能直接校准旧参数。':
    '该资料介绍'+({paddy:'水层管理',dryland:'畦面排水',mulch:'覆盖与土表蒸发'})[k]+'。没有同条件下的空气温度对照，不能将地表或土壤的变化当作气温加值。';
 }else{
   [source,use,note]=assumptions[field];
   if(!greenhouse&&field==='ventilationScore'){
     return {use:file+' · 仅温室分支读取',note:'旧引擎只在 isGH 条件下引用该评分。露地不参与此计算，原值无测量含义。',ref:'src/engine/phenologyEngine.ts · effectiveIndoorTemp 和 humidityStagnation',url:'',state:'露地未使用'};
   }
   if(!greenhouse&&['lightTransmittance','envStability'].includes(field)){
     source=null;note='露地的旧版评分未定义观测办法与单位，不套用温室或覆盖材料试验。';
   }
 }
 const [ref,url]=source||['',''];
 return {use:file+' · '+use,note,ref,url};
}

export const gapHeader=['日期','分室','原表起行','原表止行','行步长','同期整点数','均值差 ℃','日内最高值差 ℃','日内最低值差 ℃','最大逐时温差 ℃','最小逐时温差 ℃','计算范围','数据集','来源','许可'];
// Differences of extrema need not be extrema of the paired differences.
export function dailyGaps(day,room,get=sample){
 if(![1,2].includes(room))throw RangeError('Unknown room');
 const rows=Array.from({length:24},(_,h)=>get(day,h));
 const pairs=rows.map(r=>r.measurements[0]).filter(v=>Number.isFinite(v[0])&&Number.isFinite(v[room]));
 const scope='室内减室外。整点读数先保留一位小数，再计算。极值分别取各自的整点极值。只统计完整日，不能替代连续监测或校准其他型号。';
 const values=['','','','',''];
 if(pairs.length===24){
   const a=pairs.map(v=>Math.round(v[0]*10)),b=pairs.map(v=>Math.round(v[room]*10));
   const gaps=b.map((n,i)=>n-a[i]);
   const sum=gaps.reduce((s,v)=>s+v,0);
   values.splice(0,5,Math.sign(sum)*Math.round(Math.abs(sum)*10/24)/100,...[Math.max(...b)-Math.max(...a),
      Math.min(...b)-Math.min(...a),Math.max(...gaps),Math.min(...gaps)].map(v=>+(v/10).toFixed(2)));
 }
 return [days[day],locations[room],rows[0].row,rows[23].row,12,pairs.length,...values,scope,attribution,paper,license];
}
export const gapRows=()=>[gapHeader,...days.flatMap((_,day)=>[1,2].map(room=>dailyGaps(day,room)))];
