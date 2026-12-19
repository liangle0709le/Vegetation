const images={
  "sweetpotato": {
    "doc": "https://plants.ces.ncsu.edu/plants/ipomoea-batatas/",
    "src": "https://content.ces.ncsu.edu/extension-gardener-handbook/16-vegetable-gardening",
    "author": "USDA",
    "title": "Figure 16–54. Sweetpotatoes.",
    "original": "15-sweet_potato_usda_ccby20.jpg",
    "license": "CC BY 2.0",
    "link": "https://creativecommons.org/licenses/by/2.0/"
  },
  "okra": {
    "doc": "https://plants.ces.ncsu.edu/plants/abelmoschus-esculentus/",
    "src": "https://plants.ces.ncsu.edu/plants/abelmoschus-esculentus/",
    "author": "Dinesh Valke",
    "title": "Abelmoschus esculentus",
    "original": "14223",
    "license": "CC BY-SA 3.0",
    "link": "https://creativecommons.org/licenses/by-sa/3.0/deed.en"
  },
  "raspberry": {
    "doc": "https://plants.ces.ncsu.edu/plants/rubus-idaeus/",
    "src": "https://plants.ces.ncsu.edu/plants/rubus-idaeus/",
    "author": "Bernard Dupont",
    "title": "Ripe and unripe raspberry fruits",
    "original": "25366",
    "license": "CC-BY-SA 2.0",
    "link": "https://creativecommons.org/licenses/by-sa/2.0/"
  },
  "coneflower": {
    "doc": "https://plants.ces.ncsu.edu/plants/echinacea-purpurea/",
    "src": "https://plants.ces.ncsu.edu/plants/echinacea-purpurea/",
    "author": "Cathy Dewitt",
    "title": "Flowers (Wake County, NC)",
    "original": "24360",
    "license": "CC BY 4.0",
    "link": "https://creativecommons.org/licenses/by/4.0/legalcode"
  },
  "flax": {
    "doc": "https://plants.ces.ncsu.edu/plants/linum-usitatissimum/",
    "src": "https://plants.ces.ncsu.edu/plants/linum-usitatissimum/",
    "author": "Andreas Rockstein",
    "title": "Linum usitatissimum",
    "original": "40808",
    "license": "CC-BY-SA 2.0",
    "link": "https://creativecommons.org/licenses/by-sa/2.0/"
  },
  "onion": {
    "doc": "https://plants.ces.ncsu.edu/plants/allium-cepa/",
    "src": "https://plants.ces.ncsu.edu/plants/allium-cepa/",
    "author": "H. Zell",
    "title": "form",
    "original": "22481",
    "license": "CC BY-SA 3.0",
    "link": "https://creativecommons.org/licenses/by-sa/3.0/deed.en"
  },
  "blueberry": {
    "doc": "https://plants.ces.ncsu.edu/plants/vaccinium-corymbosum/",
    "src": "https://plants.ces.ncsu.edu/plants/vaccinium-corymbosum/",
    "author": "Rob Thurman",
    "title": "Fruits",
    "original": "6001",
    "license": "CC BY 2.0",
    "link": "https://creativecommons.org/licenses/by/2.0/legalcode"
  },
  "tulip": {
    "doc": "https://plants.ces.ncsu.edu/plants/tulipa/",
    "src": "https://plants.ces.ncsu.edu/plants/tulipa/",
    "author": "Cathy Dewitt",
    "title": "Form 'Peppermint Stick'",
    "original": "32690",
    "license": "CC BY 4.0",
    "link": "https://creativecommons.org/licenses/by/4.0/legalcode"
  },
  "buckwheat": {
    "doc": "https://plants.ces.ncsu.edu/plants/fagopyrum-esculentum/",
    "src": "https://plants.ces.ncsu.edu/plants/fagopyrum-esculentum/",
    "author": "rauter25",
    "title": "Flowers and leaves",
    "original": "12690",
    "license": "CC-BY-SA 2.0",
    "link": "https://creativecommons.org/licenses/by-sa/2.0/"
  },
  "watermelon": {
    "doc": "https://plants.ces.ncsu.edu/plants/citrullus-lanatus/",
    "src": "https://plants.ces.ncsu.edu/plants/citrullus-lanatus/",
    "author": "Forest and Kim Starr",
    "title": "Fruit",
    "original": "25219",
    "license": "CC BY 3.0",
    "link": "https://creativecommons.org/licenses/by/3.0/"
  }
};

const maryland='https://extension.umd.edu/resource/growing-onions-home-garden';
const purdue='https://hort.purdue.edu/newcrop/afcm/buckwheat.html';
const onionPaper='https://doi.org/10.21273/hortsci.27.6.650g';

// Observation stops describe visible organs. Spacing does not represent elapsed time.
function entry(id,group,name,taxon,latin,example,type,organ,use,caption,intro,shape,habit,question,steps,tasks,url=images[id].doc,ref=[images[id].doc,'北卡罗来纳州立大学 · 形态资料']){
 const stages=steps.map(([key,label,note])=>({key,label,note}));
 return {group,article:{name,taxon,latin,cultivar:{name:example,url},type,organ,use,caption,intro,shape,habit,question,source:images[id]},plan:{initial:stages.length-1,stages},tasks,ref};
}
export const additions={
 sweetpotato:entry('sweetpotato',0,'甘薯','旋花科 · 番薯属','Ipomoea batatas','Beauregard','蔓生草本','块根','粮食、制作淀粉','刚收获的甘薯',
 '甘薯也叫红薯。和马铃薯一样，它把养分存在地下。不同的是，马铃薯膨大的是茎，甘薯膨大的是根。','地上的茎沿地面伸展，叶片有的像心形，有的带裂片。地下有许多细根，其中一部分会逐渐变粗，形成块根。','农民常把长出的薯苗栽到松软的土里。甘薯喜欢温暖的天气，把土堆成垄有利于排水，也给块根留出生长的空间。','顺着一条细根看，哪些根变粗了？再看看马铃薯上的芽眼。',
 [['shoot','薯苗','先看薯苗上的茎和叶。'],['root','生根','从茎节附近长出许多细根。'],['swell','膨大','有些根的中段开始变粗。'],['harvest','收获','看块根两端和细根相连的位置。']],
 [['shoot','薯蔓','哪一部分连着一片片叶子？','沿着绿色长茎找。'],['root','细根','什么从薯苗的下方长出来？','看茎节附近的细丝。'],['harvest','块根','我们吃的红薯在哪里？','在土面以下找膨大的根。']],
 'https://gardeningsolutions.ifas.ufl.edu/plants/edibles/vegetables/sweet-potatoes/',['https://extension.umd.edu/resource/growing-sweet-potatoes-home-garden','马里兰大学 · 甘薯栽培与收获']),
 flax:entry('flax',0,'亚麻','亚麻科 · 亚麻属','Linum usitatissimum','NorMan','一年生草本','茎、种子','纺织、榨油','开花的亚麻',
 '亚麻的茎里有细长的纤维，可以纺线织成亚麻布。它的种子含有油脂，可以用来榨油。','细长的茎上长着许多狭窄的叶片，顶部分枝。蓝色的花有五片花瓣，花谢后结出近球形的蒴果。','亚麻有的品种主要用来取纤维，有的主要用来收种子。蒴果像一个小盒子，把种子包在里面。','一件亚麻衬衫和一瓶亚麻籽油，分别来自植株的哪里？',
 [['leaf','长茎','找一找细茎上的狭长叶片。'],['bud','现蕾','茎的顶端分枝，长出花蕾。'],['flower','开花','从上方数一数蓝色花瓣。'],['capsule','结蒴果','每个小圆果里都包着种子。']],
 [['leaf','茎','织布的纤维来自哪里？','找支撑叶片的细长部分。'],['flower','花瓣','哪五片蓝色结构围成了一朵花？','从花心向外看。'],['capsule','蒴果','哪里的种子可以榨油？','看枝头近球形的小果。']],
 'https://hort.purdue.edu/newcrop/afcm/flax.html',['https://hort.purdue.edu/newcrop/afcm/flax.html','普渡大学 · 亚麻开花和结果']),
 coneflower:entry('coneflower',1,'紫松果菊','菊科 · 松果菊属','Echinacea purpurea','Magnus','多年生草本','头状花序','花坛、切花','盛开的紫松果菊',
 '紫松果菊的花心像一颗凸起的小松果。看起来像一朵大花，其实是许多小花聚在一起，组成了一个头状花序。','外圈一片片紫红色的部分属于舌状花。中间密密的小管是管状花，和尖尖的托片挤在一起。','直立的茎把花序托在叶片上方。蜜蜂和蝴蝶常来访花，花序中心还会结出小果实。','转到侧面看，外圈的小花和中间的小花形状有什么不同？',
 [['leaf','展叶','观察下方展开的叶片。'],['bud','现蕾','绿色总苞包着还没展开的花序。'],['opening','初开','外圈的舌状花开始伸展。'],['flower','盛开','放大凸起的中心，寻找管状花。']],
 [['bud','总苞','哪里包住了幼小的花序？','找花序下方绿色的小片。'],['opening','舌状花','哪些小花伸出了紫红色的长舌头？','看花序外圈。'],['flower','管状花','花心里藏着哪种小花？','放大中央橙黄色的小管。']]),
 raspberry:entry('raspberry',2,'红树莓','蔷薇科 · 悬钩子属','Rubus idaeus','Heritage','多年生灌木','聚合果','鲜食、制作果酱','枝上的红树莓',
 '一颗红树莓是许多小果实聚在一起形成的。这些小果实来自同一朵花，合起来叫聚合果。','叶子通常由三到五片小叶组成。白花有五片花瓣，花心有许多雌蕊。每个小核果都由一个雌蕊的子房发育而来。','成熟时，小核果连在一起，能从花托上整颗脱离。摘下的红树莓中间留着一个空腔，像一顶小帽子。','放大树莓表面，再看一颗蓝莓。两种果实的表面有什么不同？',
 [['leaf','展叶','顺着一根叶柄，找出几片小叶。'],['flower','开花','五片白花瓣围着许多雌蕊。'],['fruit','幼果','绿色的小核果逐渐膨大。'],['ripe','成熟','放大红色果实，看清一颗颗小核果。']],
 [['leaf','小叶','一片复叶由什么组成？','沿着同一根叶柄找绿色薄片。'],['flower','雌蕊','花心里什么结构能发育成小核果？','看白色花瓣中间的小柱子。'],['ripe','小核果','一颗树莓由什么拼成？','找红色的一粒粒小果。']]),
 okra:entry('okra',3,'秋葵','锦葵科 · 秋葵属','Abelmoschus esculentus','Clemson Spineless','一年生草本','嫩果','蔬菜','枝上的秋葵',
 '秋葵也叫黄秋葵，和朱槿同属锦葵科。它开浅黄色的花，花心带着一圈深紫红色。餐桌上的秋葵是还没完全成熟的果实。','叶片像张开的手掌。果实细长，表面有明显的纵棱。切开嫩果，能看到分开的果室和一粒粒种子。','秋葵喜欢温暖、阳光充足的环境。果实长老后会变硬，纤维增多，所以当蔬菜吃时要趁嫩采收。模型切去一段果尖，露出横截面。','从上方看切面，外面的棱和里面的果室各有几个？',
 [['leaf','展叶','看看掌状叶片的裂口。'],['bud','现蕾','叶柄和茎之间长出花蕾。'],['flower','开花','浅黄花瓣的基部有深色斑块。'],['fruit','嫩果','转到上方，看切面里的种子。']],
 [['leaf','叶片','哪一部分像张开的手掌？','找宽大、有裂口的绿色薄片。'],['flower','花瓣','花心外面围着哪些浅黄色的部分？','从花朵外缘向里看。'],['fruit','种子','果室里藏着什么？','在切面里找浅色小圆粒。']],
 'https://gardeningsolutions.ifas.ufl.edu/plants/edibles/vegetables/okra/',['https://extension.umd.edu/resource/growing-okra-home-garden','马里兰大学 · 秋葵生长与采收']),
 buckwheat:entry('buckwheat',0,'荞麦','蓼科 · 荞麦属','Fagopyrum esculentum','Mancan','一年生草本','瘦果','制粉、做面食','开花的荞麦',
 '荞麦常和小麦一样被磨成粉。小麦属于禾本科，荞麦却和酸模同属蓼科。','叶片像一颗尖尖的心。枝头开出一簇簇小花，每个小果实有三条明显的棱。','一株荞麦可以一边开花，一边结果。收获后去掉果壳，就能看到里面的荞麦仁。','看一看枝头，花和果实能同时出现吗？',
 [['leaf','展叶','找一找叶片基部的凹口。'],['bud','现蕾','枝头出现一簇小花蕾。'],['flower','开花','花被片展开，露出花蕊。'],['fruit','结实','部分小花已经结出有棱的瘦果。']],
 [['leaf','叶片','哪里像一颗尖尖的心？','沿着叶柄往外看。'],['flower','花被片','什么围在花蕊外面？','放大枝顶的白色小花。'],['fruit','瘦果','哪一部分能磨成荞麦粉？','寻找棕色的三棱小果。']],purdue,[purdue,'普渡大学 · 荞麦开花与结实']),
 tulip:entry('tulip',1,'郁金香','百合科 · 郁金香属','Tulipa','Peppermint Stick','多年生草本','花','花坛、切花','盛开的郁金香',
 '郁金香从地下的鳞茎萌发。许多品种的花像一只高脚杯，花被片的颜色和形状各有不同。','叶子从下方伸出。花被片分内外两轮，每轮三片，里面围着六枚雄蕊和中央的雌蕊。','鳞茎能储存养分。花谢后，绿色的叶子还能制造养分，帮助地下的鳞茎生长。','从花的正上方看，内外两轮花被片是对齐的还是错开的？',
 [['shoot','萌芽','从地下鳞茎的顶端钻出新芽。'],['leaf','展叶','宽长的叶片逐渐展开。'],['bud','现蕾','花茎托起合拢的花蕾。'],['flower','开放','转到上方，数数两轮花被片。']],
 [['shoot','鳞茎','新芽从哪里长出？','看根上方的褐色部分。'],['bud','花茎','哪一段托着花蕾？','沿花蕾往下找。'],['flower','雄蕊','哪里产生花粉？','从上方看雌蕊周围的一圈。']]),
 blueberry:entry('blueberry',2,'高丛蓝莓','杜鹃花科 · 越橘属','Vaccinium corymbosum','Bluecrop','落叶灌木','浆果','鲜食、制作果酱','枝上的蓝莓',
 '高丛蓝莓是一种灌木。春天，一串串小花向下垂着，像小铃铛。果实成熟时呈蓝色，表面常有一层浅浅的果粉。','叶片呈椭圆形。白色或带粉色的花冠在口部收窄。果实顶端的小星星是花萼留下的痕迹。','高丛蓝莓适合在排水良好的酸性土壤里生长。同一串果实成熟有先后，照片中能看到不同颜色的果实。','找到果实连接枝条的一端。小星星在同一端吗？',
 [['leaf','叶枝','观察叶片在枝条上的位置。'],['flower','开花','看下垂的花冠和花口。'],['fruit','幼果','花冠脱落，青色小果上仍有花萼。'],['ripe','成熟','转动果串，找蓝色果实上的小星星。']],
 [['leaf','叶片','什么部位能接收阳光、制造糖？','在枝条两侧找。'],['flower','花冠','哪一部分像小铃铛？','在枝头找浅色的部分。'],['ripe','宿存花萼','小星星在哪里？','看果柄对面的果顶。']]),
 watermelon:entry('watermelon',3,'西瓜','葫芦科 · 西瓜属','Citrullus lanatus','Crimson Sweet','一年生蔓生草本','果实','鲜食','成熟的西瓜',
 '西瓜的茎可以沿着地面伸展，叫作瓜蔓。瓜蔓上长着有深裂的叶片、卷曲的卷须和黄色的花。','雌花下方有个像小西瓜的子房。授粉、受精后，子房可以逐渐发育成果实。','西瓜喜欢温暖、阳光充足的环境。叶片制造的糖会运到生长中的果实。不同品种的瓜皮花纹并不一样。','把雌花和幼瓜来回切换，哪一部分变大了？',
 [['vine','伸蔓','沿着瓜蔓找卷曲的细丝。'],['flower','雌花开放','黄花下面的小绿球是子房。'],['fruit','幼瓜','子房逐渐膨大，花已经凋谢。'],['ripe','成熟','沿果柄找一找瓜和蔓相连的地方。']],
 [['vine','卷须','什么能卷住支撑物？','找像小弹簧的部分。'],['flower','子房','哪一部分将来可能长成西瓜？','在黄色花瓣下面找。'],['ripe','果柄','哪里把瓜连在蔓上？','在西瓜的一端找短柄。']]),
 onion:entry('onion',3,'洋葱','石蒜科 · 葱属','Allium cepa','Walla Walla Sweet','二年生草本','鳞茎','蔬菜、调味','洋葱的鳞茎',
 '我们吃的洋葱主要由一层层肥厚的叶基组成。它们与底部很短的茎一起构成鳞茎。','地上绿色的叶片呈长管状。鳞茎下方的扁平部分叫茎盘，许多细根从这里长出。模型切去一个角，方便观察内部。','日照长短会影响鳞茎膨大，不同品种的要求不同。成熟时，地上的叶子逐渐倒伏、变干。','从下往上看，根长在每一层鳞片上，还是集中在底部？',
 [['leaf','长叶','细根在下，绿色管状叶向上生长。'],['swell','膨大','叶的基部变厚，储存养分。'],['ripe','成熟','叶子倒伏。转动剖开的鳞茎，看层层鳞片。']],
 [['leaf','根','哪里吸收土壤中的水分？','看底部的白色细丝。'],['swell','肉质鳞片','洋葱一层层的部分是什么？','看剖开的浅色部分。'],['ripe','茎盘','根从哪里长出来？','找细根上方扁扁的一小块。']],onionPaper,[maryland,'马里兰大学 · 洋葱生长与收获'])
};
