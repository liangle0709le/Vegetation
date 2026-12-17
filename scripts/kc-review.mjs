// Allen et al., 1998, FAO-56 ch. 6, Table 12. Checked 2026-12-16.
// HTML SHA256 cad0afe7873296b2a91c1a70b0d1fdf4cb37b5ee94a892521a478b2b1a4a2e3c
// Keep the published cells independent of the chosen examples. Superscripts
// are notes, not decimal digits. Blank initial cells inherit the group value.
const url='https://www.fao.org/4/X0490E/x0490e0b.htm';
const orchard='注 18、19：末期值在落叶前，幼树另估。';
const tree=['Apples, Cherries, Pears','0.45','0.95','0.70','无地被、发生致死性霜冻'];
const rows={
 rice:['Rice','1.05','1.20','0.90-0.60','水稻行',''],
 wheat:['Winter Wheat / with frozen soils','0.4','1.15','0.25-0.4','冻土','注 10：末期高值对应人工收获。'],
 maize:['Cereals / Maize, Field (grain)','0.3','1.20','0.60-0.35','谷物组','注 11：两个末期值分别对应高水分收获与田间干燥后收获，不能任意插值。'],
 rapeseed:['Oil Crops / Rapeseed, Canola','0.35','1.0-1.15','0.35','油料作物组','注 9：中期低值适用于种得较稀的雨养作物。'],
 cotton:['Fibre Crops / Cotton','0.35','1.15-1.20','0.70-0.50','纤维作物组',''],
 soybean:['Legumes / Soybeans','0.4','1.15','0.50','豆科组',''],
 tomato:['Solanum Family / Tomato','0.6','1.15','0.70-0.90','茄科组','注 2：高架栽培另有取值。'],
 cucumber:['Cucumber / Fresh Market','0.6','1.00','0.75','鲜食黄瓜行','注 2：高架栽培另有取值。'],
 eggplant:['Solanum Family / Egg Plant','0.6','1.05','0.90','茄科组',''],
 strawberry:['Strawberries','0.40','0.85','0.75','草莓行',''],
 apple:[...tree,orchard],
 pear:[...tree,orchard+'注 20 也提到梨，本例按表头明确列出 Pears 的行取值。'],
 peach:['Apricots, Peaches, Stone Fruit','0.45','0.90','0.65',tree[4],orchard]
};
export const kcHeader=['作物','初期 Kc','中期 Kc','末期 Kc','FAO-56 表 12 原文行','参考条件与示例取值','原文','初期来源或条件','原表初期','原表中期','原表末期','表注','审核状态'];
export function reviewKc(id,name,actual,entry,source){
 const [row,...cells]=rows[id]??[];
 if(!row||source!==url||entry?.row!==row||!entry.condition)throw Error('Recheck FAO-56 reference: '+id);
 const values=cells.slice(0,3);
 const match=Array.isArray(actual)&&actual.length===3&&entry.values?.length===3&&values.every((cell,i)=>{
  const n=actual[i],limits=cell.split('-').map(Number);
  if(n!==entry.values[i]||!Number.isFinite(n))return false;
  if(id==='maize'&&i===2)return limits.includes(n);
  return Math.min(...limits)<=n&&n<=Math.max(...limits);
 });
 const state=match?'表值或区间示例':'需复查';
 const facility=['tomato','cucumber','strawberry'].includes(id)?'旧表标为设施作物，表 12 未验证该设施内的系数。':'';
 const foot='注 1：初期值随土面湿润频率变化。'+cells[4]+facility;
 const note='表 12 · '+row+'。'+(match?entry.condition:'旧值与引用示例或原表条件不一致。')+foot;
 return {state,note,url,ref:12,row:[name,...(Array.isArray(actual)&&actual.length===3?actual:['','','']),row,entry.condition,url,cells[3],...values,foot,state]};
}
export function checkKcCoverage(profiles,entries){
 for(const id of Object.keys(rows)){
  if(!profiles[id]?.kc||!entries[id])throw Error('Missing Kc: '+id);
 }
}
