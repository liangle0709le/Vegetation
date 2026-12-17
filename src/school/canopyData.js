// Zhang et al., 2021, PLOS ONE, S1 Data. KN199, original sheet order.
// No plot IDs shared across the two sheets. Never equate the individual rows.
import rows from './canopyRows.json' with {type:'json'};
export const source='Zhang 等（2021）· PLOS ONE · KN199';
export const article='https://doi.org/10.1371/journal.pone.0260379';
export const dataURL=article+'.s001';
export const licence='https://creativecommons.org/licenses/by/4.0/';
export const definition='https://www.fao.org/4/X0490E/x0490e06.htm';
export const sites=['藁城','新乐','赵县'],seasons=['2018–2019','2019–2020'];
export const rates=[0,120,180,240,300];
export const metrics=['开花期叶面积指数','成熟期籽粒产量'];
export const units=['无量纲','千克/公顷'];
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
export const format=(value,metric)=>value.toFixed(metric?0:2);
export function trial(season,site){
 const groups=rows.filter(r=>r[0]===season&&r[1]===site);
 if(groups.length!==5)throw RangeError('Unknown experiment');
 return groups.map(([,,n,start,leaf,grain])=>({
   n,code:'N'+n,first:'DEF'[site]+start,last:'DEF'[site]+(start+2),samples:[leaf,grain],
   means:[mean(leaf),mean(grain)]
 }));
}
export function four(groups,excluded){
 if(!rates.includes(excluded))throw RangeError('Choose a treatment');
 return groups.filter(f=>f.n!==excluded);
}
export const leader=(fields,m)=>fields.reduce((best,f,i)=>f.means[m]>fields[best].means[m]?i:best,0);
export function contrast(a,b){
 const change=(m)=>{
   const x=Number(format(a.means[m],m)),y=Number(format(b.means[m],m));
   if(x===y)return '按显示精度相同';
   return (y>x?'高':'低')+' '+format(Math.abs(y-x),m)+(m?' 千克/公顷':'');
 };
 return `${b.code} 比 ${a.code} 的叶面积指数均值${change(0)}，产量均值${change(1)}。`;
}
export const limits='论文在两个生长季都没有发现 N180、N240、N300 三组的产量有显著差异。';
export function context(a,b){
 return [a,b].every(f=>[180,240,300].includes(f.n))?
    limits+'这是论文的总体比较，不能据此认定当前地点的两组完全相等。':
    '这里只比较两组的显示均值。仅凭均值差，不能判断差异是否显著。';
}
// Compare the same treatments in the same season, never pool locations.
export function across(season,a,b){
 if(a===b||![a,b].every(n=>rates.includes(n)))throw RangeError('Expected two distinct rates');
 return sites.map((site,i)=>{
   const groups=trial(season,i);
   const [x,y]=[a,b].map(n=>groups.find(f=>f.n===n));
   const deltas=[0,1].map(m=>Number(format(Number(format(y.means[m],m))-Number(format(x.means[m],m)),m)));
   return {site,x,y,deltas};
 });
}
export function evidence(c){
 const fields=four(trial(c.season,c.site),c.excluded),[a,b]=c.pair.map(i=>fields[i]);
 if(a===b||!fields[c.prediction])return '';
 const desc=f=>`${f.code}（两张表的 ${f.first}–${f.last}）开花期叶面积指数 ${format(f.means[0],0)}，产量 ${format(f.means[1],1)} 千克/公顷`;
 return `${seasons[c.season]} 年${sites[c.site]} · ${source}。我猜 ${fields[c.prediction].code}，这四组产量均值最高的是 ${fields[leader(fields,1)].code}。${desc(a)}。${desc(b)}。每组 3 次重复。${contrast(a,b)}${context(a,b)}${dataURL} · CC BY 4.0 ${licence}`;
}
export function canopyRows(){
 const out=[['生长季','地点','品种','施氮量（千克氮/公顷）','指标','单位','S1 工作表序号','原单元格','原读数','本组均值（显示值）','数据处理','出处','数据集','许可']];
 seasons.forEach((year,i)=>sites.forEach((site,j)=>{
   for(const f of trial(i,j))f.samples.forEach((values,m)=>values.forEach((v,k)=>{
     out.push([year,site,'KN199',f.n,metrics[m],units[m],m?4:2,'DEF'[j]+(Number(f.first.slice(1))+k),v,
       format(f.means[m],m),'按处理分组，三次重复取均值。未按行号配对单个小区。产量折合 13% 含水量。',source,dataURL,licence]);
   }));
 }));
 return out;
}
