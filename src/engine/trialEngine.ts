// ============================================================================
// 时间步进作物生长试验引擎（教学科研版）
// 逐日推进：积温驱动发育 + 土壤水分平衡 + 胁迫/病害过程，旧参数逐项核验中，不能作为实测数据发布。
// 与 phenologyEngine（自由探索模式的即时评估）互补：本引擎用于探究实验模式，
// 同样的输入必然得到同样的输出（可重复性——科学实验的基本要求）。
// ============================================================================

import { AGRO_PROFILES, TERRAIN_AGRO, CropAgroProfile } from './agronomyData';
import { diseasesOfCrop, pestsOfCrop, createDiseaseState, createInsectState, stepDisease, stepInsect, DayWeather as EpiWeather } from './bio/epidemiology';
import { SOLAR_TERMS } from './phenologyEngine';
import { componentEstimate } from './yieldArithmetic';
import type { YieldComponents } from '../types/simulation';

export type TrialCrop = keyof typeof AGRO_PROFILES;
export type TrialTerrain = keyof typeof TERRAIN_AGRO;

export interface TrialConfig {
  crop: TrialCrop;
  terrain: TrialTerrain;
  fertilizer: number;        // 0~100（相对施肥量）
  irrigated: boolean;        // 是否按需灌溉（保持土壤水分不低于需求的 75%）
  sowDoy: number;            // 播种年积日 1~365
  grainFillWeather?: { tempOffset: number; rainfallScale: number };
  sunDryPaddy?: boolean;     // 水稻分蘖末期是否执行“够苗晒田”调控 [13][36]
  bioControl?: boolean;      // 植保 IPM：是否保留农田天敌（瓢虫/草蛉/寄生蜂）压制害虫 [25][30]
  ventilation?: boolean;     // 设施园艺：春季升温(>22℃)是否开启拱棚放风降湿 [13]
  label?: string;
  // 组级天气修正：当"自变量"本身是气象因子时使用（如偏冷/偏暖年）。
  // 与实验级 WeatherControl 合并后生成该组专属天气序列。
  weatherOverride?: Partial<WeatherControl>;
}

// 天气控制：实验的"自变量"之一。锁定时全实验组共享同一天气序列（控制变量！）
export interface WeatherControl {
  mode: 'seasonal' | 'custom';
  tempOffset: number;        // 在节气气候平均值上叠加（℃）
  rainfallScale: number;     // 降水倍率 0~2
  sunlightPct: number;       // 0~100（custom 模式固定）
  fixedTemp?: number;        // custom 模式恒温（℃）
  fixedRainPerDay?: number;  // custom 模式固定每日降水 mm
}

export interface DayWeather {
  doy: number;
  tMean: number;
  tMin: number;
  tMax: number;
  rainMm: number;
  sunlightPct: number;
}

export interface TrialEvent {
  day: number;
  doy: number;
  type: 'stage' | 'frost' | 'heat' | 'cold-dew' | 'dry-hot-wind' | 'waterlog' | 'drought' | 'disease' | 'vernalization' | 'harvest' | 'info';
  message: string;
  refIds: number[];          // 关联文献编号，课堂可溯源
}

export interface DayRecord {
  day: number;
  doy: number;
  solarTerm: string;
  tMean: number;
  rainMm: number;
  gddDay: number;
  cumGdd: number;
  pvt: number;               // 0~100% 生理发育进度 (CropGrow PVT) [35][36]
  lai: number;               // 叶面积指数 (LAI, m²/m²) [35][36]
  stage: number;             // 0~4（锁定情况下会停滞）
  stageName: string;
  stageLocked: boolean;
  soilWaterPct: number;      // 占田间持水量 %
  waterStress: number;       // 0~1（0 无胁迫）
  tempStress: number;        // 0~1
  diseaseRisk: number;       // 0~100
  health: number;            // 0~100
  heightCm: number;          // 株高代理（logistic 生长）
  estimatedYieldNow: number; // 当日动态预估亩产 (kg/亩)
  sterile: boolean;          // 是否发生不育/绝收级灾害
}

export interface TrialResult {
  config: TrialConfig;
  records: DayRecord[];
  events: TrialEvent[];
  finalHealth: number;
  finalStage: number;
  finalPvt: number;          // 最终生理发育进度 0~100%
  maxLai: number;            // 全生育期峰值叶面积指数 LAI
  estimatedYield: number;    // kg/亩
  yieldComponents: YieldComponents; // 产量构成三要素（穗数/穗粒数/千粒重）[35][36]
  sunDried: boolean;         // 是否触发水稻晒田控蘖
  totalGdd: number;
  daysToHeading: number | null;   // stage 3 到达天数（积温法则验证的关键证据）
  vernalizedDays: number;
  verdict: string;           // 一句话总结，供学生参考对照
}

export const STAGE_NAMES = ['苗期(播种/出苗)', '营养生长期', '拔节/分蘖期', '抽穗/开花期', '灌浆成熟期'];
const STAGE_SHORT = ['出苗', '营养生长', '拔节分蘖', '抽穗开花', '灌浆成熟'];

// ---- 可复现伪随机（种子化，实验可重复）----
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- 节气气候基线：按年积日在节气默认值间线性插值 ----
function seasonalClimate(doy: number): { temp: number; rain: number; sun: number } {
  const pts = SOLAR_TERMS.map((t) => ({ doy: t.dayOfYear, temp: t.defaultTemp, rain: t.defaultRainfall, sun: t.defaultSunlight }));
  pts.sort((a, b) => a.doy - b.doy);
  // 处理跨年：找一个 <= doy 的最大点与下一个点
  let prevIdx = -1;
  for (let i = 0; i < pts.length; i++) if (pts[i].doy <= doy) prevIdx = i;
  if (prevIdx === -1) {
    // doy 在年初小寒(6)/大寒(20) 之前：用上一年大雪(341)/冬至(356)
    const prev = pts[pts.length - 2];
    const next = pts[0];
    const span = (next.doy + 365) - prev.doy;
    const f = Math.min(1, Math.max(0, ((doy + 365) - prev.doy) / span));
    return { temp: prev.temp + (next.temp - prev.temp) * f, rain: prev.rain + (next.rain - prev.rain) * f, sun: prev.sun + (next.sun - prev.sun) * f };
  }
  const prev = pts[prevIdx];
  const next = pts[(prevIdx + 1) % pts.length];
  const nextDoy = prevIdx === pts.length - 1 ? next.doy + 365 : next.doy;
  const span = Math.max(1, nextDoy - prev.doy);
  const f = Math.min(1, Math.max(0, (doy - prev.doy) / span));
  return { temp: prev.temp + (next.temp - prev.temp) * f, rain: prev.rain + (next.rain - prev.rain) * f, sun: prev.sun + (next.sun - prev.sun) * f };
}

function solarTermOf(doy: number): string {
  // 注意 SOLAR_TERMS 数组按节气索引排序而非年积日（小寒/大寒在年首却在数组尾部），
  // 必须显式按 dayOfYear 取不大于 doy 的最大者
  let best: (typeof SOLAR_TERMS)[number] | null = null;
  for (const t of SOLAR_TERMS) {
    if (t.dayOfYear <= doy && (!best || t.dayOfYear > best.dayOfYear)) best = t;
  }
  if (best) return best.name;
  return SOLAR_TERMS[21].name; // 年首冬至(356)之后
}

// ---- 生成逐日天气（同一 seed + 同一控制 => 完全相同的序列，实验可重复）----
export function generateWeatherSeries(startDoy: number, days: number, ctrl: WeatherControl, seed: number): DayWeather[] {
  const rnd = mulberry32(seed);
  const out: DayWeather[] = [];
  // 连续性天气过程：雨日有马尔可夫式成团性（更接近真实天气过程）
  let rainStreak = 0;
  for (let i = 0; i < days; i++) {
    const doy = ((startDoy + i - 1) % 365) + 1;
    if (ctrl.mode === 'custom') {
      const t = (ctrl.fixedTemp ?? 20) + (rnd() - 0.5) * 2;
      out.push({
        doy, tMean: t, tMin: t - 4 - rnd() * 2, tMax: t + 5 + rnd() * 2,
        rainMm: ctrl.fixedRainPerDay ?? 0, sunlightPct: ctrl.sunlightPct,
      });
      continue;
    }
    const clim = seasonalClimate(doy);
    const tMean = clim.temp + ctrl.tempOffset + (rnd() - 0.5) * 3.2;
    // clim.rain 视为"该节气下雨日的平均雨量(mm)"。雨日概率按节气干湿特征给 0.12~0.38，
    // 且有成团性（雨天后更易接续雨天）——这才接近真实天气过程。
    const rainProb = Math.min(0.5, (0.12 + clim.rain / 130) * ctrl.rainfallScale);
    let rainMm = 0;
    if (rainStreak > 0) {
      if (rnd() < 0.5) { rainMm = clim.rain * ctrl.rainfallScale * (0.4 + rnd()) * 0.55; rainStreak++; } else rainStreak = 0;
    } else if (rnd() < rainProb) {
      rainMm = clim.rain * ctrl.rainfallScale * (0.4 + rnd()) * 0.55;
      rainStreak = 1;
    }
    if (rainMm > 3) rainStreak = Math.max(rainStreak, 2);
    const sun = Math.max(5, Math.min(100, clim.sun + (rainMm > 2 ? -30 : 8) + (rnd() - 0.5) * 12));
    out.push({
      doy, tMean,
      tMin: tMean - 4.5 - rnd() * 2.5,
      tMax: tMean + 5.5 + rnd() * 3,
      rainMm: Math.round(rainMm * 10) / 10,
      sunlightPct: Math.round(sun),
    });
  }
  return out;
}

// ---- 参考蒸散 PET 简化估算（Hargreaves 思想 [12]：温度与辐射驱动）----
function petMm(tMean: number, tMax: number, tMin: number, sunlightPct: number): number {
  const rad = sunlightPct / 100;
  const base = 0.9 + rad * 3.4 + Math.max(0, tMean - 15) * 0.09 + Math.max(0, tMax - tMin - 8) * 0.06;
  return Math.max(0.6, base);
}

function stageClass(stage: number): 0 | 1 | 2 {
  return stage <= 1 ? 0 : stage <= 3 ? 1 : 2;
}

// 株高 logistic 代理（成熟株高：水稻100cm 小麦90 油菜150 玉米220 番茄120 草莓30 黄瓜130）
const MAX_HEIGHT: Record<string, number> = {
  rice: 100, wheat: 90, rapeseed: 150, maize: 220,
  cotton: 110, soybean: 70, eggplant: 80,
  tomato: 120, strawberry: 30, cucumber: 130,
  pear: 350, apple: 380, peach: 320,
};

// ---- CropGrow 相对热效应 RTE(T)：基于三基点温度的非线性响应 [9][35][36] ----
export function relativeThermalEffect(t: number, tb: number, topt: number, tmax: number): number {
  if (t <= tb || t >= tmax) return 0;
  if (t <= topt) {
    const x = (t - tb) / Math.max(1, topt - tb);
    return Math.sin((x * Math.PI) / 2);
  }
  const x = (tmax - t) / Math.max(1, tmax - topt);
  return Math.sin((x * Math.PI) / 2);
}

// ---- CropGrow 相对光周期效应 RPE(doy)：长江中下游约 32°N 昼长近似 [35][36] ----
export function relativePhotoperiodEffect(doy: number, type: 'short' | 'long' | 'neutral'): number {
  if (type === 'neutral') return 1.0;
  const dl = 12 + 2.2 * Math.sin((2 * Math.PI * (doy - 80)) / 365); // ~9.8h ~ 14.2h
  if (type === 'long') {
    // 长日照作物（冬小麦/油菜）：白昼越长发育越快
    return Math.max(0.72, Math.min(1.05, 0.72 + ((dl - 10) / 4.2) * 0.33));
  }
  // 短日照作物（水稻/玉米）：白昼缩短促进生殖转化
  return Math.max(0.75, Math.min(1.05, 1.05 - Math.max(0, dl - 11.5) * 0.09));
}

// ============================================================================
// 核心：逐日模拟
// ============================================================================
export function simulateTrial(
  config: TrialConfig,
  weather: DayWeather[],
  seed = 1
): TrialResult {
  const agro: CropAgroProfile = AGRO_PROFILES[config.crop];
  const terrain = TERRAIN_AGRO[config.terrain];
  const events: TrialEvent[] = [];
  const records: DayRecord[] = [];

  let cumGdd = 0;
  let cumPvtRaw = 0;
  let maxLai = 0;
  let stage = 0;
  let stageLocked = false;
  let vernDays = 0;
  let vernNotified = false;
  let sunDried = false;
  let sunDryNotified = false;
  let sunDryDays = 0;
  let ventNotified = false;
  let bioNotified = false;
  let scabPenalty = 0;          // 冬小麦赤霉病对穗粒数/千粒重的专项折减 [7]
  let dryHotPenalty = 0;        // 干热风对千粒重的专项折减 [6]
  let soilWater = 62 + terrain.moistureBonus * 0.4;
  let health = 92;
  let diseaseRisk = 10;
  let sterile = false;
  let coldStreak = 0;
  let dryHotStreak = 0;
  let waterlogDays = 0;
  let humidMemory = 0;
  let waterStressIntegral = 0;
  let heatFlowerPenalty = 0;
  let permanentDamage = 0;      // 灾害事件造成的不可逆损伤累积
  // 分类损伤计数：健康植株对病虫热害有基础抗性，同类损伤有累积上限，
  // 避免"压力→损伤→更弱→更多损伤"的非真实死亡螺旋
  const isEnclosedGH =
    config.terrain === 'greenhouse' ||
    config.terrain === 'solar_greenhouse' ||
    config.terrain === 'multispan_film_greenhouse';
  const isSmartGH =
    config.terrain === 'glass_greenhouse' ||
    config.terrain === 'pc_sheet_greenhouse' ||
    config.terrain === 'sawtooth_greenhouse' ||
    config.terrain === 'photovoltaic_greenhouse' ||
    config.terrain === 'geodesic_dome_greenhouse';
  const isWellManaged =
    (agro.preferPaddy ? config.terrain === 'paddy' : config.terrain !== 'paddy') &&
    config.fertilizer >= 45 &&
    config.fertilizer <= 82 &&
    (!isEnclosedGH || Boolean(config.ventilation));
  const dmgCap = {
    disease: isWellManaged ? 5 : 24,
    heat: config.irrigated ? 5 : 18,
    waterlog: 34,
    drought: 22,
    frost: config.terrain === 'mulch' ? 18 : 38,
  };
  const dmgAcc = { disease: 0, heat: 0, waterlog: 0, drought: 0, frost: 0 };
  const addDmg = (kind: keyof typeof dmgAcc, amount: number) => {
    const room = Math.max(0, dmgCap[kind] - dmgAcc[kind]);
    const a = Math.min(room, amount);
    dmgAcc[kind] += a;
    permanentDamage += a;
  };
  let diseaseOutbreakCooldown = false;
  let lastOutbreakDay = -99;
  let droughtStreak = 0;
  let lastWaterlogDamageDay = -99;
  let daysToHeading: number | null = null;
  const rnd = mulberry32(seed * 7919 + 13);

  // CropGrow 满生育期 PVT 参考基数（按最适日等效发育日标定）[35][36]
  const pvtTarget = Math.max(45, (agro.gddTotal / Math.max(8, agro.optTemp - agro.baseTemp)) * 0.92);

  // ── 病虫害库驱动：优先匹配以当前作物为核心寄主(hosts[0])的病害，避免跨作物病毒误报 ──
  const allCropDiseases = diseasesOfCrop(config.crop);
  const primaryDiseases = allCropDiseases.filter((d) => d.hosts[0] === config.crop);
  const selectedDiseases = (primaryDiseases.length > 0
    ? primaryDiseases
    : allCropDiseases.filter((d) => d.rhMin > 0 || d.wetHours > 0)
  ).slice(0, 3);
  const cropDiseases = selectedDiseases.map((d) => ({ spec: d, st: createDiseaseState(d.key) }));
  const cropPests = pestsOfCrop(config.crop).filter((pp) => pp.type === 'pest').slice(0, 2).map((pp) => ({ spec: pp, st: createInsectState(pp.key) }));
  const pestDamageCap = isWellManaged ? 3 : 14;
  let pestDamageAcc = 0;

  const needOf = (st: number) => agro.waterNeedPct[Math.min(4, st)];
  const kcOf = (st: number) => agro.kc[stageClass(st)];

  for (let day = 0; day < weather.length; day++) {
    // Keep the two arms on identical weather through vernalization and heading.
    const raw = weather[day];
    const stress = stage === 4 ? config.grainFillWeather : undefined;
    const w = stress ? {
      ...raw, tMean: raw.tMean + stress.tempOffset,
      tMax: raw.tMax + stress.tempOffset, tMin: raw.tMin + stress.tempOffset,
      rainMm: raw.rainMm * stress.rainfallScale,
    } : raw;
    const doy = w.doy;
    // ---- 1. 热时间与 CropGrow 生理发育时间 PVT（RTE × RPE × RVE）[1][9][35][36] ----
    // 设施温室春季放风降湿：塑料大棚/日光/连栋膜温室开启放风，或智能/锯齿温室自带通风降温
    const autoVent = isSmartGH || (isEnclosedGH && Boolean(config.ventilation));
    const activeTempBonus = autoVent && w.tMean > 18 ? 1.5 : terrain.tempBonus;
    if (isEnclosedGH && config.ventilation && w.tMean > 18 && !ventNotified) {
      ventNotified = true;
      events.push({ day, doy, type: 'info', message: `开启春季放风降湿：揭膜通风降低棚内高温高湿，有效阻断棚内病害蔓延 [13]`, refIds: [13] });
    }
    const effTmean = w.tMean + activeTempBonus;
    const effTmax = w.tMax + activeTempBonus;
    const effTmin = w.tMin + activeTempBonus;
    const cappedT = Math.min(effTmean, agro.maxTemp);
    const gddDay = Math.max(0, cappedT - agro.baseTemp);
    cumGdd += gddDay;

    // ---- 2. 春化作用（冬小麦必需低温阶段）[5][35] ----
    let rve = 1.0;
    if (agro.vernalization) {
      const v = agro.vernalization;
      if (effTmean >= v.tempMin && effTmean <= v.tempMax) {
        vernDays += 1;
      }
      rve = Math.min(1, 0.25 + 0.75 * (vernDays / v.daysRequired));
      if (!vernNotified && vernDays >= v.daysRequired) {
        vernNotified = true;
        events.push({ day, doy, type: 'vernalization', message: `春化完成：累计 ${vernDays} 天 ${v.tempMin}–${v.tempMax}℃ 低温，麦苗具备拔节抽穗的生理资格 [5][35]`, refIds: [5, 35] });
      }
    }

    const rte = relativeThermalEffect(effTmean, agro.baseTemp, agro.optTemp, agro.maxTemp);
    const rpe = relativePhotoperiodEffect(doy, agro.photoperiodType);
    const pvtDay = rte * rpe * rve;
    cumPvtRaw += pvtDay;
    const pvtPct = Math.min(100, Math.round((cumPvtRaw / pvtTarget) * 1000) / 10);

    // ---- 3. 发育阶段推进（积温/PVT 协同驱动；小麦未春化则锁定在分蘖前）[5][9][35] ----
    const frac = Math.min(1.05, (cumGdd / agro.gddTotal) * 0.65 + (cumPvtRaw / pvtTarget) * 0.35);
    let targetStage = 0;
    for (let s = 0; s < 5; s++) {
      const enterFrac = s === 0 ? 0 : (agro.stageGddFraction[s - 1] + agro.stageGddFraction[s]) / 2;
      if (frac >= enterFrac) targetStage = s;
    }
    targetStage = Math.min(4, targetStage);
    const needsVern = !!agro.vernalization && vernDays < (agro.vernalization?.daysRequired ?? 0);
    stageLocked = false;
    if (needsVern && targetStage >= 2) {
      targetStage = 1;
      stageLocked = true; // 未春化：停滞在营养生长，永远等不到拔节 [5]
    }
    if (targetStage !== stage) {
      stage = targetStage;
      events.push({
        day, doy, type: 'stage',
        message: `进入${STAGE_NAMES[stage]}（累计有效积温 ${Math.round(cumGdd)} ℃·d）[1]`,
        refIds: [1],
      });
      if (stage === 3 && daysToHeading === null) daysToHeading = day;
    }

    // ---- 4. 土壤水分平衡（简化水量平衡：100mm 有效水 = 100% 田间持水量）[12] ----
    const capMm = 100;
    let waterMm = (soilWater / 100) * capMm;
    waterMm += w.rainMm * terrain.retention;
    const pet = petMm(w.tMean, w.tMax, w.tMin, w.sunlightPct);
    const etc = pet * kcOf(stage);
    waterMm -= etc * (soilWater > 30 ? 1 : 0.55);
    if (config.irrigated) {
      // 水稻晒田机制：分蘖末期（stage 2 前期）若开启晒田，控水至 62~70% FC 抑制无效分蘖 [13][36]
      const inSunDryWindow = config.crop === 'rice' && stage === 2 && sunDryDays < 10 && (config.sunDryPaddy ?? config.fertilizer <= 82);
      if (inSunDryWindow) {
        sunDryDays++;
        sunDried = true;
        waterMm = Math.min(waterMm, capMm * 0.68);
        if (!sunDryNotified) {
          sunDryNotified = true;
          events.push({ day, doy, type: 'info', message: `执行“够苗晒田”控水搁田：抑制无效分蘖、促进根系下扎、提升成穗率并降低纹枯病风险 [13][36]`, refIds: [13, 36] });
        }
      } else {
        // 按需灌溉：低于需求的 75% 即补水至需求线；若误种水田板块且开闸灌溉，水层蓄水维持高湿近饱和 [13]
        const needMm = (needOf(stage) / 100) * capMm;
        if (config.terrain === 'paddy') {
          waterMm = Math.max(waterMm, capMm * (agro.preferPaddy ? 0.82 : 0.94));
        } else if (waterMm < needMm * 0.75) {
          waterMm = needMm;
        }
      }
    } else if (config.terrain === 'paddy' && agro.preferPaddy) {
      waterMm = Math.max(waterMm, capMm * 0.55);
    }
    // 自然排水：高于 85%FC 的部分按地形排走（旱地高畦/地膜厢沟排水畅通，水田蓄水几乎不排）[13]
    const excess = Math.max(0, waterMm - capMm * 0.85);
    waterMm -= excess * (config.terrain === 'paddy' ? 0.1 : config.terrain === 'dryland' ? 0.8 : 0.72);
    waterMm = Math.max(4, Math.min(capMm * 1.12, waterMm));
    if (waterMm > capMm) waterMm = capMm + (waterMm - capMm) * 0.25; // 超量部分径流排走
    soilWater = Math.round((waterMm / capMm) * 1000) / 10;

    // ---- 5. 水分胁迫 [12][8] ----
    const need = needOf(stage);
    let waterStress = 0;
    if (soilWater < need * 0.7) {
      waterStress = Math.min(1, (need * 0.7 - soilWater) / (need * 0.7));
    }
    // 水涝渍害：旱作物误种水田或排水不畅导致土壤长期近饱和连续 3 天起 [13]
    const waterlogThresh = config.terrain === 'paddy' ? 86 : 98;
    if (!agro.preferPaddy && soilWater > waterlogThresh) {
      waterlogDays++;
      if (waterlogDays === 3) {
        events.push({ day, doy, type: 'waterlog', message: `连续 3 天土壤近饱和：${agro.label}根系缺氧渍害，吸水吸肥受阻 [13]`, refIds: [13] });
      }
      if (waterlogDays >= 3) {
        waterStress = Math.min(1, waterStress + 0.35);
        if (day - lastWaterlogDamageDay > 4) {
          addDmg('waterlog', 8);
          lastWaterlogDamageDay = day;
        }
      }
    } else waterlogDays = 0;
    // 水稻离开水田的旱胁迫
    if (agro.preferPaddy && config.terrain !== 'paddy' && soilWater < 55) {
      waterStress = Math.min(1, waterStress + 0.45);
    }
    waterStressIntegral += waterStress;
    if (waterStress > 0.55 && rnd() < 0.3) {
      events.push({ day, doy, type: 'drought', message: `土壤水分降至 ${Math.round(soilWater)}%（需求 ${need}%）：蒸腾受抑、光合下降 [12]`, refIds: [12] });
    }

    // ---- 6. 温度胁迫与灾害事件 ----
    let tempStress = 0;
    // 冻害：极端低温低于霜冻阈值；耐寒越冬作物（冬小麦/油菜）在休眠期(stage<=1)抗冻力更强，仅严重寒潮造成轻中度冻伤 [1]
    const effFrostLimit = agro.frostLimit - (stage <= 1 && agro.frostLimit < 0 ? 2.5 : 0);
    if (effTmin < effFrostLimit) {
      const sev = Math.min(1, (effFrostLimit - effTmin) / 8);
      tempStress = Math.max(tempStress, sev * 0.6);
      addDmg('frost', 3 + sev * 9);
      events.push({ day, doy, type: 'frost', message: `霜冻！最低温 ${effTmin.toFixed(1)}℃ 低于${agro.label}冻害阈值 ${agro.frostLimit}℃ [1]`, refIds: [1] });
    }
    // 午后高温热害：灌水充分的冠层蒸腾降温约 2.5℃，仅极端超限时造成不可逆热害 [2]
    const canopyTmax = effTmax - (soilWater >= 55 ? 2.5 : 0);
    if (canopyTmax > agro.maxTemp + 2.5) {
      tempStress = Math.max(tempStress, 0.35);
      addDmg('heat', 0.4 + Math.min(1.0, (canopyTmax - (agro.maxTemp + 2.5)) * 0.15));
      if (stage === 3) {
        heatFlowerPenalty += 0.035;
        if (rnd() < 0.4) events.push({ day, doy, type: 'heat', message: `高温 ${effTmax.toFixed(1)}℃ 超过生物学上限 ${agro.maxTemp}℃：花期花粉活力受损 [2]`, refIds: [2] });
      }
    }
    // 寒露风：水稻抽穗扬花期连续 3 天日均温 ≤22℃ [3][4]
    if (agro.coldDewWind && stage === 3) {
      if (effTmean <= agro.coldDewWind.tempThreshold) {
        coldStreak++;
        if (coldStreak === agro.coldDewWind.consecutiveDays) {
          sterile = true;
          addDmg('frost', 22);
          events.push({ day, doy, type: 'cold-dew', message: `寒露风！连续 ${coldStreak} 天日均温 ≤${agro.coldDewWind.tempThreshold}℃：颖花不育、空壳率大增 [3][4]`, refIds: [3, 4] });
        }
      } else coldStreak = 0;
    }
    // 干热风：小麦灌浆期高温低湿（Tmax≥33℃ + 无雨强光）；充分灌溉可大幅缓解“青枯逼熟” [6]
    if (config.crop === 'wheat' && stage === 4) {
      const dryHot = w.tMax >= 33 && w.rainMm < 1 && w.sunlightPct > 76 && (!config.irrigated || soilWater < 52);
      if (dryHot) {
        dryHotStreak++;
        if (dryHotStreak === 2) {
          addDmg('heat', 9);
          heatFlowerPenalty += 0.08;
          dryHotPenalty = Math.min(0.24, dryHotPenalty + 0.08);
          events.push({ day, doy, type: 'dry-hot-wind', message: `干热风：最高气温 ${w.tMax.toFixed(1)}℃ + 低湿缺水，蒸腾过旺"青枯逼熟"、千粒重下降 [6]`, refIds: [6] });
        }
      } else dryHotStreak = 0;
    }

    // ---- 7. 病害压力（气象型病害：高湿记忆 + 敏感生育期）[7] ----
    // 高湿记忆看"大气高湿"（降水/连阴雨），水田蓄水不算病害湿度——否则水稻永远泡在病害里 [7]
    const humidDay = w.rainMm >= 3 || (!agro.preferPaddy && soilWater > 90);
    humidMemory = Math.max(0, humidMemory * 0.72 + (humidDay ? 1 : 0));
    const sensitiveStage = stage === 3 || (config.crop === 'wheat' && stage === 4);
    const fertLush = config.fertilizer > 80 ? 1.35 : config.fertilizer > 55 ? 1.0 : 0.8;
    const sunDryDiseaseBonus = config.crop === 'rice' && sunDried ? -10 : 0;
    const greenhouseHumidityPenalty =
      isEnclosedGH && effTmean > 22
        ? config.ventilation
          ? 2
          : 22
        : isSmartGH && config.terrain !== 'sawtooth_greenhouse' && effTmean > 26
        ? 4
        : 0;
    let targetRisk = Math.max(5, 8 + humidMemory * 15 * fertLush + (sensitiveStage ? 12 : 0) + greenhouseHumidityPenalty + sunDryDiseaseBonus);
    if (config.crop === 'wheat' && stage === 3 && humidMemory >= 1.5) {
      targetRisk += 22; // 抽穗扬花期连阴雨：赤霉病流行窗口 [7]
      scabPenalty = Math.min(0.28, scabPenalty + 0.035 * fertLush);
      if (rnd() < 0.25) events.push({ day, doy, type: 'disease', message: `抽穗扬花期连续阴雨高湿：小麦赤霉病侵染窗口开启（RH≥80%日数为主控因子），穗粒数与千粒重受损 [7]`, refIds: [7] });
    }
    targetRisk = Math.min(96, targetRisk);
    diseaseRisk = diseaseRisk + (targetRisk - diseaseRisk) * 0.25;
    // 病害暴发是一次性事件：流行风险越线即造成不可逆损伤，随后进入"已发生"冷却 [7]
    if (diseaseRisk > 68 && !diseaseOutbreakCooldown && day - lastOutbreakDay > 15) {
      diseaseOutbreakCooldown = true;
      lastOutbreakDay = day;
      addDmg('disease', 11);
      events.push({ day, doy, type: 'disease', message: `病害暴发！连续高湿诱发流行性病斑，光合面积受损 [7]`, refIds: [7] });
    }
    if (diseaseRisk < 38) diseaseOutbreakCooldown = false;

    // ---- 7b. 具体病虫害（库驱动，事件级溯源）[15-34] ----
    const rhEst = Math.max(35, Math.min(98, 42 + (w.rainMm > 0.5 ? 30 + Math.min(20, w.rainMm * 1.5) : 0) + (100 - w.sunlightPct) * 0.18 + humidMemory * 9));
    const epiW: EpiWeather = { tMean: effTmean, tMax: effTmax, tMin: effTmin, rainMm: w.rainMm, rainHours: w.rainMm > 0.5 ? Math.min(14, w.rainMm * 0.55) : 0, sunlightPct: w.sunlightPct, rhPct: rhEst };
    for (const cd of cropDiseases) {
      const r = stepDisease(cd.st, cd.spec, epiW, stage, day);
      if (r.outbreak) {
        const vulnScale = isWellManaged ? 0.35 : 1.0;
        addDmg('disease', (4 + cd.spec.yieldLossPct * 0.07) * vulnScale);
        events.push({
          day, doy, type: 'disease',
          message: `${cd.spec.name}（${cd.spec.latin}）发病：${cd.spec.symptoms.split('，')[0]}。适温${cd.spec.temp[1]}℃/RH≥${cd.spec.rhMin}%条件满足，病情指数${Math.round(r.severity)} [${cd.spec.citeKeys.join('][')}]`,
          refIds: cd.spec.citeKeys,
        });
      }
    }
    for (const cp of cropPests) {
      const month = ((doy - 1) / 30.4) + 1;
      const inSeason = cp.spec.peakMonths.split(',').some((part) => {
        const [x, y] = part.split('-').map(Number);
        return x && y ? (x <= y ? month >= x - 1 && month <= y + 0.5 : month >= x - 1 || month <= y + 0.5) : false;
      });
      const hostOk = stage >= 1 && inSeason;
      const r = stepInsect(cp.st, cp.spec, epiW, true, hostOk, day);
      // 生态天敌控害（IPM）：保留瓢虫/蜘蛛/寄生蜂压制害虫种群增殖 [25][30]
      if (config.bioControl && cp.st.population > 12) {
        cp.st.population = Math.max(8, cp.st.population * 0.82);
        if (!bioNotified) {
          bioNotified = true;
          events.push({ day, doy, type: 'info', message: `生态天敌控害生效：农田天敌（瓢虫/草蛉/寄生蜂）有效压制${cp.spec.name}种群暴发 [25][30]`, refIds: [25, 30] });
        }
      }
      if (r.event && cp.spec.metamorphosis !== 'arachnid') events.push({ day, doy, type: 'info', message: `虫情：${r.event}（${cp.spec.latin}，${cp.spec.metamorphosis === 'complete' ? '完全变态' : '不完全变态'}）[${cp.spec.citeKeys.join('][')}]`, refIds: cp.spec.citeKeys });
      if (r.damage > 0.55 && day % 9 === 0) {
        const room = Math.max(0, pestDamageCap - pestDamageAcc);
        const bioCut = config.bioControl ? 0.25 : 1.0;
        const a2 = Math.min(room, (2 + cp.st.population * 0.03) * (isWellManaged ? 0.4 : 1.0) * bioCut);
        pestDamageAcc += a2;
        permanentDamage += a2;
        events.push({ day, doy, type: 'disease', message: `${cp.spec.name}危害：虫口密度${Math.round(cp.st.population)}，${cp.spec.detail.split('；')[0].slice(0, 40)}… [${cp.spec.citeKeys.join('][')}]`, refIds: cp.spec.citeKeys });
      }
    }

    // ---- 8. 健康 = 基准 − 可逆胁迫 − 不可逆灾害损伤 ----
    // 可逆胁迫（缺水/温度不适/病压）环境好转即恢复；灾害事件则留下永久疤痕——
    // 事件列表就是这本"损伤台账"，课堂可逐条追溯。
    if (waterStress > 0.6) {
      droughtStreak++;
      if (droughtStreak === 5) {
        addDmg('drought', 8);
        events.push({ day, doy, type: 'drought', message: `持续 ${droughtStreak} 天重度水分亏缺：叶片卷曲萎蔫，造成不可逆损伤 [12]`, refIds: [12] });
      }
    } else droughtStreak = 0;
    const stressNow = waterStress * 18 + tempStress * 20 + (diseaseRisk > 55 ? (diseaseRisk - 55) * 0.22 : 0);
    health = Math.max(5, Math.min(100, 96 - stressNow - permanentDamage));

    // ---- 9. 株高 logistic 代理 + CropGrow 叶面积指数 LAI 动态模型 [35][36] ----
    const growFrac = Math.min(1, frac);
    const stressCut = 1 - Math.min(0.45, (waterStressIntegral / (day + 1)) * 0.3);
    const heightCm = Math.round((MAX_HEIGHT[config.crop] / (1 + Math.exp(-7 * (growFrac - 0.42)))) * stressCut * 10) / 10;

    // LAI 随发育进程先 S 型扩展至抽穗期峰值(growFrac≈0.68)，灌浆成熟期自然衰老回落
    const laiCurve = growFrac <= 0.68
      ? 1 / (1 + Math.exp(-9.5 * (growFrac - 0.34)))
      : Math.max(0.32, 1 - Math.pow((growFrac - 0.68) / 0.42, 1.65) * 0.65);
    const fertLaiFactor = 0.68 + Math.min(100, config.fertilizer) * 0.0052; // 高氮冠层郁闭偏高
    const healthLaiFactor = 0.45 + (health / 100) * 0.55;
    const sunDryLaiTrim = config.crop === 'rice' && sunDried && stage === 2 ? 0.94 : 1.0;
    const lai = Math.round(Math.max(0.08, agro.maxLai * laiCurve * fertLaiFactor * stressCut * healthLaiFactor * sunDryLaiTrim) * 100) / 100;
    if (lai > maxLai) maxLai = lai;

    // 当日动态产量构成三要素与预估亩产（供折线图实时展示）[35][36]
    const fDay = Math.min(100, config.fertilizer);
    const fertDay = fDay < 15 ? 0.55 + (fDay / 15) * 0.25 : fDay < 55 ? 0.8 + ((fDay - 15) / 40) * 0.2 : fDay <= 85 ? 1.0 : Math.max(0.82, 1.0 - (fDay - 85) * 0.012);
    const meanWsNow = waterStressIntegral / (day + 1);
    const waterDay = 1 - Math.min(0.52, meanWsNow * 0.82);
    const healthDay = 0.48 + (health / 100) * 0.52;
    const stageYieldNow = stageLocked ? 0 : [0.06, 0.18, 0.42, 0.78, 1.0][stage];
    const estimatedYieldNow = Math.round(agro.baseYield * fertDay * waterDay * healthDay * stageYieldNow * (sterile ? 0.35 : 1 - Math.min(0.28, heatFlowerPenalty + scabPenalty * 0.6)));

    records.push({
      day, doy, solarTerm: solarTermOf(doy),
      tMean: Math.round(effTmean * 10) / 10,
      rainMm: w.rainMm,
      gddDay: Math.round(gddDay * 10) / 10,
      cumGdd: Math.round(cumGdd),
      pvt: stageLocked ? Math.min(45, pvtPct) : pvtPct,
      lai,
      stage, stageName: STAGE_SHORT[stage], stageLocked,
      soilWaterPct: Math.round(soilWater),
      waterStress: Math.round(waterStress * 100) / 100,
      tempStress: Math.round(tempStress * 100) / 100,
      diseaseRisk: Math.round(diseaseRisk),
      health: Math.round(health),
      heightCm,
      estimatedYieldNow,
      sterile,
    });
  }

  // ---- CropGrow 产量构成三要素（穗数 × 穗粒数 × 千粒重 / 100 = 亩产 kg/亩）[35][36] ----
  const f = Math.min(100, config.fertilizer);
  const fertFactor = f < 15 ? 0.55 + (f / 15) * 0.25
    : f < 55 ? 0.8 + ((f - 15) / 40) * 0.2
    : f <= 85 ? 1.0
    : Math.max(0.8, 1.0 - (f - 85) * 0.014);
  const meanWaterStress = waterStressIntegral / Math.max(1, weather.length);
  const waterFactor = 1 - Math.min(0.55, meanWaterStress * 0.85); // FAO：减产与蒸散亏缺近似线性 [12]
  const healthFactor = 0.45 + (health / 100) * 0.55;
  const stageFactor = [0, 0.02, 0.08, 0.55, 1][stage];
  const sunDryPanicleFactor = config.crop === 'rice' ? (sunDried ? 1.05 : f > 82 ? 0.88 : 0.96) : 1.0;

  const baseComp = agro.yieldBaseComponents;
  // 1) 有效穗数（受水肥、渍害、春化、晒田控蘖主导）
  const panicleFactor = Math.max(0.05, fertFactor * Math.pow(waterFactor, 0.45) * Math.pow(healthFactor, 0.35) * sunDryPanicleFactor * (stage <= 1 ? 0.12 : stage === 2 ? 0.3 : 1));
  const noHeading = !!agro.vernalization && daysToHeading === null;

  // 2) 穗粒数（受花期高温、寒露风不育、赤霉病、抽穗期水分亏缺主导）
  const grainFactor = Math.max(0.1, Math.pow(waterFactor, 0.35) * (sterile ? 0.38 : 1 - Math.min(0.32, heatFlowerPenalty * 0.8 + scabPenalty * 0.75)) * (stage <= 2 ? 0.35 : stage === 3 ? 0.78 : 1));

  // 3) 千粒重（受灌浆期干热风、赤霉病、后期叶面积衰老与植株健康主导）
  const laiFillBonus = Math.max(0.75, Math.min(1.06, maxLai / Math.max(1, agro.maxLai * 0.88)));
  const tgwFactor = Math.max(0.35, Math.pow(healthFactor, 0.55) * Math.pow(waterFactor, 0.2) * (1 - Math.min(0.3, dryHotPenalty + scabPenalty * 0.55)) * laiFillBonus * (stage < 4 ? 0.75 : 1));
  // Keep the original stage adjustment. Round only the final estimate.
  const { yieldComponents, estimatedYield } = componentEstimate(baseComp,
    noHeading ? 0 : panicleFactor, noHeading ? 0 : grainFactor, noHeading ? 0 : tgwFactor,
    stageFactor < 0.1 ? 0.5 : 1);

  const verdicts: string[] = [];
  if (agro.vernalization && vernDays < agro.vernalization.daysRequired) verdicts.push('观察期内未完成春化，未抽穗结实 [5]');
  if (sterile) verdicts.push('遭遇寒露风致颖花不育，穗粒数锐减 [3]');
  if (scabPenalty > 0.08) verdicts.push('抽穗扬花期高湿诱发赤霉病，穗粒数与千粒重受损 [7]');
  if (dryHotPenalty > 0.05) verdicts.push('灌浆期遭遇干热风“青枯逼熟”，千粒重明显下降 [6]');
  if (meanWaterStress > 0.4) verdicts.push('全生育期水分亏缺严重，产量受蒸散亏缺限制 [12]');
  if (config.fertilizer < 15) verdicts.push('养分严重不足，冠层 LAI 偏低、有效穗数不足');
  if (config.fertilizer > 88) verdicts.push('氮肥过量致冠层郁闭旺长，病害风险与倒伏率上升 [13]');
  if (config.crop === 'rice' && sunDried) verdicts.push('分蘖末期晒田控蘖有效，成穗率与抗病性提升 [13][36]');
  if (!verdicts.length) verdicts.push(stage >= 4 ? '生长正常，完成全生育期（PVT 达标）[35]' : '生育期未走完（积温/PVT 不足或时间太短）[1][35]');

  const finalPvt = records.length > 0 ? records[records.length - 1].pvt : 0;

  return {
    config,
    records,
    events,
    finalHealth: Math.round(health),
    finalStage: stage,
    finalPvt,
    maxLai: Math.round(maxLai * 100) / 100,
    estimatedYield: Math.max(0, estimatedYield),
    yieldComponents,
    sunDried,
    totalGdd: Math.round(cumGdd),
    daysToHeading,
    vernalizedDays: vernDays,
    verdict: verdicts.join('；'),
  };
}
