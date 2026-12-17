// ============================================================================
// 昆虫数据库·第二部：天敌昆虫 / 传粉者 / 农田生态昆虫（约 90 种）
// 教学立意：生态系统不是"害虫名单"——天敌控害（IPM核心）、传粉服务、
// 分解者与指示物种共同构成农田生态。稻田湿地蜻蜓目是水质指示器。
// ============================================================================
import type { InsectSpec } from './insectsPests';

function I(key: string, name: string, latin: string, order: string, family: string, meta: InsectSpec['metamorphosis'], hosts: string,
  type: 'pest' | 'beneficial' | 'neutral', arch: InsectSpec['archetype'], size: number, color: string, baseT: number, dd: number, peak: string,
  rh: 'h' | 'd' | 'n', cite: number[], detail: string): InsectSpec {
  return { key, name, latin, order, family, metamorphosis: meta, hosts: hosts.split(','), type, archetype: arch, sizeMm: size, color, baseTemp: baseT, degreeDays: dd, peakMonths: peak, humidity: rh, citeKeys: cite, detail };
}

export const INSECT_ECO: InsectSpec[] = [
  // ═══════ 天敌·瓢虫（8）═══════
  I('ladybug-seven','七星瓢虫','Coccinella septempunctata','鞘翅目','瓢虫科','complete','aphids-on-crops','beneficial','ladybug',7,'#E8402A',10,240,'4-10','n',[30],'蚜虫头号天敌：成虫日捕食蚜虫100余头；幼虫同样凶猛；鞘翅七枚黑斑是教科书级识别特征'),
  I('ladybug-harmonia','异色瓢虫','Harmonia axyridis','鞘翅目','瓢虫科','complete','aphids','beneficial','ladybug',7,'#D8682A',10,250,'4-10','n',[30],'色斑型极多变（黑底红斑/红底黑斑）；抗寒力强早春即出；兼捕食粉虱介壳虫'),
  I('ladybug-propylea','龟纹瓢虫','Propylea japonica','鞘翅目','瓢虫科','complete','aphids','beneficial','ladybug',4,'#E8C83A',10,230,'5-10','n',[30],'棉田麦田常见；鞘翅龟甲状黑纹'),
  I('ladybug-menochilus','狭臀瓢虫(六斑)','Menochilus sexmaculatus','鞘翅目','瓢虫科','complete','aphids','beneficial','ladybug',4.5,'#E8583A',10,240,'5-10','n',[30],'南方常见多型种'),
  I('ladybug-coccinula','双七瓢虫','Coccinula quatuordecimpustulata','鞘翅目','瓢虫科','complete','aphids','beneficial','ladybug',4,'#C84A2A',10,235,'5-9','n',[30],'北方旱作区蚜虫天敌'),
  I('ladybug-cryptolaemus','孟氏隐唇瓢虫','Cryptolaemus montrouzieri','鞘翅目','瓢虫科','complete','mealybugs','beneficial','ladybug',4,'#8A4A3A',12,260,'5-10','n',[30],'粉蚧专食性天敌；生防商品化最成功的瓢虫之一'),
  I('ladybug-vedalia','澳洲瓢虫','Rodolia cardinalis','鞘翅目','瓢虫科','complete','scale-insects','beneficial','ladybug',3.5,'#D84A3A',12,270,'5-10','n',[30],'1888年引入美国加州防治吹绵蚧拯救柑橘业——生物防治史上最经典案例'),
  I('ladybug-stethorus','深点食螨瓢虫','Stethorus punctillum','鞘翅目','瓢虫科','complete','spider-mites','beneficial','ladybug',1.5,'#2A2A2A',11,220,'5-9','n',[30],'专食叶螨的小型黑瓢虫；果园螨类天敌'),
  // ═══════ 天敌·草蛉/食蚜蝇/寄生蜂（14）═══════
  I('lacewing-chrysopa','大草蛉','Chrysopa pallens','脉翅目','草蛉科','complete','aphids-small-insects','beneficial','lacewing',14,'#7AB648',11,300,'5-10','n',[30],'幼虫"蚜狮"钳状大颚吸食蚜虫体液、背负残躯伪装；成虫翠绿金眼蕾丝翅夜趋光'),
  I('lacewing-chrysoperla','中华通草蛉','Chrysoperla sinica','脉翅目','草蛉科','complete','aphids','beneficial','lacewing',12,'#8AC85A',11,290,'5-10','n',[30],'最常见的草蛉；卵单生细丝顶端防同类相食——生物课经典'),
  I('lacewing-japonica','丽草蛉','Chrysopa formosa','脉翅目','草蛉科','complete','aphids','beneficial','lacewing',13,'#6A9E4E',11,295,'5-9','n',[30],'捕食蚜虫叶螨卵'),
  I('lacewing-brown','褐蛉','Hemerobius sp.','脉翅目','褐蛉科','complete','aphids-scale','beneficial','lacewing',8,'#8A6E4E',10,310,'5-9','n',[30],'林木蚜蚧天敌'),
  I('antlion','蚁蛉(蚁狮)','Myrmeleon sp.','脉翅目','蚁蛉科','complete','small-insects','beneficial','lacewing',25,'#8A7A5E',10,700,'6-9','d',[30],'幼虫蚁狮沙地筑漏斗陷阱捕食落蚁"沙和尚"；童年记忆昆虫；成虫似蜻蜓'),
  I('owlfly','蝶角蛉','Ascalaphus sp.','脉翅目','蝶角蛉科','complete','small-insects','beneficial','lacewing',30,'#4E3E5E',10,600,'6-8','n',[30],'似蜻蜓但触角棒状如蝶；黄昏捕食飞虫'),
  I('hoverfly-black-banded','黑带食蚜蝇','Episyrphus balteatus','双翅目','食蚜蝇科','complete','aphids','beneficial','fly',10,'#E8A83A',10,200,'4-10','n',[30,31],'成虫拟态蜜蜂访花传粉（双翅目只有一对翅！）；幼虫蛆形食蚜数百头；最常见的食蚜蝇'),
  I('hoverfly-syrphus','大灰食蚜蝇','Syrphus corollae','双翅目','食蚜蝇科','complete','aphids','beneficial','fly',9,'#D8B83A',10,210,'4-10','n',[30],'麦田菜园常见'),
  I('hoverfly-drone','长尾管蚜蝇(鼠尾蛆)','Eristalis tenax','双翅目','食蚜蝇科','complete','flowers','beneficial','fly',13,'#8A6E3A',9,240,'4-10','n',[31],'拟态蜜蜂惟妙惟肖；幼虫鼠尾蛆污水生存呼吸管如鼠尾；成虫重要传粉者'),
  I('parasitoid-trichogramma','赤眼蜂','Trichogramma spp.','膜翅目','赤眼蜂科','complete','moth-eggs','beneficial','wasp',0.5,'#B85A3A',12,130,'5-9','n',[30,28],'卵寄生蜂之最：寄生玉米螟棉铃虫等蛾卵，红色复眼；全世界应用最广的生物防治商品，人工释放治螟'),
  I('parasitoid-aphidius','蚜茧蜂','Aphidius gifuensis','膜翅目','蚜茧蜂科','complete','aphids','beneficial','wasp',2.5,'#4A3E32',10,160,'4-10','n',[30],'产卵蚜虫体内，蚜虫膨胀成黄褐色"僵尸"僵蚜——田间僵蚜率是重要生态指标'),
  I('parasitoid-braconid','螟蛉绒茧蜂','Cotesia ruficrus','膜翅目','茧蜂科','complete','caterpillars','beneficial','wasp',3,'#3E362E',10,170,'5-9','n',[30],'幼虫钻出寄主体表结成片白色小茧"螟蛉有子蜾蠃负之"的误会主角'),
  I('parasitoid-ichneumon','姬蜂','Ichneumonidae spp.','膜翅目','姬蜂科','complete','caterpillars-pupae','beneficial','wasp',15,'#B85A2A',9,280,'5-9','n',[30],'最大寄生蜂科；长产卵管刺入蛀茎虫体；达尔文称"无法想象仁慈的造物主会设计姬蜂"'),
  I('parasitoid-encarsia','丽蚜小蜂','Encarsia formosa','膜翅目','蚜小蜂科','complete','whiteflies','beneficial','wasp',0.8,'#2A2A2A',12,140,'5-10','n',[30],'温室白粉虱天敌；商品化释放于设施大棚'),
  // ═══════ 天敌·捕食性昆虫蜘蛛（16）═══════
  I('mantis-chinese','中华大刀螳','Tenodera sinensis','螳螂目','螳科','incomplete','insects','beneficial','mantis',75,'#6A9E4E',10,400,'6-10','n',[24,30],'农田最强捕食者；雌虫繁殖期食夫（并非必然）；"螳臂当车""螳螂捕蝉黄雀在后"；卵鞘桑螵蛸入药'),
  I('mantis-hierodula','广斧螳','Hierodula patellifera','螳螂目','螳科','incomplete','insects','beneficial','mantis',60,'#5A8C3E',10,390,'6-10','n',[24],'南方常见大型绿螳'),
  I('mantis-statilia','棕静螳','Statilia maculata','螳螂目','螳科','incomplete','insects','beneficial','mantis',50,'#8A7A5E',10,380,'7-10','n',[24],'褐色小型田埂常见'),
  I('mantis-orchid?no','薄翅螳','Mantis religiosa','螳螂目','螳科','incomplete','insects','beneficial','mantis',55,'#7A9E5E',10,385,'6-9','n',[24],'北方分布广'),
  I('assassin-bug','红彩真猎蝽','Rhynocoris fuscipes','半翅目','猎蝽科','incomplete','insects','beneficial','stinkbug',15,'#B84A3A',10,320,'5-9','n',[24,30],'喙刺吸式注射消化液体外消化猎物；捕食毛虫'),
  I('flower-bug','小花蝽','Orius sauteri','半翅目','花蝽科','incomplete','thrips-mites','beneficial','stinkbug',2.5,'#4A3E32',11,180,'5-10','n',[30],'蓟马天敌商品化；设施大棚释放'),
  I('damsel-bug','黄褐新圆蝽?盗猎蝽','Nabis sp.','半翅目','姬蝽科','incomplete','small-insects','beneficial','stinkbug',8,'#A8946E',10,300,'5-9','n',[30],'棉田麦田常见捕食蝽'),
  I('ground-beetle','中华广肩步甲','Calosoma chinense','鞘翅目','步甲科','complete','caterpillars','beneficial','beetle',25,'#2A4A3A',9,450,'5-9','n',[24,30],'金属绿大型步甲上树捕食毛虫"猎蝽克星"；幼虫同样捕食'),
  I('ground-beetle-pterostichus','大槽步甲?谷婪步甲','Harpalus sp.','鞘翅目','步甲科','complete','seeds-small-insects','beneficial','beetle',12,'#3E362E',9,420,'5-9','n',[24],'夜间地面活动亦食杂草种子——生物除草潜力'),
  I('tiger-beetle','中华虎甲','Cicindela chinensis','鞘翅目','虎甲科','complete','small-insects','beneficial','beetle',16,'#3A6E8E',9,380,'5-9','n',[24],'金属蓝绿斑纹疾走如飞；斑额虎甲日光下闪耀；幼虫沙穴伏击'),
  I('rove-beetle-paed','毒隐翅虫(隐翅虫皮炎)','Paederus fuscipes','鞘翅目','隐翅虫科','complete','small-insects','beneficial','beetle',7,'#B84A2A',10,280,'5-10','n',[24],'体液含隐翅虫素——切勿拍死在皮肤上！本身是捕食性益虫吃蚜虫飞虱'),
  I('rove-beetle-beneficial','青翅蚁形隐翅虫','Paederus? Philonthus','鞘翅目','隐翅虫科','complete','insects','beneficial','beetle',8,'#2A3A4A',10,290,'5-9','n',[30],'捕食性'),
  I('spider-wolf','拟环纹狼蛛','Pardosa pseudoannulata','蜘蛛目','狼蛛科','arachnid','planthoppers-flies','beneficial','spider',12,'#6E5E4A',8,300,'4-10','n',[30],'稻田头号蜘蛛：飞虱天敌主力，不结网游猎；护蛛控虫是稻田IPM核心'),
  I('spider-jumping','跳蛛(蝇虎)','Salticidae spp.','蜘蛛目','跳蛛科','arachnid','small-insects','beneficial','spider',8,'#4A3E32',9,280,'4-10','n',[30],'大眼萌系猎手视力极佳；不结网'),
  I('spider-orb','园蛛(大腹园蛛)','Araneus ventricosus','蜘蛛目','园蛛科','arachnid','flying-insects','beneficial','spider',20,'#8A6E4E',9,320,'6-10','n',[30],'夜间结车轮网捕捉蛾类飞虫；秋夜大腹便便'),
  I('spider-long-jaw','长脚蛛(肖蛸)','Tetragnatha sp.','蜘蛛目','肖蛸科','arachnid','insects','beneficial','spider',15,'#B8A888',9,300,'5-9','h',[30],'稻田水边结水平网'),
  // ═══════ 传粉者·蜂蝶蝇（12）═══════
  I('honeybee-chinese','中华蜜蜂(中蜂)','Apis cerana','膜翅目','蜜蜂科','complete','flowers-crops','beneficial','bee',12,'#B8883A',10,200,'3-11','n',[31],'本土蜂种耐寒善采零星蜜源；油茶等作物授粉主力；蜂群社会性三型蜂是生物课标本'),
  I('honeybee-italian','意大利蜂','Apis mellifera','膜翅目','蜜蜂科','complete','flowers-crops','beneficial','bee',13,'#C89A4A',10,210,'3-11','n',[31],'世界养殖最广蜂种；授粉产业支柱'),
  I('bumblebee','熊蜂','Bombus terrestris/lucorum','膜翅目','蜜蜂科','complete','tomato-strawberry','beneficial','bee',18,'#4A3A2A',8,180,'3-10','n',[31],'声震授粉(buzz pollination)是番茄蓝莓授粉不可替代者；设施农业商品熊蜂；毛茸茸耐寒早春即出'),
  I('carpenter-bee','黄胸木蜂','Xylocopa appendiculata','膜翅目','蜜蜂科','complete','flowers','beneficial','bee',24,'#2A2A2A',9,220,'4-10','n',[31],'大型黑亮蜂蛀木为巢、访花有力'),
  I('leafcutter-bee','切叶蜂','Megachile sp.','膜翅目','切叶蜂科','complete','alfalfa-flowers','beneficial','bee',12,'#5A4A3A',9,210,'5-9','n',[31],'剪圆形叶片筑巢（叶片圆缺是它干的）；苜蓿授粉专家'),
  I('small-carpenter','绿芦蜂?彩带蜂','Nomia sp.','膜翅目','隧蜂科','complete','flowers','beneficial','bee',10,'#3A6E5E',10,200,'5-9','n',[31],'金属绿腰访花'),
  // ═══════ 蜻蜓目·湿地指示（9）═══════
  I('dragonfly-pantala','黄蜻(黄衣)','Pantala flavescens','蜻蜓目','蜻科','incomplete','mosquitoes-flies','beneficial','dragonfly',45,'#D8A83A',12,400,'5-10','h',[30],'世界性迁飞蜻蜓可跨海飞数千公里；稚虫水虿水中捕食孑孓；稻田空中卫士'),
  I('dragonfly-orthetrum','赤褐灰蜻','Orthetrum pruinosum','蜻蜓目','蜻科','incomplete','insects','beneficial','dragonfly',42,'#B85A5A',12,390,'5-9','h',[30],'稻田沟渠最常见蜻蜓；雄虫腹面红褐'),
  I('dragonfly-white-tail','白尾灰蜻','Orthetrum albistylum','蜻蜓目','蜻科','incomplete','insects','beneficial','dragonfly',44,'#8AA8C8',12,395,'5-9','h',[30],'雄虫腹末粉白色'),
  I('dragonfly-rhyothemis','黑丽翅蜻(蝶蜻)','Rhyothemis fuliginosa','蜻蜓目','蜻科','incomplete','insects','beneficial','dragonfly',35,'#2A2A3A',12,380,'6-9','h',[30],'翅膀宽大黑色带蓝绿金属光、飞行如蝴蝶"蝶形蜻蜓"'),
  I('dragonfly-anax','碧伟蜓(大绿蜻蜓)','Anax parthenope','蜻蜓目','蜓科','incomplete','insects','beneficial','dragonfly',65,'#4A8E4E',11,500,'5-10','h',[30],'大型绿蜻蜓巡飞水田；稚虫凶猛捕食蝌蚪小鱼'),
  I('damselfly-ceriagrion','七条蟌?杯斑小蟌','Agriocnemis femina','蜻蜓目','蟌科','incomplete','insects','beneficial','dragonfly',18,'#E86868',12,320,'5-10','h',[30],'稻田最小豆娘红色停栖稻叶尖'),
  I('damselfly-blue','蓝纹尾蟌?心斑绿蟌','Ischnura senegalensis','蜻蜓目','蟌科','incomplete','insects','beneficial','dragonfly',25,'#3A8EC8',12,330,'5-10','h',[30],'蓝黑相间最常见豆娘'),
  I('damselfly-copera','黄狭扇蟌','Copera marginipes','蜻蜓目','扇蟌科','incomplete','insects','beneficial','dragonfly',28,'#E8D83A',12,325,'6-9','h',[30],'后足胫节扩大如扇'),
  I('dragonfly-flame','红蜻(秋赤蜻)','Crocothemis servilia','蜻蜓目','蜻科','incomplete','insects','beneficial','dragonfly',38,'#E83A2A',12,385,'6-10','h',[30],'雄虫通体鲜红"红辣椒"；秋日田野亮点'),
  // ═══════ 鸣虫与生态景观昆虫（18）═══════
  I('firefly-yellow-edge','黄缘萤','Aquatica ficta','鞘翅目','萤科','complete','snails','neutral','firefly',10,'#3A3226',10,400,'6-8','h',[24],'水生萤火虫幼虫捕食钉螺；夏夜稻田流萤——环境指示物种，农药滥用区绝迹'),
  I('firefly-window','窗萤(端黑萤)','Pyrocoelia analis','鞘翅目','萤科','complete','snails','neutral','firefly',12,'#4A3E2E',10,410,'6-8','h',[24],'陆生萤火虫；荧光求偶密码种间特异'),
  I('firefly-aquatica','雷氏萤(水生)','Aquatica leii','鞘翅目','萤科','complete','snails','neutral','firefly',9,'#3A3628',10,405,'6-9','h',[24],'武汉东湖等地复育明星种'),
  I('ant-carpenter','日本弓背蚁','Camponotus japonicus','膜翅目','蚁科','complete','omnivore','neutral','ant',8,'#2A2A2A',10,300,'4-10','n',[24],'最常见大黑蚁；放牧蚜虫收集蜜露——蚂蚁-蚜虫共生经典；天敌双面性'),
  I('ant-pavement','铺道蚁','Tetramorium caespitum','膜翅目','蚁科','complete','omnivore','neutral','ant',3,'#4A3E32',11,280,'4-10','n',[24],'砖缝成行搬食'),
  I('ant-red','黄琼蚁?织叶蚁近缘','Polyrhachis dives','膜翅目','蚁科','complete','insects-honeydew','beneficial','ant',7,'#3E362E',10,290,'4-10','n',[30],'捕食小虫'),
  I('wasp-polistes','中华马蜂','Polistes chinensis','膜翅目','胡蜂科','complete','caterpillars','beneficial','wasp',16,'#C8A03A',9,300,'5-10','n',[30],'纸巢倒挂檐下；捕食毛虫喂幼虫——攻击性强的益虫，蜇人疼痛'),
  I('hornet-vespa','金环胡蜂','Vespa mandarinia','膜翅目','胡蜂科','complete','insects-honeybees','neutral','wasp',35,'#B8642A',9,350,'6-10','n',[24],'世界最大胡蜂；捕食蜂群凶猛；巢边勿近'),
  I('potter-wasp','蜾蠃','Eumenes pomiformis','膜翅目','蜾蠃科','complete','caterpillars','beneficial','wasp',14,'#2A2A2A',9,280,'5-9','n',[30],'衔泥筑壶形巢、叼毛虫塞入产子——《诗经》"螟蛉有子，蜾蠃负之"千年误会真相：不是义子是存粮！'),
  I('digger-wasp','红腰沙泥蜂','Ammophila sp.','膜翅目','泥蜂科','complete','caterpillars','beneficial','wasp',20,'#B84A3A',9,290,'6-9','n',[30],'细腰舞沙地挖洞贮虫'),
  I('scoliid-wasp','土蜂(白毛长腹土蜂)','Campsomeris sp.','膜翅目','土蜂科','complete','grubs','beneficial','wasp',18,'#3A3226',9,310,'6-9','n',[30],'钻入土中寄生蛴螬——地下害虫天敌'),
  I('earwig','肥蠼螋(夹板虫)','Anisolabis maritima','革翅目','蠼螋科','incomplete','omnivore','neutral','earwig',18,'#4A3226',10,350,'5-10','n',[24],'尾钳吓人实则无害；杂食捕食小虫亦啃花瓣；雌虫护卵母爱昆虫代表'),
  I('stick-insect','棉杆竹节虫','Sipyloidea sipylus','竹节虫目','笛竹节虫科','incomplete','leaves','neutral','other',80,'#7A8C5E',11,400,'6-10','n',[24],'拟态枯枝登峰造极；孤雌生殖常见'),
  I('termite-black-wing','黑翅土白蚁','Odontotermes formosanus','蜚蠊目','白蚁科','incomplete','wood-soil','pest','ant',6,'#C8B89A',12,320,'5-9','h',[24],'土栖培菌白蚁；筑巢堤坝隐患；婚飞"大水蚁"夏夜扑灯'),
  // ═══════ 蜱螨类（8）═══════
  I('spider-mite-red','棉红蜘蛛(朱砂叶螨)','Tetranychus cinnabarinus','蜱螨目','叶螨科','arachnid','cotton,vegetables,eggplant','pest','mite',0.5,'#C83A2A',11,140,'5-9','d',[24],'高温干旱年暴发；叶背结网吸汁致红叶焦枯"火龙"；不是昆虫是螨类！(蜱螨亚纲)'),
  I('spider-mite-two-spotted','二斑叶螨','Tetranychus urticae','蜱螨目','叶螨科','arachnid','vegetables,cotton,fruit','pest','mite',0.5,'#8E9E5E',11,135,'5-10','n',[24,27],'世界性大害螨；抗药性进化快'),
  I('spider-mite-apple','苹果全爪螨(苹果红蜘蛛)','Panonychus ulmi','蜱螨目','叶螨科','arachnid','apple,pear','pest','mite',0.4,'#A83A2A',8,160,'4-9','n',[24],'春季越冬卵孵化危害苹果嫩芽；叶片失绿苍白'),
  I('spider-mite-citrus','柑橘红蜘蛛','Panonychus citri','蜱螨目','叶螨科','arachnid','citrus','pest','mite',0.4,'#B83A2A',9,150,'3-6,9-11','n',[24],'春秋两季高峰；叶片灰白色失光'),
  I('mite-tea-orange','茶黄螨','Polyphagotarsonemus latus','蜱螨目','跗线螨科','arachnid','eggplant,tea,vegetables','pest','mite',0.2,'#E8D8B8',12,120,'6-9','h',[24],'微小肉眼难见；茄子嫩叶背面油渍状、裂果"开花馒头"'),
  I('mite-wheat','麦圆蜘蛛(麦叶爪螨)','Penthaleus major','蜱螨目','叶爪螨科','arachnid','wheat','pest','mite',0.6,'#3A3A4A',5,180,'3-5','n',[24],'早春麦苗刺吸黄斑；喜阴湿早晚活动'),
  I('predatory-mite','捕食螨(智利小植绥螨)','Phytoseiulus persimilis','蜱螨目','植绥螨科','arachnid','spider-mites','beneficial','mite',0.5,'#D88A3A',12,90,'5-10','n',[30],'以螨治螨经典：专食叶螨；商品化释放于大棚草莓'),
  I('mite-gall','柑橘锈壁虱','Phyllocoptruta oleivora','蜱螨目','瘿螨科','arachnid','citrus,pear','pest','mite',0.15,'#8A6E3A',11,130,'6-9','n',[24],'果面锈褐色"铜病"失商品价值'),
  // ═══════ 双翅目·害虫补遗（8）═══════
  I('oriental-fruit-fly','橘小实蝇','Bactrocera dorsalis','双翅目','实蝇科','complete','citrus,peach,pear,mango','pest','fly',7,'#B8683A',10,220,'6-10','n',[24,27],'重大检疫害虫；雌虫产卵果内、幼虫蛆蛀"果蛆"致落果；性诱剂诱捕雄虫测报'),
  I('melon-fly','瓜实蝇','Bactrocera cucurbitae','双翅目','实蝇科','complete','cucurbit','pest','fly',7.5,'#A86A3A',10,230,'6-10','n',[24],'蛀瓜腐烂苦瓜丝瓜重'),
  I('swd','斑翅果蝇','Drosophila suzukii','双翅目','果蝇科','complete','grape,peach,cherry','pest','fly',3,'#B85A3A',9,150,'5-10','n',[27],'雌虫锯齿产卵器刺破健康果皮——区别于普通果蝇只叮烂果；樱桃葡萄大害'),
  I('leafminer-liriomyza','美洲斑潜蝇','Liriomyza sativae','双翅目','潜蝇科','complete','vegetables,eggplant,cotton','pest','fly',2,'#3A3A2A',10,180,'5-10','n',[24,27],'入侵种；幼虫潜叶蛇形白道"鬼画符"；蔬菜地图虫'),
  I('pea-leafminer','豌豆潜叶蝇','Phytomyza horticola','双翅目','潜蝇科','complete','vegetables,pea','pest','fly',2.2,'#4A4238',9,190,'4-6,9-11','n',[24],'潜叶隧道白色蜿蜒'),
  I('rice-gall-midge','稻瘿蚊','Orseolia oryzae','双翅目','瘿蚊科','complete','rice','pest','fly',3,'#C88A3A',11,240,'6-9','h',[24],'幼虫刺激稻茎成葱管状"标葱"不出穗；南方山区重'),
  I('wheat-blossom-midge','麦红吸浆虫','Sitodiplosis mosellana','双翅目','瘿蚊科','complete','wheat','pest','fly',2,'#C83A3A',9,210,'4-6','h',[24,28],'幼虫潜伏麦穗吸浆致秕粒"小红虫"；曾致黄淮麦区大减产后虫口回升'),
  I('mosquito-ricefield','中华按蚊','Anopheles sinensis','双翅目','蚊科','complete','water','neutral','fly',6,'#8A7A5E',11,150,'5-10','h',[24],'稻田孑孓主要蚊种；疟疾媒介——稻田生态也是公共卫生议题'),
];

export const INSECT_ECO_COUNT = INSECT_ECO.length;
