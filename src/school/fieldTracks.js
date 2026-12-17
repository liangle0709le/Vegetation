import series,{previous,supplements} from './fieldSeries.js';
import {labels} from '../atlas/directory.js';
import {criterion} from '../atlas/criteria.js';

// Each column is a paper observation or a reported event. The slider is ordinal.
// Never interpolate unobserved dates or interpret seed germination as emergence.
export const tracks={};
function paper(id,label,title,metric,unit,times,rows,doi,credit,fixed,explain,tip,extra={}){
 const url='https://doi.org/'+doi;
 tracks[id]={label,title,metric,unit,times,rows,url,credit,fixed,explain,tip,
   kind:extra.approx?'论文图读数 · 约数':'论文表格 · 均值',...extra};
}
paper('zinnia','基质','换一种基质，百日菊长得一样高吗？','移栽后株高','厘米',
 ['30 天','60 天','90 天'],
 [['土壤',11.97,19.26,22.67],['椰糠',14.81,24.66,28.32],['蘑菇废料堆肥',11.60,17.90,20.11],['炭化稻壳',13.51,22.61,26.11]],
 '10.51470/plantarchives.2026.v26.no.2.137','Zinnia elegans · 表 1、4（T1–T4）',
 '每两份基质都加一份蚯蚓粪。拖动滑轨，看移栽后的三次测量。',
 '按体积配比。表 1 给出株高，模型共用同一把高度尺。表 4 的平均现蕾用时为 24.20–29.32 天，盛花用时为 50.53–58.01 天。第 30 天用花苞，第 60 天用盛花。第 90 天只比高度，沿用花型，不推断花期。',
 '从第 30 天到第 60 天，哪组长高得最多？',{end:4,height:true});
paper('lily','气温','麝香百合在多暖的地方长叶快？','累计叶片数','片',
 ['6月10日','7月15日','8月5日','8月26日','9月9日','9月30日'],
 [['15 ℃',4,6,6,6,7,8],['20 ℃',5,7,8,10,13,15],['25 ℃',5,9,10,12,14,15],['30 ℃',5,7,9,11,12,14]],
 '10.2503/jjshs1.82.234','Mojtahedi 等（2013）· 第 237 页图 3，LPI',
 '同一群体、自然日长。叶数从图中读到整数，差一片先别急着下结论。',
 '只读麝香百合 LPI 小图的六个标注日期。纵轴是累计叶数，符号按图例依次为菱形、方形、三角、圆形。重叠处只能估读。模型按约数展示叶片，不代表同时存留的绿叶或实测株高。',
 '找一找，气温最高的一组一直长叶最快吗？',{end:1,approx:true});
paper('daisy','邻草播量','旁边的草种得密，滨菊会怎样？','滨菊密度','株/㎡',
 ['1996年9月','1997年6月','1997年9月'],
 [['半量',18.3,36,21],['标准量',10.5,24,23.3],['双倍量',14,34,17.3]],
 '10.7939/R3XW4853Q','Cole（1998）· 阿尔伯塔大学硕士论文，第 116 页表 III-5',
 '邻草都是草地早熟禾。每块田代表一平方米，模型株数取整，读数保留均值。',
 '选择 1996 年同播试验 Bluegrass 列。半量、标准量、双倍量为推荐播量的 0.5、1、2 倍。同期花数首期为零，之后非零，仅示意有无花。图中只画滨菊。均值差距不能证明存在显著差异。',
 '观察三次调查，哪一组的株数先升后降？C、D 同条件时共用一份记录。',{end:3});
paper('cosmos','糖液浓度','秋英种子发芽快，最后发芽的也多吗？','累计发芽率','%',
 ['第 2 天','第 5 天'],
 [['清水',67,92],['0.1 g/L',70,94],['1 g/L',75,96],['10 g/L',65,95]],
 '10.1038/s41598-025-21473-w','Scientific Reports（2025）· 图 1D、1E，表 1',
 '只改新琼寡糖浓度。每田用 40 个位置表示发芽比例，幼苗是发芽标记。',
 '按柱顶估读至约一个百分点。第 5 天各组发芽率差异不显著。表 1 的下胚轴长度为第 5 天测量值，不是株高。培养皿中发芽不等于田间出苗。',
 '比较第 2 天和第 5 天，组间差距变大还是变小？',{end:0,approx:true,lengths:[3.51,3.90,3.77,3.22]});
paper('lemon','施肥量','柠檬树施肥越多，花出现得越早吗？','首次见花用时','天',
 [0,24.3,24.8,26.3,27.3],
 [['对照',27.3],['100 克',26.3],['200 克',24.8],['300 克',24.3],['400 克',26.3]],
 '10.1088/1755-1315/1691/1/012018','California 柠檬 · 表 1，NPK 组',
 '肥料相同，只改每棵树的用量。到平均见花日，枝头才显示花。',
 '印度尼西亚，2025 年，NPK 16-16-16，每处理四次重复。花朵标记首次观察到花，不代表盛花或花量。各处理的均值先后不一定有显著差异。',
 '把 D 田换成 400 克，再跟 300 克比。',{end:2,event:true});
paper('poppy','盐浓度','盐分会让虞美人种子晚发芽吗？','达到 50% 发芽用时','天',
 [0,2.25,2.5,3.25,6,18],
 [['蒸馏水',2.25,80],['5 mM',2.5,84.5],['20 mM',3.25,75.75],['80 mM',6,62]],
 '10.2478/v10129-011-0074-2','Saeb 等 · 表 2，Corn Poppy 的 G50 和 GP',
 '相同温度、避光。幼苗标记达到一半发芽的平均时间，最后一步看发芽率。',
 '培养皿试验，25 ± 1 ℃，mM 是氯化钠的毫摩尔每升。表 2 只用虞美人列。第 18 天用 40 个位置表示发芽率，此前只标记是否到达 G50，不表示逐日发芽数。',
 '哪一组最晚达到一半发芽？拖到最后看它的发芽率。',{end:0,event:true,final:true});
paper('lotus','种皮处理','莲子外壳不同，发芽时间差多少？','平均发芽用时','天',
 [0,6.4,7.2,7.8,9.8,15],
 [['不处理',9.8,22.4],['刻痕',7.2,45.2],['磨砂',6.4,53.6],['热水处理',7.8,39.2]],
 '10.17140/phoj.11.01.16','Rao 等（2026）· 表 2 发芽时间、表 1 发芽率（T1–T4）',
 '同样的水温。模型标记平均发芽时间，最后一步看发芽率。',
 '约 30 ℃，观察 15 天。只取表 2 的平均发芽时间，不能当作首粒发芽或半数发芽日。表 1 的最终发芽率用 40 个位置表示。莲苗仅为发芽标记。仅在网页比较。',
 '发芽平均用时最短的组，最后发芽率也最高吗？',{end:0,event:true,final:true});

export {previous};
export function previousRows(id){
 const papers=supplements[id]||[previous[id]];
 return [['作物','条件','时间','指标','读数','单位','来源','链接','说明'],...papers.flatMap(s=>s.rows.flatMap(([name,...values],rowIndex)=>
   values.map((v,i)=>[labels[id],name,s.iso?.[i]??s.times[i],s.metric,v,s.unit,s.credit,s.url,[s.kind,s.fixed,s.explain,...(s.view==='fruit'&&s.lengths?['纵径 '+s.lengths[rowIndex][i]+' 毫米']:[]),...(s.extraLinks||[]).map(([url,label])=>label+' '+url)].join('。')])))];
}
Object.assign(tracks,series);
function observe(id,i,t,s){
 const row=s.rows[i],time=s.times[t],[metric,unit]=s.measures?.[t]??[s.metric,s.unit];
 let value=null,answer,detail=row[0],index=s.end,variant='',record=true;
 if(s.points){
   const when=s.iso[t],j=row.slice(1).findLastIndex(date=>date<=when);
   const p=s.points[j];
   index=p?.index??-1;
   variant=p?.number===10?'sowing':p?.variant||'';
   answer=p?.label||'尚无记录';
   record=j>=0&&row[j+1]===when;
   detail+=' · '+s.sites[i][0]+(p?' · '+row[j+1]:'');
 }else if(s.events){
   const j=row.slice(1).findLastIndex(d=>d<=s.days[t]);
   const e=s.events[j];
   index=e?.[1]??1;
   record=j>=0&&row[j+1]===s.days[t];
   answer=e?.[0]||'尚未到达';
   if(e)detail+=' · '+(s.approx&&j===1?'约':'')+s.times[s.days.indexOf(row[j+1])];
 }else{
   index=s.stages?.[i][t]??s.end;
   value=row[t+1];
   answer=(s.approx?'约':'')+value+unit;
   if(index===-1)variant='sowing';
   if(id==='daffodil'&&!value){index=-1;variant='sowing'}
 }
 const top=unit==='%'?100:s.measures?Math.max(...s.rows.map(r=>r[t+1])):unit?Math.max(...s.rows.flatMap(r=>r.slice(1))):1;
 const crown=s.crowns?.[i][t];
 if(crown!=null)detail+=' · 冠幅 '+crown+' 厘米';
 let stand=id==='daffodil'?Math.round(value*.4):undefined;
 const cm=s.scale?value:undefined;
 if(s.view==='fruit'){
   const height=s.lengths?.[i][t];
   variant='fruit-'+value;
   if(height!=null){
     detail+=' · 纵径 '+(s.approx?'约':'')+height+' 毫米';
     variant+='-'+height;
   }
 }
 if(s.view==='shoot'||s.view==='vine')variant=s.view+'-'+value/top;
 if(s.view==='canopy')variant='canopy';
 if(s.view==='seed')variant=['seed-early','seed-pods','seed-dry'][t];
 if(s.leaves){
   const count=s.leaves[i][t];
   detail+=' · 平均 '+count+' 片叶';
   variant+='-'+Math.round(count);
 }
 if(s.view==='plum'){
   variant=t===0?'plumbud-'+Math.round(value/5):t===1?'plumset-'+Math.round(value):'shoot-'+value/top;
 }
 if(s.view==='cutting'){
   if(!t)stand=Math.round(value*.4);
   variant='cutting-'+(t?2.55*value/top:0);
 }
 const gauge=!s.view&&!s.scale&&unit&&stand==null?value/top:undefined;
 return {id,index,variant,stand,cm,crown,ceiling:s.scale?top:undefined,gauge,value,time,metric,unit,answer,stage:answer,detail,record,label:row[0]+' · '+answer};
}
export function measurement(id,i,t){
 if(series[id])return observe(id,i,t,series[id]);
 const s=tracks[id],row=s.rows[i],date=s.times[t],last=s.final&&t===s.times.length-1;
 const reached=!s.event||date>=row[1];
 const value=last?row[2]:s.event?(reached?row[1]:null):row[t+1];
 const metric=last?'最终发芽率':s.metric,unit=last?'%':s.unit;
 const answer=value===null?'未到节点':(s.approx?'约':'')+value+unit;
 let index=s.end,variant='',stand,cm,detail=row[0];
 if(id==='lily')variant='leaves-'+value;
 if(id==='zinnia'){cm=value;index=t===0?2:4}
 if(id==='daisy'){stand=Math.round(value);index=t?3:1}
 if(id==='cosmos'&&t)detail+=' · 下胚轴 '+s.lengths[i]+' 厘米';
 if(!reached){
   index=id==='lemon'?0:-1;
   if(index<0)variant='sowing';
 }
 if(last||id==='cosmos')stand=Math.round(40*value/100);
 if(last)detail+=' · '+s.metric+' '+row[1]+' 天';
 const time=s.event?date+' 天':date;
 return {id,index,variant,stand,cm,value,metric,unit,time,answer,stage:answer,detail,label:row[0]+' · '+answer};
}
export function playTrack(id,values,at){
 const s=tracks[id],max=s.times.length-1,t=Math.min(max,Math.max(0,at));
 const beds=values.map(i=>measurement(id,i,t));
 const {time,metric,unit}=beds[0];
 const top=!unit?1:unit==='%'?100:s.measures?Math.max(...s.rows.map(r=>r[t+1])):Math.max(...s.rows.map(row=>Math.max(...(s.event?[row[1]]:row.slice(1)))));
 const evidence=[labels[id]+' · '+s.label+' · '+(s.iso?.[t]??time)+' · '+metric,...beds.map((b,i)=>'ABCD'[i]+' 田 '+b.detail+' · '+b.answer),s.fixed,s.hints?.[t]||s.visual||'',s.explain,s.credit,s.url,...(s.extraLinks||[]).map(pair=>pair[1]+' '+pair[0]),criterion(id,s.end).url].filter(Boolean).join('。');
 return {max,t,time,metric,beds,top,evidence,scores:beds.map(b=>b.value),tip:(s.rows.length<4?'重复条件共用一份记录。':'')+s.tip};
}
export function trackRows(){
 return [['作物','变量','条件','时间节点','指标','读数','单位','补充','来源','链接','说明'],...Object.entries(tracks).flatMap(([id,s])=>s.rows.flatMap((row,i)=>s.times.flatMap((_,t)=>{
   const b=measurement(id,i,t);
   if(b.record===false||!series[id]&&b.value===null||s.event&&b.unit==='天'&&s.times[t]!==b.value)return [];
   return [[labels[id],s.label,row[0],s.iso?.[t]??b.time,b.metric,b.value??b.answer,b.unit,b.detail,s.credit,s.url,[s.kind,s.fixed,s.hints?.[t]||s.visual||'',s.explain,...(s.extraLinks||[]).map(pair=>pair[1]+' '+pair[0])].join('。')]];
 })))];
}
