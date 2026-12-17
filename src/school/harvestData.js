import samples from './harvestRows.json' with {type:'json'};

export const paper='https://doi.org/10.1371/journal.pone.0155351';
export const source='Li 等（2016）· PLOS ONE · 表 2 · Jimai20';
export const licence='https://creativecommons.org/licenses/by/4.0/';
export const traits=[
 ['种植密度','株/平方米',0,'一平方米里安排多少株麦苗。'],
 ['穗数','穗/平方米',0,'一株小麦可以分蘖，长出不止一穗。'],
 ['每穗粒数','粒/穗',2,'平均每穗有多少粒麦子。'],
 ['千粒重','克',2,'一千粒麦子的重量。'],
 ['实收','克/平方米',1,'试验人员在每个小区收获一平方米，表中列出平均产量。']
];
export const fields=samples.map((values,i)=>{
 const [,heads,kernels,weight]=values;
 // Compute using the reported means, keeping all digits until the final display.
 const estimate=Math.round(heads*Math.round(kernels*100)*Math.round(weight*100)/1e6)/10;
 return {name:'ABCD'[i]+' 田',group:'D'+(i+1),values,estimate};
});
export const read=(i,m)=>fields[i].values[m].toFixed(traits[m][2]);
export const peak=m=>fields.reduce((best,row,i)=>row.values[m]>fields[best].values[m]?i:best,0);
export function compare(a,b,m){
 if(a===b)return '';
 const [title,unit,digits]=traits[m],delta=fields[b].values[m]-fields[a].values[m];
 return title+'，'+fields[b].name+'比'+fields[a].name+(m===3?(delta>0?'重':'轻'):(delta>0?'多':'少'))+' '+Math.abs(delta).toFixed(digits)+' '+unit;
}
export function record(a,b,prediction){
 if(a===b||![a,b,prediction].every(i=>Number.isInteger(i)&&!!fields[i]))return '';
 const describe=i=>fields[i].name+'（'+fields[i].group+'）每平方米 '+read(i,0)+' 株、'+read(i,1)+' 穗，每穗 '+read(i,2)+' 粒，千粒重 '+read(i,3)+' 克。按均值相乘估算 '+fields[i].estimate.toFixed(1)+' 克/平方米，实收 '+read(i,4)+' 克/平方米。';
 return '山东泰安冬小麦。我先猜'+fields[prediction].name+'实收最多。'+describe(a)+describe(b)+
   '每个处理为三次重复的均值，图鉴仅示意。'+source+' '+paper+' 。摘录和计算，CC BY 4.0 '+licence;
}
export function exportRows(){
 return [['田块','试验组','材料','地点','生长季',...traits.map(([s,u])=>s+'（'+u+'）'),'按均值估算（克/平方米）','来源','论文','许可','处理'],
 ...fields.map(({name,group,estimate},i)=>[name,group,'Jimai20','山东泰安','2010/11、2011/12',...traits.map((_,m)=>read(i,m)),
 estimate.toFixed(1),source,paper,licence,'摘录表 2 各处理均值。估算值为穗数 × 每穗粒数 × 千粒重 ÷ 1000，未作误差推断。'])];
}
