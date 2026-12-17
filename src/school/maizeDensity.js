// WF9xC103 only. The published dataset reports lb per hill, not plant weights.
export const source={
 data:'https://raw.githubusercontent.com/kwstat/agridat/main/data/carmer.density.txt',
 design:'https://vincentarelbundock.github.io/Rdatasets/doc/agridat/carmer.density.html',
 doi:'https://doi.org/10.2134/agronj1965.00021962005700030003x',
 units:'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8'
};
export const gramsPerPound=453.5924; // NIST SP 811 B.8 rounded conversion factor
export const rows=[[2,1.356],[4,2.030],[6,1.878],[8,1.804]].map(([count,pounds],i)=>({
 letter:'ABCD'[i],count,pounds,total:Math.round(pounds*gramsPerPound),
 each:Math.round(pounds*gramsPerPound/count)
}));
export const measures={total:'每穴产量',each:'平均每株产量'};
export function peak(m){
 return rows.reduce((a,b)=>a[m]>b[m]?a:b);
}
export function difference(m,a,b){
 const x=rows[a],y=rows[b];
 if(x===y)return '';
 const delta=y[m]-x[m];
 return measures[m]+'从 '+x[m]+' 克变为 '+y[m]+' 克，'+(delta>0?'多':'少')+'了 '+Math.abs(delta)+' 克';
}
export function evidence(a,b){
 if(a===b)return '';
 const x=rows[a],y=rows[b];
 return '1963 年玉米试验 · WF9×C103。从 '+x.letter+' 田每穴 '+x.count+' 株到 '+y.letter+' 田每穴 '+y.count+' 株，'+
    difference('total',a,b)+'。'+difference('each',a,b)+'。按取整后的克数比较。数据来自 agridat · carmer.density，Carmer 和 Jackobs（1965）。';
}
export function exportRows(){
 return [['试验年份','杂交种','组','每穴株数','每穴产量（磅，数据表）','每穴产量（克，换算）','平均每株（克，计算）','克/磅（近似）','原数据','设计','论文','单位'],
 ...rows.map(r=>[1963,'WF9xC103',r.letter,r.count,r.pounds.toFixed(3),r.total,r.each,gramsPerPound,
  source.data,source.design,source.doi,source.units])];
}
