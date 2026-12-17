import {rotations,fields,season,citations,day,date,names,crops,annualTable,compareTerm} from '../atlas/almanac.js';

export const sites=rotations.map((field,i)=>({...field,...season(field),letter:'ABCD'[i]}));
const iso=n=>new Date(n*86400000).toISOString().slice(0,10);
const firstDay=(site,autumn)=>day(site.year,autumn?10:6,1);
export function records(autumn){
 const start=autumn?2:0;
 return sites.map(site=>{
   const cut=site.steps[start],plant=site.steps[start+1];
   return {site,cut,plant,gap:plant?plant.when-cut.when:null};
 });
}
export function windowFor(autumn,relative){
 const rows=records(autumn);
 const last=Math.max(...rows.map(({site,plant,cut})=>relative?(plant?.when??cut.when)-cut.when:
    (plant?.when??cut.when)-firstDay(site,autumn)));
 return {rows,last:last+1,offset:({site,cut},event)=>event.when-(relative?cut.when:firstDay(site,autumn))};
}
export function stateOn({site,cut,plant},autumn,relative,offset){
 const at=(relative?cut.when:firstDay(site,autumn))+offset;
 const term=names[site.bounds.findIndex(n=>n>at)-1];
 let crop=null,state,label;
 if(at<cut.when){
   state='before';crop=cut.crop;label=crops[crop]+'在田';
 }else if(at===cut.when){
   state='cut';label=cut.label;
 }else if(!plant){
   state='unknown';label='后茬未记录';
 }else if(at<plant.when){
   state='between';label='两茬之间';
 }else{
   crop=plant.crop;
   state=at===plant.when?'plant':'next';
   label=state==='plant'?plant.label:crop==='rice'?'水稻已移栽':crops[crop]+'已播';
 }
 return {at,term,crop,state,label};
}
export function eventLink(site,step){
 return site<fields.length?'#'+site+'-'+step.term+'-'+step.order:null;
}
export function intervalText({site,cut,plant,gap}){
 return site.letter+' 田 '+site.site+' '+site.year+' 年，'+date(cut.when)+cut.label+
  (plant?'，'+date(plant.when)+plant.label+'，相隔 '+gap+' 天':'，后茬日期未记录');
}
export function rotationEvidence(autumn,relative,offset,pair){
 const rows=records(autumn);
 const data=pair.map(i=>{
   const row=rows[i],at=stateOn(row,autumn,relative,offset);
   return intervalText(row)+'。'+date(at.at)+'（'+at.term+'）'+at.label+'。'+citations[row.site.summer][0]+'。';
 });
 const [a,b]=pair.map(i=>rows[i].gap);
 const diff=a==null||b==null?'有日期缺失，不能比较间隔。':a===b?'两次换茬间隔相同。':'换茬间隔相差 '+Math.abs(a-b)+' 天。';
 return (autumn?'秋收后':'夏收后')+' · '+(relative?'收获后第 '+offset+' 天（收获当天算第 0 天）':'按相同月日对照')+'。'+data.join(' ')+diff+'这些是试验记录，不能当作每年的固定农时。';
}
export function rotationRows(){
 return [['田块','地点','年份','农事','日期','所在节气','节气起日','节气末日','距本次收获的天数','论文位置','论文','历表','范围'],
 ...sites.flatMap(s=>s.steps.map(step=>[s.letter,s.site,s.year,step.label,iso(step.when),names[step.term],
    iso(s.bounds[step.term]),iso(s.bounds[step.term+1]-1),step.planting?step.when-s.steps[step.order-1].when:'',
    ...citations[s.summer],annualTable(s.year),s.steps.length<4?'只记录到水稻收获。后茬日期未知。':'仅为该年试验田记录。']))];
}
export function termRows(){
 return [['地点','轮作年度起始年','节气','起日','末日','本段内记录的农事','起日历表','下一节气历表','农事来源','对照起日','对照历表','对照日号减原日号（天）'],
 ...sites.slice(0,fields.length).flatMap(s=>names.map((name,j)=>{
   const [start,next]=s.bounds.slice(j,j+2);
   const events=s.steps.filter(step=>step.term===j);
   const pair=compareTerm(s.year,j);
   return [s.site,s.year,name,iso(start),iso(next-1),events.map(e=>date(e.when)+e.label).join('、'),
     annualTable(iso(start).slice(0,4)),annualTable(iso(next).slice(0,4)),events.length?citations[s.summer][1]:'',
     iso(pair.other),annualTable(pair.otherYear),pair.difference];
 }))];
}
