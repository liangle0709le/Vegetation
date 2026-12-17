// Nelson et al. (2014) PLOS ONE, Table S3. These are individual DTFs,
// not the model-adjusted parent means in Figure S4.
import samples from './bloomSamples.json' with {type:'json'};
export const paper='https://doi.org/10.1371/journal.pone.0102611';
export const supplement=paper+'.s008';
export const license='https://creativecommons.org/licenses/by/4.0/';
export const benches=['LD1','LD2','SD1','SD2'].map((key,i)=>({
  key,letter:'ABCD'[i],group:i<2?'延长日照':'自然日照',
  plants:samples.filter(r=>r[0]===key).map(([,unit,day,row])=>({unit,day,row})).sort((a,b)=>a.day-b.day)
}));
export const events=[...new Set(samples.map(r=>r[2]))].sort((a,b)=>a-b);
export function countAt(day){
 return benches.map(b=>b.plants.filter(p=>p.day<=day).length);
}
export function totals(day){
 const count=countAt(day);
 return [0,2].map(i=>{
   const plants=benches.slice(i,i+2).flatMap(b=>b.plants);
   const days=plants.map(p=>p.day);
   return {group:benches[i].group,days,mean:days.reduce((s,n)=>s+n,0)/days.length,
     count:count[i]+count[i+1],rows:plants.map(p=>p.row)};
 });
}
export function bloomEvidence(day,mean){
 const groups=totals(day);
 const summary=groups.map(g=>g.group+'组'+(mean?'（'+g.days.join(' + ')+'）÷ 4 = '+g.mean+' 天':
   '有 '+g.count+' 株已初花，共 4 株')).join('，');
 return '甘蓝型油菜 Monty-028DH · '+(mean?'首次开花的平均天数。':'试验第 '+day+' 天。')+summary+'。'+
   (mean?'两组平均相差 '+(groups[1].mean-groups[0].mean)+' 天。':'')+
   '仅比较这 8 株，不能据此预测其他品种。Nelson 等（2014），表 S3 第 '+groups.flatMap(g=>g.rows).join('、')+' 行。'+supplement;
}
export function bloomRows(){
 return [['田块','处理','材料','原表 EXPT','原表 UNIT','首次开花 DTF（天）','表 S3 工作表行号','论文与方法','原始数据','署名','许可'],
 ...benches.flatMap(b=>b.plants.map(p=>[b.letter,b.group,'Monty-028DH',b.key,p.unit,p.day,p.row,paper,supplement,
 'Nelson et al. (2014), PLOS ONE 9, e102611. 筛选、翻译、按台内初花先后排列。',license]))];
}
