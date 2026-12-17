import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
import {labels} from '../atlas/directory.js';
import {source as soil} from './seedData.js';
import {source as frost,frostRows} from './frostData.js';

// Rows contain only reported treatments. Never interpolate between treatments.
// [condition, numeric endpoint or qualitative finding, optional bud day or note]
export const studies={};
function add(id,label,title,metric,unit,rows,end,ref,credit,explain,extra={}){
 const url=ref.startsWith('https://')?ref:'https://doi.org/'+ref;
 studies[id]={label,title,metric,unit,rows,end,url,credit,explain,kind:'文献对照',...extra};
}
const salt={
 rice:[3,3.8,5.1,7.2],sorghum:[6.8,7.4,8.4,9.9],soybean:[5,5.5,6.3,7.5],
 peanut:[3.2,3.5,4.1,4.9],cotton:[7.7,9.6,13,17],potato:[1.7,2.5,3.8,5.9],
 peach:[1.7,2.2,2.9,4.1],strawberry:[1,1.3,1.8,2.5],grape:[1.5,2.5,4.1,6.7]
};
for(const [id,ec] of Object.entries(salt)){
 const grape=id==='grape';
 add(id,'土壤盐分',labels[id]+'的根周围盐分变多，会怎样？',grape?'相对生长量':'相对产量','%',
 ec.map((x,i)=>[x+' dS/m',[100,90,75,50][i]]),grape?1:schedules[id].stages.length-1,
 'https://www.fao.org/4/t0234e/T0234E03.htm','FAO · Water Quality for Agriculture · 表 4'+(grape?'，注 11':''),
 '数字越大，根周围的土壤越咸。取根区土壤饱和浸出液电导率 ECe（25 ℃），不能换成灌溉水电导率。'+
 (grape?'葡萄只比较树体生长，不代表果实产量。':'100% 表示没有盐分减产时的产量。')+
 '这是指南中的参考值，品种、土壤、管理都会影响实际结果。',{kind:'FAO 参考值',tip:'看绿条。以 100% 为基准，哪块田受盐分影响最大？'});
}
for(const [id,days] of Object.entries({pepper:[25,12,8,8,9],bean:[16,11,8,6,6]})){
 add(id,'土温',labels[id]+'在哪种土温下出苗快？','出苗用时','天',
 days.map((d,i)=>[15+i*5+' ℃',d]),0,soil,'俄勒冈州立大学 · Harrington 第二表 · '+(id==='bean'?'Bean':'Pepper'),
 '播深半英寸（1.27 厘米）。原表 59 至 95 ℉ 五列，未细分品种。幼苗只标记出苗，不表示实测大小。',{clock:'seed',tip:'黄点表示种子。哪几块田会在同一天出苗？'});
}
add('rose','施肥方案','月季先长花苞，还是先开花？','开花用时','天',
 [['对照',65.33,46.33],['全量肥',64,45.17],['75%＋菌剂',63.41,44.46],['50%＋菌剂',62.58,44.58]],3,
 '10.22161/ijeab.104.10','Ganganagri 月季 · 表 3.3，T1–T4',
 '比较整套施肥方案。后两组加相同的 AMC 菌剂，百分数指推荐肥量的比例。按平均现蕾和开花用时切换，两个节点之间保持上一形态。展叶只作背景。',{clock:'rose',tip:'拖到第 63 天，哪块田先开花？再看看它是不是最早现蕾的。'});
add('marigold','叶面处理','万寿菊喷了不同的东西，哪组长得高？','平均株高','厘米',
 [['清水',58.43],['辣木叶提取液',69.27],['壳聚糖',77.33]],4,
 '10.2478/fhort-2025-0016','Tagetes erecta · 表 5，2022 年',
 '选同一季的清水对照、3% 辣木叶提取液和 0.1 g/L 壳聚糖组。只比平均株高，不能据此判断花的大小。',{height:true});
add('daffodil','磷肥量','黄水仙的花梗能长多长？','花梗长度','厘米',
 [['不加磷',22.67],['加磷',49]],4,'10.58928/ku23.14202','黄水仙 · 图 1A 结果段',
 '两组都接种丛枝菌根真菌。比较每公顷施磷 0 与 160 千克的处理，量的是花梗，不是整株。');
add('pear','灌溉水处理','梨树新长出的枝条有多长？','最长新梢','厘米',
 [['原水',43.55],['磁化水',51.33],['离子化水',64.8]],0,'10.15666/aeer/2001_671683','Zhang 等 · 图 3 结果段，2018 年',
 '香梨展叶期，同一试验的微咸水、磁化和离子化处理。比较当年的新梢最大长度，不代表树高或其他地区的效果。');
add('citrus','浇水方式','浇水方式不同，一棵柑橘树能收多少？','每树产量','千克',
 [['漫灌',104.55],['全面喷灌',151],['带状喷灌',147.92],['滴灌',181]],5,
 '10.36899/japs.2020.5.0135','Kinnow 柑橘灌溉试验 · 摘要',
 '巴基斯坦萨戈达，2011–2015 年，粗柠檬砧木，25 年生树。取摘要直接报告的千克数，不采用与它不一致的增产百分比。');
add('persimmon','种子处理','柿子种子冷藏越久，发芽越多吗？','播后 90 天发芽率','%',
 [['浸水保湿',71.3],['冷藏30天',65.3],['冷藏60天',58.7],['冷藏90天',76.7]],-1,
 '10.17102/cnr.2014.07','柿种子低温层积试验 · 摘要',
 '浸水一周并保湿，或在 5 ℃ 湿冷环境中放不同天数，随后温室盆播。黄点只代表种子。',{tip:'四组差异不显著（p > 0.05）。单看最高值，不能断定哪种方法更好。'});
add('pumpkin','蜜蜂访花','有昆虫访花，笋瓜更容易结果吗？','坐果率','%',
 [['隔离',0],['自由访花',93.33]],4,'10.4236/oalib.1114070','喀麦隆笋瓜试验 · 摘要 T0、T1',
 '2022 年两地试验，比较隔离和自由访花。只取摘要中分母明确的两组。果实模型表示有坐果，不代表每朵都结果。',{start:3,tip:'找一找哪组出现了幼果。坐果后还要继续生长才能成熟。'});
add('plum','灌水量','李树浇水少了，枝条长得怎样？','枝条生长量','厘米',
 [['全量',155.33],['75% 水量',138.33],['50% 水量',115.33]],4,'https://hrcak.srce.hr/file/342560','Hajian 等（2020）· 表 4',
 'Methly 李，固定在果核变硬的时期改变灌水量。全量指补足作物蒸散量。比较第一年枝条生长量，不是果实大小。',{start:3});
for(const [id,name,phase,a,b] of frostRows){
 if(!['apple','cherry'].includes(id)||phase!=='First bloom')continue;
 add(id,'低温',labels[id]+'刚开花时，降温有什么影响？','花器冻死比例','%',
 [[a/10+' ℃',10],[b/10+' ℃',90]],2,frost,'FAO · Frost Protection · 表 4.7 · '+name,
 '同为初花期，比较持续 30 分钟低温的两个临界点。花器受冻比例不能当成最终减产比例。',{start:1,kind:'冻害临界值',tip:'绿条越长，受冻的花越多。花枝只示意初花期。'});
}
add('hibiscus','钾浓度','朱槿叶片含钾更多，就一定长得更快吗？','叶片含钾量','%',
 [['0 mM',0.6,'对照'],['4 mM',2.4,'枝和根生长最好'],['10 mM',6.9,'干物质少于 4 mM 组']],1,
 '10.1080/01904169509365022','朱槿 Leprechaun · 摘要',
 '比较营养液中的钾浓度，mM 表示毫摩尔每升。叶片含钾量和枝条生长是两个指标。',{tip:'找出含钾量最高的一组，再看枝和根生长最好的是哪组。'});
add('lily','种球温度','百合种球哪一组先冒芽？','出芽先后','',
 [['恒温','较早'],['变温','较晚']],0,'10.21273/jashs.102.3.242','麝香百合 Ace · 摘要',
 '未经预冷的种球，比较恒温 12.8 ℃ 和 1.7 / 12.8 ℃ 交替的 24 小时周期。只比较先后，没有换算天数。',{sequence:true});
add('lotus','日照时间','荷花见光更久，开花就更早吗？','开花情况','',
 [['11 小时','对照'],['13 小时','比例升高，见花更晚'],['15 小时','比例升高，见花更晚']],3,
 '10.17660/actahortic.2017.1171.7','荷花光周期试验 · 摘要',
 '第一个月每天光照 11 小时，只改第二个月的光照。比较开花比例和首次看到花的先后。',{sequence:true,start:1});
add('poppy','盐浓度','盐水会影响虞美人的幼根吗？','幼根长度','',
 [['蒸馏水','对照'],['20 mM','比对照短'],['80 mM','比对照短']],0,
 '10.2478/v10129-011-0074-2','Corn Poppy · 摘要',
 '比较氯化钠浓度。两组幼根都比对照短。没有据此推算根长或给两个盐水组排序。',{start:-1});
add('cosmos','赤霉素处理','秋英长高了，开花的植株也会更多吗？','株高与开花','',
 [['不处理','对照'],['赤霉素','长得更高，开花总株数未变']],3,'10.1139/b74-162','秋英 Sensation · 摘要',
 '摘取作者对赤霉素处理的整体结论，原试验还比较了不同日照。不能推算具体株高或开花日期。');
add('zinnia','灌溉水盐分','百日菊缺水时，盐分还会影响开花吗？','120 天内开花','',
 [['0.63 dS/m','开花'],['6.3 dS/m','未开花'],['9.4 dS/m','未开花']],3,
 '10.21608/sjfop.2020.134607','Short Stuff 与 Profusion · 摘要',
 '固定在田间持水量的 40%，只改灌溉水的电导率。未开花用展叶模型表示，不代表停止生长。');
add('daisy','日照长短','滨菊在凉爽的环境里，怎样才会形成花序？','花序形成','',
 [['短日照','未形成'],['长日照','可形成']],2,
 '10.1111/j.1399-3054.1995.tb00823.x','滨菊成花诱导 · 摘要',
 '固定在 9 ℃ 的诱导条件下，形成花序和茎伸长需要长日照。花苞帮助辨认花序位置，不代表已经开花。',{start:1});
add('lemon','浇水间隔','柠檬少浇几次水，表现差别大吗？','多项生长和收获指标','',
 [['常规浇水','对照'],['每15天','多数指标与对照差异不显著']],5,
 '10.26480/ppsc.01.2024.20.25','孟加拉国 BAU lebu 3 · 摘要 T1、T2',
 '只比较常规和每隔 15 天浇水。摘要没有逐项列出两组数值。差异不显著不等于完全一样，也不能照搬浇水间隔。');

export function settings(id){
 const s=studies[id];
 const timed=s.clock;
 const fixed=(s.clock==='seed'?'播深相同。':s.sequence?'按论文描述的先后顺序看，不计天数。':timed?'看各组平均用时。':'各田同步演示形态，最后看文献结果。')+
 (s.rows.length<4?'同条件的田共用一条记录。':'');
 return {...s,fixed};
}
export function replay(id,values,at){
 const s=settings(id),{rows,metric,unit,clock,sequence,end}=s;
 const steps=Math.max(1,end-(s.start??0));
 const max=clock?Math.ceil(Math.max(...rows.map(r=>r[1]))):sequence?2:steps;
 const t=Math.min(max,Math.max(0,at));
 const time=clock?'第 '+t+' 天':t===max?'看结果':t?(sequence?'先后对比':schedules[id].stages[(s.start??0)+t].label):'看条件';
 const beds=values.map(i=>{
   const [condition,result,extra]=rows[i];
   let index=(s.start??0)+t;
   if(clock==='seed')index=t>=result?0:-1;
   else if(clock==='rose')index=t>=result?3:t>=extra?2:1;
   else if(t===max||sequence&&t===1&&i===0)index=end;
   else if(sequence)index=id==='lily'?-1:1;
   if(t===max&&((id==='pumpkin'&&!result)||(id==='daisy'&&!i)))index=id==='pumpkin'?3:1;
   if(id==='zinnia'&&i)index=Math.min(1,index);
   const stage=index<0?(id==='lily'?'待出芽':'种子'):schedules[id].stages[index].label;
   const shown=clock?t>=result:t===max;
   const value=shown&&typeof result==='number'?result:null;
   const answer=shown?result+unit:stage;
   const detail=clock==='rose'?'现蕾 '+extra+' 天 · '+stage:shown&&extra?extra:condition;
   const variant=index<0&&id!=='lily'?'sowing':'';
   return {id,index,variant,value,stage,detail,answer,label:condition+' · '+answer+(shown&&clock==='rose'?' · 初开':''),
     cm:s.height&&shown?result:undefined};
 });
 const scores=beds.map(b=>b.value);
 const evidence=[labels[id]+' · '+s.label+' · '+time+' · '+metric,...beds.map((b,i)=>'ABCD'[i]+' 田 '+b.label+'（'+b.detail+'）'),s.fixed,s.explain,s.tip||s.kind,s.credit,s.url,criterion(id,Math.max(end,0)).url].join('。');
 return {beds,scores,time,t,max,evidence,metric,tip:t<max&&!clock?'先猜一猜，再点“看到最后”核对结果。':s.tip||'比较各组记录。条件相同的田，结果也相同。'};
}

export function sourceRows(){
 return [['作物','变量','条件','指标','结果','单位','补充','文献定位','链接','适用范围','解读'],...Object.entries(studies).flatMap(([id,s])=>
   s.rows.map(([condition,value,extra])=>[labels[id],s.label,condition,s.metric,value,s.unit,
     s.clock==='rose'?'现蕾 '+extra+' 天':extra,s.credit,s.url,s.explain,s.tip]))];
}
