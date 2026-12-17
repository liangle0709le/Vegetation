import { WHEAT, riceTemperatures } from './cultivars';
import {
  CropType,
  GrowthStage,
  PlotId,
  PlotState,
  PlotTerrainType,
  SimulationState,
  WeatherType,
  YieldComponents,
} from '../types/simulation';
import { AGRO_PROFILES } from './agronomyData';

export interface SolarTermInfo {
  index: number;
  name: string;
  season: '春' | '夏' | '秋' | '冬';
  dayOfYear: number;
  defaultTemp: number;
  defaultRainfall: number;
  defaultSunlight: number;
  defaultWeather: WeatherType;
  proverb: string;
  agronomyPrinciple: string;
}

export const SOLAR_TERMS: SolarTermInfo[] = [
  { index: 0, name: '立春', season: '春', dayOfYear: 35, defaultTemp: 6, defaultRainfall: 12, defaultSunlight: 55, defaultWeather: 'cloudy', proverb: '立春一年端，种地早盘算', agronomyPrinciple: '地温开始回升，冬小麦与冬油菜处于越冬末期，需关注“倒春寒”冻害并备耕追施返青肥。' },
  { index: 1, name: '雨水', season: '春', dayOfYear: 50, defaultTemp: 9, defaultRainfall: 24, defaultSunlight: 50, defaultWeather: 'rainy', proverb: '春雨贵如油，麦苗返青头', agronomyPrinciple: '降水增多、土壤解冻回墒，冬小麦结束半匍匐休眠进入返青期，油菜开启早春抽薹，需清沟沥水防渍害。' },
  { index: 2, name: '惊蛰', season: '春', dayOfYear: 65, defaultTemp: 12, defaultRainfall: 20, defaultSunlight: 62, defaultWeather: 'sunny', proverb: '惊蛰春雷响，农夫闲转忙', agronomyPrinciple: '日均温稳定通过 10°C 生物学下限，冬小麦进入起身拔节期；越冬害虫复苏，植保上需开展早春病虫基数防控。' },
  { index: 3, name: '春分', season: '春', dayOfYear: 80, defaultTemp: 15, defaultRainfall: 26, defaultSunlight: 70, defaultWeather: 'sunny', proverb: '春分麦起身，一刻值千金', agronomyPrinciple: '昼夜平分，光温同步上升。江南油菜进入灿烂盛花期（需防菌核病），冬小麦拔节孕穗需水肥高峰到来。' },
  { index: 4, name: '清明', season: '春', dayOfYear: 95, defaultTemp: 18, defaultRainfall: 32, defaultSunlight: 65, defaultWeather: 'rainy', proverb: '清明前后，种瓜点豆', agronomyPrinciple: '5~10cm 地温稳定在 12~15°C 以上，达到春玉米、大豆等喜温旱粮发芽三基点下限，早稻开始薄膜育秧。' },
  { index: 5, name: '谷雨', season: '春', dayOfYear: 110, defaultTemp: 21, defaultRainfall: 38, defaultSunlight: 68, defaultWeather: 'rainy', proverb: '雨生百谷，秧奔小满谷奔秋', agronomyPrinciple: '充沛春雨保障水稻秧田水分与冬小麦抽穗扬花；若遇连阴雨高温，需重点预防小麦赤霉病侵染花器。' },
  { index: 6, name: '立夏', season: '夏', dayOfYear: 126, defaultTemp: 24, defaultRainfall: 30, defaultSunlight: 78, defaultWeather: 'sunny', proverb: '立夏麦咧嘴，油菜结角籽', agronomyPrinciple: '生殖生长关键期：冬小麦进入灌浆初期，油菜盛花谢幕转为长角果发育期，春玉米进入拔节展叶期。' },
  { index: 7, name: '小满', season: '夏', dayOfYear: 141, defaultTemp: 27, defaultRainfall: 28, defaultSunlight: 82, defaultWeather: 'sunny', proverb: '小满小满，麦粒渐满', agronomyPrinciple: '籽粒乳熟灌浆期光合产物向穗部高速转运；北方及江淮需防“干热风”高温低湿逼熟导致千粒重下降。' },
  { index: 8, name: '芒种', season: '夏', dayOfYear: 157, defaultTemp: 29, defaultRainfall: 45, defaultSunlight: 75, defaultWeather: 'rainy', proverb: '芒种忙忙栽，夏收连夏种', agronomyPrinciple: '长江中下游最典型“稻麦两熟”农忙节点：有芒冬麦成熟抢收，水稻趁梅雨浅水插秧返青，夏玉米抢墒播种。' },
  { index: 9, name: '夏至', season: '夏', dayOfYear: 172, defaultTemp: 31, defaultRainfall: 52, defaultSunlight: 92, defaultWeather: 'sunny', proverb: '夏至日最长，稻田分蘖旺', agronomyPrinciple: '北半球白昼最长、太阳高度角最大。水稻处于有效分蘖盛期，C4 高光效作物玉米进入大喇叭口高速生长期。' },
  { index: 10, name: '小暑', season: '夏', dayOfYear: 188, defaultTemp: 34, defaultRainfall: 35, defaultSunlight: 90, defaultWeather: 'sunny', proverb: '小暑大暑，上蒸下煮；浅水勤灌够苗晒田', agronomyPrinciple: '高温高湿促进积温快速累积。水稻够苗后需及时排水“搁田/晒田”，控制无效分蘖、促进根系下扎防倒伏。' },
  { index: 11, name: '大暑', season: '夏', dayOfYear: 203, defaultTemp: 36, defaultRainfall: 20, defaultSunlight: 95, defaultWeather: 'drought', proverb: '大暑不暑，五谷不鼓；伏旱高温防热害', agronomyPrinciple: '全年有效积温峰值期，喜温水稻拔节孕穗；但若超过 35~38°C 生物学上限且缺水，玉米花粉败育、水稻易受热害。' },
  { index: 12, name: '立秋', season: '秋', dayOfYear: 219, defaultTemp: 32, defaultRainfall: 28, defaultSunlight: 85, defaultWeather: 'sunny', proverb: '立秋三场雨，秕稻变成米', agronomyPrinciple: '单季中稻进入抽穗扬花期，夏玉米处于吐丝灌浆关键期（“卡脖旱”极易导致果穗秃尖缺粒，需保证水肥）。' },
  { index: 13, name: '处暑', season: '秋', dayOfYear: 234, defaultTemp: 28, defaultRainfall: 22, defaultSunlight: 82, defaultWeather: 'sunny', proverb: '处暑满地黄，家家修廪仓', agronomyPrinciple: '昼夜温差拉大！白昼强光高光合、夜间低温低呼吸消耗，极利于水稻与玉米淀粉干物质积累，提高产量与品质。' },
  { index: 14, name: '白露', season: '秋', dayOfYear: 250, defaultTemp: 24, defaultRainfall: 18, defaultSunlight: 78, defaultWeather: 'sunny', proverb: '白露白迷迷，秋分稻秀齐', agronomyPrinciple: '晚稻抽穗扬花需防“寒露风”低温冷害（日均温低于 20°C 会导致颖花不育空壳），大棚或浅水护胎可保温御寒。' },
  { index: 15, name: '秋分', season: '秋', dayOfYear: 265, defaultTemp: 21, defaultRainfall: 16, defaultSunlight: 75, defaultWeather: 'sunny', proverb: '秋分秋收忙，稻金玉米黄', agronomyPrinciple: '水稻穗重低垂进入蜡熟至完熟期（需断水干田便于机械收获），玉米苞叶干枯松开露出金黄果穗，秋收丰稔。' },
  { index: 16, name: '寒露', season: '秋', dayOfYear: 281, defaultTemp: 17, defaultRainfall: 15, defaultSunlight: 68, defaultWeather: 'cloudy', proverb: '寒露种麦最当时，油菜移栽莫迟疑', agronomyPrinciple: '长江中下游秋播窗口开启：冬油菜育苗移栽，早茬冬小麦适期播种，利用冬前积温培育壮苗安全越冬。' },
  { index: 17, name: '霜降', season: '秋', dayOfYear: 296, defaultTemp: 13, defaultRainfall: 12, defaultSunlight: 64, defaultWeather: 'cloudy', proverb: '霜降见霜，米谷满仓；晚麦抓紧播下秧', agronomyPrinciple: '初霜出现，露地喜温作物（水稻、玉米）生育终结；冬小麦处于三叶出苗至冬前分蘖期，地膜覆盖可显著保墒增温。' },
  { index: 18, name: '立冬', season: '冬', dayOfYear: 311, defaultTemp: 9, defaultRainfall: 14, defaultSunlight: 55, defaultWeather: 'cloudy', proverb: '立冬补冬，麦菜扎根过寒冬', agronomyPrinciple: '冬小麦开始经历低温“春化作用（Vernalization，0~7°C 持续低温诱导成花）”，油菜展开宽大蜡质莲座叶盘抗寒。' },
  { index: 19, name: '小雪', season: '冬', dayOfYear: 326, defaultTemp: 5, defaultRainfall: 15, defaultSunlight: 48, defaultWeather: 'snowy', proverb: '小雪雪满天，来年必丰年', agronomyPrinciple: '地上部生长趋缓，养分向根茎回流积累可溶性糖提高抗冻性；现代设施小拱棚可维持棚内正积温开展反季节栽培。' },
  { index: 20, name: '大雪', season: '冬', dayOfYear: 341, defaultTemp: 2, defaultRainfall: 18, defaultSunlight: 42, defaultWeather: 'snowy', proverb: '冬天麦盖三层被，来年枕着馒头睡', agronomyPrinciple: '积雪导热率极低，如同保温层阻隔寒潮冻伤麦苗分蘖节；融雪化水补充冬春土壤墒情，并冻死部分越冬虫蛹。' },
  { index: 21, name: '冬至', season: '冬', dayOfYear: 356, defaultTemp: 0, defaultRainfall: 10, defaultSunlight: 45, defaultWeather: 'sunny', proverb: '冬至一阳生，腊肥施得勤', agronomyPrinciple: '北半球太阳高度角最低、斜影最长。冬麦油菜处于越冬休眠期，施用有机腊肥与壅土护根可防冻保苗。' },
  { index: 22, name: '小寒', season: '冬', dayOfYear: 6, defaultTemp: -2, defaultRainfall: 10, defaultSunlight: 46, defaultWeather: 'snowy', proverb: '小寒大寒，冻成一团；大棚防风紧压膜', agronomyPrinciple: '全年极端低温期，露地水稻/玉米无法存活，唯有耐寒冬小麦与甘蓝型油菜安全越冬；设施大棚需密闭保温。' },
  { index: 23, name: '大寒', season: '冬', dayOfYear: 20, defaultTemp: 1, defaultRainfall: 12, defaultSunlight: 50, defaultWeather: 'cloudy', proverb: '大寒到顶点，日后天渐暖', agronomyPrinciple: '冬小麦完成春化阶段生理转化，静待立春回暖拔节；农田水利开展冬修清淤，备战新一轮二十四节气农事循环。' },
];

export const CROP_METADATA: Record<
  CropType,
  {
    label: string;
    baseTemp: number;     // 生物学下限温度 (°C)
    optTemp: number;      // 最适生长温度 (°C)
    maxTemp: number;      // 高温热害阈值 (°C)
    frostLimit: number;   // 冻害受灾阈值 (°C)
    preferPaddy: boolean;
    baseYield: number;    // 标准亩产基准 (kg/亩)
    summary: string;
  }
> = {
  rice: {
    label: '水稻 (Rice)',
    ...riceTemperatures,
    frostLimit: 8,
    preferPaddy: true,
    baseYield: 650,
    summary: '有些稻种在旱地上，靠降雨获得水分。',
  },
  wheat: {
    label: '冬小麦 (冬性)',
    baseTemp: WHEAT.baseTemp,
    optTemp: 21,
    maxTemp: 31,
    frostLimit: -12,
    preferPaddy: false,
    baseYield: 520,
    summary: '小麦能适应多种土壤，在排水良好、不易被水淹的地块表现更好。',
  },
  rapeseed: {
    label: '甘蓝型油菜 (Rapeseed)',
    baseTemp: 4,
    optTemp: 17,
    maxTemp: 30,
    frostLimit: -6,
    preferPaddy: false,
    baseYield: 210,
    summary: '油菜有秋播和春播类型。观察叶片呈莲座状、出现花蕾和开花，能帮助判断生育期。',
  },
  maize: {
    label: '夏玉米 (Maize)',
    baseTemp: 10,
    optTemp: 27,
    maxTemp: 37,
    frostLimit: 6,
    preferPaddy: false,
    baseYield: 620,
    summary: '玉米植株较高，可能挡住其他作物的阳光。',
  },
  cotton: {
    label: '棉花 (Cotton)',
    baseTemp: 12,
    optTemp: 28,
    maxTemp: 38,
    frostLimit: 4,
    preferPaddy: false,
    baseYield: 250,
    summary: '陆地棉的棉铃里既有纤维，也有种子。',
  },
  soybean: {
    label: '大豆 (Soybean)',
    baseTemp: 8,
    optTemp: 25,
    maxTemp: 35,
    frostLimit: 2,
    preferPaddy: false,
    baseYield: 200,
    summary: '收毛豆要看豆粒是否饱满，收干豆则等豆荚在植株上成熟、干燥。',
  },
  eggplant: {
    label: '茄子 (Eggplant)',
    baseTemp: 12,
    optTemp: 26,
    maxTemp: 35,
    frostLimit: 4,
    preferPaddy: false,
    baseYield: 4000,
    summary: '茄子能长出多个分枝，果实有光泽，不同品种的颜色有差异。',
  },
  tomato: {
    label: '设施番茄 (Tomato)',
    baseTemp: 10,
    optTemp: 25,
    maxTemp: 35,
    frostLimit: 3,
    preferPaddy: false,
    baseYield: 4800,
    summary: '有些番茄长成灌木状，有些像藤蔓。支架可以帮助茎承受果实的重量。',
  },
  strawberry: {
    label: '设施草莓 (Strawberry)',
    baseTemp: 5,
    optTemp: 20,
    maxTemp: 30,
    frostLimit: -2,
    preferPaddy: false,
    baseYield: 1800,
    summary: '草莓会伸出细长的匍匐茎，匍匐茎能生根，长出新植株。',
  },
  cucumber: {
    label: '设施黄瓜 (Cucumber)',
    baseTemp: 11,
    optTemp: 26,
    maxTemp: 35,
    frostLimit: 4,
    preferPaddy: false,
    baseYield: 5200,
    summary: '黄瓜能用卷须攀爬，沿架子或铁丝网向上生长。',
  },
};

export const TERRAIN_METADATA: Record<
  PlotTerrainType,
  {
    label: string;
    tempBonus: number;
    moistureBonus: number;
    /** 透光率系数 (0.65 ~ 1.0)，影响设施内有效光照与光合产量 */
    lightTransmittance: number;
    /** 通风除湿能力 (0.4 ~ 1.0)，越高则高温高湿病害风险越低 */
    ventilationScore: number;
    /** 设施环境调控系数（影响健康度与产量品质） */
    envStability: number;
    desc: string;
  }
> = {
  paddy: {
    label: '水田板块 (浅水蓄水)',
    tempBonus: 0,
    moistureBonus: 35,
    lightTransmittance: 1.0,
    ventilationScore: 0.9,
    envStability: 1.0,
    desc: '有的稻田会在施肥前排水，施肥后再恢复水层。',
  },
  dryland: {
    label: '旱地高畦板块 (排水垄沟)',
    tempBonus: 0,
    moistureBonus: 0,
    lightTransmittance: 1.0,
    ventilationScore: 0.95,
    envStability: 1.0,
    desc: '大雨时，略微隆起的畦顶有助于减少表面积水。',
  },
  mulch: {
    label: '地膜滴灌板块 (增温保墒)',
    tempBonus: 2.2,
    moistureBonus: 18,
    lightTransmittance: 1.0,
    ventilationScore: 0.92,
    envStability: 1.04,
    desc: '地膜能减少土表水分蒸发。作物通过叶片散失的水分却可能增加。',
  },
  greenhouse: {
    label: '塑料大棚 (单跨卷膜拱棚)',
    tempBonus: 6.5,
    moistureBonus: 12,
    lightTransmittance: 0.78,
    ventilationScore: 0.42,
    envStability: 0.98,
    desc: '侧窗可以卷起开启，侧窗和顶窗的开合都会影响通风。',
  },
  solar_greenhouse: {
    label: '日光温室 (蓄热北墙+操作间)',
    tempBonus: 10.5,
    moistureBonus: 14,
    lightTransmittance: 0.85,
    ventilationScore: 0.52,
    envStability: 1.06,
    desc: '北墙能蓄热和放热。仅凭这面墙，不能判断严冬是否需要额外供暖。',
  },
  glass_greenhouse: {
    label: '玻璃连栋温室 (湿帘风机+顶开窗)',
    tempBonus: 9.0,
    moistureBonus: 12,
    lightTransmittance: 0.94,
    ventilationScore: 0.88,
    envStability: 1.12,
    desc: '文洛型温室的屋顶可以设置一长排连在一起的通风窗，帮助空气流通。',
  },
  multispan_film_greenhouse: {
    label: '连栋薄膜温室 (三跨圆拱膜)',
    tempBonus: 7.5,
    moistureBonus: 13,
    lightTransmittance: 0.82,
    ventilationScore: 0.60,
    envStability: 1.03,
    desc: '连栋温室可以采用相连的拱形屋顶，常见覆盖材料有塑料薄膜。',
  },
  pc_sheet_greenhouse: {
    label: 'PC阳光板温室 (中空聚碳酸酯)',
    tempBonus: 8.8,
    moistureBonus: 12,
    lightTransmittance: 0.84,
    ventilationScore: 0.76,
    envStability: 1.07,
    desc: '阳光板可以由两层聚碳酸酯制成。板材的透光数据只描述所测材料。',
  },
  sawtooth_greenhouse: {
    label: '锯齿形温室 (自然拔风排热)',
    tempBonus: 5.5,
    moistureBonus: 10,
    lightTransmittance: 0.81,
    ventilationScore: 0.95,
    envStability: 1.04,
    desc: '研究锯齿形温室自然通风时，可以比较不同的顶窗和侧窗开度，还要考虑室外风速。',
  },
  photovoltaic_greenhouse: {
    label: '光伏温室 (农光互补发电)',
    tempBonus: 7.2,
    moistureBonus: 11,
    lightTransmittance: 0.70,
    ventilationScore: 0.72,
    envStability: 0.93,
    desc: '有些农光互补项目在光伏板下方或板排之间种植作物，实际布局因地而异。',
  },
  geodesic_dome_greenhouse: {
    label: '穹顶温室 (测地线球壳生态)',
    tempBonus: 9.5,
    moistureBonus: 13,
    lightTransmittance: 0.91,
    ventilationScore: 0.82,
    envStability: 1.10,
    desc: '测地线穹顶近似半球形。沿着骨架看，可以找到一个个三角形。',
  },
};

// Teaching-model heat sums at the start of each stage, followed by the end of maturity.
export const STAGE_HEAT: Record<CropType, readonly [number, number, number, number, number, number]> = {
  rice: [0, 450, 1000, 1900, 2650, 3000],
  wheat: [0, 300, 800, 1400, 1850, 2150],
  rapeseed: [0, 320, 850, 1400, 1850, 2150],
  maize: [0, 400, 950, 1700, 2350, 2700],
  cotton: [0, 350, 900, 1600, 2300, 2700],
  soybean: [0, 250, 700, 1300, 1800, 2100],
  eggplant: [0, 400, 900, 1500, 2100, 2600],
  tomato: [0, 240, 580, 980, 1380, 1680],
  strawberry: [0, 160, 400, 680, 960, 1200],
  cucumber: [0, 200, 480, 820, 1180, 1450],
};

const TERMS_BY_DATE = [...SOLAR_TERMS].sort((a, b) => b.dayOfYear - a.dayOfYear);

export function setGrowthStage(crop: CropType, stage: GrowthStage, progress = 0) {
  const heat = STAGE_HEAT[crop];
  return {
    atlasPhase: undefined,
    growthStage: stage,
    stageProgress: progress,
    accumulatedTemp: Math.round((heat[stage] + (heat[stage + 1] - heat[stage]) * progress) * 10) / 10,
  };
}

// Seasonal presets select a representative stage and progress for each crop.
function seasonalDefaultStage(crop: CropType, solarIdx: number, effTemp: number): { stage: GrowthStage; progress: number } {
  if (crop === 'rice') {
    // 芒种(8)插秧 -> 夏至/小暑(9-10)分蘖 -> 大暑/立秋(11-12)拔节抽穗 -> 白露/秋分(14-15)成熟
    if (solarIdx >= 4 && solarIdx <= 7) return { stage: 0, progress: (solarIdx - 4) / 4 };
    if (solarIdx === 8 || solarIdx === 9) return { stage: 1, progress: solarIdx === 8 ? 0.45 : 0.85 };
    if (solarIdx === 10 || solarIdx === 11) return { stage: 2, progress: solarIdx === 10 ? 0.5 : 0.9 };
    if (solarIdx === 12 || solarIdx === 13) return { stage: 3, progress: solarIdx === 12 ? 0.5 : 0.9 };
    if (solarIdx >= 14 && solarIdx <= 16) return { stage: 4, progress: Math.min(1, 0.4 + (solarIdx - 14) * 0.3) };
    return effTemp >= 18 ? { stage: 1, progress: 0.5 } : { stage: 0, progress: 0.2 };
  }
  if (crop === 'wheat') {
    // 寒露/霜降(16-17)播种出苗 -> 立冬~大寒(18-23)越冬分蘖 -> 立春~惊蛰(0-2)返青拔节 -> 春分~谷雨(3-5)拔节抽穗 -> 立夏~芒种(6-8)灌浆金黄成熟
    if (solarIdx === 16 || solarIdx === 17) return { stage: 0, progress: solarIdx === 16 ? 0.4 : 0.85 };
    if (solarIdx >= 18 || solarIdx === 0) return { stage: 1, progress: 0.7 };
    if (solarIdx >= 1 && solarIdx <= 3) return { stage: 2, progress: (solarIdx) / 3.5 };
    if (solarIdx === 4 || solarIdx === 5) return { stage: 3, progress: solarIdx === 4 ? 0.55 : 0.9 };
    if (solarIdx >= 6 && solarIdx <= 8) return { stage: 4, progress: Math.min(1, 0.45 + (solarIdx - 6) * 0.28) };
    return { stage: 2, progress: 0.4 };
  }
  if (crop === 'rapeseed') {
    // 寒露(16)苗期 -> 立冬~小寒(18-22)冬前莲座叶盘 -> 立春/雨水(0-2)抽薹 -> 春分/清明(3-4)盛花金黄花海 -> 谷雨~小满(5-7)结长角果成熟
    if (solarIdx === 16 || solarIdx === 17) return { stage: 0, progress: 0.6 };
    if (solarIdx >= 18 || solarIdx === 0) return { stage: 1, progress: 0.75 };
    if (solarIdx === 1 || solarIdx === 2) return { stage: 2, progress: solarIdx === 1 ? 0.45 : 0.85 };
    if (solarIdx === 3 || solarIdx === 4) return { stage: 3, progress: solarIdx === 3 ? 0.75 : 0.95 };
    if (solarIdx >= 5 && solarIdx <= 7) return { stage: 4, progress: Math.min(1, 0.4 + (solarIdx - 5) * 0.3) };
    return { stage: 3, progress: 0.6 };
  }
  // maize: 清明/谷雨(4-5)出苗 -> 立夏/小满(6-7)拔节 -> 芒种~小暑(8-10)大喇叭口 -> 大暑/立秋(11-12)抽雄吐丝 -> 处暑~秋分(13-15)金黄果穗成熟
  if (solarIdx === 4 || solarIdx === 5) return { stage: 0, progress: 0.6 };
  if (solarIdx === 6 || solarIdx === 7) return { stage: 1, progress: 0.7 };
  if (solarIdx >= 8 && solarIdx <= 10) return { stage: 2, progress: (solarIdx - 7) / 3.2 };
  if (solarIdx === 11 || solarIdx === 12) return { stage: 3, progress: 0.8 };
  if (solarIdx >= 13 && solarIdx <= 16) return { stage: 4, progress: 0.9 };
  return effTemp >= 16 ? { stage: 2, progress: 0.5 } : { stage: 0, progress: 0.25 };
}

export function evaluateSimulation(
  base: Omit<SimulationState, 'plots'>,
  rawPlots: [PlotState, PlotState, PlotState, PlotState],
  autoStageBySolarTerm: boolean
): SimulationState {
  const plots = rawPlots.map((plot) => {
    if (!autoStageBySolarTerm) return plot;
    const effectiveTemp = base.temperature + TERRAIN_METADATA[plot.terrainType].tempBonus;
    const { stage, progress } = seasonalDefaultStage(plot.cropType, base.solarTermIndex, effectiveTemp);
    return { ...plot, ...setGrowthStage(plot.cropType, stage, progress) };
  });

  // Use the freshly evaluated stage so shading updates in the same interaction.
  const evaluatedPlots = plots.map((plot, idx) => {
    const meta = CROP_METADATA[plot.cropType];
    const terrain = TERRAIN_METADATA[plot.terrainType];
    const effTemp = base.temperature + terrain.tempBonus;

    // Soil moisture from rainfall + irrigation + terrain retention
    const rainFactor = base.weather === 'drought' ? base.rainfall * 0.3 : base.rainfall;
    const rawMoisture = Math.min(
      100,
      Math.max(
        8,
        Math.round(
          22 +
            rainFactor * 0.75 +
            (plot.irrigated ? 32 : 0) +
            terrain.moistureBonus -
            (base.weather === 'sunny' ? 10 : 0)
        )
      )
    );

    // Agronomic terrain mismatch check (水旱错配 / 渍害或旱害)
    const isFloodedPaddy = plot.terrainType === 'paddy' && (plot.irrigated || rawMoisture > 65);
    const dryCropInWater = !meta.preferPaddy && (isFloodedPaddy || (base.rainfall > 75 && plot.terrainType !== 'dryland'));
    const riceTooDry = meta.preferPaddy && plot.terrainType !== 'paddy' && rawMoisture < 62;
    const terrainMismatchWarning = dryCropInWater || riceTooDry;

    const southernPlot = plots[idx + 2];
    const tallMaize = plot.cropType === 'maize' && plot.growthStage >= 2;
    const isAnyGH = (t: PlotTerrainType) => t.includes('greenhouse');
    const shadingPenalty = Boolean(southernPlot && (
      isAnyGH(southernPlot.terrainType) ||
      (!tallMaize && southernPlot.cropType === 'maize' && southernPlot.growthStage >= 2)
    ));

    // Health score calculation (continuous temperature comfort + light transmittance + water/fertilizer/mismatch)
    const agro = AGRO_PROFILES[plot.cropType];
    const isGH = plot.terrainType.includes('greenhouse');
    // 锯齿/玻璃/穹顶等智能通风温室在夏季高温时具备降温缓冲能力
    const effectiveIndoorTemp = isGH && effTemp > 28
      ? effTemp - (terrain.ventilationScore - 0.35) * Math.min(6, effTemp - 26)
      : effTemp;

    let health = 94;
    // 1) 连续温差适宜度：偏离作物最适温越多，健康分越低（区分 +5.5℃ ~ +10.5℃ 不同温室！）
    const tempDev = Math.abs(effectiveIndoorTemp - agro.optTemp);
    if (tempDev > 3) {
      health -= Math.min(18, (tempDev - 3) * 1.15);
    }
    if (effectiveIndoorTemp < meta.frostLimit) {
      health -= Math.min(78, (meta.frostLimit - effectiveIndoorTemp) * 9.5);
    } else if (effectiveIndoorTemp > meta.maxTemp) {
      health -= Math.min(65, (effectiveIndoorTemp - meta.maxTemp) * 7.5);
    }
    // 2) 设施微气候环境稳定度与弱光遮荫响应（光伏板遮荫 vs 玻璃/穹顶高透光）
    if (isGH) {
      health += (terrain.envStability - 1.0) * 45;
      if (terrain.lightTransmittance < 0.75) {
        health -= (0.75 - terrain.lightTransmittance) * 90;
      }
    }
    if (terrainMismatchWarning) health -= 42;
    if (base.weather === 'drought' && !plot.irrigated && plot.terrainType !== 'mulch') health -= 34;
    if (shadingPenalty) health -= 14;
    if (plot.fertilizer < 20) health -= 15;
    if (plot.fertilizer > 88) health -= 12; // 氮肥过量徒长倒伏风险

    health = Math.max(5, Math.min(100, Math.round(health)));

    // Pest & disease risk (高温高湿 + 过量施氮 + 温室通风除湿能力连续分化)
    let pest = 12;
    if (effectiveIndoorTemp > 22 && rawMoisture > 72) pest += 24;
    if (isGH) {
      // 通风能力越差（如单跨塑料大棚 0.42）闷棚病害风险越高；锯齿形(0.95)/玻璃连栋(0.88)明显更低
      const humidityStagnation = Math.max(0, 1 - terrain.ventilationScore);
      const warmFactor = Math.max(0.35, Math.min(1.6, (effectiveIndoorTemp - 10) / 14));
      pest += humidityStagnation * 34 * warmFactor;
    }
    if (plot.fertilizer > 80) pest += 22;
    if (dryCropInWater) pest += 25;
    pest = Math.max(5, Math.min(98, Math.round(pest)));

    // CropGrow PVT / LAI / 产量构成三要素实时估算
    const heatMax = STAGE_HEAT[plot.cropType][5];
    const pvt = Math.min(100, Math.max(0, Math.round((plot.accumulatedTemp / heatMax) * 1000) / 10));
    const pvtFrac = pvt / 100;
    const laiCurve = pvtFrac <= 0.68
      ? 1 / (1 + Math.exp(-9.5 * (pvtFrac - 0.34)))
      : Math.max(0.35, 1 - Math.pow((pvtFrac - 0.68) / 0.42, 1.6) * 0.6);
    const fertLai = 0.72 + Math.min(100, plot.fertilizer) * 0.0048;
    const lightLaiFactor = isGH ? 0.82 + terrain.lightTransmittance * 0.24 : 1.0;
    const lai = Math.round(Math.max(0.1, agro.maxLai * laiCurve * fertLai * lightLaiFactor * (0.45 + (health / 100) * 0.55)) * 100) / 100;

    // Yield estimation & three components (穗数 × 穗粒数 × 千粒重 / 100 = kg/亩)
    const stageFactor = [0.15, 0.35, 0.65, 0.88, 1.0][plot.growthStage];
    const fertFactor = 0.72 + 0.36 * Math.sin((Math.min(95, plot.fertilizer) / 95) * (Math.PI * 0.65));
    const effectiveSunlight = base.sunlight * terrain.lightTransmittance;
    const sunFactor = shadingPenalty ? 0.80 : 0.72 + (effectiveSunlight / 100) * 0.33;
    const baseComp = agro.yieldBaseComponents;
    const overallScale = (health / 100) * fertFactor * sunFactor * terrain.envStability * (0.55 + 0.45 * stageFactor);
    const yieldComponents: YieldComponents = {
      paniclesPerMu: Math.round(baseComp.paniclesPerMu * Math.pow(overallScale, 0.4) * 100) / 100,
      grainsPerPanicle: Math.round(baseComp.grainsPerPanicle * Math.pow(overallScale, 0.35) * 10) / 10,
      thousandGrainWeight: Math.round(baseComp.thousandGrainWeight * Math.pow(overallScale, 0.25) * 10) / 10,
    };
    const yieldEst = Math.round((yieldComponents.paniclesPerMu * yieldComponents.grainsPerPanicle * yieldComponents.thousandGrainWeight) / 100);

    return {
      ...plot,
      soilMoisture: rawMoisture,
      pvt,
      lai,
      shadingPenalty,
      terrainMismatchWarning,
      healthScore: health,
      pestRisk: pest,
      estimatedYield: yieldEst,
      yieldComponents,
    };
  }) as [PlotState, PlotState, PlotState, PlotState];

  return {
    ...base,
    plots: evaluatedPlots,
  };
}

export function advanceSimulation(state: SimulationState, days: number): SimulationState {
  const { plots, ...environment } = state;
  const dayOfYear = ((state.dayOfYear - 1 + days) % 365) + 1;
  const term = TERMS_BY_DATE.find((entry) => entry.dayOfYear <= dayOfYear) ?? TERMS_BY_DATE[0];

  const advancedPlots = plots.map((plot) => {
    const crop = CROP_METADATA[plot.cropType];
    const temperature = state.temperature + TERRAIN_METADATA[plot.terrainType].tempBonus;
    // Growth slows again above the optimum and stops at the upper threshold.
    const dailyHeat = Math.max(0, Math.min(
      temperature - crop.baseTemp,
      (crop.optTemp - crop.baseTemp) * (crop.maxTemp - temperature) / (crop.maxTemp - crop.optTemp)
    ));
    const thresholds = STAGE_HEAT[plot.cropType];
    const accumulatedTemp = Math.min(thresholds[5], Math.round((plot.accumulatedTemp + days * dailyHeat) * 10) / 10);
    const stage = (thresholds.slice(1, 5).filter((threshold) => accumulatedTemp >= threshold).length) as GrowthStage;
    const stageProgress = (accumulatedTemp - thresholds[stage]) / (thresholds[stage + 1] - thresholds[stage]);

    return { ...plot, atlasPhase: undefined, accumulatedTemp, growthStage: stage, stageProgress };
  }) as SimulationState['plots'];

  return evaluateSimulation({
    ...environment,
    dayOfYear,
    solarTermIndex: term.index,
    solarTermName: term.name,
  }, advancedPlots, false);
}

export function createInitialSimulationState(): SimulationState {
  // Default showcase at 秋分 (index 15) or 芒种/处暑 with lush multi-crop display!
  const term = SOLAR_TERMS[15]; // 秋分 (Autumn Equinox — golden harvest showcase!)
  const base = {
    solarTermIndex: term.index,
    solarTermName: term.name,
    dayOfYear: term.dayOfYear,
    timeOfDay: 10.5, // Sunny morning (Sun hanging brightly in the sky!)
    temperature: term.defaultTemp,
    rainfall: term.defaultRainfall,
    sunlight: term.defaultSunlight,
    weather: term.defaultWeather,
  };

  const initialPlots: [PlotState, PlotState, PlotState, PlotState] = [
    {
      plotId: 0 as PlotId,
      plotName: '西北 1 号田 (NW)',
      terrainType: 'dryland',
      cropType: 'maize',
      irrigated: false,
      soilMoisture: 55,
      fertilizer: 68,
      ...setGrowthStage('maize', 4, 0.9),
      pvt: 95,
      lai: 3.4,
      shadingPenalty: false,
      terrainMismatchWarning: false,
      healthScore: 95,
      pestRisk: 18,
      estimatedYield: 610,
      yieldComponents: { paniclesPerMu: 0.44, grainsPerPanicle: 465, thousandGrainWeight: 298 },
    },
    {
      plotId: 1 as PlotId,
      plotName: '东北 2 号田 (NE)',
      terrainType: 'greenhouse',
      cropType: 'rapeseed',
      irrigated: true,
      soilMoisture: 64,
      fertilizer: 62,
      ...setGrowthStage('rapeseed', 3, 0.85),
      pvt: 82,
      lai: 4.1,
      shadingPenalty: false,
      terrainMismatchWarning: false,
      healthScore: 94,
      pestRisk: 22,
      estimatedYield: 205,
      yieldComponents: { paniclesPerMu: 276, grainsPerPanicle: 19.8, thousandGrainWeight: 3.7 },
    },
    {
      plotId: 2 as PlotId,
      plotName: '西南 3 号田 (SW)',
      terrainType: 'paddy',
      cropType: 'rice',
      irrigated: true,
      soilMoisture: 86,
      fertilizer: 70,
      ...setGrowthStage('rice', 4, 0.92),
      pvt: 96,
      lai: 4.2,
      shadingPenalty: false,
      terrainMismatchWarning: false,
      healthScore: 96,
      pestRisk: 16,
      estimatedYield: 645,
      yieldComponents: { paniclesPerMu: 21.6, grainsPerPanicle: 118, thousandGrainWeight: 25.3 },
    },
    {
      plotId: 3 as PlotId,
      plotName: '东南 4 号田 (SE)',
      terrainType: 'mulch',
      cropType: 'wheat',
      irrigated: false,
      soilMoisture: 58,
      fertilizer: 65,
      ...setGrowthStage('wheat', 4, 0.88),
      pvt: 94,
      lai: 3.6,
      shadingPenalty: false,
      terrainMismatchWarning: false,
      healthScore: 95,
      pestRisk: 14,
      estimatedYield: 515,
      yieldComponents: { paniclesPerMu: 40.2, grainsPerPanicle: 32, thousandGrainWeight: 40.0 },
    },
  ];

  return evaluateSimulation(base, initialPlots, false);
}
