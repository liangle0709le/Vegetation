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
// Preserve endpoint studies separately when the timeline changes its metric.
export const previous={};
function replace(id,...args){
 previous[id]=series[id];
 add(id,...args);
}
const heightView='同一把尺子比株高。枝叶和穗只作示意，不能据此判断抽穗日期。';
const byDay=(...values)=>values.map(v=>typeof v==='number'?'播后'+v+'天':v);
replace('rice','直播方式','株高','厘米',byDay(30,60,90,120,'收获时'),
 [['旱直播',17.84,46.73,90.28,98.33,98.94],['湿直播',20.37,50.64,96.24,103.29,103.92]],
 '10.51470/plantarchives.2026.v26.no.2.430','Plant Archives · 表 2，2025 年 Dry / Wet DSR',
 '同一年，比较两种直播方式。','各管理处理的平均值。收获是单独的观测点，间隔不等长。','哪一次两组的株高差最大？',
 {visual:heightView,stages:Array(2).fill([1,2,2,2,6]),end:6});
replace('sorghum','磷肥用量','株高','厘米',byDay(30,60,90,'收获时'),
 [['不施磷',61.9,190.5,209.1,214.8],['推荐量的一半',66.6,198.5,217.5,224.7],['推荐量',67.7,200.1,219.2,226.6]],
 '10.20546/ijcmas.2018.711.010','IJCMAS · 表 1，2017–18 年 F1–F3',
 '同季免耕高粱，只比较当季施磷水平。','合并前茬处理的均值。推荐量来自试验当地。','前后两个 30 天，哪一段长得更快？',
 {visual:heightView,stages:Array(3).fill([1,1,1,5]),end:5});
replace('potato','灌溉方法','地上株高','厘米',['栽后30天','栽后60天','栽后90天'],
 [['滴灌',38.86,49.34,59.04],['沟灌',35.65,45.10,55.31]],
 '10.20546/ijcmas.2018.712.342','IJCMAS · 表 2、3、4，2016–17 年 Kufri Pukhraj',
 '相同品种、相同年份，比较两种浇水方法。','只量地上植株，不能用株高推算地下薯块的大小或产量。','什么时候两组相差最多？',
 {visual:'只比地上高度，叶数为示意。',view:'canopy',end:2});
Object.assign(series.radish,{
 scale:true,view:'seed',visual:'比留种株高，花茎和角果为示意。地下萝卜没有按比例画。',
 credit:'Punjab Safed 萝卜 · 表 1 株高、表 2 物候，F0–F2',
 explain:'在高残余碳酸钠灌溉水下，合并各石膏处理。三组达到半数开花平均用时分别为 45.89、50.11、54.67 天，半数结荚为 70.94、73.50、76.28 天。第 80 天画出角果，数量仅为示意。'
});
const fruitView='同一比例看果实。横径看宽，纵径看高，枝叶只作示意。';
replace('citrus','限水方案','果实横径','毫米',['9月3日','9月16日','9月30日','10月14日','11月4日'],
 [['花后30天起',53.9,56.1,60.3,62.3,64.8],['花后60天起',56.3,58.9,62.4,64.5,67.2],['花后90天起',56.9,61.7,67.4,70.6,74.4]],
 '10.12972/kjhst.20190002','Harye 温州蜜柑 · 表 2，T1–T3',
 '同一温室试验，前三次是未熟果，后两次是成熟果。','从盛花日算起。三组土壤水势分别控制在 −70 至 −60、−70 至 −40、−40 至 −20 kPa。限水时间和强度同时变化，不能只归因于开始时间。','哪组果实长得最宽？也最高吗？',
 {view:'fruit',visual:fruitView,stages:Array(3).fill([4,4,4,5,5]),end:5,
 lengths:[[48.3,51,52.3,53.7,54.3],[51,52.1,53.4,54.6,54.9],[52.6,55.7,60.6,61.9,64.4]]});
replace('peach','灌水时机','果实横径','毫米',['2010 年','2011 年'],
 [['20 毫米',35.5,53.5],['30 毫米',33.9,51.5],['40 毫米',41.3,53.1],['50 毫米',40.8,52.5]],
 'https://epubs.icar.org.in/index.php/IJAgS/article/download/31169/13994','Kour 等（2013）· 表 3、4，Early Grande',
 '两年各看一批果实。数字是触发灌水的累计蒸散量。','仅取同一品种的四个灌水处理，厘米换算为毫米。两年天气也可能不同。','两年果实最宽的都是同一组吗？',
 {kind:'跨季观测',view:'fruit',visual:fruitView,end:5,lengths:[[41.3,53.7],[45.1,56.5],[48.5,57.1],[41.8,53.8]]});
const graft=series.persimmon;
const intervals=[15,15,15,7,8,15];
const growth=graft.rows.map(([label,...rates])=>{
 let sum=0;
 return [label,...rates.map((v,t)=>Number((sum+=v*intervals[t]).toFixed(1)))];
});
replace('persimmon',graft.label,'累计新增长度','厘米',graft.times.map(t=>t.split('–')[1]),growth,graft.url,graft.credit,
 '从 3 月 26 日起，只看接穗新长出的部分。',graft.explain+' 每段日均伸长乘实际天数后累加，末尾四舍五入至一位小数。','从哪一天开始，短的一组反而长得更快？',
 {view:'shoot',visual:'新梢长度是用图中速率估算的，叶数仅为示意。',kind:'图读数推算',approx:true,scale:false,end:0});
Object.assign(series.plum,{view:'shoot',visual:'只比落叶后的枝条生长量。两年分别测量，芽数为示意。'});
replace('pumpkin','施肥方式','主蔓长度','厘米',[30,37,44,51,58,92].map(d=>'定植后'+d+'天'),
 [['不施肥',115,180,260,350,435,720],['矿质肥',170,255,360,420,495,590],['尿肥',145,220,325,445,535,815]],
 '10.2137/145960610791015032','Pradhan 等（2010）· 图 1，Cucurbita maxima',
 '笋瓜（大果南瓜）试验，只看主蔓。两种施肥处理供氮量相同。','从均值点估读到约 5 厘米。论文只在第 92 天报告组间显著差异。仅供观察试验结果。','第 44 天和第 92 天，最长的主蔓来自同一组吗？',
 {view:'vine',visual:'主蔓从左向右展开，叶片只作示意。',scale:false,kind:'论文图读数 · 约数',approx:true});
replace('hibiscus','土壤盐度','季末株高','厘米',['2018年10月1日','2019年10月1日'],
 [['不加盐',37,36.33],['2000 ppm',38.53,32.10],['4000 ppm',35.83,29.87],['6000 ppm',34.13,27.77],['8000 ppm',31,25.67]],
 '10.15666/aeer/1902_11911202','Nofal 等（2021）· 表 2，株高 0 g 列',
 '两年各栽一批朱槿，都不加磁铁矿。','埃及吉萨盆栽试验。每年 4 月 1 日栽入 17–18 厘米高的幼苗，10 月 1 日测株高。盐由等质量氯化钠和氯化钙组成，ppm 表示百万分之一。两年使用不同植株。',
 '少量加盐后，两个年份的株高变化方向一样吗？',{kind:'跨季观测',visual:'同一比例看季末株高。两次测量属于两批植株。'});
export default series;
