import { SOLAR_TERMS } from '../../engine/phenologyEngine';
import type { CropType } from '../../types/simulation';
import { FourPlotCondition, KeySolarTermNote, TEACHING_CROP_PRESETS, TeachingCropPreset } from './teachingPresets';

export type CollegeId = 'agronomy' | 'plant-protection' | 'horticulture';

export interface CourseDemoPreset {
  lessonId: string;
  id: CollegeId;
  collegeName: string;
  collegeBadge: string;
  courseName: string;
  chapterTitle: string;
  demoTitle: string;
  shortLessonLabel: string;
  teachingGoal: string;
  visualFocusTip: string; // 提醒老师引导学生重点看 3D 农田里的哪些作物形态变化
  focusPlotHint?: { plotIndex: 0 | 1 | 2 | 3; label: string };
  openBioKeyword?: string;
  supportsVentilationToggle?: { plotIndex: 0 | 1 | 2 | 3; label: string };
  teachingPreset: TeachingCropPreset;
}

function buildTermSequence(startIdx: number, endIdx: number): number[] {
  const out: number[] = [];
  let cur = startIdx;
  for (let i = 0; i < 24; i++) {
    out.push(cur);
    if (cur === endIdx) break;
    cur = (cur + 1) % 24;
  }
  return out;
}

function spanDays(startIdx: number, endIdx: number): number {
  const d0 = SOLAR_TERMS[startIdx].dayOfYear;
  const d1 = SOLAR_TERMS[endIdx].dayOfYear;
  const diff = d1 >= d0 ? d1 - d0 : 365 - d0 + d1;
  return Math.max(90, diff + 12);
}

const AGRONOMY_CONDITIONS: [FourPlotCondition, FourPlotCondition, FourPlotCondition, FourPlotCondition] = [
  {
    plotIndex: 0,
    name: '1号田 · 寒露适期秋播（标准对照）',
    shortName: '适期秋播',
    color: '#34d399',
    badge: '完成春化',
    description: '旱地高畦 + 寒露秋播，越冬完成 0–5℃ 低温春化，春季正常拔节抽穗、芒种金黄成熟。',
    config: { crop: 'wheat', terrain: 'dryland', fertilizer: 72, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '寒露适期秋播' },
  },
  {
    plotIndex: 1,
    name: '2号田 · 暖冬/春播未春化对照',
    shortName: '未春化停滞',
    color: '#f87171',
    badge: '春化缺失',
    description: '模拟极端暖冬/春播缺少 0–5℃ 低温（+9.5℃ 偏暖），春化天数不足，终生停留在营养苗期不抽穗！',
    config: {
      crop: 'wheat',
      terrain: 'dryland',
      fertilizer: 72,
      irrigated: true,
      sowDoy: SOLAR_TERMS[16].dayOfYear,
      weatherOverride: { tempOffset: 9.5 },
      label: '未春化停滞田',
    },
  },
  {
    plotIndex: 2,
    name: '3号田 · 水田错配渍害对照',
    shortName: '水田渍害',
    color: '#fbbf24',
    badge: '根系缺氧',
    description: '冬小麦误种水田板块，连续近饱和积水导致根系缺氧发黄、有效穗数大幅萎缩。',
    config: { crop: 'wheat', terrain: 'paddy', fertilizer: 68, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '水田渍害田' },
  },
  {
    plotIndex: 3,
    name: '4号田 · 地膜滴灌增温示范',
    shortName: '地膜增温',
    color: '#38bdf8',
    badge: '早发高产',
    description: '地膜覆盖提升地温 +2.2℃ 并保墒，冬前壮苗且抽穗较露地提前，千粒重稳定。',
    config: { crop: 'wheat', terrain: 'mulch', fertilizer: 75, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '地膜滴灌田' },
  },
];

const AGRONOMY_KEY_TERMS: KeySolarTermNote[] = [
  {
    termIndex: 16,
    title: '寒露 · 适期播种建立冬前群体',
    proverb: '寒露种麦最当时',
    mechanism: '冬小麦下限温度 Tb=3.1℃；寒露播种可利用冬前积温形成壮蘖，为安全越冬和单位面积有效穗数打基础。',
    compareTip: '请引导学生观察 3D 农田：4 块田同步播种出苗，4 号地膜田地温更高、出苗势头最快。',
  },
  {
    termIndex: 23,
    title: '大寒 · 春化作用分水岭（课堂核心观察点）',
    proverb: '瑞雪兆丰年，春化定成穗',
    mechanism: '冬性小麦春化需 0–5℃ 低温 40–50 天，模型按 45 天完成春化（RVE→1.0）。2 号田因缺少低温春化，发育阶段将被生理锁定在营养生长期。',
    compareTip: '对照 1、3、4 号田累计的低温天数，检查春化完成事件在哪天出现。2 号田为什么迟迟没有完成？',
  },
  {
    termIndex: 5,
    title: '谷雨 · 抽穗期形态剧烈分化（建议推近 1/2 号田对比）',
    proverb: '谷雨麦挑旗，穗齐产量高',
    mechanism: '完成春化的 1 号/4 号田进入抽穗扬花期（Stage 3），而 2 号未春化田依然锁定在幼苗/营养期（Stage 1），3 号水田因渍害株矮发黄。',
    compareTip: '一键点击上方「聚焦 2号田」与「聚焦 1号田」，让学生直观对比“抽穗拔高 vs 终生停滞苗期”的视觉差异！',
  },
  {
    termIndex: 8,
    title: '芒种 · 完熟收获与产量构成三要素核算',
    proverb: '芒种忙忙割，颗粒归满仓',
    mechanism: '1 号与 4 号田呈金黄成熟态，按“万穗/亩 × 穗粒数 × 千粒重 ÷ 100”结算丰收产量；2 号未春化田几乎绝收。',
    compareTip: '推演结束后查看总结表，把 3D 看到的株型差异与产量构成三要素数据一一对应。',
  },
];

const PLANT_PROTECTION_CONDITIONS: [FourPlotCondition, FourPlotCondition, FourPlotCondition, FourPlotCondition] = [
  {
    plotIndex: 0,
    name: '1号田 · 旱地高畦合理群体（轻感对照）',
    shortName: '合理群体',
    color: '#34d399',
    badge: '通风透光',
    description: '高畦排水畅通 + 适量施肥（65%），冠层通风透光，遇花期连阴雨发病显著轻于旺长田。',
    config: { crop: 'wheat', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '合理群体田' },
  },
  {
    plotIndex: 1,
    name: '2号田 · 偏施氮肥郁闭重病田',
    shortName: '高氮重病',
    color: '#f87171',
    badge: '赤霉病高危',
    description: '施肥 98% 导致冠层 LAI 过高郁闭，谷雨抽穗扬花期遇连阴雨高湿，赤霉病暴发致穗粒数与千粒重双降！',
    config: { crop: 'wheat', terrain: 'dryland', fertilizer: 98, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '高氮郁闭重病田' },
  },
  {
    plotIndex: 2,
    name: '3号田 · 水田积水渍害+高湿叠加田',
    shortName: '渍害叠加',
    color: '#fbbf24',
    badge: '双重胁迫',
    description: '高湿水田叠加花期连阴雨，根系渍害削弱抗病性，叶片早衰枯黄、病害流行风险持续居高。',
    config: { crop: 'wheat', terrain: 'paddy', fertilizer: 82, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '水田高湿重病田' },
  },
  {
    plotIndex: 3,
    name: '4号田 · 地膜高肥早发感病田',
    shortName: '地膜高肥',
    color: '#38bdf8',
    badge: '早发高湿',
    description: '地膜增温叠加高氮（92%）使抽穗提前并增大冠层湿度，演示微气候增温高湿对病害流行的叠加效应。',
    config: { crop: 'wheat', terrain: 'mulch', fertilizer: 92, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '地膜高肥感病田' },
  },
];

const PLANT_PROTECTION_KEY_TERMS: KeySolarTermNote[] = [
  {
    termIndex: 2,
    title: '惊蛰 · 拔节期群体结构分化（病害流行前奏）',
    proverb: '惊蛰回暖群体旺，控氮降湿防病源',
    mechanism: '病害三角 = 感病寄主 × 病原 × 适宜环境。偏施氮肥（2 号田）使叶片柔嫩、LAI 迅速超标，为后续高湿流行埋下隐患。',
    compareTip: '观察 2 号高氮田 LAI 率先冲高，3 号水田已出现积水渍害扣分。',
  },
  {
    termIndex: 5,
    title: '谷雨 · 抽穗扬花期连阴雨（赤霉病暴发窗口）',
    proverb: '小麦扬花连阴雨，赤霉流行重如虎',
    mechanism: '扬花期遇连续降雨（RH≥80% 日数是主控因子 [7]），子囊孢子集中侵染花药与颖壳，直接扣减穗粒数与千粒重。',
    compareTip: '注意 3D 场景自动切入降雨天气！对比病害风险折线：2 号高氮田与 3 号水田大幅飙升，1 号合理群体明显更稳健。',
  },
  {
    termIndex: 7,
    title: '小满 · 灌浆受阻与枯白穗减产显现',
    proverb: '病穗瘪粒千粒轻，农业防治须趁早',
    mechanism: '前期病斑与赤霉侵染导致光合有效叶面积（LAI）提前衰败、维管束输导受阻，灌浆期千粒重明显落后健康对照。',
    compareTip: '推近 3D 镜头对比 1 号健康麦田与 2/3 号受病害折损田块的色泽与健康分差距。',
  },
  {
    termIndex: 8,
    title: '芒种 · 病害产量损失定量复盘',
    proverb: '防病胜于治病，综防保丰收',
    mechanism: '在总结表中定量对比“农业防治（控氮+高畦排水）”与“郁闭高湿重病田”在穗粒数和千粒重上的损失幅度。',
    compareTip: '课堂可顺势点击顶部「📖 生物百科」搜索“赤霉病”，向学生展示病原拉丁名与侵染温湿度指标。',
  },
];

const HORTICULTURE_CONDITIONS: [FourPlotCondition, FourPlotCondition, FourPlotCondition, FourPlotCondition] = [
  {
    plotIndex: 0,
    name: '1号田 · 露地高畦标准对照田',
    shortName: '露地对照',
    color: '#34d399',
    badge: '露地基准',
    description: '露地旱地高畦栽培，严冬寒潮下生长放缓，春分回暖后正常抽薹开花，通风良好病害低。',
    config: { crop: 'rapeseed', terrain: 'dryland', fertilizer: 70, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '露地高畦对照' },
  },
  {
    plotIndex: 1,
    name: '2号田 · 小拱棚越冬增温设施田',
    shortName: '小拱棚设施',
    color: '#38bdf8',
    badge: '增温+6.5℃',
    description: '镀锌拱架 + PO 膜越冬保温（+6.5℃），严寒期免受冻害且花期大幅提前；但春季不通风则棚内高温高湿诱发病害。',
    config: { crop: 'rapeseed', terrain: 'greenhouse', fertilizer: 72, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '小拱棚设施田' },
  },
  {
    plotIndex: 2,
    name: '3号田 · 银黑地膜滴灌覆盖田',
    shortName: '地膜滴灌',
    color: '#fbbf24',
    badge: '增温保墒',
    description: '银黑地膜提升根际地温 +2.2℃、减少土壤蒸发并抑草，兼顾安全越冬与露地通风低病害优势。',
    config: { crop: 'rapeseed', terrain: 'mulch', fertilizer: 72, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '地膜滴灌田' },
  },
  {
    plotIndex: 3,
    name: '4号田 · 露地低洼积水渍害田',
    shortName: '低洼渍害',
    color: '#f87171',
    badge: '冻渍交加',
    description: '十字花科芸薹属直根系忌积水，露地低洼水田越冬遇低温积水引发冻渍烂根，花少角稀。',
    config: { crop: 'rapeseed', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '露地渍害田' },
  },
];

const HORTICULTURE_KEY_TERMS: KeySolarTermNote[] = [
  {
    termIndex: 22,
    title: '小寒 · 极端寒潮下的设施保温优势（瑞雪实景）',
    proverb: '小寒大寒冻成团，拱棚压膜保正温',
    mechanism: '露地气温跌破 0℃ 甚至触及冷害边缘，2 号小拱棚凭借 +6.5℃ 设施增温效应维持棚内正积温，植株保持旺盛绿叶生长。',
    compareTip: '此时 3D 天空瑞雪飘落！推近 2 号小拱棚与 1 号露地对比，让学生直观感受设施覆盖的“反季节促早”价值。',
  },
  {
    termIndex: 2,
    title: '惊蛰 · 设施促早效果显现（提前抽薹开花）',
    proverb: '设施抢早半月先，错峰上市效益翻',
    mechanism: '由于冬春累积 PVT 显著领先，2 号小拱棚率先进入盛花期（金黄花海），3 号地膜次之，1 号露地仍在抽薹期。',
    compareTip: '观察 3D 农田色彩差异：2 号拱棚率先绽放金黄花序，同屏直接看到“设施调控物候期”的立体效果！',
  },
  {
    termIndex: 5,
    title: '谷雨 · 设施微气候双刃剑（升温闷棚病害抬头）',
    proverb: '春暖棚热莫忘风，高湿闷棚病害生',
    mechanism: '气温升高后，密闭小拱棚内日均温突破 24℃ 且湿度积聚，病害风险折线明显反超露地与地膜田，印证“春季放风降湿”规程。',
    compareTip: '对比右侧处方笺与病害曲线：2 号拱棚弹出“棚温偏高/揭膜通风”处方，3 号地膜田保持稳健低病。',
  },
  {
    termIndex: 7,
    title: '小满 · 全周期收获与设施投入产出复盘',
    proverb: '良法配良棚，控温控湿方高产',
    mechanism: '综合对比露地、小拱棚、地膜滴灌与低洼渍害四种栽培模式的物候提早天数、峰值 LAI 与最终产量构成。',
    compareTip: '结合总结表讨论：为什么设施园艺中“温度调控”必须与“通风排湿、排水防渍”协同管理？',
  },
];

const PLANT_PROTECTION_INSECT_CONDITIONS: [FourPlotCondition, FourPlotCondition, FourPlotCondition, FourPlotCondition] = [
  {
    plotIndex: 0,
    name: '1号田 · 生态天敌控害示范田（IPM）',
    shortName: '天敌控害',
    color: '#34d399',
    badge: 'IPM 示范',
    description: '合理肥水 + 够苗晒田 + 保护稻田天敌（蜘蛛/瓢虫/寄生蜂），压制稻飞虱等害虫种群暴发。',
    config: { crop: 'rice', terrain: 'paddy', fertilizer: 70, irrigated: true, sunDryPaddy: true, bioControl: true, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '生态天敌控害田' },
  },
  {
    plotIndex: 1,
    name: '2号田 · 偏施氮肥虫害暴发田',
    shortName: '高氮虫害',
    color: '#f87171',
    badge: '旺长招虫',
    description: '施肥 98% 且全程深水不晒田，稻株贪青柔嫩、群体郁闭，害虫种群快速增殖导致严重减产。',
    config: { crop: 'rice', terrain: 'paddy', fertilizer: 98, irrigated: true, sunDryPaddy: false, bioControl: false, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '高氮虫害暴发田' },
  },
  {
    plotIndex: 2,
    name: '3号田 · 暖夏积温加速世代田',
    shortName: '暖夏多代',
    color: '#fbbf24',
    badge: '气温+2.8℃',
    description: '模拟偏暖年份（+2.8℃），依据昆虫有效积温法则，害虫发育历期缩短、提前羽化并加速世代重叠。',
    config: {
      crop: 'rice',
      terrain: 'paddy',
      fertilizer: 84,
      irrigated: true,
      sunDryPaddy: false,
      bioControl: false,
      sowDoy: SOLAR_TERMS[8].dayOfYear,
      weatherOverride: { tempOffset: 2.8 },
      label: '暖夏加速世代田',
    },
  },
  {
    plotIndex: 3,
    name: '4号田 · 旱地胁迫次生虫害田',
    shortName: '缺水感虫',
    color: '#38bdf8',
    badge: '抗性下降',
    description: '水稻缺水胁迫致植株长势衰弱、抗虫耐害力大幅下降，叠加虫害危害后株矮穗小。',
    config: { crop: 'rice', terrain: 'dryland', fertilizer: 68, irrigated: false, sunDryPaddy: false, bioControl: false, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '缺水感虫田' },
  },
];

const PLANT_PROTECTION_INSECT_KEY_TERMS: KeySolarTermNote[] = [
  {
    termIndex: 8,
    title: '芒种 · 稻田初始虫源与天敌群落建立',
    proverb: '芒种插秧护天敌，生态控害打底基',
    mechanism: '昆虫发育受有效积温法则（K = N × (T − C)）支配；1 号田通过合理肥水与天敌保护建立早期生态屏障 [20][30]。',
    compareTip: '此时 4 块田虫口基数尚低，可打开「事件轴」准备追踪各田块害虫卵→若虫→成虫的发育节点。',
  },
  {
    termIndex: 10,
    title: '小暑 · 暖夏加速世代分化与高氮招虫',
    proverb: '盛夏偏暖世代快，偏氮深水飞虱来',
    mechanism: '3 号暖夏田因气温偏高 +2.8℃，害虫有效积温更快达标、提前羽化；2 号高氮不晒田叶嫩荫蔽，虫口密度攀升。',
    compareTip: '切换「事件轴」对比 1 号天敌控害田的“生态天敌压制”记录与 2/3 号田的害虫危害警报！',
  },
  {
    termIndex: 12,
    title: '立秋 · 抽穗期虫害危害与 3D 倒伏/黄化分化',
    proverb: '立秋抽穗防飞虱，天敌保驾护穗齐',
    mechanism: '抽穗期刺吸式与蛀茎害虫集中取食导致稻株失水枯黄、甚至成片倒伏（“冒穿”），直接折损有效穗数与千粒重。',
    compareTip: '推近 3D 镜头对比 1 号整齐挺拔的 IPM 示范田与 2 号高氮招虫田的倾斜倒伏与叶色差异，可顺势点「📖 调出病虫害图鉴」查看 232 种昆虫库！',
  },
  {
    termIndex: 15,
    title: '秋分 · 综合治理（IPM）保产效果复盘',
    proverb: '生态调控胜用药，减药增效稻满仓',
    mechanism: '通过对比 4 块田最终亩产与三要素，定量论证“合理施肥 + 晒田 + 天敌保护”的绿色植保综合效益。',
    compareTip: '打开总结表，引导同学结合事件轴中的虫害世代记录分析温度与氮肥对虫灾的驱动机制。',
  },
];

export const NJAU_COURSE_DEMOS: CourseDemoPreset[] = [
  {
    lessonId: 'agronomy-wheat',
    id: 'agronomy',
    collegeName: '南京农业大学 · 农学院',
    collegeBadge: '农学院代表课',
    courseName: '《作物栽培学》',
    chapterTitle: '第 4 章 · 麦类作物温光发育与群体质量调控',
    demoTitle: '冬小麦春化作用与四田管理对比演示',
    shortLessonLabel: '冬小麦·春化作用',
    teachingGoal: '直观展示冬小麦 0–5℃ 低温春化对“营养生长→生殖生长”转化的决定作用，以及水旱错配与地膜增温对 LAI 和产量三要素的影响。',
    visualFocusTip: '重点引导学生对比 1 号田（正常抽穗金黄成熟）与 2 号田（缺少低温春化，终生停留在绿色苗期无法抽穗）的 3D 株型差异。',
    focusPlotHint: { plotIndex: 1, label: '聚焦 2号未春化田' },
    teachingPreset: {
      crop: 'wheat' as CropType,
      label: '冬小麦（作物栽培学）',
      subtitle: '寒露秋播 → 大寒春化分水岭 → 谷雨抽穗分化 → 芒种收获',
      sowTermIndex: 16,
      harvestTermIndex: 8,
      termIndices: buildTermSequence(16, 8),
      durationDays: spanDays(16, 8),
      weatherControl: { mode: 'seasonal', tempOffset: 0, rainfallScale: 1.0, sunlightPct: 74 },
      seed: 31001,
      panicleUnit: '万穗/亩',
      grainUnit: '粒/穗',
      conditions: AGRONOMY_CONDITIONS,
      keyTerms: AGRONOMY_KEY_TERMS,
    },
  },
  {
    lessonId: 'agronomy-rice',
    id: 'agronomy',
    collegeName: '南京农业大学 · 农学院',
    collegeBadge: '农学院代表课',
    courseName: '《作物栽培学》',
    chapterTitle: '第 5 章 · 水稻群体质量栽培与水分调控',
    demoTitle: '水稻“够苗晒田”控蘖与水旱错配演示',
    shortLessonLabel: '水稻·够苗晒田',
    teachingGoal: '对比“够苗晒田”标准水田、“深水高氮不晒田”旺长田与“旱地缺水”错配田，理解晒田控无效分蘖、降病险与提高成穗率的核心机理。',
    visualFocusTip: '小暑晒田后重点对比 1 号晒田田（挺拔稳健）、3 号高氮不晒田（旺长倾倒、病险高）与 2 号旱地田（矮化发黄缺苗）。',
    focusPlotHint: { plotIndex: 2, label: '聚焦 3号高氮不晒田' },
    teachingPreset: TEACHING_CROP_PRESETS.rice,
  },
  {
    lessonId: 'agronomy-maize',
    id: 'agronomy',
    collegeName: '南京农业大学 · 农学院',
    collegeBadge: '农学院代表课',
    courseName: '《作物栽培学》',
    chapterTitle: '第 6 章 · 玉米需水临界期与水肥耦合',
    demoTitle: '夏玉米“卡脖旱”与水肥一体化演示',
    shortLessonLabel: '夏玉米·卡脖旱',
    teachingGoal: '直观呈现大暑—立秋抽雄吐丝需水临界期遭遇“卡脖旱”与缺氮贫瘠对玉米 LAI、穗粒数与千粒重的显著限制。',
    visualFocusTip: '大暑—立秋期间对比 1/4 号高大浓绿玉米与 2 号雨养旱田（焦黄稀疏）、3 号低肥瘦田（明显矮化浅黄）的 3D 株高落差。',
    focusPlotHint: { plotIndex: 1, label: '聚焦 2号雨养卡脖旱田' },
    teachingPreset: TEACHING_CROP_PRESETS.maize,
  },
  {
    lessonId: 'pp-scab',
    id: 'plant-protection',
    collegeName: '南京农业大学 · 植物保护学院',
    collegeBadge: '植保学院代表课',
    courseName: '《植物病理学 / 植物保护学通论》',
    chapterTitle: '第 6 章 · 病害三角与气象型病害流行规律',
    demoTitle: '小麦赤霉病流行窗口与农业防治演示',
    shortLessonLabel: '病害·小麦赤霉病',
    teachingGoal: '通过模拟谷雨抽穗扬花期连续阴雨高湿环境，直观对比合理群体、过量施氮郁闭、水田渍害与地膜高肥下的病害流行曲线与减产机制。',
    visualFocusTip: '重点观察谷雨降雨天气下，2 号高氮旺长田与 3 号水田的病害风险飙升及植株倒伏黄化，并与 1 号合理群体对照。',
    focusPlotHint: { plotIndex: 1, label: '聚焦 2号高氮重病田' },
    openBioKeyword: '赤霉病',
    teachingPreset: {
      crop: 'wheat' as CropType,
      label: '冬小麦（植物病理学）',
      subtitle: '寒露播种 → 惊蛰群体分化 → 谷雨连阴雨暴发赤霉病 → 芒种损失评估',
      sowTermIndex: 16,
      harvestTermIndex: 8,
      termIndices: buildTermSequence(16, 8),
      durationDays: spanDays(16, 8),
      weatherControl: { mode: 'seasonal', tempOffset: 0.8, rainfallScale: 1.75, sunlightPct: 58 },
      seed: 32002,
      panicleUnit: '万穗/亩',
      grainUnit: '粒/穗',
      conditions: PLANT_PROTECTION_CONDITIONS,
      keyTerms: PLANT_PROTECTION_KEY_TERMS,
    },
  },
  {
    lessonId: 'pp-insect',
    id: 'plant-protection',
    collegeName: '南京农业大学 · 植物保护学院',
    collegeBadge: '植保学院代表课',
    courseName: '《农业昆虫学 / 害虫综合治理》',
    chapterTitle: '第 5 章 · 昆虫有效积温测报与生态天敌控害',
    demoTitle: '稻田害虫积温世代测报与天敌控害（IPM）演示',
    shortLessonLabel: '虫害·积温与天敌',
    teachingGoal: '联动 232 种昆虫库，直观展示气温升高如何加速害虫有效积温世代发育，以及“合理肥水 + 保护天敌”对压制虫灾、稳产增收的生态效益。',
    visualFocusTip: '打开「事件轴」追踪害虫世代羽化节点，对比 1 号天敌控害示范田与 2 号高氮招虫田、3 号暖夏多代田的 3D 倒伏与健康差异。',
    focusPlotHint: { plotIndex: 1, label: '聚焦 2号高氮虫害田' },
    openBioKeyword: '稻飞虱',
    teachingPreset: {
      crop: 'rice' as CropType,
      label: '水稻（农业昆虫学 IPM）',
      subtitle: '芒种建立天敌群落 → 小暑暖夏加速世代 → 立秋虫情分化 → 秋分 IPM 复盘',
      sowTermIndex: 8,
      harvestTermIndex: 15,
      termIndices: buildTermSequence(8, 15),
      durationDays: spanDays(8, 15),
      weatherControl: { mode: 'seasonal', tempOffset: 0.5, rainfallScale: 1.05, sunlightPct: 78 },
      seed: 32005,
      panicleUnit: '万穗/亩',
      grainUnit: '粒/穗',
      conditions: PLANT_PROTECTION_INSECT_CONDITIONS,
      keyTerms: PLANT_PROTECTION_INSECT_KEY_TERMS,
    },
  },
  {
    lessonId: 'hort-tomato',
    id: 'horticulture',
    collegeName: '南京农业大学 · 园艺学院',
    collegeBadge: '园艺学院代表课',
    courseName: '《设施园艺学》',
    chapterTitle: '第 4 章 · 设施茄果类（番茄）吊蔓栽培与光温湿调控',
    demoTitle: '设施番茄早春保温促早与春季放风防病演示',
    shortLessonLabel: '番茄·拱棚放风',
    teachingGoal: '以经典设施作物番茄为例，直观对比小拱棚通风、密闭闷棚高湿、地膜滴灌与露地对照的物候提早、红果成熟与灰霉/晚疫病防控差异。',
    visualFocusTip: '重点看 3D 番茄竹架从绿苗→黄花→串串红果的立体演化，并点击上方「🌬️ 2号闷棚春季放风开关」亲手把 2 号高湿病棚救活！',
    focusPlotHint: { plotIndex: 1, label: '聚焦 2号闷棚番茄' },
    supportsVentilationToggle: { plotIndex: 1, label: '2号番茄拱棚 · 春季放风降湿' },
    teachingPreset: TEACHING_CROP_PRESETS.tomato,
  },
  {
    lessonId: 'hort-strawberry',
    id: 'horticulture',
    collegeName: '南京农业大学 · 园艺学院',
    collegeBadge: '园艺学院代表课',
    courseName: '《设施园艺学》',
    chapterTitle: '第 5 章 · 设施浆果（草莓）越冬促成栽培',
    demoTitle: '高垄设施草莓越冬保温、破休眠与防渍演示',
    shortLessonLabel: '草莓·越冬促早',
    teachingGoal: '直观对比小拱棚促早、银黑地膜保墒、露地寒潮受冻与低洼积水灰霉四种处理下，草莓白花早开与红果上市的显著差异。',
    visualFocusTip: '小寒瑞雪期看 1 号小拱棚绿叶早花，立春—清明看高垄上垂挂的鲜红草莓果与 4 号积水病株的鲜明对比！',
    focusPlotHint: { plotIndex: 0, label: '聚焦 1号促早草莓' },
    teachingPreset: TEACHING_CROP_PRESETS.strawberry,
  },
  {
    lessonId: 'hort-cucumber',
    id: 'horticulture',
    collegeName: '南京农业大学 · 园艺学院',
    collegeBadge: '园艺学院代表课',
    courseName: '《设施园艺学》',
    chapterTitle: '第 6 章 · 设施瓜类（黄瓜）人字架栽培与霜霉防控',
    demoTitle: '设施架黄瓜放风降湿防霜霉与缺水化瓜演示',
    shortLessonLabel: '黄瓜·防霜霉',
    teachingGoal: '演示设施黄瓜人字架攀援生长、闷棚高湿诱发霜霉病与旱地缺水化瓜的机理，验证通风降湿与滴灌水肥的综合增产效益。',
    visualFocusTip: '推近 3D 镜头看人字竹架上垂挂的翠绿黄瓜果实，并在立夏后点击「🌬️ 2号黄瓜拱棚放风开关」对比放风前后病害曲线回落！',
    focusPlotHint: { plotIndex: 1, label: '聚焦 2号闷棚黄瓜' },
    supportsVentilationToggle: { plotIndex: 1, label: '2号黄瓜拱棚 · 春季放风降湿' },
    teachingPreset: TEACHING_CROP_PRESETS.cucumber,
  },
  {
    lessonId: 'hort-greenhouse',
    id: 'horticulture',
    collegeName: '南京农业大学 · 园艺学院',
    collegeBadge: '园艺学院代表课',
    courseName: '《设施园艺学》',
    chapterTitle: '第 3 章 · 保护地微气候环境调控（十字花科对照）',
    demoTitle: '十字花科油菜：小拱棚越冬保温与春季放风权衡',
    shortLessonLabel: '油菜·微气候',
    teachingGoal: '以十字花科芸薹属油菜为例，演示小拱棚（+6.5℃）在严冬瑞雪中的促早保温优势，以及通过亲手开启“春季放风降湿开关”消除棚内高湿病害的调控机理。',
    visualFocusTip: '小寒瑞雪期看 2 号小拱棚保温保苗、惊蛰率先绽放金黄花海；谷雨期尝试点击「🌬️ 春季放风降湿开关」，即时观察 2 号棚病害风险回落与长势恢复！',
    focusPlotHint: { plotIndex: 1, label: '聚焦 2号小拱棚设施田' },
    supportsVentilationToggle: { plotIndex: 1, label: '2号小拱棚 · 春季放风降湿' },
    teachingPreset: {
      crop: 'rapeseed' as CropType,
      label: '芸薹属油菜（设施园艺学）',
      subtitle: '寒露定植 → 小寒瑞雪保温 → 惊蛰拱棚促早开花 → 小满收获复盘',
      sowTermIndex: 16,
      harvestTermIndex: 7,
      termIndices: buildTermSequence(16, 7),
      durationDays: spanDays(16, 7),
      weatherControl: { mode: 'seasonal', tempOffset: -0.6, rainfallScale: 1.05, sunlightPct: 70 },
      seed: 33003,
      panicleUnit: '万角果/亩',
      grainUnit: '粒/角',
      conditions: HORTICULTURE_CONDITIONS,
      keyTerms: HORTICULTURE_KEY_TERMS,
    },
  },
];
