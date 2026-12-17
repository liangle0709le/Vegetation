import {fao56,fao56URL} from './fao56';
import { WHEAT, riceTemperatures } from './cultivars';
// ============================================================================
// 农学参数与文献引用注册表
// 记录级参考文献提供检索线索。尚未逐项核实的旧参数不可用作课堂测量数据。
// 引用编号与 ReferencesPanel 联动，在 UI 中以 [n] 角标呈现。
// ============================================================================

import { BIO_REFERENCES } from './bio/bioRefs';

export interface Reference {
  id: number;
  key: string;
  title: string;
  source: string;
  detail: string;
  url?: string;
}

export const REFERENCES: Reference[] = [
  {
    id: 1,
    key: 'cardinal-temps',
    title: '农作物生长的三基点温度',
    source: '科普中国（审核专家：冯文龙，黑龙江省农作物病虫害防治研究所）',
    detail: '水稻 最低10–12℃/最适30–32℃/最高36–38℃；小麦 3–4.5℃/20–22℃/30–32℃；玉米 8–10℃/30–32℃/40–44℃；油菜 4–5℃/20–25℃/30–32℃。并给出活动积温 Y=∑(ti>B) 与有效积温 A=∑(ti−B) 定义及作物积温表。',
    url: 'https://cloud.kepuchina.cn/newSearch/imgText?id=6972333006281261056',
  },
  {
    id: 2,
    key: 'rice-3point-cma',
    title: '晴热天气作物生育期会提前？',
    source: '中国气象报社（中国气象局官网科普）',
    detail: '水稻最低温度10–12℃、最适30–32℃、最高35–38℃；高于上限或低于下限时生长发育停止，甚至发生热害或冷害。',
    url: 'https://www.cma.gov.cn/kppd/kppdqxyr/kppdnyqx/201708/t20170809_445906.html',
  },
  {
    id: 3,
    key: 'cold-dew-wind',
    title: '基于寒露风时空特征的湖南双季晚稻抽穗扬花安全期分析',
    source: '彭莉莉, 陆魁东, 张超, 黄晚华. 中国农业气象, 2014, 35(02): 200-205',
    detail: '以连续3天及以上日平均气温≤20℃、≤22℃分别作为常规稻和杂交稻的寒露风指标（湖南省地方标准）。',
    url: 'https://zgnyqx.ieda.org.cn/CN/10.3969/j.issn.1000-6362.2014.02.013',
  },
  {
    id: 4,
    key: 'cold-dew-cma',
    title: '气象行业标准《寒露风等级》科普解读',
    source: '中国气象局 / 国家气象信息中心',
    detail: '籼型杂交晚稻抽穗扬花期连续3天日平均气温≤22℃（湿冷阴雨≤23℃）即产生寒露风风险，粳稻阈值更低；危害表现为空壳率上升、结实率下降。',
    url: 'https://data.cma.cn/cmaOld/site/article/id/43120.html',
  },
  {
    id: 5,
    key: 'wheat-vernalization',
    title: '小麦春化作用研究进展及展望',
    source: '乔巧, 林平, 曹少雪, 纪军. 华北农学报, 2024, 39(S1): 45-52',
    detail: '半冬性小麦春化温度0–7℃、需20–30天；冬性0–5℃、40–50天；春化是冬小麦由营养生长转入生殖生长的必需生理阶段，未经春化则长期处于分蘖阶段而不拔节抽穗。',
    url: 'http://www.hbnxb.net/CN/Y2024/V39/IS1/45',
  },
  {
    id: 6,
    key: 'dry-hot-wind',
    title: '小麦干热风日气象指标',
    source: '中国气象报社 / 河南省农业科学院《冬小麦干热风灾害防控技术规程》',
    detail: '轻干热风日：日最高气温≥30℃、14时相对湿度≤30%、风速≥2m/s；重干热风日：≥35℃、≤25%、≥3m/s。灌浆乳熟期遭遇导致千粒重下降、"青枯逼熟"。',
    url: 'https://www.cma.gov.cn/kppd/kppdqxwq/kppdjckp/201211/t20121124_191930.html',
  },
  {
    id: 7,
    key: 'fusarium-head-blight',
    title: '安徽省小麦赤霉病气象风险评估与区划',
    source: '岳伟, 陈曦, 姚卫平 等. 植物保护学报, 2022, 48(5). DOI:10.16688/j.zwbh.2021433',
    detail: '赤霉病为典型"气象型"病害：抽穗扬花至灌浆期的降水日数、降水量、相对湿度≥80%的日数是决定发病程度的主要气象因子。',
    url: 'https://zwbh.ijournals.cn/zwbh/article/pdf/20220522',
  },
  {
    id: 8,
    key: 'maize-climate',
    title: '玉米气候指标',
    source: '德州市农业科学研究院',
    detail: '玉米发芽最低8–10℃；拔节最适24–26℃；抽穗至开花月平均25–28℃为宜，阴雨或低于18℃不利授粉；停止灌浆的界限温度为16℃。苗期土壤水分约为田间最大持水量的60%，拔节至孕穗约70%，抽穗至开花约80%。',
    url: 'http://www.dznky.cn/index.php?id=1623',
  },
  {
    id: 9,
    key: 'rice-nonlinear-dev',
    title: '水稻发育温度效应的非线性模型及其应用',
    source: '殷新佑. 作物学报, 1994(6): 692-700',
    detail: '发育速率与温度呈非线性关系，存在下限、最适与上限温度三基点；线性积温法在最适区间近似成立。',
  },
  {
    id: 10,
    key: 'rice-leaf-bt',
    title: 'Effective heat unit summation and base temperature on the development of rice plant',
    source: 'Ebata M. Japanese Journal of Crop Science, 1990, 59: 225',
    detail: '水稻出叶生物学下限温度随叶位升高由6–7℃升至约12℃，验证了有效积温与下限温度的稳定性测定方法。',
    url: 'https://doi.org/10.1626/jcs.59.225',
  },
  {
    id: 11,
    key: 'curriculum-2022',
    title: '义务教育科学课程标准（2022年版）',
    source: '中华人民共和国教育部. 教材〔2022〕2号',
    detail: '核心素养：科学观念、科学思维、探究实践、态度责任。倡导以探究和实践为主的多样化学习方式，经历"提出问题—作出假设—设计实验—收集证据—得出结论"的科学探究过程。',
    url: 'http://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html',
  },
  {
    id: 12,
    key: 'fao56',
    title: 'Crop evapotranspiration — FAO Irrigation and Drainage Paper 56',
    source: 'Allen R.G., Pereira L.S., Raes D., Smith M. FAO, 1998',
    url: fao56URL,
    detail: '第 6 章表 12。作物系数 Kc 为参考条件的示例，初期、中期和末期需按环境与管理调整。',
  },
  {
    id: 13,
    key: 'crop-cultivation',
    title: '作物栽培学各论（南方本）',
    source: '杨文钰, 屠乃美 主编. 中国农业出版社',
    detail: '水稻"浅水插秧、寸水返青、薄水分蘖、够苗晒田"灌溉范式；晒田可控制无效分蘖、促进根系下扎、增强抗倒伏能力。',
  },
  {
    id: 14,
    key: 'wheat-base-temp',
    title: 'Relationship of base temperature to development of winter wheat',
    source: 'Salazar-Gutierrez M.R. et al. International Journal of Plant Production, 2013, 7(4)',
    detail: '冬小麦播种—抽穗发育下限温度3.1–8.1℃（品种间差异），热时间（thermal time）比日历天数更能准确预测物候。',
    url: 'https://ijpp.gau.ac.ir/article_1267_5516bc51d137246e9188c8ee29092420.pdf',
  },
];

export const CROPGROW_REFERENCES: Reference[] = [
  {
    id: 35,
    key: 'njau-cropgrow-book',
    title: '作物系统模拟及智能管理（CropGrow 模型体系）',
    source: '曹卫星, 罗卫红 编著. 华文出版社 / 科学出版社, 2003（南京农业大学国家信息农业工程技术中心）',
    detail: '系统阐述生理发育时间 PVT（基于三基点非线性热效应 RTE、光周期效应 RPE 与春化效应 RVE）、叶面积指数（LAI）动态扩展与衰老、水分/氮素胁迫及产量构成三要素（穗数×粒数×千粒重）机理模型。',
  },
  {
    id: 36,
    key: 'njau-wheatgrow-ricegrow',
    title: '基于生理发育时间的小麦/水稻生育期与产量形成动态模拟（WheatGrow / RiceGrow）',
    source: '曹卫星, 朱艳, 严美春, 刘小军 等. 作物学报 / 中国农业科学（南京农业大学农学院）',
    detail: '以生理发育时间 PVT 替代单一线性积温预测拔节、抽穗、灌浆成熟期；构建冠层 LAI 动态及干物质分配模块，精准量化水肥管理、晒田控蘖与花期逆境对穗数、穗粒数与千粒重的分解贡献。',
  },
];

// 全站统一参考文献目录：[1]-[14] 农学基础 + [15]-[34] 植保昆虫库 + [35]-[36] 南农 CropGrow 模型
export const ALL_REFERENCES: Reference[] = [
  ...REFERENCES,
  ...BIO_REFERENCES,
  ...CROPGROW_REFERENCES,
];

// 根据 key 取引用编号（UI 角标用）
export function refId(key: string): number {
  return ALL_REFERENCES.find((r) => r.key === key)?.id ?? 0;
}

// ============================================================================
// 作物农学档案：citeKeys 对应参考文献。Kc 各字段的依据见 fao56.ts。
// ============================================================================

export interface CropAgroProfile {
  crop: 'rice' | 'wheat' | 'rapeseed' | 'maize' | 'cotton' | 'soybean' | 'eggplant' | 'tomato' | 'strawberry' | 'cucumber' | 'pear' | 'apple' | 'peach';
  label: string;
  // 三基点温度 [1][2]
  baseTemp: number;
  optTemp: number;
  maxTemp: number;
  frostLimit: number;      // 霜冻致命阈值
  // 全生育期有效积温需求（°C·d）[1][8]
  gddTotal: number;
  // 各生育阶段占全生育期积温比例（播种/出苗→成熟 5 阶段）
  stageGddFraction: [number, number, number, number, number];
  // 水分：各阶段适宜土壤水分（占田间持水量%）[8][12]
  waterNeedPct: [number, number, number, number, number];
  // 作物系数 Kc（FAO-56 简化：初期/中期/后期）[12]
  kc: [number, number, number];
  preferPaddy: boolean;
  baseYield: number;
  // CropGrow 扩展参数：峰值 LAI、光周期类型与标准产量构成三要素 [35][36]
  maxLai: number;
  photoperiodType: 'short' | 'long' | 'neutral';
  yieldBaseComponents: {
    paniclesPerMu: number;       // 万穗/亩（油菜为万角果/亩）
    grainsPerPanicle: number;    // 粒/穗（油菜为粒/角）
    thousandGrainWeight: number; // 千粒重 g
  };
  // 春化（仅冬小麦）[5]
  vernalization?: { tempMin: number; tempMax: number; daysRequired: number };
  // 特殊敏感期灾害
  coldDewWind?: { tempThreshold: number; consecutiveDays: number };  // 寒露风 [3][4]
  citeKeys: string[];
}

export const AGRO_PROFILES: Record<string, CropAgroProfile> = {
  rice: {
    crop: 'rice',
    label: '水稻',
    ...riceTemperatures,
    frostLimit: 8,
    gddTotal: 1750, // [1] 文献给出的是活动积温(∑T≥10℃)2800–3200；换算为有效积温 ∑(T−10) 中熟稻约 1600–1900，经本引擎芒种播种→秋分成熟物候标定取 1750
    stageGddFraction: [0.08, 0.25, 0.55, 0.82, 1.0],
    waterNeedPct: [70, 75, 80, 80, 60], // [13] 薄水分蘖、幼穗分化期需水高峰、蜡熟晒田
    kc: fao56.rice.values,
    preferPaddy: true,
    baseYield: 650,
    maxLai: 6.5,
    photoperiodType: 'short',
    yieldBaseComponents: { paniclesPerMu: 21.8, grainsPerPanicle: 118, thousandGrainWeight: 25.3 }, // 21.8*118*25.3/100 ≈ 651 kg/亩
    coldDewWind: { tempThreshold: 22, consecutiveDays: 3 }, // [3][4] 籼型杂交稻
    citeKeys: ['fao56', 'cardinal-temps', 'rice-3point-cma', 'cold-dew-wind', 'crop-cultivation', 'njau-cropgrow-book', 'njau-wheatgrow-ricegrow'],
  },
  wheat: {
    crop: 'wheat',
    label: '冬小麦',
    baseTemp: WHEAT.baseTemp, // 文献[14]表5中取播种至抽穗基温下界作教学示例
    optTemp: 21,    // [1] 最适 20–22℃
    maxTemp: 31,    // [1] 上限 30–32℃
    frostLimit: -12,
    gddTotal: 1250, // [1] 小麦活动积温 1600–1700(∑T≥0/3℃)；换算有效积温 ∑(T−Tb) 并经寒露播种→芒种成熟标定取 1250
    stageGddFraction: [0.1, 0.35, 0.62, 0.85, 1.0],
    waterNeedPct: [65, 60, 70, 75, 60],
    kc: fao56.wheat.values,
    preferPaddy: false,
    baseYield: 520,
    maxLai: 5.8,
    photoperiodType: 'long',
    yieldBaseComponents: { paniclesPerMu: 40.5, grainsPerPanicle: 32, thousandGrainWeight: 40.2 }, // 40.5*32*40.2/100 ≈ 521 kg/亩
    vernalization: WHEAT.vernalization, // [5] 表1 冬性 0–5℃、40–50天，教学取中点
    citeKeys: ['fao56', 'cardinal-temps', 'wheat-vernalization', 'dry-hot-wind', 'fusarium-head-blight', 'wheat-base-temp', 'njau-cropgrow-book', 'njau-wheatgrow-ricegrow'],
  },
  rapeseed: {
    crop: 'rapeseed',
    label: '甘蓝型油菜',
    baseTemp: 4,    // [1] 下限 4–5℃
    optTemp: 22,    // [1] 最适 20–25℃
    maxTemp: 31,    // [1] 上限 30–32℃
    frostLimit: -6,
    gddTotal: 1350, // [1] 有效积温口径，经寒露播种→小满成熟标定
    stageGddFraction: [0.1, 0.35, 0.6, 0.85, 1.0],
    waterNeedPct: [65, 60, 70, 70, 55],
    kc: fao56.rapeseed.values,
    preferPaddy: false,
    baseYield: 210,
    maxLai: 4.8,
    photoperiodType: 'long',
    yieldBaseComponents: { paniclesPerMu: 280.0, grainsPerPanicle: 20, thousandGrainWeight: 3.75 }, // 280万角果/亩*20粒/角*3.75g/100 = 210 kg/亩
    citeKeys: ['fao56', 'cardinal-temps', 'njau-cropgrow-book'],
  },
  maize: {
    crop: 'maize',
    label: '夏玉米',
    baseTemp: 9,    // [1] 下限 8–10℃；[8] 发芽最低 8–10℃
    optTemp: 30,    // [1] 一般范围 30–32℃。[8] 2.1 拔节至孕穗 24–26℃，3.1 抽穗至开花月平均 25–28℃。
    maxTemp: 40,    // [1] 上限 40–44℃
    frostLimit: 2,  // [8] 幼苗遇 2–3℃ 低温受害，-2℃ 死亡
    gddTotal: 1550, // [1] 中熟玉米活动积温 2500–2700(∑T≥10)；换算有效积温 ∑(T−9) 约 1400–1700，经谷雨播种→处暑成熟标定取 1550
    stageGddFraction: [0.08, 0.28, 0.55, 0.8, 1.0],
    waterNeedPct: [65, 60, 75, 80, 65], // [8] 抽雄前后需水临界期 70–80%
    kc: fao56.maize.values,
    preferPaddy: false,
    baseYield: 620,
    maxLai: 5.5,
    photoperiodType: 'short',
    yieldBaseComponents: { paniclesPerMu: 0.44, grainsPerPanicle: 470, thousandGrainWeight: 300.0 }, // 0.44万穗/亩*470粒/穗*300g/100 ≈ 620 kg/亩
    citeKeys: ['fao56', 'cardinal-temps', 'maize-climate', 'njau-cropgrow-book'],
  },
  cotton: {
    crop: 'cotton', label: '棉花',
    baseTemp: 12,   // 旧版预设待核，[1] 的三基点表没有棉花行。
    optTemp: 28,    // 最适25-30℃
    maxTemp: 38,
    frostLimit: 1,  // 初霜即停长，"霜前花/霜后花"品质分界
    gddTotal: 2300, // 中熟陆地棉全生育期长，≥10℃有效积温约2200-2500℃·d
    stageGddFraction: [0.1, 0.32, 0.6, 0.84, 1.0],
    waterNeedPct: [55, 60, 68, 70, 50], // 苗期蹲苗耐旱、花铃期需水高峰、吐絮期宜干
    kc: fao56.cotton.values,
    preferPaddy: false,
    baseYield: 280, // kg/亩 籽棉
    maxLai: 4.5,
    photoperiodType: 'neutral',
    yieldBaseComponents: { paniclesPerMu: 5.0, grainsPerPanicle: 10, thousandGrainWeight: 560 },
    citeKeys: ['fao56', 'cardinal-temps', 'crop-cultivation'],
  },
  soybean: {
    crop: 'soybean', label: '大豆',
    baseTemp: 8,
    optTemp: 24,    // 最适20-25℃
    maxTemp: 35,
    frostLimit: 0,
    gddTotal: 1500,
    stageGddFraction: [0.1, 0.32, 0.58, 0.82, 1.0],
    waterNeedPct: [55, 60, 68, 72, 45], // 开花结荚期需水临界期
    kc: fao56.soybean.values,
    preferPaddy: false,
    baseYield: 180,
    maxLai: 4.6,
    photoperiodType: 'short',
    yieldBaseComponents: { paniclesPerMu: 40.0, grainsPerPanicle: 2.3, thousandGrainWeight: 195 },
    citeKeys: ['fao56', 'cardinal-temps', 'crop-cultivation'],
  },
  eggplant: {
    crop: 'eggplant', label: '茄子',
    baseTemp: 12,   // 茄果类喜温蔬菜发芽下限
    optTemp: 26,
    maxTemp: 35,
    frostLimit: 4,  // 蔬菜基本不耐霜
    gddTotal: 1350,
    stageGddFraction: [0.14, 0.4, 0.66, 0.85, 1.0],
    waterNeedPct: [60, 65, 72, 75, 65],
    kc: fao56.eggplant.values,
    preferPaddy: false,
    baseYield: 3200, // kg/亩 鲜菜果
    maxLai: 4.2,
    photoperiodType: 'neutral',
    yieldBaseComponents: { paniclesPerMu: 1.6, grainsPerPanicle: 10, thousandGrainWeight: 20000 },
    citeKeys: ['fao56', 'cardinal-temps'],
  },
  tomato: {
    crop: 'tomato', label: '设施番茄',
    baseTemp: 10,   // 喜温茄果类，生物学下限 10℃
    optTemp: 25,    // 结果期最适 22-26℃
    maxTemp: 35,    // >35℃ 花粉败育落花
    frostLimit: 3,  // 露地不耐霜冻，设施小拱棚/大棚越冬栽培
    gddTotal: 1280,
    stageGddFraction: [0.1, 0.3, 0.56, 0.8, 1.0],
    waterNeedPct: [60, 65, 72, 76, 68],
    kc: fao56.tomato.values,
    preferPaddy: false,
    baseYield: 4800, // kg/亩 设施鲜果
    maxLai: 4.6,
    photoperiodType: 'neutral',
    yieldBaseComponents: { paniclesPerMu: 0.25, grainsPerPanicle: 12, thousandGrainWeight: 160000 }, // 0.25万株×12果×160g/果=4800kg
    citeKeys: ['cardinal-temps', 'fao56', 'njau-cropgrow-book'],
  },
  strawberry: {
    crop: 'strawberry', label: '设施草莓',
    baseTemp: 5,    // 喜凉耐寒，5℃ 即可萌动生长
    optTemp: 20,    // 开花结果最适 18-22℃
    maxTemp: 30,    // >30℃ 休眠停长
    frostLimit: -2, // 现蕾花期怕 -2℃ 低温冻花，地膜+小拱棚保花促早
    gddTotal: 950,
    stageGddFraction: [0.1, 0.3, 0.55, 0.78, 1.0],
    waterNeedPct: [65, 68, 74, 78, 70],
    kc: fao56.strawberry.values,
    preferPaddy: false,
    baseYield: 1800, // kg/亩 设施鲜果
    maxLai: 3.4,
    photoperiodType: 'short',
    yieldBaseComponents: { paniclesPerMu: 0.6, grainsPerPanicle: 15, thousandGrainWeight: 20000 }, // 0.6万株×15果×20g/果=1800kg
    citeKeys: ['cardinal-temps', 'fao56', 'njau-cropgrow-book'],
  },
  cucumber: {
    crop: 'cucumber', label: '设施黄瓜',
    baseTemp: 11,   // 喜温喜湿葫芦科，下限 10-12℃
    optTemp: 26,    // 结瓜期最适 24-28℃
    maxTemp: 35,
    frostLimit: 4,  // 极怕霜冻，设施搭架高湿易发霜霉病
    gddTotal: 1120,
    stageGddFraction: [0.1, 0.28, 0.54, 0.78, 1.0],
    waterNeedPct: [65, 70, 76, 80, 74],
    kc: fao56.cucumber.values,
    preferPaddy: false,
    baseYield: 5200, // kg/亩 设施鲜瓜
    maxLai: 5.0,
    photoperiodType: 'short',
    yieldBaseComponents: { paniclesPerMu: 0.26, grainsPerPanicle: 10, thousandGrainWeight: 200000 }, // 0.26万株×10瓜×200g/瓜=5200kg
    citeKeys: ['cardinal-temps', 'fao56', 'njau-cropgrow-book'],
  },
  pear: {
    crop: 'pear', label: '梨树',
    baseTemp: 7,    // 落叶果树萌芽生物学下限6-8℃
    optTemp: 22,
    maxTemp: 33,
    frostLimit: -2, // 花期！-2℃即伤花，幼果-1℃受害
    gddTotal: 1900, // 萌芽→采收一季有效积温
    stageGddFraction: [0.06, 0.2, 0.42, 0.75, 1.0],
    waterNeedPct: [55, 60, 65, 68, 50], // 果实膨大期需水多、成熟前控水增糖
    kc: fao56.pear.values,
    preferPaddy: false,
    baseYield: 2200, // kg/亩 鲜果
    maxLai: 4.5,
    photoperiodType: 'neutral',
    yieldBaseComponents: { paniclesPerMu: 1.0, grainsPerPanicle: 10, thousandGrainWeight: 22000 },
    citeKeys: ['fao56', 'cardinal-temps'],
  },
  apple: {
    crop: 'apple', label: '苹果树',
    baseTemp: 8,
    optTemp: 21,    // 温带果树喜冷凉
    maxTemp: 32,
    frostLimit: -2, // 花期霜冻是苹果生产头号气象灾害之一
    gddTotal: 1800,
    stageGddFraction: [0.06, 0.2, 0.42, 0.76, 1.0],
    waterNeedPct: [55, 60, 65, 66, 48],
    kc: fao56.apple.values,
    preferPaddy: false,
    baseYield: 2500,
    maxLai: 4.6,
    photoperiodType: 'neutral',
    yieldBaseComponents: { paniclesPerMu: 1.1, grainsPerPanicle: 10, thousandGrainWeight: 22700 },
    citeKeys: ['fao56', 'cardinal-temps'],
  },
  peach: {
    crop: 'peach', label: '桃树',
    baseTemp: 8,
    optTemp: 23,
    maxTemp: 34,
    frostLimit: -1, // 桃花期最早，最怕倒春寒
    gddTotal: 1500,
    stageGddFraction: [0.08, 0.24, 0.46, 0.78, 1.0],
    waterNeedPct: [52, 58, 62, 65, 45], // 硬核期控水防裂核
    kc: fao56.peach.values,
    preferPaddy: false,
    baseYield: 2000,
    maxLai: 4.3,
    photoperiodType: 'neutral',
    yieldBaseComponents: { paniclesPerMu: 1.0, grainsPerPanicle: 10, thousandGrainWeight: 20000 },
    citeKeys: ['fao56', 'cardinal-temps'],
  },

};

// 地形/设施改良参数（标注依据）
export const TERRAIN_AGRO: Record<string, { tempBonus: number; moistureBonus: number; retention: number; citeKeys: string[]; note: string }> = {
  paddy:                     { tempBonus: 0,    moistureBonus: 35, retention: 0.9,  citeKeys: ['crop-cultivation'], note: '水田里的水层能帮助抑制杂草。' },
  dryland:                   { tempBonus: 0,    moistureBonus: 0,  retention: 0.55, citeKeys: ['crop-cultivation'], note: '把畦顶做成略微隆起的弧形，有助于雨水流走。' },
  mulch:                     { tempBonus: 2.2,  moistureBonus: 18, retention: 0.75, citeKeys: ['cardinal-temps'],   note: '用塑料地膜覆盖土表，可以减少土壤蒸发。' },
  greenhouse:                { tempBonus: 6.5,  moistureBonus: 12, retention: 0.70, citeKeys: ['cardinal-temps'],   note: '侧窗可以采用卷起开启的方式通风。' },
  solar_greenhouse:          { tempBonus: 10.5, moistureBonus: 14, retention: 0.74, citeKeys: ['cardinal-temps', 'njau-cropgrow-book'], note: '日光温室的北墙可以储存热量，也能释放热量。' },
  glass_greenhouse:          { tempBonus: 9.0,  moistureBonus: 12, retention: 0.76, citeKeys: ['cardinal-temps', 'njau-cropgrow-book'], note: '文洛型温室可以用连续的屋顶通风窗进行自然通风。' },
  multispan_film_greenhouse: { tempBonus: 7.5,  moistureBonus: 13, retention: 0.73, citeKeys: ['cardinal-temps'],   note: '多个拱形棚顶相连，外面可以覆盖塑料薄膜。' },
  pc_sheet_greenhouse:       { tempBonus: 8.8,  moistureBonus: 12, retention: 0.75, citeKeys: ['cardinal-temps'],   note: '双层聚碳酸酯板是温室覆盖材料的一种。' },
  sawtooth_greenhouse:       { tempBonus: 5.5,  moistureBonus: 10, retention: 0.72, citeKeys: ['cardinal-temps'],   note: '研究人员可以用计算机模拟锯齿形温室里的空气流动。' },
  photovoltaic_greenhouse:   { tempBonus: 7.2,  moistureBonus: 11, retention: 0.74, citeKeys: ['cardinal-temps'],   note: '农业生产和光伏发电可以利用同一块土地。' },
  geodesic_dome_greenhouse:  { tempBonus: 9.5,  moistureBonus: 13, retention: 0.76, citeKeys: ['cardinal-temps'],   note: '测地线穹顶的曲面由许多三角形单元拼成。' },
};
