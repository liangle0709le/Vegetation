// ============================================================================
// 农业气象灾害与生物灾害事件系统
// 按节气概率触发，含环境改写、作物损害评估与防御知识——服务教学演示。
// ============================================================================

export type DisasterType = 'sandstorm' | 'haze' | 'typhoon' | 'stormSurge' | 'earthquake' | 'locust';

export interface DisasterSpec {
  type: DisasterType;
  name: string;
  icon: string;
  /** 持续时间（模拟天数） */
  durationDays: number;
  /** 环境改写 */
  env: {
    sunlightMul?: number;   // 光照倍率
    tempAdd?: number;       // 温度修正
    rainfallSet?: number;   // 降雨量改写
    weatherOverride?: 'cloudy' | 'rainy';
  };
  /** 作物健康/产量冲击 */
  impact: {
    healthHit: number;          // 健康度直接扣减
    yieldMul: number;           // 产量倍率
    extraForTallCrops?: number; // 高秆作物（玉米/水稻抽穗期）额外扣减——台风倒伏
    greenhouseHit?: number;     // 设施大棚额外损害（地震/台风）
  };
  /** 各季节触发概率（每次进入该季节节气时 roll 一次） */
  seasonChance: { spring: number; summer: number; autumn: number; winter: number };
  /** 教学文案 */
  folklore: string;     // 农谚/民谚
  mechanism: string;    // 灾害机理
  defense: string;      // 农业防御措施
}

export const DISASTERS: Record<DisasterType, DisasterSpec> = {
  sandstorm: {
    type: 'sandstorm', name: '沙尘暴', icon: '🌪️',
    durationDays: 2,
    env: { sunlightMul: 0.35, tempAdd: -3, weatherOverride: 'cloudy' },
    impact: { healthHit: 12, yieldMul: 0.92 },
    seasonChance: { spring: 0.34, summer: 0.06, autumn: 0.08, winter: 0.10 },
    folklore: '「春风刮地皮，沙尘埋苗青」——北方春季冷锋过境常起沙。',
    mechanism: '冷锋大风卷起裸露地表沙尘，PM10 爆表遮蔽日光，幼苗叶片被沙粒打伤、磨蚀蜡质层，光合面积下降；沙尘覆盖叶片气孔阻碍蒸腾与气体交换。',
    defense: '农田防护林网削减风速 30-40%；留茬免耕覆盖固土；风后及时清水洗苗、补施叶面肥恢复光合。',
  },
  haze: {
    type: 'haze', name: '雾霾', icon: '🌫️',
    durationDays: 3,
    env: { sunlightMul: 0.5, weatherOverride: 'cloudy' },
    impact: { healthHit: 6, yieldMul: 0.96 },
    seasonChance: { spring: 0.08, summer: 0.03, autumn: 0.16, winter: 0.36 },
    folklore: '「十雾九晴」是辐射雾，而冬季静稳霾天则是污染累积。',
    mechanism: '静稳天气下污染物与水汽混合悬浮，散射遮挡光合有效辐射（PAR 可降 40-50%），设施作物弱光徒长；霾粒沉降水膜可诱发叶片病害。',
    defense: '设施大棚补光灯延长光周期；连霾后骤晴需逐步揭苫防萎蔫闪苗。',
  },
  typhoon: {
    type: 'typhoon', name: '台风', icon: '🌀',
    durationDays: 2,
    env: { rainfallSet: 95, sunlightMul: 0.15, tempAdd: -4, weatherOverride: 'rainy' },
    impact: { healthHit: 26, yieldMul: 0.72, extraForTallCrops: 18, greenhouseHit: 15 },
    seasonChance: { spring: 0.0, summer: 0.22, autumn: 0.20, winter: 0.0 },
    folklore: '「台风不过白露」——盛夏至初秋是台风登陆高产期。',
    mechanism: '狂风暴雨双重打击：≥10 级风使高秆作物倒伏（玉米抽穗期倒伏减产可达 30-50%），暴雨引发农田渍涝、根系缺氧窒息；台风外围下沉气流也常带来前奏高温。',
    defense: '台风前疏通沟渠降地下水位、玉米培土防倒；风后扶理植株洗叶、排涝晒田、补施速效氮防早衰。',
  },
  stormSurge: {
    type: 'stormSurge', name: '风暴潮', icon: '🌊',
    durationDays: 2,
    env: { rainfallSet: 80, sunlightMul: 0.3, weatherOverride: 'rainy' },
    impact: { healthHit: 30, yieldMul: 0.6 },
    seasonChance: { spring: 0.0, summer: 0.10, autumn: 0.10, winter: 0.02 },
    folklore: '「风潮一到，颗粒无报」——滨海农区最惧风助潮势倒灌农田。',
    mechanism: '强低压与大风推动海水向岸堆积，潮位暴涨倒灌入海河流与滨海农田，土壤盐渍化（Na⁺ 置换土壤胶体 Ca²⁺ 破坏团粒结构），作物遭受咸害与渍害双重胁迫。',
    defense: '海堤与防潮闸工程御潮；潮退后大水洗盐压碱、增施有机肥与石膏改良钠质土；选种耐盐品种（海水稻）。',
  },
  earthquake: {
    type: 'earthquake', name: '地震', icon: '🫨',
    durationDays: 1,
    env: {},
    impact: { healthHit: 8, yieldMul: 0.94, greenhouseHit: 30 },
    seasonChance: { spring: 0.04, summer: 0.04, autumn: 0.04, winter: 0.04 },
    folklore: '「震后防疫，抢收抢种」——地震本身不伤苗，伤的是设施与水利。',
    mechanism: '地震动直接摧毁大棚骨架与灌溉渠系，砂土液化使田块不均匀沉陷；次生滑坡堰塞可改变灌排格局。对露地作物直接损害小，但设施农业与农田基础设施损失巨大。',
    defense: '棚室选址避开活动断层与液化砂层；震后排查修复灌溉设施、防范余震滑坡；抢排积水防渍。',
  },
  locust: {
    type: 'locust', name: '蝗灾', icon: '🦗',
    durationDays: 3,
    env: { sunlightMul: 0.85 },
    impact: { healthHit: 34, yieldMul: 0.45 },
    seasonChance: { spring: 0.05, summer: 0.16, autumn: 0.14, winter: 0.0 },
    folklore: '「旱极而蝗」——大旱之后河滩裸露，蝗虫产卵成灾，史称"旱蝗并臻"。',
    mechanism: '东亚飞蝗群聚迁飞，成虫日食量相当于自身体重，蝗群过境可将叶片茎秆啃食殆尽；高密度群聚型蝗虫体内苯乙腈转化氢氰酸，天敌亦难克制。',
    defense: '「改治并举」：垦荒治水消灭蝗虫孳生地（湖滩河滩）；微孢子虫/绿僵菌生物防治；虫源地监测预警，低龄若虫期集中扑杀。',
  },
};

export interface ActiveDisaster {
  type: DisasterType;
  /** 剩余持续天数（模拟日） */
  remainingDays: number;
  /** 触发时的节气索引——用于展示 */
  triggeredAtTerm: string;
}

const SEASON_OF_MONTH = (month: number): 'spring' | 'summer' | 'autumn' | 'winter' =>
  month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter';

/** 进入新节气时 roll 灾害（每月一判，概率为 seasonChance/2 —— 每月约两个节气） */
export function rollDisaster(dayOfYear: number, rng: () => number = Math.random): DisasterType | null {
  const month = Math.floor((((dayOfYear - 1) % 365) + 15) / 30.4) + 1;
  const season = SEASON_OF_MONTH(Math.min(12, month));
  // 灾害互斥：一次只判定一个，按固定顺序轮询（概率独立缩放）
  for (const spec of Object.values(DISASTERS)) {
    if (rng() < spec.seasonChance[season] / 2) return spec.type;
  }
  return null;
}

/** 季节性天气 roll——冬季不再永远下雪：晴/多云/雪各有概率 */
export function rollWeatherForTerm(
  defaultWeather: string, season: 'spring' | 'summer' | 'autumn' | 'winter', rng: () => number = Math.random
): string {
  const r = rng();
  if (season === 'winter') {
    // 冬天：晴 42% / 多云 33% / 雪 25%（雪节气略增雪概率）
    const snowBias = defaultWeather === 'snowy' ? 0.12 : 0;
    if (r < 0.25 + snowBias) return 'snowy';
    if (r < 0.58 + snowBias) return 'cloudy';
    return 'sunny';
  }
  if (season === 'summer') {
    // 夏天：晴 55% / 多云 25% / 雨 20%
    if (r < 0.20) return 'rainy';
    if (r < 0.45) return 'cloudy';
    return 'sunny';
  }
  if (season === 'spring') {
    // 春天：晴 45% / 多云 30% / 雨 25%
    if (r < 0.25) return 'rainy';
    if (r < 0.55) return 'cloudy';
    return 'sunny';
  }
  // 秋天：晴 60% / 多云 25% / 雨 15%——秋高气爽
  if (r < 0.15) return 'rainy';
  if (r < 0.40) return 'cloudy';
  return 'sunny';
}

export function seasonOfDayOfYear(dayOfYear: number): 'spring' | 'summer' | 'autumn' | 'winter' {
  const month = Math.floor((((dayOfYear - 1) % 365) + 15) / 30.4) + 1;
  return SEASON_OF_MONTH(Math.min(12, month));
}
