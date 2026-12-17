import { SOLAR_TERMS } from '../../engine/phenologyEngine';
import type { DayRecord, TrialConfig, WeatherControl } from '../../engine/trialEngine';
import type { CropType } from '../../types/simulation';

export interface FourPlotCondition {
  plotIndex: 0 | 1 | 2 | 3;
  name: string;
  shortName: string;
  color: string;
  badge: string;
  description: string;
  config: TrialConfig;
}

export interface KeySolarTermNote {
  termIndex: number;
  title: string;
  proverb: string;
  mechanism: string;
  compareTip: string;
}

export interface TeachingCropPreset {
  crop: CropType;
  label: string;
  subtitle: string;
  sowTermIndex: number;
  harvestTermIndex: number;
  termIndices: number[];
  durationDays: number;
  weatherControl: WeatherControl;
  seed: number;
  panicleUnit: string;
  grainUnit: string;
  conditions: [FourPlotCondition, FourPlotCondition, FourPlotCondition, FourPlotCondition];
  keyTerms: KeySolarTermNote[];
}

export interface PlotPrescriptionItem {
  plotIndex: number;
  plotName: string;
  color: string;
  level: 'normal' | 'warn' | 'danger';
  levelLabel: string;
  diagnosis: string;
  action: string;
}

export interface FarmingPrescription {
  solarTermName: string;
  headline: string;
  agronomyTip: string;
  items: PlotPrescriptionItem[];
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

export const TEACHING_CROP_PRESETS: Record<CropType, TeachingCropPreset> = {
  wheat: {
    crop: 'wheat',
    label: '冬小麦',
    subtitle: '寒露秋播 → 越冬春化 → 拔节抽穗 → 芒种收获（约 250 天）',
    sowTermIndex: 16, // 寒露
    harvestTermIndex: 8, // 芒种
    termIndices: buildTermSequence(16, 8),
    durationDays: spanDays(16, 8),
    weatherControl: { mode: 'seasonal', tempOffset: 0, rainfallScale: 1.0, sunlightPct: 74 },
    seed: 31001, // 与农学院冬小麦课例共用天气序列
    panicleUnit: '万穗/亩',
    grainUnit: '粒/穗',
    conditions: [
      {
        plotIndex: 0,
        name: '1号田 · 标准高产示范田',
        shortName: '标准示范',
        color: '#34d399',
        badge: '对照基准',
        description: '旱地高畦排水畅通 + 按需灌溉 + 均衡施肥（70%），越冬春化充分。',
        config: { crop: 'wheat', terrain: 'dryland', fertilizer: 70, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '标准示范田' },
      },
      {
        plotIndex: 1,
        name: '2号田 · 水田错配渍害田',
        shortName: '水田渍害',
        color: '#f87171',
        badge: '水旱错配',
        description: '旱粮冬小麦误种于积水水田，根系长期缺氧渍害，LAI 与有效穗数锐减。',
        config: { crop: 'wheat', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '水田渍害田' },
      },
      {
        plotIndex: 2,
        name: '3号田 · 过量施氮旺长田',
        shortName: '高氮旺长',
        color: '#fbbf24',
        badge: '过量施氮',
        description: '施肥量拉满（95%），冬前与拔节期冠层郁闭（LAI 偏高），谷雨抽穗期赤霉病风险飙升。',
        config: { crop: 'wheat', terrain: 'dryland', fertilizer: 95, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '高氮旺长田' },
      },
      {
        plotIndex: 3,
        name: '4号田 · 地膜滴灌增温田',
        shortName: '地膜滴灌',
        color: '#38bdf8',
        badge: '增温保墒',
        description: '地膜覆盖提升地温 +2.2℃ 并保墒，PVT 推进更快、抽穗提前，抗春旱能力强。',
        config: { crop: 'wheat', terrain: 'mulch', fertilizer: 72, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '地膜滴灌田' },
      },
    ],
    keyTerms: [
      {
        termIndex: 16,
        title: '寒露 · 适期秋播培育冬前壮苗',
        proverb: '寒露种麦最当时，错后一旬减一成',
        mechanism: '冬小麦生物学下限温度 Tb=3℃，寒露播种可利用冬前有效积温形成 3–5 个壮蘖，积累可溶性糖安全越冬。',
        compareTip: '观察 4 号田（地膜）出苗更快，而 2 号田（水田）土壤湿度过高已开始威胁根系透气。',
      },
      {
        termIndex: 23,
        title: '大寒 · 低温春化完成的关键节点',
        proverb: '冬天麦盖三层被，来年枕着馒头睡',
        mechanism: '冬性小麦在 0–5℃ 下需要 40–50 天，模型取 45 天完成春化（RVE→1.0），获得由营养生长转向拔节抽穗的生理资格。',
        compareTip: '检查四块田的春化完成事件，比较地膜增温后，符合条件的天数有何变化。',
      },
      {
        termIndex: 2,
        title: '惊蛰 · 返青拔节与有效穗数定型',
        proverb: '惊蛰麦起身，一刻值千金',
        mechanism: '气温回升推动 RTE 迅速增大，LAI 进入指数扩展期；此阶段的水肥供应直接决定单位面积有效穗数（万穗/亩）。',
        compareTip: '对比 3 号高氮田 LAI 快速冲高形成郁闭群体，2 号水田因渍害株矮叶稀。',
      },
      {
        termIndex: 5,
        title: '谷雨 · 抽穗扬花与赤霉病防控窗口',
        proverb: '谷雨麦挑旗，连阴防赤霉',
        mechanism: '抽穗扬花期遇连续降雨高湿（RH≥80%）会打开小麦赤霉病侵染窗口，直接造成瞎穗、穗粒数与千粒重双降。',
        compareTip: '重点关注 3 号高氮旺长田病害风险折线明显高于 1 号标准田，需立即执行药剂预防。',
      },
      {
        termIndex: 7,
        title: '小满 · 乳熟灌浆防干热风逼熟',
        proverb: '小满小满，麦粒渐满',
        mechanism: '光合产物高速向籽粒转运决定千粒重；若遇 ≥30℃ 低湿强光干热风，蒸腾过旺致叶片早衰、千粒重下滑。',
        compareTip: '观察 4 块田 LAI 曲线在灌浆期自然衰老回落的斜率差异，以及动态亩产拉开差距。',
      },
      {
        termIndex: 8,
        title: '芒种 · 完熟收获与产量三要素核算',
        proverb: '芒种忙忙割，颗粒归满仓',
        mechanism: '全生育期 PVT 达到 100%，干物质灌浆结束。最终产量由“万穗/亩 × 穗粒数 × 千粒重 ÷ 100”严格合成。',
        compareTip: '即将弹出「四田对照实验总结表」，对比 4 种农田条件下的三要素差异。',
      },
    ],
  },

  rice: {
    crop: 'rice',
    label: '水稻',
    subtitle: '芒种插秧 → 小暑够苗晒田 → 立秋抽穗 → 秋分收获（约 120 天）',
    sowTermIndex: 8, // 芒种
    harvestTermIndex: 15, // 秋分
    termIndices: buildTermSequence(8, 15),
    durationDays: spanDays(8, 15),
    weatherControl: { mode: 'seasonal', tempOffset: 0, rainfallScale: 1.0, sunlightPct: 80 },
    seed: 20262,
    panicleUnit: '万穗/亩',
    grainUnit: '粒/穗',
    conditions: [
      {
        plotIndex: 0,
        name: '1号田 · 标准水田（够苗晒田）',
        shortName: '标准晒田',
        color: '#34d399',
        badge: '高产示范',
        description: '浅水插秧、薄水分蘖、分蘖末期执行“够苗晒田”控蘖壮根，成穗率与抗病性最优。',
        config: { crop: 'rice', terrain: 'paddy', fertilizer: 70, irrigated: true, sunDryPaddy: true, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '标准晒田示范' },
      },
      {
        plotIndex: 1,
        name: '2号田 · 旱地缺水错配田',
        shortName: '旱地缺水',
        color: '#f87171',
        badge: '水旱错配',
        description: '喜湿水稻误种于排水快的旱地高畦且不灌溉，水分胁迫持续累积，穗小粒瘪。',
        config: { crop: 'rice', terrain: 'dryland', fertilizer: 65, irrigated: false, sunDryPaddy: false, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '旱地缺水田' },
      },
      {
        plotIndex: 2,
        name: '3号田 · 深水高氮不晒田',
        shortName: '高氮不晒田',
        color: '#fbbf24',
        badge: '旺长贪青',
        description: '施肥 95% 且全程深水不晒田，无效分蘖过多、冠层 LAI 过高，纹枯病/稻瘟病高发。',
        config: { crop: 'rice', terrain: 'paddy', fertilizer: 95, irrigated: true, sunDryPaddy: false, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '深水高氮不晒田' },
      },
      {
        plotIndex: 3,
        name: '4号田 · 地膜湿润节水田',
        shortName: '地膜节水',
        color: '#38bdf8',
        badge: '节水增温',
        description: '地膜覆盖节水栽培 + 按需补水，初期增温促早发，但中后期蓄水缓冲弱于水田。',
        config: { crop: 'rice', terrain: 'mulch', fertilizer: 72, irrigated: true, sunDryPaddy: false, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '地膜湿润田' },
      },
    ],
    keyTerms: [
      {
        termIndex: 8,
        title: '芒种 · 浅水插秧与寸水返青',
        proverb: '芒种忙忙栽，夏收连夏种',
        mechanism: '水稻下限温度 Tb=10℃，芒种气温 28–30℃ 接近最适温，水层热容量大可缓冲昼夜温差护苗返青。',
        compareTip: '1 号与 3 号水田迅速建立浅水层，2 号旱地土壤含水量偏低、缓苗明显吃力。',
      },
      {
        termIndex: 10,
        title: '小暑 · 够苗晒田（控蘖壮根核心机理）',
        proverb: '浅水勤灌，够苗晒田',
        mechanism: '分蘖末期排水搁田（土壤水分降至 62–70% FC），可抑制无效分蘖、促进根系下扎并显著降低纹枯病风险。',
        compareTip: '对比 1 号田（主动晒田，水分短暂回落但病害下降、成穗率升）与 3 号田（深水高氮不晒田，病害走高）。',
      },
      {
        termIndex: 12,
        title: '立秋 · 抽穗扬花与高温/水分敏感期',
        proverb: '立秋三场雨，秕稻变成米',
        mechanism: '抽穗扬花期是决定每穗实粒数的关键窗口，既需充足水分又忌 >37℃ 高温灼伤花粉。',
        compareTip: '此时 4 块田 LAI 接近峰值，观察 2 号旱地田因持续旱胁迫导致冠层明显稀疏。',
      },
      {
        termIndex: 14,
        title: '白露 · 灌浆结实防寒露风冷害',
        proverb: '白露白迷迷，秋分稻秀齐',
        mechanism: '若抽穗偏晚遭遇连续 3 天 ≤22℃ 寒露风将致颖花不育；正常早抽穗田块则趁昼夜温差加速淀粉积累。',
        compareTip: '观察 1 号与 4 号田千粒重稳步提升，3 号高氮田因后期病害与贪青导致灌浆受阻。',
      },
      {
        termIndex: 15,
        title: '秋分 · 蜡熟断水与颗粒归仓',
        proverb: '秋分秋收忙，稻金玉米黄',
        mechanism: '收前断水干田便于机械收获，综合结算有效穗数、穗粒数与千粒重。',
        compareTip: '推演完成！打开总结表验证“够苗晒田”相比“深水高氮不晒田”的增产机制。',
      },
    ],
  },

  rapeseed: {
    crop: 'rapeseed',
    label: '甘蓝型油菜',
    subtitle: '寒露育苗 → 越冬莲座 → 春分盛花 → 小满收获（约 235 天）',
    sowTermIndex: 16, // 寒露
    harvestTermIndex: 7, // 小满
    termIndices: buildTermSequence(16, 7),
    durationDays: spanDays(16, 7),
    weatherControl: { mode: 'seasonal', tempOffset: 0.2, rainfallScale: 1.05, sunlightPct: 70 },
    seed: 20263,
    panicleUnit: '万角果/亩',
    grainUnit: '粒/角',
    conditions: [
      {
        plotIndex: 0,
        name: '1号田 · 旱地高畦标准田',
        shortName: '高畦示范',
        color: '#34d399',
        badge: '高产示范',
        description: '深沟高畦沥水防渍 + 均衡肥水（70%），越冬壮苗，春分盛花角果饱满。',
        config: { crop: 'rapeseed', terrain: 'dryland', fertilizer: 70, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '高畦示范田' },
      },
      {
        plotIndex: 1,
        name: '2号田 · 水田渍害对照田',
        shortName: '水田渍害',
        color: '#f87171',
        badge: '渍害高发',
        description: '油菜直根系极怕积水，种在水田板块连遇春雨极易烂根并诱发菌核病。',
        config: { crop: 'rapeseed', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '水田渍害田' },
      },
      {
        plotIndex: 2,
        name: '3号田 · 偏施氮肥郁闭田',
        shortName: '高氮郁闭',
        color: '#fbbf24',
        badge: '旺长感病',
        description: '施肥 95% 致茎叶柔嫩郁闭，花期高湿下菌核病风险攀升、倒伏减产。',
        config: { crop: 'rapeseed', terrain: 'dryland', fertilizer: 95, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '高氮郁闭田' },
      },
      {
        plotIndex: 3,
        name: '4号田 · 小拱棚越冬保温田',
        shortName: '小拱棚',
        color: '#38bdf8',
        badge: '设施保温',
        description: '小拱棚增温 +6.5℃ 抵御严寒、花期大幅提前，但春季棚内高湿需注意通风防病。',
        config: { crop: 'rapeseed', terrain: 'greenhouse', fertilizer: 70, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '小拱棚设施田' },
      },
    ],
    keyTerms: [
      {
        termIndex: 16,
        title: '寒露 · 育苗移栽开盘壮根',
        proverb: '寒露种麦最当时，油菜移栽莫迟疑',
        mechanism: '油菜下限温度 Tb=4℃，秋播后迅速展开莲座叶，储备冬前光合产物。',
        compareTip: '4 号小拱棚增温显著，PVT 领先露地；2 号水田土壤过湿不利扎根。',
      },
      {
        termIndex: 1,
        title: '雨水 · 早春抽薹清沟沥水',
        proverb: '春雨贵如油，清沟防渍莫停留',
        mechanism: '春季降水增多，高畦厢沟排水决定油菜根系活力与有效分枝/角果数。',
        compareTip: '观察 2 号水田土壤水分持续高位并触发渍害扣分，1 号高畦保持适宜墒情。',
      },
      {
        termIndex: 3,
        title: '春分 · 盛花期与菌核病高危窗口',
        proverb: '春分油菜满田金，花期阴雨防菌核',
        mechanism: '盛花期是有效角果数与每角粒数形成关键期，高湿郁闭易诱发菌核病侵染花瓣与茎秆。',
        compareTip: '对比 3 号高氮郁闭田与 4 号密闭拱棚的病害风险上升，1 号标准田群体通风透光佳。',
      },
      {
        termIndex: 6,
        title: '立夏 · 长角果发育与籽粒充实',
        proverb: '立夏麦咧嘴，油菜结角籽',
        mechanism: '花谢后绿色角果皮自身承担主要光合功能，决定菜籽千粒重与含油率。',
        compareTip: '观察 LAI 回落后各田块的健康度保持与动态产量分化。',
      },
      {
        termIndex: 7,
        title: '小满 · 成熟收获与角果三要素核算',
        proverb: '小满动三车，菜籽入仓满',
        mechanism: '全生育期完成，按“万角果/亩 × 粒/角 × 千粒重 ÷ 100”核算最终菜籽亩产。',
        compareTip: '查看总结表，重点体会“清沟排水防渍害”和“合理施氮防菌核病”的增产价值。',
      },
    ],
  },

  maize: {
    crop: 'maize',
    label: '夏玉米',
    subtitle: '谷雨抢墒播种 → 夏至大喇叭口 → 立秋抽雄吐丝 → 处暑收获（约 135 天）',
    sowTermIndex: 5, // 谷雨
    harvestTermIndex: 13, // 处暑
    termIndices: buildTermSequence(5, 13),
    durationDays: spanDays(5, 13),
    weatherControl: { mode: 'seasonal', tempOffset: 0.5, rainfallScale: 0.9, sunlightPct: 84 },
    seed: 20264,
    panicleUnit: '万穗/亩',
    grainUnit: '粒/穗',
    conditions: [
      {
        plotIndex: 0,
        name: '1号田 · 旱地高畦水肥一体田',
        shortName: '标准水肥',
        color: '#34d399',
        badge: '高产示范',
        description: '旱地高畦 + 抽雄灌浆关键期按需灌溉 + 均衡施肥（75%），充分发挥 C4 高光效潜力。',
        config: { crop: 'maize', terrain: 'dryland', fertilizer: 75, irrigated: true, sowDoy: SOLAR_TERMS[5].dayOfYear, label: '标准水肥示范' },
      },
      {
        plotIndex: 1,
        name: '2号田 · 望天雨养“卡脖旱”田',
        shortName: '雨养缺水',
        color: '#f87171',
        badge: '伏旱胁迫',
        description: '旱地无灌溉设施，伏旱大暑—立秋抽雄吐丝期易遭“卡脖旱”，果穗秃尖缺粒严重。',
        config: { crop: 'maize', terrain: 'dryland', fertilizer: 70, irrigated: false, sowDoy: SOLAR_TERMS[5].dayOfYear, label: '雨养卡脖旱田' },
      },
      {
        plotIndex: 2,
        name: '3号田 · 低肥贫瘠对照田',
        shortName: '缺肥瘦田',
        color: '#fbbf24',
        badge: '养分不足',
        description: '仅施底肥 18%（严重缺氮），叶片发黄、LAI 始终低位徘徊，穗小粒轻。',
        config: { crop: 'maize', terrain: 'dryland', fertilizer: 18, irrigated: true, sowDoy: SOLAR_TERMS[5].dayOfYear, label: '低肥贫瘠田' },
      },
      {
        plotIndex: 3,
        name: '4号田 · 地膜滴灌高产田',
        shortName: '地膜滴灌',
        color: '#38bdf8',
        badge: '节水增产',
        description: '银黑地膜保墒增温 + 滴灌水肥一体化，苗齐苗壮、抵御伏旱高温表现优异。',
        config: { crop: 'maize', terrain: 'mulch', fertilizer: 78, irrigated: true, sowDoy: SOLAR_TERMS[5].dayOfYear, label: '地膜滴灌田' },
      },
    ],
    keyTerms: [
      {
        termIndex: 5,
        title: '谷雨 · 趁墒播种与三基点发芽',
        proverb: '谷雨前后，种瓜点豆',
        mechanism: '玉米发芽下限温度 Tb=9℃，谷雨地温稳定通过 15℃ 利于快速齐苗。',
        compareTip: '4 号地膜田提温保墒出苗最快；3 号低肥田苗期尚不明显，拔节后将迅速拉开差距。',
      },
      {
        termIndex: 9,
        title: '夏至 · 大喇叭口期高速展叶',
        proverb: '夏至玉米拔节欢，攻穗重肥莫迟延',
        mechanism: 'C4 高光效作物进入干物质与 LAI 爆发期，此时肥水供应决定果穗行数与潜在粒数。',
        compareTip: '观察 3 号低肥田 LAI 显著低于 1 号/4 号田；2 号雨养田土壤水分开始下行。',
      },
      {
        termIndex: 11,
        title: '大暑 · 伏旱高温与“卡脖旱”预警',
        proverb: '大暑连晴防伏旱，浇好抽雄救命水',
        mechanism: '抽雄吐丝前后需水占全生育期高峰（75–80% FC），遇高温缺水将导致花粉败育、吐丝受阻、秃尖缺粒。',
        compareTip: '重点观察 2 号雨养田土壤水分跌破警戒线，健康度与预估亩产明显下挫。',
      },
      {
        termIndex: 12,
        title: '立秋 · 吐丝授粉与籽粒建库',
        proverb: '立秋玉米灌浆忙，水肥跟上棒子长',
        mechanism: '授粉结实完成后转入灌浆期，充足绿叶面积（LAI）与适温保障高千粒重。',
        compareTip: '对比 1 号、4 号田维持高 LAI 与高健康度，2 号缺水田与 3 号缺肥田差距已定型。',
      },
      {
        termIndex: 13,
        title: '处暑 · 昼夜温差增重与成熟收获',
        proverb: '处暑满地黄，家家修廪仓',
        mechanism: '白天强光高光合、夜间凉爽低呼吸，加速淀粉干物质沉淀，核算最终三要素产量。',
        compareTip: '推演结束！在总结表中对比水、肥、地膜对夏玉米穗粒数与千粒重的量化贡献。',
      },
    ],
  },
  cotton: {
    crop: 'cotton',
    label: '棉花',
    subtitle: '谷雨播种 → 芒种现蕾 → 大暑花铃盛期 → 霜降吐絮收获（约 200 天）',
    sowTermIndex: 5,
    harvestTermIndex: 17,
    termIndices: buildTermSequence(5, 17),
    durationDays: spanDays(5, 17),
    weatherControl: { mode: 'seasonal', tempOffset: 0.3, rainfallScale: 0.95, sunlightPct: 80 },
    seed: 20265,
    panicleUnit: '万铃/亩',
    grainUnit: '克/铃',
    conditions: [
      { plotIndex: 0, name: '1号田 · 旱地标准棉田', shortName: '标准棉田', color: '#34d399', badge: '对照基准', description: '旱地高畦 + 花铃期按需灌溉 + 均衡施肥（72%），蕾铃脱落少、吐絮畅。', config: { crop: 'cotton', terrain: 'dryland', fertilizer: 72, irrigated: true, sowDoy: SOLAR_TERMS[5].dayOfYear, label: '标准棉田' } },
      { plotIndex: 1, name: '2号田 · 雨养无灌溉棉田', shortName: '雨养旱棉', color: '#f87171', badge: '伏旱胁迫', description: '花铃盛期正值需水高峰，伏旱落铃严重、铃小衣分低。', config: { crop: 'cotton', terrain: 'dryland', fertilizer: 70, irrigated: false, sowDoy: SOLAR_TERMS[5].dayOfYear, label: '雨养旱棉田' } },
      { plotIndex: 2, name: '3号田 · 水田错配烂铃田', shortName: '水田烂铃', color: '#fbbf24', badge: '水旱错配', description: '棉花最忌积水，高湿诱发烂铃与黄萎枯萎病，几乎绝收。', config: { crop: 'cotton', terrain: 'paddy', fertilizer: 68, irrigated: true, sowDoy: SOLAR_TERMS[5].dayOfYear, label: '水田错配田' } },
      { plotIndex: 3, name: '4号田 · 地膜早发高产田', shortName: '地膜早发', color: '#38bdf8', badge: '早发增产', description: '地膜增温保墒早发壮苗，伏桃多、霜前花比例高。', config: { crop: 'cotton', terrain: 'mulch', fertilizer: 75, irrigated: true, sowDoy: SOLAR_TERMS[5].dayOfYear, label: '地膜早发田' } },
    ],
    keyTerms: [
      { termIndex: 5, title: '谷雨 · 棉花播种三基点', proverb: '谷雨种棉花，不用问人家', mechanism: '棉花发芽下限 12℃，谷雨地温稳定通过是安全播期；地膜可提前 7-10 天。', compareTip: '4号地膜田出苗明显快于露地棉田。' },
      { termIndex: 11, title: '大暑 · 花铃盛期需水需肥双峰', proverb: '大暑棉花结铃忙，水肥双足铃大壳薄', mechanism: '花铃期是棉花需水需肥最高峰，伏旱或缺肥直接导致蕾铃大量脱落。', compareTip: '2号雨养田与3号水田田健康度大幅下滑；对比1号4号差异。' },
      { termIndex: 17, title: '霜降 · 吐絮收获与霜前花', proverb: '霜降拔棉柴，立冬收净棉', mechanism: '吐絮期需晴天干燥，早霜冻坏棉铃成霜后花品质锐减。', compareTip: '推演结束！对比管理模式对铃数与单铃重的量化贡献。' },
    ],
  },
  soybean: {
    crop: 'soybean',
    label: '大豆',
    subtitle: '芒种夏播 → 小暑开花 → 处暑结荚鼓粒 → 寒露收获（约 130 天）',
    sowTermIndex: 8,
    harvestTermIndex: 16,
    termIndices: buildTermSequence(8, 16),
    durationDays: spanDays(8, 16),
    weatherControl: { mode: 'seasonal', tempOffset: 0.2, rainfallScale: 1.0, sunlightPct: 78 },
    seed: 20266,
    panicleUnit: '万荚/亩',
    grainUnit: '粒/荚',
    conditions: [
      { plotIndex: 0, name: '1号田 · 旱地标准豆田', shortName: '标准豆田', color: '#34d399', badge: '对照基准', description: '旱地 + 开花鼓粒期按需灌溉 + 适量施肥（55%，大豆耐瘠忌高氮）。', config: { crop: 'soybean', terrain: 'dryland', fertilizer: 55, irrigated: true, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '标准豆田' } },
      { plotIndex: 1, name: '2号田 · 高氮徒长豆田', shortName: '高氮徒长', color: '#f87171', badge: '氮肥误区', description: '大豆根瘤固氮本不缺氮，高氮徒长倒伏、花荚脱落减产——经典教学反例。', config: { crop: 'soybean', terrain: 'dryland', fertilizer: 90, irrigated: true, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '高氮徒长田' } },
      { plotIndex: 2, name: '3号田 · 雨养望天豆田', shortName: '雨养缺水', color: '#fbbf24', badge: '鼓粒期干旱', description: '开花鼓粒期是大豆需水临界期，无灌溉遇伏秋旱瘪荚瘪粒增多。', config: { crop: 'soybean', terrain: 'dryland', fertilizer: 52, irrigated: false, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '雨养望天田' } },
      { plotIndex: 3, name: '4号田 · 水田错配渍害田', shortName: '水田渍害', color: '#38bdf8', badge: '水旱错配', description: '大豆苗期最怕田间积水，水田错配烂根死苗，根瘤无法形成。', config: { crop: 'soybean', terrain: 'paddy', fertilizer: 55, irrigated: true, sowDoy: SOLAR_TERMS[8].dayOfYear, label: '水田渍害田' } },
    ],
    keyTerms: [
      { termIndex: 8, title: '芒种 · 夏大豆抢墒播种', proverb: '芒种忙种，豆麦入垄', mechanism: '大豆发芽下限 8℃，夏播应抢早；根瘤菌随苗期建立固氮共生。', compareTip: '四田出苗差异不大——分化在开花鼓粒期。' },
      { termIndex: 13, title: '处暑 · 结荚鼓粒需水临界', proverb: '处暑豆荚鼓，缺水粒不圆', mechanism: '结荚鼓粒期需水量占全生育期 45% 以上，干旱造成落荚瘪粒。', compareTip: '3号雨养田与2号高氮田先后出问题；1号稳健。' },
      { termIndex: 16, title: '寒露 · 完熟收获', proverb: '寒露收豆，霜降收薯', mechanism: '叶片落尽豆荚干摇作响为完熟标志，迟收遇雨炸荚落粒。', compareTip: '推演结束！重点讨论：为什么大豆高氮反而减产。' },
    ],
  },
  eggplant: {
    crop: 'eggplant',
    label: '茄子',
    subtitle: '惊蛰棚内育苗 → 清明门茄坐果 → 夏秋持续采收 → 霜降拉秧（约 210 天）',
    sowTermIndex: 2,
    harvestTermIndex: 17,
    termIndices: buildTermSequence(2, 17),
    durationDays: spanDays(2, 17),
    weatherControl: { mode: 'seasonal', tempOffset: 0.2, rainfallScale: 1.0, sunlightPct: 76 },
    seed: 20267,
    panicleUnit: '果/株',
    grainUnit: '克/果',
    conditions: [
      { plotIndex: 0, name: '1号田 · 露地标准茄田', shortName: '露地标准', color: '#34d399', badge: '对照基准', description: '旱地 + 按需灌溉 + 均衡施肥（70%），门茄后对茄四门斗层层坐果。', config: { crop: 'eggplant', terrain: 'dryland', fertilizer: 70, irrigated: true, sowDoy: SOLAR_TERMS[2].dayOfYear, label: '露地标准田' } },
      { plotIndex: 1, name: '2号田 · 大棚保温早熟田', shortName: '大棚早熟', color: '#38bdf8', badge: '设施优势', description: '拱棚早春增温防倒春寒，提前定植提前上市，采收期显著延长。', config: { crop: 'eggplant', terrain: 'greenhouse', fertilizer: 72, irrigated: true, sowDoy: SOLAR_TERMS[2].dayOfYear, label: '大棚早熟田' } },
      { plotIndex: 2, name: '3号田 · 低肥弱棵茄田', shortName: '缺肥弱棵', color: '#fbbf24', badge: '养分不足', description: '茄子连续结果需肥量大，低肥植株矮小、果小畸形着色差。', config: { crop: 'eggplant', terrain: 'dryland', fertilizer: 22, irrigated: true, sowDoy: SOLAR_TERMS[2].dayOfYear, label: '低肥弱棵田' } },
      { plotIndex: 3, name: '4号田 · 水田错配绵疫田', shortName: '水田绵疫', color: '#f87171', badge: '高湿病害', description: '高湿诱发绵疫病（烂茄），水田错配加重病害流行落果烂果严重。', config: { crop: 'eggplant', terrain: 'paddy', fertilizer: 70, irrigated: true, sowDoy: SOLAR_TERMS[2].dayOfYear, label: '水田绵疫田' } },
    ],
    keyTerms: [
      { termIndex: 2, title: '惊蛰 · 棚内育苗的温度门槛', proverb: '惊蛰育苗忙，温度是硬杠', mechanism: '茄子发芽下限 12℃、幼苗需 20℃ 以上，早春露地无法定植——设施农业的意义。', compareTip: '2号大棚田发育进度全程领先露地田。' },
      { termIndex: 3, title: '清明 · 门茄坐果与分枝规律', proverb: '清明茄花紫，门茄压弯枝', mechanism: '茄子假二杈分枝：门茄→对茄→四门斗→八面风，层层几何级数结果。', compareTip: '观察大棚田与露地田进度差；3号弱棵田分枝少。' },
      { termIndex: 17, title: '霜降 · 拉秧与全季采收', proverb: '霜降拔茄秧，算账看产量', mechanism: '茄果类产量=采收次数×单果重，设施延长采收期是增效核心。', compareTip: '推演结束！对比设施与露地栽培全季产量差异。' },
    ],
  },
  tomato: {
    crop: 'tomato',
    label: '设施番茄',
    subtitle: '雨水棚内定植 → 春分搭架开花 → 谷雨坐果膨大 → 夏至红果采收（约 135 天）',
    sowTermIndex: 1, // 雨水
    harvestTermIndex: 9, // 夏至
    termIndices: buildTermSequence(1, 9),
    durationDays: spanDays(1, 9),
    weatherControl: { mode: 'seasonal', tempOffset: 0.4, rainfallScale: 1.1, sunlightPct: 74 },
    seed: 20268,
    panicleUnit: '万株/亩',
    grainUnit: '果/株',
    conditions: [
      { plotIndex: 0, name: '1号田 · 玻璃连栋智能温室', shortName: '玻璃连栋', color: '#34d399', badge: 'Venlo 智能', description: 'Venlo 三连跨玻璃幕墙 + 自动顶开窗通风排湿，透光均匀、坐果密、红果饱满、病险极低。', config: { crop: 'tomato', terrain: 'glass_greenhouse', fertilizer: 74, irrigated: true, ventilation: true, sowDoy: SOLAR_TERMS[1].dayOfYear, label: '玻璃连栋智能温室' } },
      { plotIndex: 1, name: '2号田 · 日光温室（未放风对照）', shortName: '日光温室', color: '#f87171', badge: '蓄热保温', description: '中国特色蓄热北墙 + 保温被冬季增温 +10.5℃；但升温后未及时放风排湿易闷棚诱发灰霉病。', config: { crop: 'tomato', terrain: 'solar_greenhouse', fertilizer: 86, irrigated: true, ventilation: false, sowDoy: SOLAR_TERMS[1].dayOfYear, label: '日光温室(未放风)' } },
      { plotIndex: 2, name: '3号田 · 小拱棚设施栽培', shortName: '小拱棚', color: '#38bdf8', badge: '简易设施', description: '简易镀锌拱架 + PO 膜，成本低且能防倒春寒，但保温与环境可控度弱于日光/连栋温室。', config: { crop: 'tomato', terrain: 'greenhouse', fertilizer: 72, irrigated: true, ventilation: true, sowDoy: SOLAR_TERMS[1].dayOfYear, label: '小拱棚设施田' } },
      { plotIndex: 3, name: '4号田 · 露地未覆膜对照田', shortName: '露地对照', color: '#fbbf24', badge: '倒春寒慢发', description: '早春雨水—惊蛰露地气温偏低，番茄低于 10℃ 生长停滞，成熟显著落后于三大设施。', config: { crop: 'tomato', terrain: 'dryland', fertilizer: 68, irrigated: true, sowDoy: SOLAR_TERMS[1].dayOfYear, label: '露地未覆膜田' } },
    ],
    keyTerms: [
      { termIndex: 1, title: '雨水 · 早春定植与 10℃ 温度门槛', proverb: '早春番茄抢早市，设施增温是关键', mechanism: '番茄生物学下限 Tb=10℃，雨水露地日均温仅 9℃；小拱棚 +6.5℃ 增温让棚内率先突破 15℃ 壮苗缓苗。', compareTip: '对比 1/2 号拱棚快速拔高搭架，4 号露地仍停留在矮小幼苗期。' },
      { termIndex: 4, title: '清明 · 搭架开花与花期控湿', proverb: '清明黄花开满架，控湿防灰莫大意', mechanism: '番茄开花坐果期最适 22–26℃；高湿闷棚易引发灰霉病烂花烂果。', compareTip: '1 号通风棚稳健坐果，2 号密闭高氮棚病害风险曲线迅速上扬。' },
      { termIndex: 9, title: '夏至 · 红果满架与设施效益复盘', proverb: '红果挂满吊蔓架，放风控温双丰收', mechanism: '按“株数 × 单株果数 × 单果重”结算鲜果产量，定量对比放风降湿与设施促早的价值。', compareTip: '推演结束！打开总结表对比 1 号通风拱棚 vs 2 号闷棚的减损收益。' },
    ],
  },
  strawberry: {
    crop: 'strawberry',
    label: '设施草莓',
    subtitle: '寒露高垄定植 → 大雪拱棚保温 → 立春白花盛开 → 清明红果采收（约 185 天）',
    sowTermIndex: 16, // 寒露
    harvestTermIndex: 4, // 清明
    termIndices: buildTermSequence(16, 4),
    durationDays: spanDays(16, 4),
    weatherControl: { mode: 'seasonal', tempOffset: 0.2, rainfallScale: 0.95, sunlightPct: 72 },
    seed: 20269,
    panicleUnit: '万株/亩',
    grainUnit: '果/株',
    conditions: [
      { plotIndex: 0, name: '1号田 · 日光温室严冬促早田', shortName: '日光温室', color: '#34d399', badge: '蓄热促早', description: '蓄热北墙 + 保温被增温 +10.5℃ 抵御严寒不休眠，配合春季放风控湿，冬季红果最早上市。', config: { crop: 'strawberry', terrain: 'solar_greenhouse', fertilizer: 72, irrigated: true, ventilation: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '日光温室促早' } },
      { plotIndex: 1, name: '2号田 · 玻璃连栋智能温室', shortName: '玻璃连栋', color: '#38bdf8', badge: 'Venlo 高产', description: '玻璃连栋温室采光均匀、顶开窗自动除湿，灰霉病极低，红果商品率最高。', config: { crop: 'strawberry', terrain: 'glass_greenhouse', fertilizer: 72, irrigated: true, ventilation: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '玻璃连栋温室' } },
      { plotIndex: 2, name: '3号田 · 地膜覆盖高垄田', shortName: '地膜高垄', color: '#fbbf24', badge: '护果保墒', description: '银黑地膜提地温 +2.2℃ 并防果贴泥，但严冬深寒期仍落后于日光/连栋温室。', config: { crop: 'strawberry', terrain: 'mulch', fertilizer: 70, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '地膜高垄田' } },
      { plotIndex: 3, name: '4号田 · 露地积水受冻灰霉田', shortName: '露地渍冻', color: '#f87171', badge: '烂根冻花', description: '无设施覆盖叠加低洼积水，严冬冻花烂根并诱发灰霉病，红果寥寥。', config: { crop: 'strawberry', terrain: 'paddy', fertilizer: 84, irrigated: true, sowDoy: SOLAR_TERMS[16].dayOfYear, label: '露地渍冻田' } },
    ],
    keyTerms: [
      { termIndex: 22, title: '小寒 · 严冬设施保温破休眠', proverb: '数九寒天草莓红，全靠拱棚锁正温', mechanism: '草莓下限温度 Tb=5℃，小寒露地跌破 0℃ 停长受冻；1 号小拱棚维持正积温持续现蕾开花。', compareTip: '看 3D 瑞雪背景：1 号拱棚内一片翠绿早花，3 号露地与 4 号水田明显矮黄。' },
      { termIndex: 0, title: '立春 · 洁白花期与蜂媒授粉', proverb: '立春草莓白花开，蜜蜂授粉果型正', mechanism: '花期最适 18–22℃，需通风降湿防灰霉烂花并配合传粉昆虫减少畸形果。', compareTip: '观察 1 号拱棚率先挂出鲜红草莓果，2 号地膜紧随其后。' },
      { termIndex: 4, title: '清明 · 盛果采收与三要素核算', proverb: '清明红莓满高垄，设施增效翻番红', mechanism: '统计单株果数与单果重，直观对比设施保温与排水防渍对经济效益的决定性影响。', compareTip: '打开总结表，对比 4 种栽培条件下的鲜果亩产差距！' },
    ],
  },
  cucumber: {
    crop: 'cucumber',
    label: '设施黄瓜',
    subtitle: '惊蛰定植引蔓 → 谷雨人字上架 → 小满开花结瓜 → 小暑盛瓜采收（约 128 天）',
    sowTermIndex: 2, // 惊蛰
    harvestTermIndex: 10, // 小暑
    termIndices: buildTermSequence(2, 10),
    durationDays: spanDays(2, 10),
    weatherControl: { mode: 'seasonal', tempOffset: 0.5, rainfallScale: 1.15, sunlightPct: 75 },
    seed: 20270,
    panicleUnit: '万株/亩',
    grainUnit: '瓜/株',
    conditions: [
      { plotIndex: 0, name: '1号田 · 玻璃连栋智能温室', shortName: '玻璃连栋', color: '#34d399', badge: '智能防霜霉', description: 'Venlo 玻璃连栋温室自带顶开窗自动除湿与滴灌水肥，黄瓜长势旺、霜霉病极轻。', config: { crop: 'cucumber', terrain: 'glass_greenhouse', fertilizer: 74, irrigated: true, ventilation: true, sowDoy: SOLAR_TERMS[2].dayOfYear, label: '玻璃连栋温室' } },
      { plotIndex: 1, name: '2号田 · 日光温室闷棚霜霉田', shortName: '日光闷棚', color: '#f87171', badge: '未放风霜霉', description: '日光温室偏施氮肥（94%）且春季不放风，高温高湿诱发黄瓜霜霉病早衰。', config: { crop: 'cucumber', terrain: 'solar_greenhouse', fertilizer: 94, irrigated: true, ventilation: false, sowDoy: SOLAR_TERMS[2].dayOfYear, label: '日光温室闷棚' } },
      { plotIndex: 2, name: '3号田 · 地膜滴灌高畦田', shortName: '地膜滴灌', color: '#38bdf8', badge: '稳健栽培', description: '地膜保墒防杂草 + 露地自然通风，霜霉病低，成熟略晚于设施温室。', config: { crop: 'cucumber', terrain: 'mulch', fertilizer: 72, irrigated: true, sowDoy: SOLAR_TERMS[2].dayOfYear, label: '地膜滴灌田' } },
      { plotIndex: 3, name: '4号田 · 旱地缺水化瓜田', shortName: '缺水化瓜', color: '#fbbf24', badge: '干旱胁迫', description: '黄瓜浅根需水极多（结瓜期 76–80%FC），无灌溉导致幼瓜“化瓜”脱落、瓜短畸形。', config: { crop: 'cucumber', terrain: 'dryland', fertilizer: 70, irrigated: false, sowDoy: SOLAR_TERMS[2].dayOfYear, label: '缺水化瓜田' } },
    ],
    keyTerms: [
      { termIndex: 2, title: '惊蛰 · 喜温定植与设施提温', proverb: '惊蛰棚里栽黄瓜，架起青藤早结瓜', mechanism: '黄瓜下限温度 Tb=11℃，小拱棚迅速提供 20℃ 以上适温促进根系与卷须上架。', compareTip: '观察 1/2 号拱棚迅速立起人字竹架攀援生长。' },
      { termIndex: 6, title: '立夏 · 结瓜盛期防“闷棚霜霉病”', proverb: '黄瓜怕干又怕闷，放风控湿莫放松', mechanism: '黄瓜霜霉病是设施瓜类头号病害，高温高湿叶面结露极易蔓延；通风排湿是农业防治核心。', compareTip: '对比 1 号通风棚与 2 号闷棚的病害曲线和 3D 叶片发黄倒伏差异！' },
      { termIndex: 10, title: '小暑 · 盛瓜采收与水肥效益核算', proverb: '脆绿长瓜挂满架，水肥通风定高产', mechanism: '综合结算单株结瓜数与单瓜重，对比通风防病与按需灌溉的增产贡献。', compareTip: '推演完成！打开总结表核对三要素鲜瓜产量。' },
    ],
  },
};

// ============================================================================
// 实时农事指导处方笺生成器：结合当前节气与 4 块田实时体检指标动态开方
// ============================================================================
export function buildFarmingPrescription(
  preset: TeachingCropPreset,
  currentTermIndex: number,
  records: Array<DayRecord | undefined>
): FarmingPrescription {
  const term = SOLAR_TERMS[currentTermIndex] ?? SOLAR_TERMS[0];
  const valid = records.filter((r): r is DayRecord => Boolean(r));
  const avgTemp = valid.length ? (valid.reduce((s, r) => s + r.tMean, 0) / valid.length).toFixed(1) : String(term.defaultTemp);
  const maxRisk = valid.length ? Math.max(...valid.map((r) => r.diseaseRisk)) : 10;

  let headline = `${term.name}农情正常 · 日均温约 ${avgTemp}℃`;
  if (maxRisk >= 62) {
    headline = `${term.name}病害预警 · 局部田块流行风险达 ${maxRisk}%`;
  } else if (valid.some((r) => r.waterStress >= 0.45)) {
    headline = `${term.name}水分胁迫预警 · 注意及时排灌调控`;
  } else if (preset.crop === 'rice' && currentTermIndex === 10) {
    headline = `${term.name}关键农事 · 水稻够苗晒田控蘖窗口`;
  } else if (preset.crop === 'wheat' && currentTermIndex === 5) {
    headline = `${term.name}关键农事 · 冬小麦抽穗扬花防赤霉病`;
  } else if (preset.crop === 'wheat' && currentTermIndex === 7) {
    headline = `${term.name}关键农事 · 灌浆期“一喷三防”抗干热风`;
  }

  const items: PlotPrescriptionItem[] = preset.conditions.map((cond, idx) => {
    const rec = records[idx];
    if (!rec) {
      return {
        plotIndex: idx,
        plotName: cond.shortName,
        color: cond.color,
        level: 'normal',
        levelLabel: '待播',
        diagnosis: '等待进入播种节气。',
        action: '做好整地、清沟与底肥筹备。',
      };
    }

    // 针对 4 块田各自当前指标精准诊断开方
    if (rec.sterile) {
      return {
        plotIndex: idx,
        plotName: cond.shortName,
        color: cond.color,
        level: 'danger',
        levelLabel: '灾害高危',
        diagnosis: `遭遇低温寒露风致颖花不育，健康 ${rec.health}。`,
        action: '立即灌深水护胎保温，叶面喷施磷酸二氢钾缓解冷害。',
      };
    }
    if (preset.crop !== 'rice' && rec.soilWaterPct >= 92) {
      return {
        plotIndex: idx,
        plotName: cond.shortName,
        color: cond.color,
        level: 'danger',
        levelLabel: '渍害高危',
        diagnosis: `土壤含水 ${rec.soilWaterPct}% 近饱和，根系缺氧，LAI 仅 ${rec.lai.toFixed(2)}。`,
        action: '紧急开挖“三沟”清沟沥水，改旱地高畦并中耕散墒透气。',
      };
    }
    if (rec.waterStress >= 0.4) {
      return {
        plotIndex: idx,
        plotName: cond.shortName,
        color: cond.color,
        level: 'danger',
        levelLabel: '干旱告警',
        diagnosis: `土壤含水降至 ${rec.soilWaterPct}%，水分胁迫 ${(rec.waterStress * 100).toFixed(0)}%。`,
        action: preset.crop === 'rice' ? '立即复水建立浅水层，缓解孕穗/抽穗旱害。' : '抢浇关键期救命水（滴灌/喷灌），防卡脖旱秃尖。',
      };
    }
    if (rec.diseaseRisk >= 58) {
      const diseaseAdvice =
        preset.crop === 'wheat'
          ? '抢在扬花初期喷施氰烯菌酯/戊唑醇防赤霉病，控氮降湿。'
          : preset.crop === 'rice'
          ? '立即排水搁田降低田间湿度，重点防治纹枯病与稻瘟病。'
          : preset.crop === 'rapeseed'
          ? '清沟排湿并喷施咪鲜胺/菌核净防控油菜菌核病。'
          : '加强通风降湿，及时防治叶斑病与穗腐病。';
      return {
        plotIndex: idx,
        plotName: cond.shortName,
        color: cond.color,
        level: 'warn',
        levelLabel: '病害预警',
        diagnosis: `群体 LAI=${rec.lai.toFixed(2)}，病害风险升至 ${rec.diseaseRisk}%。`,
        action: diseaseAdvice,
      };
    }
    if (preset.crop === 'rice' && rec.stage === 2 && cond.config.sunDryPaddy) {
      return {
        plotIndex: idx,
        plotName: cond.shortName,
        color: cond.color,
        level: 'normal',
        levelLabel: '晒田调控',
        diagnosis: `土壤水分控至 ${rec.soilWaterPct}%，群体稳健（LAI=${rec.lai.toFixed(2)}）。`,
        action: '继续执行“够苗晒田”至田面微裂、白根上翻后复水孕穗。',
      };
    }
    if (cond.config.fertilizer < 25) {
      return {
        plotIndex: idx,
        plotName: cond.shortName,
        color: cond.color,
        level: 'warn',
        levelLabel: '脱肥预警',
        diagnosis: `冠层偏弱（LAI=${rec.lai.toFixed(2)}），养分供给不足。`,
        action: '结合降雨或灌溉及时追施氮钾平衡肥，促苗转壮。',
      };
    }
    if (cond.config.terrain === 'greenhouse' && rec.tMean >= 26) {
      return {
        plotIndex: idx,
        plotName: cond.shortName,
        color: cond.color,
        level: 'warn',
        levelLabel: '棚温偏高',
        diagnosis: `棚内均温 ${rec.tMean}℃，湿度积聚易诱发病害。`,
        action: '中午及时揭膜通风降湿降温，避免高温灼花。',
      };
    }
    return {
      plotIndex: idx,
      plotName: cond.shortName,
      color: cond.color,
      level: 'normal',
      levelLabel: '长势优良',
      diagnosis: `PVT ${rec.pvt.toFixed(0)}% · LAI ${rec.lai.toFixed(2)} · 健康 ${rec.health}。`,
      action: '维持当前水肥节律，按节气巡田监测气象变化即可。',
    };
  });

  return {
    solarTermName: term.name,
    headline,
    agronomyTip: term.agronomyPrinciple,
    items,
  };
}
