// The amount actually poured into a pot is not its planned amount, ET or water uptake.
export function poured(field){
 const s=String(field.poured??'').trim();
 if(!s)return null;
 return /^(?:\d{1,7}(?:\.\d{1,2})?|\.\d{1,2})$/.test(s)?Number(s):NaN;
}
export const hasPour=fields=>fields.some(f=>poured(f)!==null);
export const pourLabel=f=>poured(f)==null?'未记':poured(f)+' 毫升';
export const dailyPour=row=>row.fields.map((f,i)=>'ABCD'[i]+' 田 '+pourLabel(f)).join('，');
export function pourEvidence(row){
 const plans=new Set(row.fields.filter(f=>Number.isFinite(poured(f))).map(f=>f.condition));
 if(plans.size<2)return null;
 return row.fields.map((f,i)=>'ABCD'[i]+' 田（计划'+f.condition+'）实浇 '+pourLabel(f)).join('。')+'。浇入的水不一定都被植株吸收。';
}

// The protocol is measure first, then water. The end day's watering cannot
// explain a measurement already made that day. Missing days are never zero.
export function waterSpan(span,pair){
 if(span.length<2)return null;
 const first=span[0].day,end=span.at(-1).day;
 const days=(Date.parse(end)-Date.parse(first))/86400000;
 if(!Number.isInteger(days)||days<1)return null;
 const rows=pair.map(i=>{
   let sum=0,count=0;
   for(const r of span.slice(0,-1)){
     const n=poured(r.fields[i]);
     if(Number.isFinite(n)){sum+=Math.round(n*100);count++}
   }
   return {letter:'ABCD'[i],count,total:count===days?sum/100:null};
 });
 const missing=rows.some(r=>r.total===null);
 const summary=rows.map(r=>r.letter+' 田'+(r.total==null?'缺 '+(days-r.count)+' 天': '实浇 '+r.total+' 毫升')).join('，');
 const scope='先量再浇，从起点到终点前一天，共 '+days+' 天。';
 const note=missing?'缺记录的田不算总量。':rows[0].total===rows[1].total?
   '两田浇水总量相同，每天的分配仍可能不同。':'浇水总量有差异，还要考虑降雨、土壤和排水。';
 return {rows,days,missing,scope,summary,note,text:scope+summary+'。'+note};
}
// Keep the original planned pairs even if actual amounts cross over.
// Sum in hundredths of a mL, then average the two complete plant totals.
export function groupWater(span,groups,targets){
 const pairs=groups.map(g=>{
   const ids=g.items.map(v=>v.i);
   const amounts=waterSpan(span,ids);
   if(!amounts)return null;
   const values=amounts.rows.map(r=>r.total);
   const mean=amounts.missing?null:values.reduce((sum,n)=>sum+Math.round(n*100),0)/200;
   const text='计划每天 '+g.label+' 组，'+amounts.summary+'。'+
     (mean===null?'记录不全，不算组均值。':'每株平均累计实浇 '+mean+' 毫升。');
   return {target:Number(targets[ids[0]]),mean,values,text,scope:amounts.scope};
 });
 if(pairs.some(g=>!g))return null;
 const [lo,hi]=[...pairs].sort((a,b)=>a.target-b.target);
 let note;
 if(lo.mean===null||hi.mean===null)note='缺记不等于没浇，暂不比较两组实浇量。';
 else if(lo.mean===hi.mean)note='两组实浇均值相同，每天的分配仍可能不同。';
 else if(lo.mean>hi.mean)note='计划浇得多的一组，平均每株实际浇得更少。';
 else if(Math.max(...lo.values)>=Math.min(...hi.values))note='计划浇得多的一组实浇均值更高，但单株之间有相等或顺序相反的情况。';
 else note='计划浇得多的一组，两株的累计实浇量都更高。';
 return {pairs,note,text:[lo.scope,...pairs.map(g=>g.text),note].join('')};
}
export function volumeAtDepth(hundredths,area){
 // hundredths of a millimetre over a square metre are units of 10 mL.
 if(!Number.isSafeInteger(hundredths)||hundredths<0||![1,2,4].includes(area))throw RangeError('Unknown depth or area');
 const ml=10*area*hundredths;
 return {ml,litres:ml/1000};
}
export const sources={
 volume:'https://www.fao.org/4/r4082e/r4082e02.htm',
 units:'https://www.nist.gov/pml/owm/si-units-volume',
 balance:'https://www.fao.org/4/X0490E/x0490e0e.htm'
};
