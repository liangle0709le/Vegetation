import raw from './visitRows.json' with {type:'json'};
export const {counts,rates}=raw;
export const paper='https://doi.org/10.1371/journal.pone.0033803';
export const attribution='Sakamoto 等（2012），PLOS ONE 7，e33803';
export const names=['凤蝶类','一种天蛾','一种木蜂'];
export const taxa=['Papilio spp.','Macroglossum pyrrhosticta','Xylocopa appendiculata'];
export const plant='Clerodendrum trichotomum';
export const nets=['不加网','大网孔','小网孔'];
export const findings=[
 '与不加网相比，挡住凤蝶后，花朵结果的比例和胚珠长成种子的比例都降低了。',
 '再挡住天蛾后，与只挡凤蝶相比，花朵结果和胚珠长成种子的比例没有显示出明确差异。'
];
export const leaders=year=>counts[year].slice(0,3).indexOf(Math.max(...counts[year].slice(0,3)));
export const guesses=[...names,'只看次数还不知道'];
export function evidence(year,prediction,seen){
 if(!Object.hasOwn(counts,year)||!Number.isInteger(prediction)||!guesses[prediction]||!seen.includes(0)||!seen.includes(1))return '';
 const top=leaders(year);
 return '日本岐阜 · '+plant+'。'+year+' 年观察 27.5 小时，三类共 '+counts[year][3]+' 次，'+names[top]+'（'+taxa[top]+'）来访最多，共 '+counts[year][top]+' 次。我先选了“'+guesses[prediction]+'”。2010 年网罩试验中，'+findings.join('')+'访问次数不能直接说明传粉贡献。'+attribution+'，表 1、表 3、图 3。'+paper;
}
export function visitRows(){
 const rows=[['植物','年份','来源位置','调查','条件','访客','分类名','读数','单位','说明','出处','原文','许可']];
 function add(y,table,method,group,i,v,unit,note){
   rows.push([plant,y,table,method,group,names[i],taxa[i],v,unit,note,attribution,paper,'CC BY · 原文开放许可']);
 }
 for(const y of [2009,2010])names.forEach((_,i)=>add(y,'表 1','自然访花观察','不加网',i,counts[y][i],'次','4 平方米，该年观察累计 27.5 小时。按访问次数计，不按个体计。'));
 rates.forEach((row,j)=>row.forEach((v,i)=>add(2010,'表 3 · Frequency of visit','网罩试验观察',nets[j],i,v.toFixed(2),'次/小时','摘录平均数，省略标准误和分组字母。结实比较见原文图 3。')));
 return rows;
}
