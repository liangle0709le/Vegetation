// ============================================================================
// 病虫害流行学与发生学引擎 —— 由 diseases.ts / insects*.ts 数据库驱动
// 原理（《植物保护学通论》[25]）：
//   病害三角 = 感病寄主 × 病原 × 适宜环境；本引擎模拟"环境"半边：
//   - 病害：三角温度响应 × 湿度/水膜需求 → 逐日侵染适宜度，连续适宜则病情指数累积
//   - 虫害：有效积温法则（同一物种完成一代的积温恒定）驱动世代进度，
//     湿度/干旱匹配度修正种群适合度，宿主作物生育期决定危害窗口
// 全部为确定性计算（种子化随机仅用于天气），课堂实验可复现。
// ============================================================================
import type { DiseaseSpec } from './diseases';
import type { InsectSpec } from './insectsPests';
import { DISEASES } from './diseases';
import { INSECT_PESTS } from './insectsPests';
import { INSECT_ECO } from './insectsEco';

export const ALL_INSECTS: InsectSpec[] = [...INSECT_PESTS, ...INSECT_ECO];

export interface DayWeather {
  tMean: number; tMax: number; tMin: number;
  rainMm: number; rainHours: number; sunlightPct: number;
  rhPct: number; // 估算日均相对湿度
}

// ── 三角温度响应：下限→最适线性上升，最适→上限线性下降 ──
export function thermalScore(t: number, range: [number, number, number]): number {
  const [lo, opt, hi] = range;
  if (t <= lo || t >= hi) return 0;
  if (t <= opt) return (t - lo) / (opt - lo);
  return (hi - t) / (hi - opt);
}

// ── 病害逐日侵染适宜度 0~1 ──
export function infectionSuitability(d: DiseaseSpec, w: DayWeather): number {
  const ts = thermalScore(w.tMean, d.temp);
  if (ts <= 0) return 0;
  // 虫媒病毒病（rhMin === 0 且 wetHours === 0）不依赖大气水膜，但需温暖干燥利于传毒介体活动，
  // 且侵染概率远低于真菌暴发，避免只要温度合适就每日直接拉满 100
  if (d.rhMin === 0 && d.wetHours === 0) {
    if (ts < 0.65 || w.rainMm > 5) return 0;
    return ts * 0.42;
  }
  // 湿度门槛：低于 rhMin 抑制；水膜需求：雨时数不足折减（wet=0 的病如白粉病反而不需要）
  let hs = 1;
  if (d.rhMin > 0) {
    if (w.rhPct < d.rhMin - 15) return 0;
    hs = Math.min(1, Math.max(0.15, (w.rhPct - (d.rhMin - 15)) / 20));
  }
  let ws = 1;
  if (d.wetHours > 0) {
    if (w.rainHours <= 0) return 0;
    ws = Math.min(1, w.rainHours / d.wetHours);
  } else if (d.key.includes('powdery-mildew')) {
    // 白粉病类：水膜反而冲刷孢子，干爽时更适
    ws = w.rainHours > 2 ? 0.3 : 1;
  }
  return ts * hs * ws;
}

export interface DiseaseState {
  key: string;
  pressure: number;      // 0-100 病情指数
  activeDays: number;    // 连续适宜侵染日数
  outbreaks: number;     // 已触发发病事件次数
  lastEventDay: number;
}

export function createDiseaseState(key: string): DiseaseState {
  return { key, pressure: 0, activeDays: 0, outbreaks: 0, lastEventDay: -999 };
}

// 逐日更新病情：易感生育期 + 侵染适宜度累积；不适宜则缓释消退
export function stepDisease(st: DiseaseState, d: DiseaseSpec, w: DayWeather, cropStage: number, day: number): { severity: number; outbreak: boolean } {
  const [s0, s1] = d.susceptibleStages;
  const susceptible = cropStage >= s0 && cropStage <= s1;
  const suit = infectionSuitability(d, w);
  let outbreak = false;
  if (susceptible && suit > 0.45) {
    st.activeDays++;
    // 连续适宜日数越多增速越快（再侵染级联，流行病学的指数特征）
    st.pressure = Math.min(100, st.pressure + suit * (5 + st.activeDays * 2.2));
    if (st.pressure > 30 && day - st.lastEventDay > 6) {
      outbreak = true;
      st.outbreaks++;
      st.lastEventDay = day;
    }
  } else {
    st.activeDays = Math.max(0, st.activeDays - 1);
    st.pressure = Math.max(0, st.pressure - 1.5);
  }
  return { severity: st.pressure, outbreak };
}

// ── 虫害：积温驱动世代进度 ──
export interface InsectState {
  key: string;
  gdd: number;           // 本世代已积累有效积温（日度）
  generation: number;    // 第几代（0=越冬态尚未启动）
  stage: 'dormant' | 'egg' | 'larva' | 'nymph' | 'pupa' | 'adult';
  population: number;    // 相对种群密度 0-100
  damageToday: number;   // 当日危害指数
}

export function createInsectState(key: string): InsectState {
  return { key, gdd: 0, generation: 0, stage: 'dormant', population: 0, damageToday: 0 };
}

// 昆虫发育阶段切分（占一代积温的比例，完全变态：卵20%幼虫45%蛹25%成虫10%；不完全：卵25%若虫55%成虫20%）
const STAGE_SHARE: Record<string, { egg: number; immature: number; pupa: number; adult: number }> = {
  complete: { egg: 0.12, immature: 0.58, pupa: 0.22, adult: 0.08 },
  incomplete: { egg: 0.22, immature: 0.58, pupa: 0, adult: 0.2 },
};

export function stepInsect(st: InsectState, sp: InsectSpec, w: DayWeather, hostPresent: boolean, hostStageOk: boolean, day: number): { stageChanged: boolean; damage: number; event?: string } {
  // Spider and mite records are outside this legacy insect classification.
  if (sp.metamorphosis === 'arachnid') return { stageChanged: false, damage: 0 };
  const share = STAGE_SHARE[sp.metamorphosis];
  const ddToday = Math.max(0, w.tMean - sp.baseTemp);
  let stageChanged = false;
  let event: string | undefined;
  if (st.stage === 'dormant') {
    // 越冬后首次积温启动（春季回暖：连续3天日均温>baseT 视为越冬解除信号由调用方控制，这里简化：积温即启动）
    if (ddToday > 0.5) { st.stage = 'egg'; st.generation = 1; st.gdd = 0; stageChanged = true; }
    return { stageChanged, damage: 0 };
  }
  st.gdd += ddToday;
  const total = sp.degreeDays;
  const eggEnd = total * share.egg;
  const immEnd = eggEnd + total * share.immature;
  const pupaEnd = immEnd + total * share.pupa;
  let ns = st.stage;
  if (st.gdd >= pupaEnd && sp.metamorphosis === 'complete' && (st.stage as string) !== 'adult') ns = 'adult';
  else if (st.gdd >= immEnd && sp.metamorphosis === 'incomplete' && (st.stage as string) !== 'adult') ns = 'adult';
  else if (st.gdd >= immEnd && sp.metamorphosis === 'complete' && st.stage === 'larva') ns = 'pupa';
  else if (st.gdd >= eggEnd && st.stage === 'egg') ns = sp.metamorphosis === 'complete' ? 'larva' : 'nymph';
  if (ns !== st.stage) {
    st.stage = ns; stageChanged = true;
    if (ns === 'larva' || ns === 'nymph') event = `${sp.name}进入${ns === 'larva' ? '幼虫' : '若虫'}期（第${st.generation}代）`;
    if (ns === 'adult') event = `${sp.name}羽化/成虫期（第${st.generation}代）`;
    if (ns === 'adult' && st.gdd >= total) {
      // 一代完成→下一代（越冬代数上限由月份控制，简化：年内最多4代）
      if (st.generation < 4) { st.generation++; st.gdd = 0; st.stage = 'egg'; event = `${sp.name}完成第${st.generation - 1}代，进入第${st.generation}代`; }
    }
  }
  // 危害：仅幼虫/若虫/成虫取食期 + 宿主存在 + 宿主生育期合适
  const feeding = st.stage === 'larva' || st.stage === 'nymph' || st.stage === 'adult';
  let damage = 0;
  if (feeding && hostPresent && hostStageOk && (st.stage as string) !== 'dormant') {
    // 湿度匹配修正：喜湿种(h)在高湿日增殖、喜干种(d)在干旱日增殖
    const humidMatch = sp.humidity === 'h' ? (w.rhPct - 60) / 40 : sp.humidity === 'd' ? (80 - w.rhPct) / 40 : 0.5;
    const suit = Math.max(0, Math.min(1, 0.3 + humidMatch * 0.7)) * thermalScore(w.tMean, [sp.baseTemp + 4, sp.baseTemp + 14, sp.baseTemp + 26] as [number, number, number]);
    st.population = Math.min(100, st.population + suit * 3 - 0.4);
    damage = (st.population / 100) * (st.stage === 'larva' ? 1 : 0.5);
  } else {
    st.population = Math.max(0, st.population - 1);
  }
  st.damageToday = damage;
  return { stageChanged, damage, event };
}

// ── 查询接口：按作物查相关病虫害 ──
export function diseasesOfCrop(cropKey: string): DiseaseSpec[] {
  return DISEASES.filter((d) => d.hosts.includes(cropKey));
}
export function pestsOfCrop(cropKey: string): InsectSpec[] {
  return INSECT_PESTS.filter((p) => p.hosts.includes(cropKey));
}
export function beneficialsForPestType(): InsectSpec[] {
  return INSECT_ECO.filter((i) => i.type === 'beneficial');
}

// 按月份查当季活跃昆虫（用于 3D 生态氛围：什么节气能看到什么虫）
export function insectsActiveInMonth(month: number): InsectSpec[] {
  return ALL_INSECTS.filter((sp) => {
    for (const part of sp.peakMonths.split(',')) {
      const [a, b] = part.split('-').map(Number);
      if (!a || !b) continue;
      if (a <= b ? month >= a && month <= b : month >= a || month <= b) return true;
    }
    return false;
  });
}
