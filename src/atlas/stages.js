// Observation milestones, not a time scale. Pages refer to the 2018 English BBCH monograph.
export const schedules = {};
function plan(ids, page, section, rows, initial='full'){
  const stages=rows.map(row=>{
    const [key,label,note]=row.split(' ');
    return {key,label,note};
  });
  for(const id of ids.split(' ')){
    schedules[id]={page,section,stages,initial:stages.findIndex(s=>s.key===initial)};
  }
}
plan('wheat',18,'麦类',[
  'sprout 出苗 新叶展开','tillers 分蘖 基部长出侧枝','stem 拔节 节间伸长','head 抽穗 麦穗露出叶鞘',
  'flower 开花 花药伸出','fill 灌浆 麦粒逐渐饱满','full 成熟 麦穗转为金黄'
]);
plan('rice',23,'水稻',[
  'sprout 出苗 幼叶展开','tillers 分蘖 茎基部长出分蘖','stem 拔节 茎秆向上伸长','head 抽穗 穗轴伸出叶鞘',
  'flower 开花 小穗露出花药','fill 灌浆 稻粒长大，穗头下弯','full 成熟 稻穗金黄下垂'
]);
plan('maize',28,'玉米',[
  'sprout 出苗 第一批叶片展开','stem 拔节 茎节间距增大','head 抽雄 雄穗从茎顶伸出',
  'flower 吐丝 花丝伸出苞叶','fill 灌浆 苞叶内籽粒长大','full 成熟 籽粒饱满，局部露出穗轴'
]);
plan('sorghum',18,'禾谷类通用分期',[
  'sprout 出苗 幼叶展开','stem 拔节 茎秆伸长','head 抽穗 圆锥花序露出','flower 开花 小穗伸出花药',
  'fill 灌浆 籽粒逐渐充实','full 成熟 籽粒转色'
]);
plan('soybean',58,'大豆',[
  'sprout 子叶 两片子叶完全展开','leaf 展叶 三出复叶长大','flower 开花 叶腋开出小花','young 结荚 幼荚伸长',
  'full 鼓粒 豆荚随种子长大而鼓起','dry 成熟 豆荚转褐，叶片脱落'
]);
plan('peanut',68,'花生',[
  'sprout 幼苗 第一批复叶展开','leaf 分枝 茎上长出侧枝','flower 开花 地上开出黄色小花',
  'peg 下针 果针向下伸入土中','young 结荚 地下的子房膨大','full 饱果 荚果饱满，壳上可见网纹'
]);
plan('rapeseed',32,'油菜',[
  'sprout 子叶 两片子叶完全展开','rosette 莲座 叶片贴近地面展开','bud 现蕾 花薹伸长，顶部现蕾',
  'flower 开花 花序下部先开放','full 结角 下部结角果，顶端仍开花','dry 成熟 角果变黄褐'
]);
plan('cotton',63,'棉花',[
  'sprout 子叶 两片子叶完全展开','leaf 展叶 真叶长出掌状裂片','bud 现蕾 苞片包住花蕾',
  'flower 开花 花瓣展开，花蕊露出','young 结铃 绿色棉铃膨大','full 吐絮 铃壳开裂，棉纤维露出'
]);
plan('potato',51,'马铃薯',[
  'sprout 萌芽 种薯的芽眼萌发','leaf 出苗 新茎伸长，复叶展开','runner 伸展 地下匍匐茎向外伸长',
  'young 结薯 匍匐茎末端膨大','full 膨大 块茎长大，芽眼清晰'
]);
plan('sunflower',42,'向日葵',[
  'sprout 子叶 两片子叶完全展开','leaf 展叶 茎上长出宽叶','bud 现蕾 总苞片包住花盘',
  'opening 初开 外圈舌状花展开','full 盛开 管状花从外向内开放','dry 成熟 花盘下垂，瘦果饱满'
]);
const bloom=(id,start,leaves,bud,opening,opened)=>{
  plan(id,14,'通用分期与本种植物资料',[
    'sprout '+start,'leaf 展叶 '+leaves,'bud 现蕾 '+bud,'opening 初开 '+opening,'full 盛开 '+opened
  ]);
};
bloom('rose','萌芽 枝条上抽出新芽','羽状复叶展开','萼片围住花蕾','外层花瓣松开','花瓣层层展开');
bloom('lily','萌发 鳞茎抽出新芽','狭长叶片沿茎生长','长形花蕾长大','花被片顶端分开','喇叭状花口张开');
bloom('lotus','萌发 根状茎抽出卷叶','圆形荷叶舒展','花蕾升到叶片上方','花瓣向外舒展','花托与雄蕊清晰可见');
bloom('hibiscus','萌芽 枝上萌出嫩叶','锯齿状叶缘显现','花蕾外有绿色花萼','花瓣开始舒展','雄蕊柱伸出花冠');
bloom('daffodil','萌发 鳞茎顶部冒出嫩芽','带状叶从基部长出','花葶顶端长出花蕾','花被片向外打开','喇叭状副花冠露出');
bloom('cosmos','出苗 子叶伸展','细裂的叶片展开','总苞包住小花','粉色舌状花展开','花心的管状花开放');
bloom('marigold','出苗 子叶伸展','叶片分裂成羽状','绿色总苞包住花序','橙色小花逐渐伸出','舌状花层层展开');
bloom('zinnia','出苗 子叶伸展','叶片在茎上成对展开','茎顶出现花蕾','外圈舌状花展开','中央可见黄色小花');
bloom('daisy','萌芽 基部萌出嫩叶','带粗齿的叶片展开','总苞包住花序','白色舌状花打开','中央露出黄色管状花');
bloom('poppy','幼苗 基部出现小叶','叶片分裂加深','花蕾低垂','花梗抬起，花瓣展开','可见盘状柱头和雄蕊');

function fruits(ids,page,section,flower,young,finish){
  const vine=ids==='grape',berry=ids==='strawberry',citrus=page===81;
  plan(ids,page,section,[
    berry?'leaf 展叶 三片小叶展开':citrus?'leaf 抽梢 枝端抽出新叶':'sprout 萌芽 枝上的芽开始展开',
    vine?'bud 现蕾 新梢上伸出花序':berry?'bud 现蕾 花梗托起花蕾':'bud 现蕾 花芽展开，花蕾显露',
    'flower 开花 '+flower,'young 坐果 '+young,'grow 膨大 '+(berry?'花托长大，瘦果分散':vine?'果粒长大，果穗下垂':'绿色幼果逐渐长大'),
    'full 成熟 '+finish
  ]);
}
fruits('apple',73,'仁果类','浅色花朵开放','花瓣脱落，幼果出现','果皮逐渐呈现品种特有的颜色');
fruits('pear',73,'仁果类','白花成簇开放','花后出现幼梨','梨果饱满，果点清晰');
fruits('peach',77,'核果类','粉红花瓣展开','花谢后留下幼桃','果实转色，缝合线明显');
fruits('plum',77,'核果类','白色小花开放','花后幼李出现','李子转为紫红色');
fruits('cherry',77,'核果类','白花成簇开放','果柄上出现小樱桃','果实变红，果柄仍细长');
fruits('citrus',81,'柑橘类','白花露出花蕊','萼片托着幼果','果皮转为橙色');
fruits('lemon',81,'柑橘类','白色花瓣展开','绿色幼果出现','果皮变黄，果顶突出');
fruits('grape',93,'葡萄','花序上小花开放','出现小粒青果','葡萄转为紫色');
fruits('persimmon',14,'通用分期与柿树资料','浅色钟状花开放','小柿子保留宽大的萼片','果实转橙，柿蒂仍在');
fruits('strawberry',89,'草莓','白花展开，中央是花托','花托开始膨大','花托变红，表面布满瘦果');
function vegetable(id,flower,end){
 const vine=['cucumber','pumpkin'].includes(id);
 plan(id,vine?125:129,vine?'瓜类':'茄果类',[
   'sprout 子叶 两片子叶完全展开',vine?'leaf 展叶 主蔓上的真叶展开':'leaf 展叶 真叶展开，茎逐渐伸长',
   'bud 现蕾 花蕾出现','flower 开花 '+flower,'young 坐果 '+(vine?'雌花下的子房膨大':'花谢后出现绿色幼果'),'full '+end
 ]);
}
vegetable('tomato','黄色星形花展开','成熟 番茄变红，萼片保留');
vegetable('eggplant','紫色花冠展开','采收 紫色果实长大');
vegetable('pepper','浅色花瓣展开','成熟 甜椒由绿转红');
vegetable('cucumber','雌花下可见细长子房','采收 绿色嫩瓜长成');
vegetable('pumpkin','雌花下可见圆形子房','成熟 果皮转色，沟棱明显');
for(const [id,name,page] of [['bean','菜豆',137],['pea','豌豆',133]]){
 plan(id,page,name,['sprout 出苗 幼叶展开',id==='bean'?'leaf 展叶 三出复叶展开':'leaf 展叶 复叶末端长出卷须',
  'flower 开花 蝶形花开放','young 结荚 花后嫩荚伸长','full 鼓粒 荚内种子长大']);
}
for(const id of ['radish','carrot'])plan(id,107,'根菜类',[
  'sprout 子叶 两片子叶完全展开，主根纤细','leaf 展叶 叶丛展开，侧根生长','young 膨大 根部开始增粗',
  id==='radish'?'full 采收 肉质根长成圆球形':'full 采收 肉质直根上粗下细'
]);
plan('lettuce',111,'结球叶菜',[
  'sprout 子叶 两片子叶完全展开','leaf 展叶 嫩叶向外铺开','rosette 莲座 外叶增多，排列紧密',
  'young 结球 心叶开始向内包合','full 采收 叶球长成，外叶舒展'
]);

export function stageSource(id){
  if(id==='sorghum')return ['https://bookstore.ksre.ksu.edu/pubs/grain-sorghum-production-handbook_C687.pdf','堪萨斯州立大学 · 粒用高粱生产手册'];
  const {page,section}=schedules[id];
  return ['https://www.julius-kuehn.de/media/Veroeffentlichungen/bbch%20epaper%20en/page.pdf#page='+page,
    'Meier 主编《BBCH 植物生育期专著》（2018）· '+section+'，第 '+page+' 页起'];
}
