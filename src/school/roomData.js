import hours from './houseHours.json' with {type:'json'};

export const paper='https://doi.org/10.4121/21960932.v1';
export const license='https://creativecommons.org/licenses/by/4.0/';
export const attribution='Petropoulou 等（2023），4TU.ResearchData，第三届自主温室挑战赛，第二次试验';
export const locations=['室外','参考室','CVA 室'];
export const metrics=[{name:'气温',unit:'℃',difference:'℃'},{name:'相对湿度',unit:'%',difference:'个百分点'}];
export const days=Array.from({length:hours.length/24},(_,i)=>new Date(Date.UTC(2022,4,2+i)).toISOString().slice(0,10));
export const time=h=>String(h).padStart(2,'0')+':00';
export const format=(n,unit)=>n==null?'缺测':n.toFixed(1)+' '+unit;
export function sample(day,hour){
 if(!Number.isInteger(day)||!days[day]||!Number.isInteger(hour)||hour<0||hour>23)throw RangeError('Unknown observation');
 const pos=day*24+hour;
 const [outside,rh,tempA,rhA,leeA,windA,tempB,rhB,leeB,windB]=hours[pos].map(v=>v==null?null:v/10);
 return {row:3+pos*12,date:days[day],hour,measurements:[[outside,tempA,tempB],[rh,rhA,rhB]],vents:[[leeA,windA],[leeB,windB]]};
}
export function readings(day,metric){
 const data=Array.from({length:24},(_,hour)=>sample(day,hour).measurements[metric]);
 return locations.map((_,i)=>data.map((row,x)=>({x,y:row[i]})));
}
// Compare the tenths visible to pupils. Two rounded readings can tie.
const offset=(values,room)=>Math.round(values[room]*10)-Math.round(values[0]*10);
export function difference(values,metric,room){
 const d=offset(values,room);
 return locations[room]+(d===0?'和室外相同':'比室外'+(d<0?'低 ':'高 ')+format(Math.abs(d)/10,metrics[metric].difference));
}
export function record(day,hour,metric){
 const {date,measurements,row}=sample(day,hour);
 const values=measurements[metric];
 return date+' '+time(hour)+' · 荷兰温室'+metrics[metric].name+'。'+
   values.map((n,i)=>locations[i]+' '+format(n,metrics[metric].unit)).join('，')+'。'+
   [1,2].map(i=>difference(values,metric,i)).join('，')+'。'+
   'Weather、reference 和 cva 的 GreenhouseClimate，Sheet1 第 '+row+' 行。'+attribution+'。整点节选，保留一位小数。'+paper+' · CC BY 4.0 '+license;
}
export function sameHour(hour,metric,room){
 if(![1,2].includes(room)||![0,1].includes(metric))throw RangeError('Unknown room or measure');
 const entries=days.map((date,day)=>{
   const {row,measurements}=sample(day,hour);
   const values=measurements[metric];
   return {day,date,row,outside:values[0],inside:values[room],delta:offset(values,room)/10};
 });
 const high=entries.filter(e=>e.delta>0).length,low=entries.filter(e=>e.delta<0).length;
 const equal=entries.length-high-low;
 const scope=locations[room]+' · 每天 '+time(hour)+' · '+metrics[metric].name;
 const counts=`比室外高 ${high} 天，低 ${low} 天，读数相同 ${equal} 天。`;
 return {entries,scope,counts,high,low,equal};
}
export function sameHourRecord(hour,metric,room){
 const {entries,scope,counts}=sameHour(hour,metric,room);
 return `荷兰温室 · ${scope}。${days[0]} 至 ${days.at(-1)}，共 ${days.length} 天。${counts}`+
   `按一位小数比较。Weather 和 ${room===1?'reference':'cva'} 的 GreenhouseClimate，Sheet1 第 ${entries[0].row} 至 ${entries.at(-1).row} 行，每隔 288 行取一次。`+
   attribution+'。'+paper+' · CC BY 4.0 '+license;
}
export function climateRows(){
 return [['原表日期','时刻','Sheet1 行号','室外 ℃','室外相对湿度 %','参考室 ℃','参考室相对湿度 %','参考室背风窗 %','参考室迎风窗 %','CVA 室 ℃','CVA 室相对湿度 %','CVA 室背风窗 %','CVA 室迎风窗 %','来源','数据集','许可','处理说明'],
 ...hours.map((row,i)=>[days[Math.floor(i/24)],time(i%24),3+12*i,...row.map(n=>n==null?'':n/10),
 attribution,paper,license,'Weather 及 reference、cva 的 GreenhouseClimate。整点取样，保留一位小数，缺测留空。'])];
}
