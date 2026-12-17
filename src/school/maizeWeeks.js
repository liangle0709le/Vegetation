import rows from './maizeWeeks.json' with {type:'json'};

export const papers={
 data:'https://raw.githubusercontent.com/kwstat/agridat/main/data/kreusler.maize.txt',
 mirror:'https://vincentarelbundock.github.io/Rdatasets/csv/agridat/kreusler.maize.csv',
 guide:'https://vincentarelbundock.github.io/Rdatasets/doc/agridat/kreusler.maize.html'
};
const short=d=>d.slice(5).replace('-','/');
export const series=[1875,1876,1877,1878].map((year,i)=>{
 const letter='ABCD'[i];
 const points=rows.filter(r=>r[1].startsWith(String(year))).map(([row,date,cm,tassel,grain])=>{
  const day=(Date.parse(date)-Date.UTC(year,5,4))/86400000;
  return {year,letter,row,date,short:short(date),day,cm,tassel,grain};
 });
 return {year,letter,points};
});
const day=n=>short(new Date(Date.UTC(1875,5,4+n)).toISOString().slice(0,10));
export const windows=Array.from({length:13},(_,i)=>day(i*7)+' – '+day(i*7+6));
export const sample=(i,week)=>series[i].points[week];
export function change(i,week){
 const p=sample(i,week),q=sample(i,week-1);
 if(!q)return p.date+'，平均株高 '+p.cm+' 厘米。这是本课选取的第一周。';
 const delta=Math.round((p.cm-q.cm)*10)/10;
 return q.short+' 至 '+p.short+'，相隔 '+(p.day-q.day)+' 天。平均株高从 '+q.cm+' 到 '+p.cm+' 厘米，'+
   (!delta?'两次相同。':(delta>0?'增加 ':'减少 ')+Math.abs(delta)+' 厘米。');
}
export function record(i,week){
 const p=sample(i,week);
 return '德国波佩尔斯多夫 · Badischer 玉米 · '+p.letter+' 田 '+p.year+' 年。'+change(i,week)+
  ' 资料见 agridat / kreusler.maize，Rdatasets 行号 '+(week?p.row-1+'、':'')+p.row+'。每次抽样可能换株。';
}
export function exportHistory(){
 return [['田','材料','比较时段（月/日）','实测日期','平均株高 cm','花序重量 g','籽粒重量 g','Rdatasets 行号','原数据','行号来源','资料说明','范围'],
 ...series.flatMap(({letter,points})=>points.map((p,i)=>[letter,'Badischer',windows[i],p.date,p.cm,p.tassel??'',p.grain??'',p.row,papers.data,papers.mirror,papers.guide,
  '德国波佩尔斯多夫。空白表示原表缺值。各年采样日不同，样株可能改变。']))];
}
