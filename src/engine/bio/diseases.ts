// ============================================================================
// 植物病理数据库（100+ 种）—— 参数密集型编纂
// 旧引擎存档。下列字段未逐项核实，书目或数据库首页不能证明各项参数。
// 禁止在课堂构建中引入。引用范围与缺口见 Bio-citations.csv。
// t: [侵染下限, 最适, 上限]℃；rh: 发病所需相对湿度下限%；wet: 所需叶面水膜小时；
// months: 高发月份窗口（江南气候带）；stage: 易感生育期 0-4（果树为营养/花/果/成熟/休眠）
// ============================================================================

export type DiseaseType = 'fungus' | 'bacterium' | 'virus' | 'oomycete' | 'nematode' | 'phytoplasma';

export interface DiseaseSpec {
  key: string; name: string; pathogen: string; latin: string; type: DiseaseType;
  hosts: string[];
  temp: [number, number, number];
  rhMin: number; wetHours: number;
  months: string; susceptibleStages: [number, number];
  symptoms: string; yieldLossPct: number;
  spread: string; citeKeys: number[]; note?: string;
}

function D(key: string, name: string, latin: string, type: DiseaseType, hosts: string[],
  t0: number, t1: number, t2: number, rh: number, wet: number, months: string,
  s0: number, s1: number, sym: string, loss: number, spread: string, cite: number[], note?: string): DiseaseSpec {
  return { key, name, pathogen: latin, latin, type, hosts, temp: [t0, t1, t2], rhMin: rh, wetHours: wet, months, susceptibleStages: [s0, s1], symptoms: sym, yieldLossPct: loss, spread, citeKeys: cite, note };
}

export const DISEASES: DiseaseSpec[] = [
  // ────────────── 水稻（12）──────────────
  D('rice-blast','稻瘟病','Magnaporthe oryzae','fungus',['rice'],20,26,30,90,6,'4-10',1,3,'叶片梭形病斑灰白中心褐边；穗颈瘟致白穗、枝梗瘟',50,'风雨气流传播分生孢子，多次再侵染',[15,26],'孢子萌发需叶面水膜6-8小时；偏施氮肥、深灌冷水田加重'),
  D('rice-sheath-blight','水稻纹枯病','Rhizoctonia solani','fungus',['rice'],22,29,35,90,0,'5-10',1,3,'叶鞘椭圆形云纹状病斑，自下而上扩展，重病倒伏',40,'菌核随水漂浮侵染，菌丝再侵染',[16,26],'最适28-32℃+RH96%以上；密植郁闭、偏氮徒长加重'),
  D('rice-blight-bacterial','水稻白叶枯病','Xanthomonas oryzae pv. oryzae','bacterium',['rice'],20,28,33,80,0,'5-10',2,4,'叶缘波浪状黄白色条斑、菌脓，重则凋萎枯死',30,'风雨水传播，水孔伤口侵入',[26,27],'台风暴雨后暴发；高温25-30℃高湿流行'),
  D('rice-false-smut','稻曲病','Ustilaginoidea virens','fungus',['rice'],22,28,32,85,0,'7-9',3,4,'穗部谷粒变墨绿色菌球（稻曲），裂开散黄绿粉',15,'花期侵染，菌核越冬',[26],'抽穗扬花期遇25-28℃阴雨高湿大发生；晚熟密植重'),
  D('rice-bakanae','水稻恶苗病','Fusarium fujikuroi','fungus',['rice'],20,28,35,70,0,'4-8',0,2,'秧苗徒长细高发黄，茎节生白色粉霉，孕穗期枯死',20,'种子带菌为主',[26],'催芽播种带菌种子发病；又称徒长病'),
  D('rice-brown-spot','水稻胡麻斑病','Bipolaris oryzae','fungus',['rice'],20,28,35,85,4,'6-10',1,4,'叶片芝麻粒大褐色椭圆斑，穗颈谷粒褐变',15,'气流传播',[26],'缺肥（尤其缺钾）干旱田发病重，缺素指示病'),
  D('rice-stripe-virus','水稻条纹叶枯病','Rice stripe virus','virus',['rice'],15,25,30,0,0,'5-8',0,2,'心叶卷曲成捻状下垂、黄绿条纹，枯心死苗',40,'灰飞虱传毒，持久性传播',[26,20],'灰飞虱带毒率决定流行；苗期感病损失最大'),
  D('rice-black-streaked-dwarf','水稻黑条矮缩病','Rice black-streaked dwarf virus','virus',['rice','maize','wheat'],15,25,30,0,0,'5-9',0,2,'植株矮缩分蘖增多、叶背蜡白色脉肿条斑',50,'灰飞虱传毒',[26,20],'玉米小麦共患；秧苗期最敏感'),
  D('rice-bacterial-streak','水稻细菌性条斑病','Xanthomonas oryzae pv. oryzicola','bacterium',['rice'],22,28,32,85,0,'6-9',1,3,'叶片半透明细条斑、菌脓珠，对光透明',20,'风雨水传播气孔侵入',[26],'台风暴雨高湿后流行，籼稻区重'),
  D('rice-nematode','水稻干尖线虫病','Aphelenchoides besseyi','nematode',['rice'],20,28,32,80,0,'6-9',2,3,'剑叶尖端2-4cm捻转干枯灰白色，穗小粒秕',15,'种子带虫，水媒扩散',[26],'线虫潜伏颖壳内越冬'),
  D('rice-seedling-damping','水稻苗期立枯/绵腐病','Fusarium spp. / Pythium spp.','oomycete',['rice'],8,15,20,90,0,'3-5',0,0,'秧苗立枯：幼芽腐死；绵腐：种子四周白色絮状菌丝',30,'土壤习居菌',[26],'低温阴雨寡照加重；壮秧剂+控温控湿预防'),
  D('rice-kernel-smut','稻粒黑粉病','Tilletia barclayana','fungus',['rice'],24,28,32,85,0,'8-10',3,4,'谷粒变黑粉团，破裂散黑粉腥臭',10,'花期侵染厚垣孢子',[26],'杂交制种田重；扬花多雨高湿流行'),
  // ────────────── 小麦（12）──────────────
  D('wheat-scab','小麦赤霉病','Fusarium graminearum','fungus',['wheat','maize'],15,24,30,80,36,'4-5',3,4,'穗部水渍状褐腐、粉红霉层，产生DON毒素',40,'花期雨雾侵染',[7,26],'扬花灌浆期遇连续3天阴雨+RH80%大流行；既减产又毒粮'),
  D('wheat-stripe-rust','小麦条锈病','Puccinia striiformis','fungus',['wheat'],5,11,22,90,6,'3-5',1,4,'叶片鲜黄色粉疱排列成虚线状条斑',50,'夏孢子高空远程传播',[34,26],'萌发最适9-13℃需结露6-8h；春季低温多雨大流行，大区流行病'),
  D('wheat-leaf-rust','小麦叶锈病','Puccinia triticina','fungus',['wheat'],10,20,28,90,6,'4-6',2,4,'叶正面橘红色圆形粉疱散生',30,'气流传播',[26],'适温15-22℃，结露侵染；晚春多雨重'),
  D('wheat-stem-rust','小麦秆锈病','Puccinia graminis','fungus',['wheat'],15,25,30,95,8,'5-6',2,4,'茎秆红褐色大疱斑、表皮开裂，需转主小檗',40,'气流传播',[26],'适温18-25℃要求高湿；晚熟品种受害重'),
  D('wheat-powdery-mildew','小麦白粉病','Blumeria graminis','fungus',['wheat'],10,18,25,60,0,'3-5',1,4,'叶片白色粉状霉斑，后期灰褐生黑点',25,'气流传播分生孢子',[26],'适温15-20℃、不需水膜（例外！），阴蔽稠密氮肥多田重'),
  D('wheat-sharp-eyespot','小麦纹枯病','Rhizoctonia cerealis','fungus',['wheat'],8,15,22,80,0,'3-5',1,3,'茎基部云纹状黄褐色病斑，重则白穗',20,'土壤菌丝侵染',[26],'早春返青期低温高湿、群体过大重'),
  D('wheat-take-all','小麦全蚀病','Gaeumannomyces graminis','fungus',['wheat'],10,18,25,75,0,'3-5',0,2,'根颈变黑腐烂，成株期白穗成片',40,'土壤带菌',[26],'连作麦田重；石灰性土壤重'),
  D('wheat-loose-smut','小麦散黑穗病','Ustilago tritici','fungus',['wheat'],15,22,30,70,0,'4-5',3,4,'病穗全变黑色粉团，风吹散后仅剩穗轴',10,'花期侵入种胚潜伏',[26],'扬花期微风细雨利于侵染；种子内部带菌'),
  D('wheat-yellow-dwarf','小麦黄矮病','Barley yellow dwarf virus','virus',['wheat','maize'],12,20,26,0,0,'3-5,9-11',1,3,'叶尖黄化亮黄、植株矮缩，成"黄矮"特征',30,'麦蚜持久性传毒',[26,29],'蚜虫大发生年黄矮病流行'),
  D('wheat-soil-borne-mosaic','小麦土传花叶病','Wheat soil-borne mosaic virus','virus',['wheat'],8,15,20,0,0,'3-4',1,2,'返青期叶片黄绿条纹斑驳，植株矮化',25,'禾谷多黏菌土传',[26],'低温期显症、气温升后隐症；连作重'),
  D('wheat-snow-mold','小麦雪霉病','Microdochium nivale','fungus',['wheat'],0,8,15,95,0,'12-3',0,1,'积雪覆盖下叶片腐烂生白色絮状霉',20,'雪下高湿侵染',[26],'冬雪大且融化晚的年份北部麦区重'),
  D('wheat-glume-blotch','小麦颖枯病','Parastagonospora nodorum','fungus',['wheat'],12,20,28,85,6,'4-6',2,4,'颖壳褐斑、叶片枯斑，籽粒皱缩',15,'风雨传播',[26],'灌浆期多雨高湿重'),
  // ────────────── 玉米（10）──────────────
  D('maize-nlb','玉米大斑病','Exserohilum turcicum','fungus',['maize'],15,24,30,85,4,'6-8',2,4,'叶片大型梭形灰褐枯斑长5-10cm，自下而上',30,'气流传播',[26],'最适20-25℃高湿多雨；北方春玉米区重'),
  D('maize-slb','玉米小斑病','Bipolaris maydis','fungus',['maize'],20,28,35,85,4,'6-9',2,4,'叶片小而多黄褐色椭圆斑密布',25,'气流传播',[26],'适温高于大斑病，25-30℃湿热重；黄淮海夏玉米区多'),
  D('maize-rust','玉米锈病','Puccinia sorghi','fungus',['maize'],15,25,32,95,6,'7-9',3,4,'叶片两面铁锈色粉疱密集',20,'气流传播',[26],'结露6h+侵染；南方多雨区重'),
  D('maize-head-smut','玉米丝黑穗病','Sporisorium reilianum','fungus',['maize'],18,25,32,0,0,'6-9',3,4,'病穗全变黑色粉包，仅留丝状维管束',30,'土壤种子带菌苗期系统侵染',[26],'苗期低温干旱土壤利于侵入；连作重'),
  D('maize-common-smut','玉米瘤黑粉病','Ustilago maydis','fungus',['maize'],18,26,35,80,0,'6-9',2,4,'茎穗叶局部膨大成白色瘤，破裂散黑粉',15,'气流传播局部侵染',[26],'幼嫩组织伤口侵入；玉米螟为害伤口加重'),
  D('maize-stalk-rot','玉米茎腐(青枯)病','Fusarium/Pythium spp.','fungus',['maize'],22,30,36,85,0,'8-9',4,4,'灌浆期茎基部软腐褐变，整株青枯突然倒伏',35,'土传根茎侵入',[26],'灌浆期高温多雨、排水不良田暴发'),
  D('maize-curvularia','玉米弯孢叶斑病','Curvularia lunata','fungus',['maize'],22,30,35,85,4,'7-9',3,4,'叶片圆形黄斑中央灰白边缘褐色环',20,'气流传播',[26],'高温高湿7-8月盛发'),
  D('maize-gray-spot','玉米灰斑病','Cercospora zeae-maydis','fungus',['maize'],18,25,32,90,6,'7-9',3,4,'叶片矩形灰褐色条斑受叶脉限制',20,'气流传播',[26],'高湿寡照山区重'),
  D('maize-rough-dwarf','玉米粗缩病','Rice black-streaked dwarf virus','virus',['maize'],15,25,32,0,0,'5-7',0,2,'叶背脉上蜡白粗肿突起，严重矮缩不抽雄',60,'灰飞虱传毒',[26,20],'麦田套种玉米苗期感病毁产'),
  D('maize-ear-rot','玉米穗腐病','Fusarium/Aspergillus spp.','fungus',['maize'],20,28,35,85,0,'8-10',4,4,'果穗籽粒粉红/黄绿霉烂，产黄曲霉毒素',25,'花丝伤口侵入',[26],'灌浆成熟期多雨、虫害伤口重；毒素污染饲料'),
  // ────────────── 棉花（10）──────────────
  D('cotton-verticillium','棉花黄萎病','Verticillium dahliae','fungus',['cotton'],18,25,32,0,0,'6-9',1,4,'叶片掌状斑驳黄化"西瓜皮"状，维管束褐变',40,'土壤微菌核系统侵染',[26],'土温25℃左右最适；连作棉田重，"棉花癌症"'),
  D('cotton-fusarium-wilt','棉花枯萎病','Fusarium oxysporum f.sp. vasinfectum','fungus',['cotton'],20,28,35,0,0,'5-8',0,3,'苗期即萎蔫，叶脉黄化网纹状，整株枯死',50,'土壤带菌维管束堵塞',[26],'土温25-30℃重；与黄萎并称棉花两大土传病害'),
  D('cotton-seedling-damping','棉花苗期立枯/炭疽病','Rhizoctonia solani / Colletotrichum gossypii','fungus',['cotton'],10,20,28,85,0,'4-5',0,0,'幼苗茎基缢缩倒伏、烂种烂芽',30,'土传种传',[26],'播种后低温阴雨寡照暴发；地膜早播防烂种'),
  D('cotton-boll-rot','棉花铃期疫病/红腐病','Phytophthora/ Fusarium spp.','oomycete',['cotton'],22,28,33,90,0,'8-9',3,4,'棉铃青黑腐烂不吐絮，纤维变质',30,'雨水飞溅伤口侵入',[26],'铃期多雨高湿、密度过大田重'),
  D('cotton-angular-spot','棉花角斑病','Xanthomonas citri pv. malvacearum','bacterium',['cotton'],22,28,35,85,0,'6-8',1,3,'叶片多角形水渍斑受叶脉限制，铃上圆斑',20,'雨水飞溅传播',[26],'高温多湿、暴风雨后重'),
  D('cotton-stem-blight','棉花茎枯病','Ascochyta gossypii','fungus',['cotton'],18,25,30,85,0,'6-8',2,3,'茎叶柄梭形紫红斑，重则枯死',15,'风雨传播',[26],'高湿郁闭田重'),
  D('cotton-rhizoctonia-boll','棉花铃期黑斑病','Alternaria spp.','fungus',['cotton'],20,28,35,90,0,'8-10',3,4,'铃面黑褐霉斑硬化开裂差',15,'气流传播',[26],'老弱棉铃易感'),
  D('cotton-root-knot','棉花根结线虫病','Meloidogyne incognita','nematode',['cotton','eggplant','vegetables'],22,28,33,0,0,'5-9',0,4,'根部串珠状根结，地上黄化矮缩早衰',30,'土壤线虫根内寄生',[26],'沙壤土重；与黄萎病复合加重'),
  D('cotton-soreshin','棉花红腐病(苗)','Fusarium spp.','fungus',['cotton'],15,22,30,85,0,'4-6',0,1,'幼苗根尖红褐腐烂',10,'土传',[26],'低温高湿苗床重'),
  D('cotton-phyllosticta','棉花褐斑病','Phyllosticta gossypina','fungus',['cotton'],20,27,33,85,0,'7-9',2,4,'叶片圆形褐斑轮纹生黑点',8,'气流传播',[26],'生长后期常见'),
  // ────────────── 油菜（6）──────────────
  D('rape-sclerotinia','油菜菌核病','Sclerotinia sclerotiorum','fungus',['rapeseed','soybean'],10,18,25,85,48,'3-5',2,4,'茎秆白色絮状霉层内藏黑色鼠粪状菌核，茎腐倒伏',40,'子囊孢子气流传播花期侵染',[26],'开花期连续阴雨48h+RH85%大流行；油菜第一大病'),
  D('rape-downy-mildew','油菜霜霉病','Hyaloperonospora parasitica','oomycete',['rapeseed','vegetables'],8,15,22,90,6,'3-4,10-11',1,3,'叶背白色霜状霉层，正面黄斑',20,'气流传播孢子囊',[26],'低温10-15℃高湿流行；十字花科共患'),
  D('rape-clubroot','油菜根肿病','Plasmodiophora brassicae','oomycete',['rapeseed','vegetables'],15,22,28,80,0,'10-3',0,2,'根部纺锤状肿瘤，地上萎黄矮缩',40,'土壤休眠孢子根毛侵入',[26],'酸性土(pH<6.5)重；石灰调酸有效'),
  D('rape-virus','油菜病毒病','Turnip mosaic virus','virus',['rapeseed','vegetables'],15,22,28,0,0,'10-4',0,2,'叶片花叶皱缩明脉，植株矮化',25,'蚜虫非持久性传毒',[26,29],'苗期蚜虫大发生年流行'),
  D('rape-white-rust','油菜白锈病','Albugo candida','oomycete',['rapeseed'],8,14,20,90,6,'3-4',2,3,'叶背白色疱状孢子堆，龙头状畸形',10,'气流传播',[26],'低温高湿流行'),
  D('rape-alternaria','油菜黑斑病','Alternaria brassicae','fungus',['rapeseed'],12,20,28,85,4,'4-5',2,4,'叶片同心轮纹黑斑，角果黑斑种子瘪',10,'气流传播',[26],'结荚期多雨重'),
  // ────────────── 大豆/花生/甘薯（9）──────────────
  D('soybean-cyst-nematode','大豆胞囊线虫病','Heterodera glycines','nematode',['soybean'],18,25,30,0,0,'5-9',0,4,'根系附着白色小颗粒（雌虫胞囊），植株矮黄"火龙秧子"',50,'土壤线虫',[26],'连作重、沙土重；大豆首要病害'),
  D('soybean-downy-mildew','大豆霜霉病','Peronospora manshurica','oomycete',['soybean'],15,20,26,90,6,'6-8',1,3,'叶背灰紫霉层，籽粒表面白霉',15,'气流卵孢子',[26],'东北大豆区重；低温高湿流行'),
  D('soybean-rust','大豆锈病','Phakopsora pachyrhizi','fungus',['soybean'],15,25,30,90,8,'7-9',2,4,'叶背锈色小疱密集，提早落叶',40,'气流传播',[26,27],'结露8h侵染；南方高温高湿区重'),
  D('soybean-mosaic','大豆花叶病毒病','Soybean mosaic virus','virus',['soybean'],15,24,30,0,0,'5-8',0,3,'叶片皱缩花叶，籽粒褐斑粒',25,'蚜虫+种子传毒',[26],'种传是初侵染源'),
  D('peanut-leaf-spot','花生叶斑病(褐斑/黑斑)','Cercospora arachidicola / Nothopassalora personata','fungus',['peanut'],18,27,34,85,6,'7-9',2,4,'叶片褐/黑色圆斑密布提早落叶',30,'风雨传播',[26],'结荚期多雨高湿盛发'),
  D('peanut-rust','花生锈病','Puccinia arachidis','fungus',['peanut'],18,25,32,95,6,'7-9',2,4,'叶背锈褐粉疱',20,'气流传播',[26],'结露6h+，南方秋花生重'),
  D('peanut-bacterial-wilt','花生青枯病','Ralstonia solanacearum','bacterium',['peanut','eggplant','potato'],25,32,37,80,0,'6-9',1,4,'植株急速青枯凋萎、维管束褐变、捏茎渗白菌脓',50,'土壤细菌伤口侵入',[26],'高温25-32℃雨后骤晴暴发；茄科共患毁灭病'),
  D('sweetpotato-black-rot','甘薯黑斑病','Ceratocystis fimbriata','fungus',['sweetpotato'],15,28,35,80,0,'5-9',0,4,'薯块黑斑凹陷苦味，苗床烂床',30,'种薯土壤传播',[26],'贮藏与育苗期重'),
  D('sweetpotato-stem-nematode','甘薯茎线虫病','Ditylenchus destructor','nematode',['sweetpotato'],18,26,32,0,0,'6-10',2,4,'薯块内部褐白相间糠心，表皮龟裂',40,'土壤种薯线虫',[26],'连作重'),
  // ────────────── 十字花科蔬菜（7）──────────────
  D('crucifer-soft-rot','白菜软腐病','Pectobacterium carotovorum','bacterium',['vegetables','radish'],22,30,38,90,0,'8-10',2,4,'叶柄基部水渍状软腐恶臭，整株瘫塌',40,'雨水虫伤侵入',[26],'高温高湿虫害重地暴发；"烂疙瘩"'),
  D('crucifer-black-rot','白菜黑腐病','Xanthomonas campestris pv. campestris','bacterium',['vegetables','radish'],18,28,35,80,0,'7-9',1,4,'叶缘V形黄斑向内扩展，维管束变黑',30,'种子带菌水孔侵入',[26],'高温多雨重'),
  D('crucifer-downy-mildew','十字花科霜霉病','Hyaloperonospora parasitica','oomycete',['vegetables','radish'],8,15,22,90,6,'4-5,9-11',1,4,'叶面黄斑叶背霜霉，花梗肿弯"龙头"',25,'气流传播',[26],'昼夜温差大结露重时流行'),
  D('crucifer-virus','蔬菜病毒病(花叶)','TuMV/CMV/TMV','virus',['vegetables','eggplant'],18,25,32,0,0,'5-10',0,4,'花叶皱缩蕨叶矮化',35,'蚜虫/汁液/烟粉虱传毒',[26,29],'高温干旱蚜虫重年流行；苗期感病毁产'),
  D('crucifer-white-spot','白菜白斑病','Pseudocercosporella capsellae','fungus',['vegetables'],8,15,22,90,0,'9-11',2,4,'叶片灰白圆斑半透明易穿孔',15,'气流传播',[26],'冷凉高湿秋白菜重'),
  D('crucifer-clubroot','十字花科根肿病','Plasmodiophora brassicae','oomycete',['vegetables','radish'],15,22,28,80,0,'4-6,9-11',0,3,'根肿成瘤、地上萎蔫',50,'土传',[26],'酸性土重；轮作+石灰'),
  D('crucifer-alternaria','十字花科黑斑病','Alternaria brassicae','fungus',['vegetables'],12,20,28,85,4,'5-10',2,4,'同心轮纹黑斑"靶斑"',15,'气流传播',[26],'种子带菌'),
  // ────────────── 茄科蔬菜（11）──────────────
  D('tomato-late-blight','番茄/马铃薯晚疫病','Phytophthora infestans','oomycete',['eggplant','potato','tomato'],10,20,26,95,8,'4-6,9-11',1,4,'叶缘水渍状绿斑速扩、叶背白霉，果实硬腐',60,'气流雨水传播孢子囊',[26,27],'适温18-22℃+RH95%持续高湿暴发；马铃薯晚疫病曾致爱尔兰大饥荒'),
  D('tomato-early-blight','番茄早疫病','Alternaria solani','fungus',['eggplant','potato','tomato'],15,27,35,80,4,'5-9',1,4,'叶片同心轮纹"靶心斑"，自下而上',25,'气流传播',[26],'高温多湿重'),
  D('tomato-bacterial-wilt','番茄青枯病','Ralstonia solanacearum','bacterium',['eggplant','tomato','potato','pepper'],25,32,37,80,0,'6-9',2,4,'白天萎蔫夜间恢复数日后青枯死亡、茎内菌脓',60,'土传细菌',[26],'高温高湿酸性土连作重，南方毁灭性病害'),
  D('tomato-gray-mold','番茄/茄子灰霉病','Botrytis cinerea','fungus',['eggplant','tomato','grape'],10,20,28,90,6,'3-6,9-12',1,4,'花果叶灰色绒毛状霉层腐烂',30,'气流传播',[26],'低温高湿弱光（设施棚）暴发；大棚首要病害'),
  D('tomato-leaf-mold','番茄叶霉病','Passalora fulva','fungus',['tomato'],15,23,30,90,0,'5-9',2,4,'叶背紫灰绒霉层、正面黄斑',20,'气流传播',[26],'棚室密闭高湿重'),
  D('eggplant-verticillium','茄子黄萎病','Verticillium dahliae','fungus',['eggplant'],18,25,32,0,0,'6-9',2,4,'半边叶黄化"半边疯"，全株萎凋',40,'土传维管束病',[26],'座果期显症；连作重'),
  D('eggplant-phomopsis','茄子褐纹病','Phomopsis vexans','fungus',['eggplant'],20,28,35,85,6,'6-9',1,4,'茎叶果褐纹凹陷斑轮生黑点，果实腐烂',25,'风雨传播',[26],'高温多雨季节盛发；茄子三大病之一'),
  D('eggplant-phytophthora','茄子绵疫病','Phytophthora capsici','oomycete',['eggplant','pepper'],22,29,35,90,0,'6-9',2,4,'果实水渍斑速扩生白棉絮状霉层烂果',40,'雨水飞溅传播',[26],'雨季高温高湿流行'),
  D('pepper-anthracnose','辣椒炭疽病','Colletotrichum spp.','fungus',['eggplant','pepper'],20,29,35,90,0,'7-9',3,4,'果面凹陷轮纹斑生橙红黏孢团',30,'雨水飞溅',[26],'高温高湿成熟果重'),
  D('potato-ring-rot','马铃薯环腐病','Clavibacter sepedonicus','bacterium',['potato'],15,20,26,0,0,'5-8',2,4,'维管束环腐挤渗菌脓、植株萎蔫',30,'种薯传播',[26],'切块播种传病'),
  D('potato-scab','马铃薯疮痂病','Streptomyces scabies','bacterium',['potato'],20,28,33,0,0,'6-9',3,4,'薯块表面木栓化疮痂凹陷',15,'土壤放线菌',[26],'中性偏碱沙土重'),
  // ────────────── 瓜类（6）──────────────
  D('cucurbit-downy-mildew','瓜类霜霉病','Pseudoperonospora cubensis','oomycete',['cucurbit'],15,22,28,95,6,'5-10',2,4,'叶片多角形黄斑受叶脉限制、叶背灰黑霉',50,'气流传播孢子囊',[26,27],'适温15-22℃+叶面结露6h暴发；黄瓜第一大病'),
  D('cucurbit-powdery-mildew','瓜类白粉病','Podosphaera xanthii','fungus',['cucurbit'],15,24,32,60,0,'5-10',2,4,'叶面白色粉斑连片、组织早衰',30,'气流传播',[26],'干湿交替+郁闭重；不需水膜'),
  D('cucurbit-fusarium-wilt','瓜类枯萎病','Fusarium oxysporum f.sp. cucumerinum','fungus',['cucurbit'],18,27,35,0,0,'5-9',1,4,'整株萎蔫枯死、维管束褐变流胶',50,'土传系统侵染',[26],'连作重茬暴发；嫁接是主防措施'),
  D('cucurbit-anthracnose','瓜类炭疽病','Colletotrichum orbiculare','fungus',['cucurbit'],18,24,32,90,6,'6-9',2,4,'叶片红褐圆斑穿孔、瓜条凹陷斑',25,'雨水传播',[26],'高湿结露流行'),
  D('cucurbit-gummy-stem','瓜类蔓枯病','Stagonosporopsis spp.','fungus',['cucurbit'],18,25,32,85,6,'5-9',2,4,'蔓节部褐裂流琥珀胶、叶缘V形斑',20,'风雨传播',[26],'高湿伤口侵入'),
  D('cucurbit-virus','瓜类花叶病毒病','CMV/WMV/ZYMV','virus',['cucurbit'],18,26,33,0,0,'5-10',0,4,'花叶皱缩、瓜面瘤突畸形',35,'蚜虫传毒',[26,29],'干旱蚜虫大发生年流行'),
  // ────────────── 梨树（8）──────────────
  D('pear-scab','梨黑星病','Venturia nashicola','fungus',['pear'],8,17,30,70,0,'4-9',1,3,'叶背黑色霉斑、果实疮痂龟裂畸形，早期落叶',50,'风雨传播多次再侵染',[17,26],'阴雨48h雨量>5mm即侵染；幼叶高度感病展叶1月后抗病；7-8月雨季盛发'),
  D('pear-ring-rot','梨轮纹病','Botryosphaeria dothidea','fungus',['pear','apple'],20,27,36,75,0,'5-9',2,3,'枝干瘤状病斑、果实轮纹腐烂',30,'风雨传播皮孔侵入',[18,26],'气温20℃+RH75%或连雨10mm盛发；与苹果轮纹同病原'),
  D('pear-canker','梨腐烂病','Valsa mali var. pyri','fungus',['pear','apple'],15,25,32,0,0,'3-5,9-10',0,4,'枝干皮层红褐腐烂酒糟味，重则死枝死树',40,'伤口侵入弱寄生',[26],'树势衰弱冻害后大发生；苹果共患'),
  D('pear-rust','梨锈病(赤星病)','Gymnosporangium haraeanum','fungus',['pear'],12,20,26,90,6,'4-6',1,2,'叶面橙黄星状斑背生毛状物（锈子器）',20,'桧柏冬孢子角→梨→桧柏转主寄生',[26],'春季开花期多雨重；梨园周围桧柏是祸根'),
  D('pear-black-spot','梨黑斑病','Alternaria kikuchiana','fungus',['pear'],18,26,32,85,6,'5-9',1,3,'叶片黑斑同心纹，果面黑斑裂果',20,'风雨传播',[26],'高温多湿梅雨期重；砂梨系统重'),
  D('pear-brown-spot','梨褐斑病','Mycosphaerella sentina','fungus',['pear'],15,24,30,85,0,'6-9',2,3,'叶片灰褐圆斑中央灰白、早期落叶',15,'风雨传播',[26],'雨季重；落叶削弱树势次年减产'),
  D('pear-anthracnose','梨炭疽病','Colletotrichum fructicola','fungus',['pear'],20,28,32,80,0,'6-9',2,3,'果面凹陷褐斑湿腐生粉红黏孢',25,'雨水飞溅',[19,26],'24-29℃湿度80%高峰；近成熟期重'),
  D('pear-powdery-mildew','梨白粉病','Podosphaera leucotricha','fungus',['pear','apple'],12,20,28,60,0,'4-6',1,2,'新梢叶片背面白粉层、梢弯曲',10,'气流传播',[26],'春季干旱少雨反而重（白粉病特性）'),
  // ────────────── 苹果（9）──────────────
  D('apple-ring-rot','苹果轮纹病','Botryosphaeria dothidea','fungus',['apple','pear'],20,27,36,75,0,'5-9',2,3,'枝干粗皮瘤、果实轮纹烂"轮纹烂果病"',50,'风雨传播',[18,26],'幼果期至8月侵染潜伏、成熟期发病；20℃+RH75%流行'),
  D('apple-anthracnose','苹果炭疽病','Colletotrichum/Glomerella spp.','fungus',['apple','pear','grape'],20,27,32,80,0,'6-9',2,3,'果面凹陷干腐状同心轮纹斑、苦味腐',30,'雨水传播',[19,26],'24-29℃RH80%高峰；"苦腐病"；无果袋栽培重'),
  D('apple-canker','苹果树腐烂病','Valsa mali','fungus',['apple'],15,25,32,0,0,'3-5,9-11',0,4,'枝干皮层湿腐酒糟味流黄汁，毁枝毁园',60,'伤口侵入弱寄生',[26],'结果大树老园重；刮治+桥接是抢救手段'),
  D('apple-alternaria-blotch','苹果斑点落叶病','Alternaria mali','fungus',['apple'],15,26,32,85,6,'5-8',1,2,'叶片紫晕圆斑速扩，展叶20天内嫩叶大量脱落',30,'气流传播',[26],'春梢秋梢期多雨重；早熟品种重'),
  D('apple-brown-spot','苹果褐斑病','Marssonina coronaria','fungus',['apple'],18,25,32,85,0,'6-9',2,3,'叶斑褐变三种类型（同心/针芒/混合），早期落叶',25,'风雨传播',[26],'雨季流行；落叶减产次年花芽'),
  D('apple-rust','苹果锈病','Gymnosporangium yamadae','fungus',['apple'],12,20,26,90,6,'4-6',1,2,'与梨锈病相似：橙黄疱斑背生毛管',15,'桧柏转主',[26],'花期春雨重；桧柏转主寄主'),
  D('apple-powdery-mildew','苹果白粉病','Podosphaera leucotricha','fungus',['apple'],12,20,28,60,0,'4-7',1,2,'嫩梢叶片白粉覆盖狭窄卷曲',15,'气流芽内越冬',[26],'春旱年份重；花芽带菌'),
  D('apple-mosaic','苹果花叶病毒病','Apple mosaic virus','virus',['apple','pear'],15,22,28,0,0,'4-9',1,3,'叶片鲜黄斑驳花叶，树势衰弱',15,'嫁接传播无虫媒',[26],'无毒苗木是根本'),
  D('apple-moldy-core','苹果霉心病','Alternaria/Trichothecium spp.','fungus',['apple'],18,25,32,80,0,'5-9',2,3,'心室霉烂褐变外表无异，内部腐败',15,'花期萼筒侵入',[26],'红星系品种重；花期阴雨高湿重'),
  // ────────────── 桃（6）──────────────
  D('peach-brown-rot','桃褐腐病','Monilinia fructicola/laxa','fungus',['peach','pear','apple'],15,25,30,90,0,'5-8',2,3,'果实褐腐生灰褐霉层轮状排列、僵果挂枝',40,'风雨虫伤传播',[26],'花期腐花+成熟期烂果两次高峰；近成熟遇雨重'),
  D('peach-scab','桃疮痂(黑星)病','Cladosporium carpophilum','fungus',['peach'],15,24,32,85,0,'5-8',2,3,'果面黑色星状小斑点密布开裂',20,'风雨传播',[26],'梅雨季重'),
  D('peach-leaf-curl','桃缩叶病','Taphrina deformans','fungus',['peach'],8,17,26,90,0,'3-5',1,1,'叶片肥厚皱缩卷曲变红、表面白粉',15,'芽鳞片越冬春季一次侵染',[26],'早春低温(10-16℃)多雨重；一年只侵染一次!'),
  D('peach-shot-hole','桃穿孔病','Xanthomonas/Wilsonomyces spp.','bacterium',['peach'],18,26,33,85,0,'5-8',1,3,'叶斑脱落成穿孔如弹孔（细菌性/霉斑性）',20,'风雨传播',[26],'多雨年重'),
  D('peach-gummosis','桃流胶病','Botryosphaeria/生理性','fungus',['peach'],18,28,35,0,0,'5-9',0,4,'枝干流琥珀色胶、树势衰弱',20,'伤口冻害诱发',[26],'管理粗放衰老树重'),
  D('peach-crown-gall','桃根癌病','Agrobacterium tumefaciens','bacterium',['peach','apple','grape'],18,26,33,0,0,'4-10',0,4,'根颈长癌瘤、树矮早衰',25,'土壤细菌伤口侵入',[26],'带病苗木传播；月季果树普遍'),
  // ────────────── 葡萄（7）──────────────
  D('grape-downy-mildew','葡萄霜霉病','Plasmopara viticola','oomycete',['grape'],12,22,29,90,4,'5-9',1,3,'叶背白色霜霉层、正面油渍黄斑，幼果白霉干缩',40,'风雨传播孢子囊',[26,27],'适温18-24℃+叶面结露4h；中温高湿大流行'),
  D('grape-white-rot','葡萄白腐病','Coniella diplodiella','fungus',['grape'],18,28,35,85,0,'6-9',2,3,'果穗轴果粒褐腐烂"水烂穗"、生灰白小点',40,'雨水飞溅土面病原',[26],'暴风雨+冰雹伤口后暴发；高温高湿'),
  D('grape-anthracnose','葡萄炭疽病','Colletotrichum gloeosporioides','fungus',['grape','apple'],20,28,35,85,0,'6-9',2,3,'果粒褐色凹陷轮纹斑"鸟眼病"近成熟腐烂',25,'雨水传播',[19,26],'近成熟期多雨重'),
  D('grape-black-measles','葡萄黑痘(疮痂)病','Elsinoe ampelina','fungus',['grape'],15,25,33,90,0,'4-7',1,2,'幼叶果粒黑斑中央灰白凹陷如鸟眼',30,'风雨传播',[26],'春季多雨高湿重；幼嫩组织感病'),
  D('grape-powdery-mildew','葡萄白粉病','Erysiphe necator','fungus',['grape'],15,26,33,60,0,'5-9',1,3,'叶果白粉层、果粒开裂',20,'气流传播',[26],'干旱闷热潮闷天气重'),
  D('grape-gray-mold','葡萄灰霉病','Botrytis cinerea','fungus',['grape','tomato'],10,20,28,90,6,'4-6,8-9',1,3,'花穗果穗灰霉腐烂，贮运期重',25,'气流传播',[26],'花期+成熟期两次高峰；高湿弱光重'),
  D('grape-crown-gall','葡萄根癌/穗轴褐枯病','Agrobacterium/Alternaria','fungus',['grape'],18,26,33,85,0,'4-7',1,2,'穗轴褐枯、根颈癌瘤',20,'伤口侵入',[26],'花期阴雨重'),
  // ────────────── 柑橘/枣/茶/其他（9）──────────────
  D('citrus-hlb','柑橘黄龙病','Candidatus Liberibacter asiaticus','bacterium',['citrus'],20,28,35,0,0,'5-11',0,4,'叶片斑驳黄化、"红鼻子果"、整株枯死',100,'柑橘木虱传播+带病苗木',[33],'柑橘癌症；无药可治靠三板斧防控；木虱最适25-28℃'),
  D('citrus-canker','柑橘溃疡病','Xanthomonas citri pv. citri','bacterium',['citrus'],22,30,38,85,0,'5-10',1,3,'叶果火山口状木栓化溃疡斑',30,'风雨虫传播气孔侵入',[26],'台风暴雨后流行；检疫性病害'),
  D('citrus-scab','柑橘疮痂病','Elsinoe fawcettii','fungus',['citrus'],15,22,30,85,0,'4-7',1,2,'幼果叶疣状疮痂畸形',20,'风雨传播',[26],'春梢期阴雨重'),
  D('citrus-melanose','柑橘树脂(砂皮)病','Diaporthe citri','fungus',['citrus'],18,26,33,85,0,'5-9',1,3,'枝干流胶、果面褐色砂粒小点',20,'风雨传播',[26],'衰弱树重'),
  D('jujube-witches-broom','枣疯病','Candidatus Phytoplasma ziziphi','phytoplasma',['jujube'],18,26,35,0,0,'5-9',0,4,'枝叶丛生疯长小叶化、花变叶，渐枯死',80,'叶蝉传毒+嫁接传播',[26,27],'毁灭性植原体病害；丛枝状是诊断特征'),
  D('tea-blister-blight','茶饼病','Exobasidium vexans','fungus',['tea'],12,20,26,90,0,'4-6,9-11',1,2,'嫩叶正面凹陷背面隆起灰白色饼状',25,'气流传播',[26],'高山云雾低温高湿茶园重'),
  D('tea-anthracnose','茶炭疽病','Colletotrichum camelliae','fungus',['tea'],18,26,32,85,0,'5-9',1,3,'叶缘褐斑云纹状',15,'风雨传播',[26],'梅雨高温季重'),
  D('mulberry-blight','桑细菌性疫病','Pseudomonas syringae pv. mori','bacterium',['mulberry'],20,28,34,85,0,'5-9',1,3,'叶片黑褐腐烂斑点嫩梢黑枯"烂头瘟"',30,'风雨虫伤侵入',[26],'台风后暴发'),
  D('mulberry-powdery-mildew','桑白粉病','Phyllactinia moricola','fungus',['mulberry'],15,24,30,60,0,'7-10',2,3,'叶背白粉层桑叶硬化失饲用价值',15,'气流传播',[26],'秋季干旱年重'),
];

export const DISEASE_COUNT = DISEASES.length;
