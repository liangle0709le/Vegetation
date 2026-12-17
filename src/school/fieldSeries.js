import records from './cropMeasurements.json' with {type:'json'};
import {source,stationName,phases,names} from './phenology.js';
import {group,dates,startRooms,paper,attribution,licence} from './lettuceData.js';
import {labels} from '../atlas/directory.js';

const repo='https://github.com/DSSAT/dssat-csm-data/blob/99c95b340acb9515c2d0a8ab582f5fbbf076f345/';
const day=v=>v.slice(5).replace('-','/');
const series={};
function add(id,label,metric,unit,times,rows,ref,credit,fixed,explain,tip,extra={}){
 const url=ref.startsWith('https')?ref:'https://doi.org/'+ref;
 series[id]={label,title:labels[id]+' · '+tip,metric,unit,times,rows,url,credit,fixed,explain,tip,
  kind:'试验观测',end:1,scale:unit==='厘米',...extra};
}
const experiments={
 soybean:['行距','Cobb 大豆，密度相同。','行距变宽，哪次测量时冠层更高？'],
 peanut:['行距','Florunner 花生，密度相同。','最后一次测量，哪一组更高？'],
 cotton:['供水方式','同一品种 DP 555，比较灌溉和雨养。','两组的高矮顺序一直相同吗？'],
 pepper:['施氮量','Capistrano 甜椒，数字为每公顷施氮千克数。','加氮最多的一组一直最高吗？'],
 tomato:['施氮量','Agriset 761 番茄，滴灌。数字为每公顷施氮千克数。','从哪次测量开始，高度拉开差距？'],
 rice:['施氮量','每穴一苗。数字为每公顷施氮千克数。','叶面积指数在哪次达到最高？','叶面积指数','㎡/㎡','LAID 是每平方米土地上的叶面积。开花日期来自 A 表 ADAT，花期前只示意绿叶。'],
 sorghum:['施氮量','喷灌条件相同。数字为每公顷施氮千克数。','地上部分的干重如何变化？','地上部干重','千克/公顷','CWAD 是不含根的干重。开花、成熟取 A 表 ADAT、MDAT，前期只示意营养生长。'],
 potato:['光照比例','澳大利亚光照试验。100% 为原光照。','后期哪组块茎收得更多？','块茎鲜重','吨/公顷','UYAD 是每公顷块茎鲜重，剖面只示意结薯，不能推算单个薯块大小。']
};
for(const [id,{file,dates:iso,rows,phases:stages,col}] of Object.entries(records)){
 const [label,fixed,tip,metric='冠层高度',unit='厘米',method]=experiments[id];
 const detail=method||'CHTD 从米换算成厘米。'+(['soybean','peanut'].includes(id)?'同一处理同日两笔取平均。':'')+
 (id==='soybean'?'图中只示意叶片，株距未按比例绘制。':'有正的 PWAD 记录时用挂果、结荚或结铃模型示意，不能推断初果日期。');
 const text='只比较各组都有记录的日期。'+detail+(id==='tomato'?'处理编号按 X 文件中保留的原始处理注释对应。':'');
 add(id,label,metric,unit,iso.map(day),rows,repo+file,'DSSAT · '+file+' · '+col+' · '+iso[0].slice(0,4)+' 年',
 fixed,text,tip,{stages,iso,end:Math.max(...stages.flat()),extraLinks:[[repo+file.slice(0,-1)+'X','处理定义'],...(method&&id!=='potato'?[[repo+file.slice(0,-1)+'A','物候日期']]:[]),['https://github.com/DSSAT/dssat-csm-os/blob/develop/Data/DATA.CDE','字段与单位']]});
}
const weeks=[0,2,3,4];
add('lettuce','温室分区','平均高度','厘米',weeks.map(i=>day(dates[i])),
 startRooms.map(room=>[room+' 室',...weeks.map(i=>group(room,i).means[2])]),paper,attribution,
 '同品种水培生菜，每个分区每次抽取 6 株。','只取四室都有高度的日期。各室气候、株距等可能同时不同。按分区和采样日求均值。高度和冠幅按同一把尺子显示。CC BY 4.0。',
 '哪次测量的高度差距最大？',{end:2,kind:'温室分区观测',iso:weeks.map(i=>dates[i]),crowns:startRooms.map(room=>weeks.map(i=>group(room,i).means[0])),extraLinks:[[licence,'数据许可']]});
const days=(...nums)=>nums.map(n=>'第'+n+'天');
add('rose','施肥方案','修剪后株高','厘米',days(15,30,45),
 [['对照',37.34,44.37,52.89],['全量肥',38.15,47.69,56.14],['75%＋菌剂',39.31,48.08,59.48],['50%＋菌剂',38.71,47.65,58.44]],
 '10.22161/ijeab.104.10','Ganganagri 月季 · 表 3.1、3.3，T1–T4',
 '从修剪开始计时。比较整套施肥方案。','百分数指推荐用肥量，后两组添加相同菌剂。第 45 天按平均现蕾时间标记花苞。','第 45 天最高的一组最早现蕾吗？',{stages:[[1,1,1],[1,1,1],[1,1,2],[1,1,2]],end:2});
add('strawberry','施肥方案','移栽后株高','厘米',days(30,60,90),
 [['对照',2.87,6.90,11.09],['推荐肥',4.46,10.64,15.24],['蚯蚓粪',4.12,9.70,14.04],['混合肥',4.02,9.33,13.65]],
 '10.53550/eec.2022.v28i06s.058','Chandler 草莓 · 表 1，T1、T2、T3、T6',
 '同一品种，混合组用一半推荐肥和一半蚯蚓粪。','按移栽后天数对照。只比高度，不能据此推断果实数量。','哪两组最后的高度最接近？',{end:0});
add('cucumber','鸡粪用量','株高','厘米',['2 周','3 周','4 周'],
 [['1.5 千克',16.84,39.61,154.39],['2 千克',17.15,40.19,158.40],['2.5 千克',18.09,41.23,159.70],['3 千克',18.14,41.59,162.15]],
 '10.1088/1755-1315/130/1/012045','黄瓜 · 表 1，K0–K3',
 '用量按原试验每小区计算。','这是合并各株距后的处理均值。第 2 周未显示显著差异，不能据微小差距推荐用量。','哪一周高度增加得更快？');
add('eggplant','施肥方案','株高','厘米',['苗期','营养生长','开花期'],
 [['土壤对照',35,41,46],['叶面肥甲',33,48,68],['叶面肥乙',34,47,61],['蚯蚓粪＋乙',35,45,63]],
 '10.5958/2250-0499.2023.00066.6','茄子 · 表 1，T6、T4、T5、T2',
 '按生育期比较，每格不代表固定天数。','甲为 Panchagavya，乙为蚯蚓液。最后一组另含蚯蚓粪。仅比较同一阶段的高度，不能推出哪组先开花。','苗期最高的一组，到开花期还最高吗？',{stages:Array(4).fill([1,1,3]),end:3});
add('carrot','肥料组合','发芽后株高','厘米',['2 周','6 周','8 周'],
 [['对照',10.3,26.4,34.2],['复合肥',12.5,30.5,39.2],['有机肥25%',13.4,32.7,41.8],['有机肥50%',13.9,34.2,43.6]],
 '10.22159/ijags.2026v14i3.48895','Royal Chantenay 胡萝卜 · 表 1',
 '后两组用水葫芦有机肥配复合肥。','只取表 1 的株高，未用根径推算株高。第 4 周与表 2 数值不符，已排除。','叶子长得高，能说明根也更粗吗？');
add('pea','日照时长','第三节至顶端长度','厘米',days(14,21,28,35,42,49),
 [['8 小时',4.5,7.5,12,17,23.5,29.5],['16 小时',5,8.5,13.5,20.5,28,32]],
 'https://theses.gla.ac.uk/73674/1/10656437.pdf','格拉斯哥大学 · The physiology of flowering in Pisum sativum · 图 I',
 '21 ℃，Greenfeast 豌豆，每组只看第 5 株。','从原图估读至约半厘米。画的是第三节以上长度比例，不是全株高度，也不是组平均。','哪一段时间两株的长度差距最大？',{kind:'单株图读数 · 约数',approx:true});
add('radish','农家肥用量','留种株高','厘米',['栽后40天','栽后80天','采种时'],
 [['不加',26.03,101.46,122.47],['10 吨/公顷',29.91,108.75,129.50],['20 吨/公顷',32.65,116.60,135.39]],
 '10.61180/fverdf30','Punjab Safed 萝卜 · 表 1，F0–F2',
 '这是留种试验，量的是地上部分。','在高残余碳酸钠灌溉水下，合并各石膏处理的均值。模型只示意叶丛，量柱表示包含花茎的植株高度，不表示肉质根长。','从栽后 40 天到 80 天，哪组增高最多？',{scale:false});
add('hibiscus','钾浓度','正午叶片膨压','MPa',days(0,21),
 [['0 mM',1.37,0.59],['2.5 mM',1.44,0.71],['10 mM',1.70,0.76]],
 '10.1007/s11099-005-5140-2','朱槿 Leprechaun · 表 1，ΨP',
 '都经历缺水。膨压是细胞里的水向外撑起细胞壁的压力。','每处理 3 株共 6 片叶，单位为兆帕。钾浓度为毫摩尔每升。没有用压力数值推算枯萎程度。','缺水 21 天后，叶片的膨压变了吗？');
add('daffodil','暖期长短','累计发芽率','%',['第一个秋季','第二个秋季'],
 [['0 天',0,70],['42 天',9,60],['84 天',40,88],['98 天',52,76]],
 '10.1111/boj.12240','Newton 等 · 图 2A，Narcissus pseudonarcissus，Ldr 2006',
 '比较种子经历不同长度的第一个模拟夏季后，两个秋季的发芽率。',
 '读取分段柱形的高度，不读拟合曲线。近零的读数可能不为零。每田 40 个位置示意比例，鳞茎模型只是发芽标记。','第一年发芽少，第二年累计比例也一定低吗？',{kind:'论文图读数 · 约数',approx:true,end:0});
add('citrus','施肥方案','每树平均数量','个',['花','果实'],
 [['推荐肥',130.46,111.32],['加生物胶囊',145.07,120.21],['加壳聚糖',145.37,121.77],['两者都加',166.26,142.65]],
 '10.53550/ajmbes.2022.v24i04.007','Kinnow 柑橘 · 表 1，T1、T8、T9、T6',
 '都施推荐量氮磷钾，先比花数，再比果数。','添加物为生物胶囊和纳米壳聚糖。两项是每树平均计数，无逐日日期，不把两项的比值当作实测坐果率。图中仅展示代表枝。','花最多的一组，果实也最多吗？',{stages:Array(4).fill([2,3]),end:3});
add('persimmon','嫁接方式','接穗日均伸长','厘米/天',['3/26–4/10','4/10–4/25','4/25–5/10','5/10–5/17','5/17–5/25','5/25–6/9'],
 [['直接嫁接',0.33,1.06,0.87,0.19,0.19,0.22],['加中间砧',0.13,0.90,0.37,0.21,0.23,0.27]],
 '10.1038/s41438-019-0133-7','Shen 等（2019）· 图 2',
 '同样的甘秋柿接穗，比较中间是否多接一段枝。','2016 年，君迁子砧木，南通小方柿为中间砧。根据图中均值点估读。5 月 10 日之后两组速率差异不显著。长度增长慢不等于枝条缩短。','哪段时间两组伸长速度差得最多？',{kind:'论文图读数 · 约数',approx:true,end:0});
add('peach','整形方式','每树平均果数','个',['2015/16','2016/17'],
 [['中央领导干形',5.3,158.8],['Y 字形',4.5,180.4],['开心形',6,331.3]],
 '10.9755/ejfa.2019.v31.i1.1895','Eragil 桃 · 表 2',
 '比较两个收获季。整形方式和种植密度一起变化。','三组每公顷分别为 2500、1333、571 株。不能把差异单独归因于树形，也不能把单树果数当成每公顷产量。枝条只示意桃果。','每棵树结果多，每块地就一定收得多吗？',{kind:'跨季观测',end:5});
add('plum','灌水量','枝条生长量','厘米',['第一年','第二年'],
 [['全量',155.33,165],['75% 水量',138.33,158.33],['50% 水量',115.33,109]],
 'https://hrcak.srce.hr/file/342560','Hajian 等（2020）· 表 4，Pit hardening',
 '只比较果核变硬时的灌水方案。','Methly 李，按蒸散量补水。两年分别测量，不能把生长量当成树高。','减半供水后，两年的枝条生长量怎样变化？',{kind:'跨季观测',scale:false,end:4});
add('pumpkin','耕地方式','每公顷果数','个',['2016 年','2017 年','2018 年'],
 [['翻耕',724,669,577],['圆盘耙耕',733,701,607],['深松甲',827,813,720],['深松乙',841,828,734]],
 '10.32935/2221-7312-2020-46-4-3-8','Cucurbita maxima · 表 3',
 '均未用保水剂和生长调节剂。每格是不同年份的收获。','两种深松分别用 РАНЧО 和 РОПА 农具。果数不能换成单果大小或重量。','同样的耕法，哪一年收的果实最多？',{kind:'跨季观测',end:5});

// Actual event dates, not a daily growth curve. No invented dates before the
// first report or between stations. Separate date labels from ordinal steps.
function milestones(id,label,metric,rows,events,ref,credit,fixed,explain,tip,extra={}){
 const times=[...new Set(rows.flatMap(r=>r.slice(1)))].sort((a,b)=>a-b);
 add(id,label,metric,'',times.map(d=>d+'天'),rows,ref,credit,fixed,explain,tip,
   {events,days:times,end:events.at(-1)[1],kind:'生育期记录',...extra});
}
milestones('marigold','叶面处理','已到阶段',
 [['清水',45,52],['螺旋藻',37,44],['辣木叶',35,42],['壳聚糖',40,47]],
 [['现蕾',2],['初开',3]],'10.2478/fhort-2025-0016','万寿菊 · 图 1 及正文，NDFBI、NDOFF',
 '比较首次出现花苞、第一朵花开放的时间。','现蕾天数取正文，初开天数按图中橙色柱估读。展叶模型仅表示还没有到现蕾记录。','最先现蕾的组也最先开花吗？',{approx:true,kind:'初开日约数'});
milestones('bean','灌水间隔','已到阶段',
 [['每天',132,136,160],['每4天',132,136,160],['每8天',132,139,157]],
 [['开花',2],['首荚',3],['成熟记录',4]],repo+'Drybean/UFGA8601.BNA','DSSAT · UFGA8601 · A 表 ADAT、PD1T、MDAT',
 '同为 Porrillo Sintético 菜豆。比较 1986 年的观测日。','三组同时开花。图鉴最后一档为鼓粒，成熟记录仍用鼓粒示意。','同时开花，第一批豆荚也同时出现吗？',
 {times:[132,136,139,157,160].map(n=>day(new Date(Date.UTC(1986,0,n)).toISOString().slice(0,10))),extraLinks:[[repo+'Drybean/UFGA8601.BNX','灌水处理']]});
for(const [id,c] of Object.entries(source.crops)){
 const points=phases(id),sites=c.periods.slice(0,4);
 const iso=[...new Set(sites.flatMap(([,ds])=>ds))].sort();
 const short=x=>x.slice(2).replaceAll('-','/');
 add(id,'观测地点','最近记录','',iso.map(short),sites.map(([code,ds])=>[stationName(code),...ds]),c.file,
 '德国气象局 DWD · '+names[id]+' · CDC v007',
 '比较同一日期四地的物候。换地点时，天气、品种和管理都可能改变。',
 '选取德国年度物候观测站报告。模型停留在最近有记录的阶段。空田可能是还没有记录或已收获。不同地点的差异不能归因于单个条件。日期为年/月/日。CC BY 4.0。',
 '从哪个日期起，各地的记录不一样了？',{kind:'多站点观测',iso,points,sites,end:Math.max(...points.map(p=>p.index)),extraLinks:[[c.definitions,'分期定义'],[source.license,'数据许可']]});
}
export default series;
