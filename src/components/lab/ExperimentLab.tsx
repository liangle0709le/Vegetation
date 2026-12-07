// ============================================================================
// 探究实验室：对齐科学课标探究流程的虚拟实验台 [11]
// 提出问题 → 作出假设 → 设计/确认实验 → 运行收集证据 → 分析与结论
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EXPERIMENT_TEMPLATES, ExperimentCollegeId, ExperimentTemplate } from '../../engine/experiments';
import {
  generateWeatherSeries, simulateTrial, TrialResult, WeatherControl,
} from '../../engine/trialEngine';
import { AGRO_PROFILES } from '../../engine/agronomyData';
import { LineChart, BarChart, seriesColor } from './LabCharts';
import { exportExperimentCsv } from './csvExport';

type Step = 'pick' | 'hypothesis' | 'run' | 'report';

export interface PlotSync {
  plotIndex: number;
  cropType: string;
  terrainType: string;
  stage: number;
  stageProgress: number;
  health: number;
  soilMoisture: number;
  gdd: number;
  pestRisk: number;
  estimatedYield: number;
  lai?: number;
  fertilizer?: number;
  dayOfYear?: number;
}

interface Props {
  open: boolean;
  folded: boolean;
  collegeId?: ExperimentCollegeId | null;
  onFoldChange: (folded: boolean) => void;
  onClose: () => void;
  onSyncPlots?: (sync: PlotSync[] | null) => void;
  onOpenReferences?: () => void;
}

const COLLEGE_LAB_NAME: Record<ExperimentCollegeId, string> = {
  agronomy: '🌾 农学院',
  'plant-protection': '🛡️ 植物保护学院',
  horticulture: '🏡 园艺学院',
};

const EVENT_STYLE: Record<string, { color: string; icon: string }> = {
  stage: { color: 'text-emerald-300', icon: '🌱' },
  frost: { color: 'text-sky-300', icon: '🥶' },
  heat: { color: 'text-orange-300', icon: '🔥' },
  'cold-dew': { color: 'text-cyan-200', icon: '🍂' },
  'dry-hot-wind': { color: 'text-red-300', icon: '💨' },
  waterlog: { color: 'text-blue-300', icon: '💧' },
  drought: { color: 'text-amber-300', icon: '☀️' },
  disease: { color: 'text-purple-300', icon: '🦠' },
  vernalization: { color: 'text-teal-200', icon: '❄️' },
  harvest: { color: 'text-yellow-300', icon: '🌾' },
  info: { color: 'text-slate-300', icon: 'ℹ️' },
};

function stageProgressOf(crop: string, cumGdd: number, stage: number): number {
  const agro = AGRO_PROFILES[crop];
  if (!agro) return 0.5;
  const frac = Math.min(1, cumGdd / agro.gddTotal);
  const enter = (s: number) => (s === 0 ? 0 : (agro.stageGddFraction[s - 1] + agro.stageGddFraction[s]) / 2);
  const cur = enter(stage);
  const next = stage >= 4 ? 1.05 : enter(stage + 1);
  return Math.max(0, Math.min(1, (frac - cur) / Math.max(0.05, next - cur)));
}

export function ExperimentLab({ open, folded, collegeId, onFoldChange, onClose, onSyncPlots, onOpenReferences }: Props) {
  const [step, setStep] = useState<Step>('pick');
  const [template, setTemplate] = useState<ExperimentTemplate | null>(null);
  const [hypothesis, setHypothesis] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [results, setResults] = useState<TrialResult[]>([]);
  const [playDay, setPlayDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(8); // 天/秒
  const [checkedPoints, setCheckedPoints] = useState<Record<number, boolean>>({});
  const timerRef = useRef<number | null>(null);

  const visibleTemplates = useMemo(
    () => (collegeId ? EXPERIMENT_TEMPLATES.filter((t) => t.colleges.includes(collegeId)) : EXPERIMENT_TEMPLATES),
    [collegeId]
  );

  // 切换学院时重置已选实验，避免跨学院残留
  useEffect(() => {
    setStep('pick');
    setTemplate(null);
    setPlaying(false);
    setResults([]);
  }, [collegeId]);

  const duration = template?.durationDays ?? 100;

  // ---- 启动实验：预计算全部组的完整模拟 ----
  const startSimulation = useCallback(() => {
    if (!template) return;
    const seed = 2024; // 固定种子：全班同学跑出同样的结果，便于课堂讨论
    const rs = template.groups.map((g) => {
      const ctrl: WeatherControl = { ...template.weatherCtrl, ...(g.weatherOverride ?? {}) };
      const series = generateWeatherSeries(g.sowDoy, template.durationDays, ctrl, seed);
      return simulateTrial(g, series, seed);
    });
    setResults(rs);
    setPlayDay(0);
    setStep('run');
    setPlaying(true);
  }, [template]);

  // ---- 播放推进 ----
  useEffect(() => {
    if (!open || !playing) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      return;
    }
    timerRef.current = window.setInterval(() => {
      setPlayDay((d) => {
        if (d + 1 >= duration) {
          setPlaying(false);
          return duration - 1;
        }
        return d + 1;
      });
    }, 1000 / speed);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [open, playing, speed, duration]);

  // ---- 3D 联动：把前 4 组写进实体田块 ----
  useEffect(() => {
    if (!open || !onSyncPlots) return;
    if (!results.length || step === 'pick') {
      onSyncPlots(null);
      return;
    }
    const sync: PlotSync[] = results.slice(0, 4).map((r, i) => {
      const rec = r.records[Math.min(playDay, r.records.length - 1)];
      return {
        plotIndex: i,
        cropType: r.config.crop,
        terrainType: r.config.terrain,
        stage: rec?.stage ?? 0,
        stageProgress: rec ? stageProgressOf(r.config.crop, rec.cumGdd, rec.stage) : 0,
        health: rec?.health ?? 90,
        soilMoisture: rec?.soilWaterPct ?? 60,
        gdd: rec?.cumGdd ?? 0,
        pestRisk: rec?.diseaseRisk ?? 10,
        estimatedYield: r.estimatedYield,
        dayOfYear: rec?.doy,
      };
    });
    onSyncPlots(sync);
  }, [open, results, playDay, step, onSyncPlots]);

  // 关闭时解除联动
  const handleClose = useCallback(() => {
    setPlaying(false);
    onSyncPlots?.(null);
    onClose();
  }, [onClose, onSyncPlots]);

  // ---- 图表数据（截至 playDay 截断）----
  const chartData = useMemo(() => {
    if (!results.length) return null;
    const cut = (arr: number[]) => arr.slice(0, playDay + 1);
    const mk = (fn: (r: TrialResult) => number[]) =>
      results.map((r, i) => ({ label: r.config.label ?? `组${i + 1}`, color: seriesColor(i), values: cut(fn(r)) }));
    return {
      gdd: mk((r) => r.records.map((x) => x.cumGdd)),
      health: mk((r) => r.records.map((x) => x.health)),
      water: mk((r) => r.records.map((x) => x.soilWaterPct)),
      height: mk((r) => r.records.map((x) => x.heightCm)),
      disease: mk((r) => r.records.map((x) => x.diseaseRisk)),
    };
  }, [results, playDay]);

  // ---- 已发生的事件（按天排序）----
  const visibleEvents = useMemo(() => {
    const all: { group: string; day: number; type: string; message: string; refIds: number[] }[] = [];
    results.forEach((r) => {
      r.events.forEach((e) => {
        if (e.day <= playDay) {
          all.push({ group: r.config.label ?? '?', day: e.day, type: e.type, message: e.message, refIds: e.refIds });
        }
      });
    });
    return all.sort((a, b) => a.day - b.day).slice(-14).reverse();
  }, [results, playDay]);

  const finished = playDay >= duration - 1 && results.length > 0;
  const stepNames: Record<Step, string> = {pick: '选任务', hypothesis: '作假设', run: '做实验', report: '得结论'};
  const foldButton = useRef<HTMLButtonElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const changeFold = (next: boolean) => {
    onFoldChange(next);
    requestAnimationFrame(() => (next ? restoreButton : foldButton).current?.focus({ preventScroll: true }));
  };

  if (!open) return null;

  return (
    <>
    {folded && <section className="fixed right-3 bottom-3 z-[85] flex items-center gap-2.5 rounded-2xl border border-emerald-400/50 bg-slate-900/95 px-3.5 py-2 text-xs text-slate-100 shadow-2xl backdrop-blur-md" aria-label="已收起的实验任务">
      <div><strong className="text-emerald-300">{template?.title ?? '探究实验室'}</strong>
        <small className="ml-2 text-slate-400">{step === 'run' ? `第 ${playDay + 1} / ${duration} 天` : stepNames[step]}</small></div>
      {step === 'run' && !finished && <button type="button" className="rounded-lg bg-amber-400 px-2 py-1 font-bold text-slate-950" onClick={() => setPlaying(p => !p)}>{playing ? '暂停' : '播放'}</button>}
      <button ref={restoreButton} type="button" aria-controls="experiment-panel" aria-expanded={false}
        className="rounded-lg bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-1 font-semibold text-emerald-200 hover:bg-emerald-500/35"
        onClick={() => changeFold(false)}>展开实验栏</button>
    </section>}
    <section id="experiment-panel" aria-label="探究实验室" data-folded={folded}
      className={`lab-sheet fixed z-[80] bg-slate-950/92 backdrop-blur-md flex flex-col transition-all ${
        folded ? 'hidden' : step === 'run'
          ? 'inset-y-0 right-0 w-full lg:w-[min(31rem,40vw)] lg:border-l lg:border-slate-700/80 shadow-2xl'
          : 'inset-0'
      }`}>
      {/* 顶栏 */}
      <div className="lab-header flex items-center justify-between px-5 py-3 border-b border-slate-700/60 bg-slate-900/80">
        <div className="flex items-center gap-3">
          <span className="text-xl">🔬</span>
          <div>
            <h1 className="text-base font-bold text-slate-100">
              {collegeId ? `${COLLEGE_LAB_NAME[collegeId]} · 院内探究实验` : '探究实验室'}
            </h1>
            <p className="text-[10px] text-slate-400">提出问题 → 作出假设 → 控制变量实验 → 收集证据 → 得出结论 [11]</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* 步骤指示 */}
          {(['pick', 'hypothesis', 'run', 'report'] as Step[]).map((s, i) => (
            <div key={s} aria-current={step === s ? 'step' : undefined} className={`lab-step text-[10px] px-2 py-1 rounded-full ${step === s ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-500'}`}>
              {i + 1}.{stepNames[s]}
            </div>
          ))}
          <button ref={foldButton} type="button" className="text-xs bg-teal-500/20 hover:bg-teal-500/35 text-teal-200 px-2.5 py-1.5 rounded-lg border border-teal-400/40 font-medium" aria-expanded={true}
            aria-controls="experiment-panel" onClick={() => changeFold(true)}>👁️ 收起看田</button>
          <button onClick={onOpenReferences} className="text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 px-3 py-1.5 rounded-lg border border-slate-600/60">
            📚 参考文献
          </button>
          <button aria-label="退出探究实验室" onClick={handleClose} className="text-slate-400 hover:text-white text-xl px-2">×</button>
        </div>
      </div>

      <div className="lab-body min-h-0 flex-1 overflow-y-auto p-4">
        {/* ========== 步骤1：选任务 ========== */}
        {step === 'pick' && (
          <div className="max-w-5xl mx-auto">
            <h2 className="text-lg font-bold text-slate-100 mb-1">
              {collegeId ? `${COLLEGE_LAB_NAME[collegeId]}专属探究任务（${visibleTemplates.length} 项）` : '选择一张探究任务卡'}
            </h2>
            <p className="text-xs text-slate-400 mb-4">每张任务卡都是一个真实的农学问题，参数来自公开发表的文献与气象行业标准。</p>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {visibleTemplates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setTemplate(t); setHypothesis(''); setConclusion(''); setCheckedPoints({}); setResults([]); setStep('hypothesis'); }}
                  className="text-left bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 hover:border-emerald-500/50 rounded-xl p-4 transition-all group"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">{t.icon}</span>
                    <div className="flex-1">
                      <div className="text-sm font-bold text-slate-100 group-hover:text-emerald-300 leading-snug">{t.title}</div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 mb-2">{t.question}</p>
                  <div className="flex flex-wrap gap-1">
                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">{t.gradeBand}</span>
                    <span className="text-[9px] bg-slate-800 text-amber-400/80 px-1.5 py-0.5 rounded">{'⭐'.repeat(t.difficulty)}</span>
                    <span className="text-[9px] bg-slate-800 text-sky-400/80 px-1.5 py-0.5 rounded">{t.groups.length} 组对照</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ========== 步骤2：作出假设 ========== */}
        {step === 'hypothesis' && template && (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">{template.icon}</span>
                <h2 className="text-lg font-bold text-slate-100">{template.title}</h2>
              </div>
              <div className="bg-sky-950/40 border border-sky-700/40 rounded-lg p-3 mb-4">
                <div className="text-xs text-sky-300 font-bold mb-1">❓ 研究问题</div>
                <p className="text-sm text-slate-200 leading-relaxed">{template.question}</p>
              </div>
              <div className="bg-slate-800/60 rounded-lg p-3 mb-4">
                <div className="text-xs text-amber-300 font-bold mb-1">📖 科学背景</div>
                <p className="text-xs text-slate-300 leading-relaxed">{template.background}</p>
              </div>
              {/* 变量表 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4 text-xs">
                <div className="bg-rose-950/40 border border-rose-700/40 rounded-lg p-2.5">
                  <div className="text-rose-300 font-bold mb-1">🔧 自变量（改变的）</div>
                  <p className="text-slate-300">{template.variables.independent}</p>
                </div>
                <div className="bg-slate-800/80 border border-slate-600/40 rounded-lg p-2.5">
                  <div className="text-slate-300 font-bold mb-1">🔒 控制变量（相同的）</div>
                  <ul className="text-slate-400 space-y-0.5">
                    {template.variables.controlled.map((c, i) => <li key={i}>· {c}</li>)}
                  </ul>
                </div>
                <div className="bg-emerald-950/40 border border-emerald-700/40 rounded-lg p-2.5">
                  <div className="text-emerald-300 font-bold mb-1">📏 因变量（测量的）</div>
                  <ul className="text-slate-300 space-y-0.5">
                    {template.variables.dependent.map((c, i) => <li key={i}>· {c}</li>)}
                  </ul>
                </div>
              </div>
              {/* 实验组表 */}
              <div className="text-xs text-slate-400 mb-1 font-bold">实验分组（{template.groups.length} 组 · 模拟 {template.durationDays} 天）：</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 mb-4">
                {template.groups.map((g, i) => (
                  <div key={i} className="bg-slate-800/60 rounded-lg p-2 border border-slate-700/40">
                    <div className="text-[11px] font-bold" style={{ color: seriesColor(i) }}>{g.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {AGRO_PROFILES[g.crop]?.label} · {g.terrain === 'paddy' ? '水田' : g.terrain === 'dryland' ? '旱地' : g.terrain === 'mulch' ? '地膜' : '拱棚'} · 肥{g.fertilizer}% · {g.irrigated ? '灌溉' : '雨养'}
                    </div>
                  </div>
                ))}
              </div>
              {/* 假设输入 */}
              <div className="text-xs text-purple-300 font-bold mb-1">✍️ 我的假设（先预测，再用证据检验）</div>
              <p className="text-[11px] text-slate-500 mb-2">{template.hypothesisPrompt}</p>
              <textarea
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                rows={2}
                placeholder="写下你的预测……"
                className="w-full bg-slate-800 border border-slate-600/60 rounded-lg p-2.5 text-sm text-slate-200 focus:border-purple-400 focus:outline-none"
              />
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep('pick')} className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg">← 换一张任务卡</button>
              <button onClick={startSimulation} className="text-sm bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-2 rounded-lg shadow-lg">
                ▶ 开始实验（{template.durationDays} 天模拟）
              </button>
            </div>
          </div>
        )}

        {/* ========== 步骤3：运行实验 ========== */}
        {step === 'run' && template && results.length > 0 && chartData && (
          <div className="max-w-6xl mx-auto grid grid-cols-1 xl:grid-cols-3 gap-3">
            <div className="xl:col-span-2 space-y-3">
              {/* 播放控制 */}
              <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3 flex items-center gap-3 flex-wrap">
                <button
                  onClick={() => setPlaying(!playing)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-bold ${playing ? 'bg-amber-600' : 'bg-emerald-600'} text-white`}
                >
                  {playing ? '⏸ 暂停' : '▶ 播放'}
                </button>
                <button onClick={() => { setPlaying(false); setPlayDay((d) => Math.min(duration - 1, d + 1)); }} className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-300">
                  +1天
                </button>
                <button onClick={() => { setPlaying(false); setPlayDay((d) => Math.min(duration - 1, d + 7)); }} className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-300">
                  +7天
                </button>
                <div className="flex-1 min-w-[180px]">
                  <input
                    type="range" min={0} max={duration - 1} value={playDay}
                    onChange={(e) => { setPlaying(false); setPlayDay(+e.target.value); }}
                    className="w-full accent-emerald-500"
                  />
                </div>
                <div className="text-sm font-mono text-emerald-300 whitespace-nowrap">
                  第 {playDay + 1} / {duration} 天
                </div>
                <select value={speed} onChange={(e) => setSpeed(+e.target.value)} className="bg-slate-800 text-xs text-slate-300 rounded px-1.5 py-1 border border-slate-600/60">
                  <option value={4}>慢速</option>
                  <option value={8}>中速</option>
                  <option value={20}>快速</option>
                </select>
                {finished && (
                  <button onClick={() => setStep('report')} className="px-4 py-1.5 rounded-lg text-sm font-bold bg-purple-600 hover:bg-purple-500 text-white animate-pulse">
                    📊 实验结束，查看数据与结论 →
                  </button>
                )}
              </div>
              {/* 当前节气/日期 */}
              <div className="text-xs text-slate-400 px-1">
                今日：年积日 {results[0].records[Math.min(playDay, results[0].records.length - 1)]?.doy} · 节气「{results[0].records[Math.min(playDay, results[0].records.length - 1)]?.solarTerm}」
                <span className="text-slate-600 ml-2">（3D 农田中前 {Math.min(4, results.length)} 块田正同步扮演各实验组）</span>
              </div>
              {/* 图表矩阵 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <LineChart series={chartData.gdd} title="累计有效积温" unit="℃·d" xLabel="天数" />
                <LineChart series={chartData.health} title="植株健康度" unit="0~100" xLabel="天数" />
                <LineChart series={chartData.water} title="土壤水分" unit="% 田间持水量" xLabel="天数" />
                <LineChart series={chartData.height} title="株高" unit="cm" xLabel="天数" />
              </div>
              <LineChart series={chartData.disease} title="病害流行风险（气象型病害指数 [7]）" unit="%" xLabel="天数" />
            </div>
            {/* 右侧：事件流 + 观察清单 */}
            <div className="space-y-3">
              <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3">
                <div className="text-xs font-bold text-slate-200 mb-2">🔭 观察要点（边做边勾）</div>
                {template.observationPoints.map((p, i) => (
                  <label key={i} className="flex gap-2 items-start text-xs text-slate-300 py-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!checkedPoints[i]}
                      onChange={(e) => setCheckedPoints({ ...checkedPoints, [i]: e.target.checked })}
                      className="mt-0.5 accent-emerald-500"
                    />
                    <span className={checkedPoints[i] ? 'line-through text-slate-500' : ''}>{p}</span>
                  </label>
                ))}
              </div>
              <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3 max-h-[46vh] overflow-y-auto">
                <div className="text-xs font-bold text-slate-200 mb-2">📋 田间事件日志（逐条带文献溯源）</div>
                {visibleEvents.length === 0 && <div className="text-xs text-slate-500">实验刚开始，还没有事件发生……</div>}
                {visibleEvents.map((e, i) => {
                  const st = EVENT_STYLE[e.type] ?? EVENT_STYLE.info;
                  return (
                    <div key={i} className="text-xs py-1.5 border-b border-slate-800/70 last:border-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{st.icon}</span>
                        <span className="text-slate-500 font-mono text-[10px]">第{e.day + 1}天</span>
                        <span className="text-slate-600 text-[10px]">{e.group.split('·')[0]}</span>
                        {e.refIds.map((rid) => (
                          <button key={rid} onClick={onOpenReferences} className="text-[9px] text-amber-400/90 hover:text-amber-300 font-mono">[{rid}]</button>
                        ))}
                      </div>
                      <p className={`${st.color} leading-relaxed mt-0.5`}>{e.message}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ========== 步骤4：报告与结论 ========== */}
        {step === 'report' && template && results.length > 0 && (
          <div className="max-w-5xl mx-auto space-y-4">
            {/* 汇总表 */}
            <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-4 overflow-x-auto">
              <div className="text-sm font-bold text-slate-100 mb-2">📊 各组最终结果</div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-700">
                    <th className="text-left py-1.5 pr-3">组别</th>
                    <th className="text-right py-1.5 px-2">最终阶段</th>
                    <th className="text-right py-1.5 px-2">累计积温℃·d</th>
                    <th className="text-right py-1.5 px-2">抽穗天数</th>
                    <th className="text-right py-1.5 px-2">春化天数</th>
                    <th className="text-right py-1.5 px-2">健康度</th>
                    <th className="text-right py-1.5 px-2">预估产量kg/亩</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, i) => (
                    <tr key={i} className="border-b border-slate-800/60 text-slate-200">
                      <td className="py-1.5 pr-3 font-medium" style={{ color: seriesColor(i) }}>{r.config.label}</td>
                      <td className="text-right py-1.5 px-2 font-mono">{['出苗', '营养', '拔节', '抽穗', '成熟'][r.finalStage]}</td>
                      <td className="text-right py-1.5 px-2 font-mono">{r.totalGdd}</td>
                      <td className="text-right py-1.5 px-2 font-mono font-bold text-amber-300">{r.daysToHeading !== null ? `第${r.daysToHeading + 1}天` : '未抽穗'}</td>
                      <td className="text-right py-1.5 px-2 font-mono">{r.config.crop === 'wheat' ? r.vernalizedDays : '—'}</td>
                      <td className="text-right py-1.5 px-2 font-mono">{r.finalHealth}</td>
                      <td className="text-right py-1.5 px-2 font-mono font-bold text-emerald-300">{r.estimatedYield}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <BarChart
                title="预估产量对比"
                unit="kg/亩"
                items={results.map((r, i) => ({ label: r.config.label ?? `组${i + 1}`, value: r.estimatedYield, color: seriesColor(i) }))}
              />
              <div className="bg-slate-900/70 rounded-lg p-3 border border-slate-700/50">
                <div className="text-[11px] text-slate-300 font-medium mb-2">🔍 各组自动判读（供参考，结论要自己写）</div>
                {results.map((r, i) => (
                  <div key={i} className="text-xs text-slate-400 py-1 border-b border-slate-800/60 last:border-0">
                    <span className="font-medium" style={{ color: seriesColor(i) }}>{r.config.label?.split('·')[0]}</span>
                    <span className="ml-1.5">{r.verdict}</span>
                  </div>
                ))}
              </div>
            </div>
            {/* 假设 vs 证据 */}
            <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-4">
              <div className="text-xs text-purple-300 font-bold mb-1">🔁 回头看我的假设</div>
              <p className="text-sm text-slate-300 bg-slate-800/60 rounded-lg p-2.5 mb-3 italic">{hypothesis || '（未填写假设）'}</p>
              <div className="text-xs text-amber-300 font-bold mb-1">💡 结论引导</div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">{template.conclusionGuide}</p>
              <div className="text-xs text-emerald-300 font-bold mb-1">✍️ 我的结论（用实验证据说话，别忘了引用数据）</div>
              <textarea
                value={conclusion}
                onChange={(e) => setConclusion(e.target.value)}
                rows={3}
                placeholder="根据实验数据，我发现……这证明/推翻了我的假设，因为……"
                className="w-full bg-slate-800 border border-slate-600/60 rounded-lg p-2.5 text-sm text-slate-200 focus:border-emerald-400 focus:outline-none"
              />
            </div>
            {/* 课标素养 */}
            <div className="flex flex-wrap gap-1.5">
              {template.curriculumTags.map((t, i) => (
                <span key={i} className="text-[10px] bg-indigo-950/60 text-indigo-300 px-2 py-1 rounded-full border border-indigo-700/40">课标素养：{t}</span>
              ))}
              <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded-full">{template.gradeBand}</span>
            </div>
            <div className="flex flex-wrap gap-2 justify-between pb-6">
              <div className="flex gap-2">
                <button onClick={() => setStep('run')} className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg">← 回看过程</button>
                <button onClick={() => { setResults([]); setStep('hypothesis'); }} className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg">🔄 重做实验</button>
              </div>
              <div className="flex gap-2">
                <button onClick={onOpenReferences} className="text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 px-4 py-2 rounded-lg border border-amber-700/40">📚 查证文献</button>
                <button
                  onClick={() => exportExperimentCsv(template, results)}
                  className="text-sm bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-lg shadow-lg"
                >
                  📥 导出实验数据 CSV（用 Excel 继续分析）
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
    </>
  );
}
