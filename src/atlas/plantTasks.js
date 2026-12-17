// Observation prompts refer to a visible part at one specific atlas stop.
// A stop is a place to look, never a claim that the organ first develops there.
const cotyledon=['sprout','子叶','幼苗上，哪两片小叶原来就在种子里？','看嫩芽两侧最先展开的一对。'];
const leaf=['leaf','叶片','哪里展开成一片，能接住阳光？','从茎往外看，找扁平的绿色部分。'];
const compound=['leaf','复叶','哪一片叶由几片小叶组成？','沿着一根叶轴找相连的小叶。'];
const climbing=['leaf','卷须','哪一部分像弹簧，可以攀住支架？','找茎旁边卷曲的细丝。'];
const blossom=['flower','花瓣','花的哪部分展开，围在花蕊外面？','找花外圈有颜色的薄片。'];
const stamen=['flower','雄蕊','花里哪一部分会产生花粉？','看花中央周围带着小花药的细丝。'];
const sepal=['bud','花萼','花还没开，哪一部分从外面护住花蕾？','看花蕾底下的绿色小片。'];
const stalk=['young','果柄','小果靠哪一段连在枝上？','从小果顶端沿着细柄找回枝条。'];
const bud=['sprout','嫩芽','枝上哪里正冒出新绿？','看枝条上的小突起。'];
const bulb=['sprout','鳞茎','嫩芽下面，哪一部分像小洋葱，能贮藏养分？','在嫩芽和细根之间找。'];
const headBracts=['bud','总苞片','花序还没展开，外面哪一圈像小叶子？','转到花蕾背面，找重叠的绿片。'];
const ray=['opening','舌状花','外圈像花瓣一样伸出的小花在哪里？','沿花序边缘找扁平的部分。'];
const disc=['full','管状花','花序里哪一群小花像密密的小管子？','放大花序中央。'];
const oil=['full','油胞','果皮上藏着芳香油的小点在哪里？','放大果皮，找密布的小点。'];
const seam=['full','缝合线','果面上哪条浅沟像一道接缝？','旋转果实，顺着纵向的浅沟找。'];
const pod=['young','荚果','花谢后，哪一部分包住了小豆粒？','找细长的豆荚。'];
const root=['full','肉质根','哪一部分变粗，贮存了养分？','看叶丛下面最粗的部分。'];
const sideRoot=['leaf','侧根','主根旁边还伸出了什么？','找向两侧分出的细根。'];
const ovary=['flower','子房','花瓣下面，哪一段像一只迷你瓜？','沿花朵往下找膨大的部分。'];
const kernel=['fill','籽粒','哪里正在变鼓、积累养分？','放大穗上排列的小颗粒。'];
const branch=['head','枝梗','穗的中轴伸出了哪些小分枝？','从小穗向中间找细枝。'];
export const plantTasks={
 wheat:[
  ['full','awn','在麦穗上，哪一部分像细长的针？','把穗顶放大，看看从小穗里伸出来的尖刺。'],
  ['full','flag','哪一片叶子最靠近麦穗，灌浆时能为麦粒制造糖？','从麦穗往下找第一片叶。'],
  ['full','sheath','叶的下部像套筒一样包着麦秆。找到这个套筒。','沿着叶片向下，找到贴着麦秆的那一段。']
 ],
 rice:[['tillers','分蘖','主茎旁边，哪里又长出了一丛新苗？','找从基部生出的侧枝。'],branch,kernel],
 maize:[['head','雄穗','植株顶端，哪里会散出花粉？','找最上方分叉的花序。'],
  ['flower','花丝','玉米棒顶端，哪一束细丝能接住花粉？','看从苞叶间伸出来的玉米须。'],kernel],
 sorghum:[branch,['flower','花药','小穗外面，哪一部分会放出花粉？','找小穗上伸出的小囊。'],kernel],
 soybean:[cotyledon,compound,pod],
 peanut:[blossom,['peg','果针','花谢后，什么把子房送入土中？','找从地上弯向地下的细长结构。'],
  ['full','荚果','土里的花生仁被什么包住？','沿果针找到末端膨大的花生。']],
 rapeseed:[['rosette','叶片','贴近地面展开的一圈绿片在哪里？','俯看植株基部。'],blossom,
  ['dry','长角果','花谢后，什么像细长的小袋子装着种子？','在枝条上找长条形的果实。']],
 cotton:[['bud','苞片','花蕾外面，哪里像几片大叶子合拢在一起？','从花蕾外侧找较大的绿片。'],
  ['young','棉铃','花谢后，什么变成了鼓鼓的果实？','看果柄末端。'],
  ['full','棉纤维','果壳裂开，露出了什么？','找白色蓬松的部分。']],
 potato:[['sprout','芽眼','种薯表面哪里能长出新芽？','转动种薯，看看嫩芽的起点。'],
  ['runner','匍匐茎','地下哪一部分横着长，末端以后能结薯？','找比细根粗、向两侧伸出的茎。'],
  ['young','块茎','地下茎的末端，哪里开始膨大？','顺着横向的茎找到小土豆。']],
 sunflower:[ray,disc,['dry','瘦果','花盘里的哪一颗是带壳的瓜子？','放大花盘，找深色的小果实。']],
 rose:[['leaf','皮刺','茎表面哪里长出了尖钩？','沿着茎找突起的尖角。'],sepal,
  ['full','花瓣','盛开的花中，什么一层层叠在一起？','找围绕花心的彩色薄片。']],
 lily:[bulb,['opening','花被片','花朵外面正在展开的大片叫什么？','找向外弯曲的彩色部分。'],
  ['full',...stamen.slice(1)]],
 lotus:[['sprout','根状茎','哪一段是泥里横着生长的莲藕？','沿叶柄向下看。'],
  ['leaf','叶脉','什么从荷叶中间向四周散开？','俯看叶面上的线条。'],
  ['full','花托','花中央哪一部分像小莲蓬？','在雄蕊围成的圈里找。']],
 hibiscus:[leaf,sepal,['full','雄蕊柱','花心伸出的长柱在哪里？','看许多花丝合在一起的部分。']],
 daffodil:[bulb,['bud','花葶','哪一根没有叶片，顶端托着花蕾？','沿花蕾向下找。'],
  ['full','副花冠','花里哪一圈像小喇叭？','看花被片围住的中央。']],
 cosmos:[headBracts,ray,disc],
 marigold:[compound,headBracts,ray],
 zinnia:[leaf,ray,disc],
 daisy:[leaf,headBracts,disc],
 poppy:[['bud','花梗','是什么弯着腰托住下垂的花蕾？','看花蕾旁弯曲的细柄。'],
  ['opening','花瓣','哪一部分像带皱褶的薄纸？','看花朵外面张开的红色薄片。'],['full',...stamen.slice(1)]],
 apple:[bud,blossom,['full','花萼','苹果远离果柄的一端，留下了花的哪一部分？','转动果实，看底部的星形小片。']],
 pear:[sepal,stalk,['full','果点','梨皮上散布的小斑点在哪里？','放大果实表面。']],
 peach:[bud,blossom,seam],
 plum:[sepal,stalk,seam],
 cherry:[bud,stamen,stalk],
 citrus:[leaf,blossom,oil],
 lemon:[sepal,stalk,oil],
 grape:[['bud','卷须',...climbing.slice(2)],['flower','雄蕊','小花中哪里能产生花粉？','放大枝上的小花，找顶端带花药的细丝。'],
  ['young','果梗','每一颗小葡萄靠什么连到果穗上？','从一颗葡萄向内找短柄。']],
 persimmon:[sepal,blossom,['full','柿蒂','花萼没有掉，成熟后还留在哪里？','找柿子上方像小帽子的部分。']],
 strawberry:[compound,['flower','雌蕊','花心密集的小突起在哪里？','看花朵中央，找以后能结出小果的部分。'],
  ['full','瘦果','草莓表面那些像种子的小果实在哪里？','放大红色花托表面的小点。']],
 tomato:[cotyledon,blossom,['full','花萼','果实熟了，哪一部分像绿色小星星？','看果实和果柄相接的地方。']],
 eggplant:[leaf,stamen,['full','花萼','哪一部分像小帽子包着茄子的一端？','看果柄和果实相接的地方。']],
 pepper:[cotyledon,sepal,['full','果实','花谢后，哪里长成了辣椒？','从果柄向下找。']],
 cucumber:[climbing,ovary,['full','果瘤','黄瓜表面的小突起在哪里？','放大瓜皮看凹凸。']],
 pumpkin:[climbing,ovary,['full','果柄','南瓜靠什么连在藤上？','看瓜顶端的短柄。']],
 bean:[cotyledon,['leaf','茎蔓','植株靠哪一部分缠绕向上？','顺着叶片找弯曲的长茎。'],pod],
 pea:[climbing,blossom,pod],
 radish:[cotyledon,sideRoot,root],
 carrot:[compound,sideRoot,root],
 lettuce:[['leaf','叶脉','叶面上什么像一条条运输路线？','看叶片上分叉的线条。'],
  ['rosette','外叶','哪一圈叶片向外展开？','从侧面看叶丛边缘。'],
  ['young','心叶','哪些叶片正向中心抱合？','从上方看叶球中间。']]
};

