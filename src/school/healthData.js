// Teaching observations. No infection probabilities, crop losses or treatment thresholds.
export const references={
 windowLeaf:['https://ipm.ucanr.edu/agriculture/cole-crops/diamondback-moth/','加州大学综合防治项目','Diamondback Moth · Cole Crops','Damage'],
 openLeaf:['https://ipm.ucanr.edu/agriculture/cole-crops/imported-cabbageworm/','加州大学综合防治项目','Imported Cabbageworm · Cole Crops','Damage'],
 citrus:['https://ipm.ucanr.edu/PMG/PESTNOTES/pn7410.html','加州大学综合防治项目','Cottony Cushion Scale','Introduction、Damage、Biological Control'],
 early:['https://hort.extension.wisc.edu/articles/early-blight/','威斯康星大学推广部','Early Blight','What does early blight look like?'],
 mildew:['https://hort.extension.wisc.edu/articles/powdery-mildew-vegetables/','威斯康星大学推广部','Powdery Mildew – Vegetables','What does powdery mildew look like? / Where does powdery mildew come from?'],
 downyLeaf:['https://content.ces.ncsu.edu/cucurbit-downy-mildew','北卡罗来纳州立大学推广部','Cucurbit Downy Mildew','Identification · Figure 1'],
 downyClass:['https://www.vegetables.cornell.edu/crops/cucurbits/downy-mildew/','康奈尔大学','Downy Mildew','Introduction · Causal Agent'],
 rot:['https://hort.extension.wisc.edu/articles/blossom-end-rot/','威斯康星大学推广部','Blossom End Rot','What does blossom end rot look like? / What causes blossom end rot?'],
 melon:['https://ipm.ucanr.edu/agriculture/cucurbits/melon-aphid/','加州大学综合防治项目','Melon Aphid · Cucurbits','Description of the Pest、Damage'],
 aphid:['https://ipm.ucanr.edu/PMG/PESTNOTES/pn7404.html','加州大学综合防治项目','Aphids','Identification、Biological Control'],
 fly:['https://ipm.ucanr.edu/PMG/PESTNOTES/pn7401.html','加州大学综合防治项目','Whiteflies','Identification and Life Cycle'],
 mite:['https://ipm.ucanr.edu/PMG/PESTNOTES/pn7405.html','加州大学综合防治项目','Spider Mites','Identification'],
 cuc:['https://hgic.clemson.edu/factsheet/cucumber-squash-melon-other-cucurbit-insect-pests/','克莱姆森大学推广部','Cucumber, Squash, Melon & Other Cucurbit Insect Pests','Melon Aphids / Spider Mites'],
 tom:['https://hgic.clemson.edu/factsheet/tomato-insect-pests/','克莱姆森大学推广部','Tomato Insect Pests','Silverleaf Whitefly'],
 ipm:['https://www.epa.gov/safepestcontrol/integrated-pest-management-ipm-principles','美国环境保护署','Integrated Pest Management (IPM) Principles','Monitor and Identify Pests']
};
export const cases=[
 {id:'early',crop:'tomato',part:'叶片',name:'早疫病',group:'真菌病害',refs:['early'],
  sign:'褐斑内有一圈圈深色纹路，外沿发黄。',
  where:'看叶片上的褐斑，放大观察里面的纹路。',cue:'同心环纹',look:'像靶心一样的同心环，是番茄早疫病的常见线索。靠近植株基部的叶子常先出现症状。',
  action:'观察不同高度的叶片，记录斑纹和位置。合理留出株间空隙有助于通风。',
  contrast:'白粉病的典型线索是成片白粉。这里要看斑点里面有没有一圈圈的纹路。'},
 {id:'mildew',crop:'pumpkin',part:'叶片',name:'白粉病',group:'真菌病害',refs:['mildew'],
  sign:'叶面出现不规则的白色粉状斑块。',
  where:'看绿色叶面，分辨白色部分是片状还是一个个小点。',cue:'白色粉斑',look:'笋瓜叶像撒上了一层白粉。白粉病由真菌引起，叶片正反面都可能出现粉状物。',
  action:'比较同一株上的几片叶子，记录白斑的位置，交给老师一起核对。',
  contrast:'叶螨危害常留下细小的浅色点。再看看这里的白色部分有没有连成粉状斑块。'},
 {id:'aphid',crop:'cucumber',part:'叶背',name:'蚜虫',group:'害虫',refs:['aphid','cuc','melon'],
  sign:'几只梨形小虫聚在叶背，腹部后方能看到一对小管。',
  where:'转到叶背，找出小虫腹部后方的一对短管。',cue:'梨形身体和腹管',look:'蚜虫吸取植物汁液。多数蚜虫腹部后方的一对小管叫腹管。黄瓜上可以见到没有翅的瓜蚜。',
  action:'留意附近有没有捕食蚜虫的瓢虫或草蛉。先认清谁吃谁，再请老师判断是否需要干预。',
  contrast:'有些蚜虫也有翅。判断时要结合梨形身体和腹管，不能只看颜色。'},
 {id:'fly',crop:'tomato',part:'叶背',name:'粉虱',group:'害虫',refs:['fly','tom'],
  sign:'叶背有一只只浅黄色小虫，身上覆着白翅。',
  where:'看叶背，找出一只虫的身体和左右两侧的翅。',cue:'白翅和浅黄虫体',look:'粉虱成虫有两对白色的翅。番茄上能见到粉虱。白色来自一只只虫的翅，能分清各自的轮廓。',
  action:'从旁边观察叶背，再看看周围有没有捕食性天敌。看到白色先分清是斑还是虫。',
  contrast:'真菌形成的白色粉斑不会长出足和翅。放大后找找白翅下方的身体。'},
 {id:'mite',crop:'cucumber',part:'叶背',name:'叶螨',group:'害螨',refs:['mite','cuc'],
  sign:'叶面布满浅色小点，叶背能找到有四对足的成螨。',
  where:'先看叶面的小点，再翻到叶背，数数成螨有几对足。',cue:'成螨有四对足',look:'叶螨取食叶片细胞后常留下浅色小点。叶螨成体有四对足，昆虫成虫通常有三对。叶螨属于蛛形纲。只凭足数还不能认定是叶螨。',
  action:'记录叶面斑点和叶背小动物两条线索。实际观察时可请老师用放大镜帮忙。',
  contrast:'只看小点还不够。翻到叶背，找一找有四对足的成螨。'},
 {id:'rot',crop:'tomato',part:'果实',name:'脐腐',group:'生理障碍',refs:['rot'],
  sign:'果柄对面的一端有一块暗褐色、向里凹的斑。',
  where:'找到连着茎的果柄，再转到果柄正对面的果底。',cue:'果底凹陷的褐斑',look:'番茄脐腐是生理障碍，和果实局部缺钙有关。土里即使有钙，水分供应不稳定等因素也可能影响钙进入果实。',
  action:'先查褐斑的位置，再请老师一起回看浇水记录。单靠果实照片不能断定土壤缺钙。',
  contrast:'早疫病常见的靶形斑在叶片上。这里要注意褐斑和果柄的位置关系。'},
 {id:'downy',crop:'cucumber',part:'叶片',name:'霜霉病',group:'卵菌病害',refs:['downyLeaf','downyClass'],
  sign:'黄斑的几条边沿着叶脉，能看出明显的角。',
  where:'放大黄瓜叶正面，沿着黄斑的边找叶脉。',cue:'叶脉间的角形黄斑',
  look:'黄瓜霜霉病常见黄到褐色的角形斑，边界受叶脉限制。资料把引起它的生物归为卵菌。',
  action:'画出黄斑和旁边的叶脉，再与正常叶对照。只凭黄斑不能确定病因。',
  contrast:'白粉病常见白色粉状斑。这里要找的是黄斑的边和叶脉怎样相接。'}
];
export const decisions=[
 {q:'黄瓜叶上既有蚜虫，又有正在吃蚜虫的瓢虫。先做什么？',
  options:['把所有虫都当成害虫','记录谁在吃谁，保护捕食蚜虫的瓢虫','只数叶子有多少片'],answer:1,
  why:'捕食蚜虫的瓢虫是天敌。绿色防控先要认清生物之间的关系。',ref:'aphid'},
 {q:'同样是白色，怎样区分粉虱和白粉病？',
  options:['只看植株高矮','只看白色有多亮','放大后看有没有分开的虫体、足和翅'],answer:2,
  why:'颜色可以相似，形状和部位提供了更多证据。',ref:'fly'},
 {q:'果底有一块凹陷的褐斑，可以断定有害虫吗？',
  options:['还不能，先核对位置和浇水记录','可以，斑点都是虫咬的','可以，所有褐斑都是虫卵'],answer:0,
  why:'番茄脐腐是生理障碍。观察到异常不等于找到了原因。',ref:'rot'},
 {q:'柑橘树上有吹绵蚧，也有澳洲瓢虫。谁在取食谁？',
  options:['两种虫都吸食柑橘树的汁液','吹绵蚧吸食树汁，澳洲瓢虫捕食吹绵蚧','两种虫都在帮柑橘树传粉'],answer:1,
  why:'加州的柑橘园里，吹绵蚧吸食树汁，澳洲瓢虫的幼虫和成虫都能取食吹绵蚧。同在一棵树上，作用可能不同。',ref:'citrus'}
];

 // A learner can point to the first statement in the model. The second
 // needs the cited account, even when it is also true of the specimen.
export const evidencePairs={
 early:['褐斑里有一圈圈深色纹路','靠近植株基部的叶子常先出现症状','一片叶子看不出整株哪片叶先出现症状。'],
 mildew:['叶面有白色粉状斑','引起它的是真菌','颜色和形状看得见，病因需要查证。'],
 aphid:['小虫腹部后方有一对小管','蚜虫吸取植物汁液','模型能看到小管，静止画面看不到取食过程。'],
 fly:['浅黄色小虫身上有白翅','它属于害虫','可以看清虫体和翅的颜色，判断危害还要了解它和作物的关系。'],
 mite:['叶面有许多浅色小点','叶螨属于蛛形纲','小点可以直接看，分类需要查资料。'],
 rot:['果柄对面有一块凹陷的褐斑','脐腐和果实局部缺钙有关','能看见凹斑，不能从颜色读出果实里的钙含量。'],
 downy:['黄斑的边沿着叶脉','引起它的是卵菌','斑纹的边界看得见，病因需要查证。']
};
