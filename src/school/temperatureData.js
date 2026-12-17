import {days,time,sample,locations,attribution,paper,license} from './roomData.js';

// Work from the same displayed tenths as Greenhouse-hours.csv. The extremes
// below are sampled extrema, never estimates between two observations.
export const schedules=[
 {name:'只看中午',hours:[12]},
 {name:'四个整点',hours:[0,6,12,18]},
 {name:'全部整点',hours:Array.from({length:24},(_,i)=>i)}
];
export const example={room:1,a:4,b:28,hour:12,mode:0};
export const deg=v=>v.toFixed(1)+' ℃';
export function daySample(room,day,mode){
 if(!Number.isInteger(room)||!locations[room]||!Number.isInteger(mode)||!schedules[mode])throw RangeError('Unknown sampling choice');
 const {hours}=schedules[mode];
 const points=hours.map(h=>{
   const {row,measurements}=sample(day,h);
   return {x:h,y:measurements[0][room],row};
 });
 const sum=points.reduce((s,p)=>s+Math.round(p.y*10),0);
 const mean=Math.round(sum/points.length)/10;
 const low=points.reduce((a,b)=>a.y<=b.y?a:b);
 const high=points.reduce((a,b)=>a.y>=b.y?a:b);
 const spread=points.length===1?null:Math.round((high.y-low.y)*10)/10;
 return {date:days[day],points,mean,total:sum/10,low,high,spread};
}
export function temperaturePair({room,a,b,mode}){
 if(a===b)throw RangeError('Choose different dates');
 return [daySample(room,a,mode),daySample(room,b,mode)];
}
export function describeDay(r){
 if(r.spread==null)return r.date+' 中午 12 时 '+deg(r.mean);
 return `${r.date} 平均 ${deg(r.mean)}，最低 ${deg(r.low.y)}，最高 ${deg(r.high.y)}，相差 ${deg(r.spread)}`;
}
export function temperatureNote(c){
 const pair=temperaturePair(c);
 return '荷兰 · '+locations[c.room]+'，'+schedules[c.mode].name+'。'+pair.map(describeDay).join('。')+
   '。仅比较所选整点，读数与平均值保留一位小数。'+attribution+'。'+paper+' · CC BY 4.0 '+license;
}
export function temperatureRows(c){
 const pair=temperaturePair(c);
 const source=['Weather.xlsx / Tout','TimeSeries/reference/GreenhouseClimate.xlsx / Tair','TimeSeries/cva/GreenhouseClimate.xlsx / Tair'][c.room];
 return [['地点','日期','原表时刻','读数 ℃','选点方式','所选整点平均 ℃','所选整点极差 ℃','文件及列','Sheet1 行号','来源','数据集','许可','处理说明'],
  ...pair.flatMap(r=>r.points.map(p=>[locations[c.room],r.date,time(p.x),p.y,schedules[c.mode].name,
    r.spread==null?'':r.mean,r.spread??'',source,p.row,attribution,paper,license,'按原表时钟取整点，读数保留一位小数后计算。']))];
}
