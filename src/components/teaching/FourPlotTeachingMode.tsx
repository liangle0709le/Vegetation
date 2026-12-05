import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';
import { SOLAR_TERMS } from '../../engine/phenologyEngine';
import { generateWeatherSeries, simulateTrial } from '../../engine/trialEngine';
import type { CropType, WeatherType } from '../../types/simulation';
import type { PlotSync } from '../lab/ExperimentLab';
import { FourPlotCharts } from './FourPlotCharts';
import { TeachingSummaryModal } from './TeachingSummaryModal';
import { buildFarmingPrescription, TEACHING_CROP_PRESETS } from './teachingPresets';

export interface TeachingEnvSync {
  solarTermIndex: number;
  solarTermName: string;
  dayOfYear: number;
  temperature: number;
  rainfall: number;
  sunlight: number;
  weather: WeatherType;
}

interface FourPlotTeachingModeProps {
  open: boolean;
  onClose: () => void;
  onSyncPlots: (plots: PlotSync[] | null, env?: TeachingEnvSync) => void;
  onOpenAcademicModal: () => void;
}

const CROP_TABS: Array<{ crop: CropType; label: string; icon: string }> = [
  { crop: 'wheat', label: '冬小麦', icon: '🌾' },
  { crop: 'rice', label: '水稻', icon: '🌱' },
  { crop: 'rapeseed', label: '甘蓝型油菜', icon: '🌼' },
  { crop: 'maize', label: '夏玉米', icon: '🌽' },
];

const SPEEDS = [0.5, 1, 2, 4] as const;

export const FourPlotTeachingMode: React.FC<FourPlotTeachingModeProps> = ({
  open,
  onClose,
  onSyncPlots,
  onOpenAcademicModal,
}) => {
  const [crop, setCrop] = useState<CropType>('wheat');
  const [currentDay, setCurrentDay] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [autoPauseKeyTerm, setAutoPauseKeyTerm] = useState<boolean>(true);
  const [folded, setFolded] = useState<boolean>(false);
  const [showSummary, setShowSummary] = useState<boolean>(false);
  const [activeKeyNoteIdx, setActiveKeyNoteIdx] = useState<number | null>(null);
  const visitedKeyTermsRef = useRef<Set<number>>(new Set());

  const preset = TEACHING_CROP_PRESETS[crop];

  // 基于 CropGrow 逐日引擎为当前作物的 4 块田生成完整全周期对照数据
  const { results, termDayMap } = useMemo(() => {
    const startDoy = SOLAR_TERMS[preset.sowTermIndex].dayOfYear;
    const weather = generateWeatherSeries(startDoy, preset.durationDays, preset.weatherControl, preset.seed);
    const res = preset.conditions.map((cond, idx) =>
      simulateTrial(cond.config, weather, preset.seed + idx * 17)
    );

    // 建立每个节气对应的首日索引，供时间轴高亮与点击跳转
    const map = new Map<number, number>();
    const recs = res[0]?.records ?? [];
    for (const termIdx of preset.termIndices) {
      const termName = SOLAR_TERMS[termIdx].name;
      const found = recs.findIndex((r) => r.solarTerm === termName);
      map.set(termIdx, found >= 0 ? found : 0);
    }
    return { results: res, termDayMap: map };
  }, [preset]);

  const totalDays = results[0]?.records.length ?? preset.durationDays;

  // 切换作物或首次打开时重置
  useEffect(() => {
    if (!open) return;
    setCurrentDay(0);
    setPlaying(false);
    setShowSummary(false);
    visitedKeyTermsRef.current = new Set([preset.sowTermIndex]);
    const firstKey = preset.keyTerms.find((k) => k.termIndex === preset.sowTermIndex);
    setActiveKeyNoteIdx(firstKey ? firstKey.termIndex : null);
  }, [open, crop, preset]);

  // 当前天对应的节气索引
  const currentRecord0 = results[0]?.records[Math.min(currentDay, totalDays - 1)];
  const currentTermObj = useMemo(() => {
    const name = currentRecord0?.solarTerm ?? SOLAR_TERMS[preset.sowTermIndex].name;
    return SOLAR_TERMS.find((t) => t.name === name) ?? SOLAR_TERMS[preset.sowTermIndex];
  }, [currentRecord0, preset.sowTermIndex]);

  // 播放定时器（按倍速推进，到达关键节气自动暂停讲解，结束自动弹出总结表）
  useEffect(() => {
    if (!open || !playing) return;
    const stepMs = Math.max(45, Math.round(180 / speed));
    const timer = window.setInterval(() => {
      setCurrentDay((prev) => {
        const next = prev + 1;
        if (next >= totalDays - 1) {
          setPlaying(false);
          setShowSummary(true);
          return totalDays - 1;
        }
        const rec = results[0]?.records[next];
        if (rec) {
          const term = SOLAR_TERMS.find((t) => t.name === rec.solarTerm);
          if (term && autoPauseKeyTerm && !visitedKeyTermsRef.current.has(term.index)) {
            const keyNote = preset.keyTerms.find((k) => k.termIndex === term.index);
            if (keyNote) {
              visitedKeyTermsRef.current.add(term.index);
              setPlaying(false);
              setActiveKeyNoteIdx(term.index);
            }
          }
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [open, playing, speed, totalDays, results, autoPauseKeyTerm, preset.keyTerms]);

  // 实时同步 4 块 3D 农田与全局二十四节气环境
  useEffect(() => {
    if (!open || results.length < 4) return;
    const dayIdx = Math.min(currentDay, totalDays - 1);
    const syncPlots: PlotSync[] = results.map((res, idx) => {
      const rec = res.records[dayIdx] ?? res.records[res.records.length - 1];
      const cond = preset.conditions[idx];
      return {
        plotIndex: idx,
        cropType: cond.config.crop,
        terrainType: cond.config.terrain,
        stage: rec.stage,
        stageProgress: Math.min(1, (rec.pvt % 25) / 25),
        gdd: rec.cumGdd,
        health: rec.health,
        soilMoisture: rec.soilWaterPct,
        pestRisk: rec.diseaseRisk,
        estimatedYield: rec.estimatedYieldNow,
      };
    });

    const weatherType: WeatherType =
      (currentRecord0?.rainMm ?? 0) >= 6
        ? 'rainy'
        : (currentRecord0?.tMean ?? 15) <= 1
        ? 'snowy'
        : (currentRecord0?.tMean ?? 15) >= 33 && (currentRecord0?.rainMm ?? 0) < 1
        ? 'drought'
        : currentTermObj.defaultWeather;

    onSyncPlots(syncPlots, {
      solarTermIndex: currentTermObj.index,
      solarTermName: currentTermObj.name,
      dayOfYear: currentRecord0?.doy ?? currentTermObj.dayOfYear,
      temperature: Math.round(currentRecord0?.tMean ?? currentTermObj.defaultTemp),
      rainfall: Math.round((currentRecord0?.rainMm ?? currentTermObj.defaultRainfall) * 2),
      sunlight: currentTermObj.defaultSunlight,
      weather: weatherType,
    });
  }, [open, currentDay, totalDays, results, preset.conditions, currentRecord0, currentTermObj, onSyncPlots]);

  const handleClose = () => {
    setPlaying(false);
    setShowSummary(false);
    onSyncPlots(null);
    onClose();
  };

  const handleReset = () => {
    setPlaying(false);
    setCurrentDay(0);
    setShowSummary(false);
    visitedKeyTermsRef.current = new Set([preset.sowTermIndex]);
    const firstKey = preset.keyTerms.find((k) => k.termIndex === preset.sowTermIndex);
    setActiveKeyNoteIdx(firstKey ? firstKey.termIndex : null);
  };

  const handleJumpToTerm = (termIndex: number) => {
    const targetDay = termDayMap.get(termIndex) ?? 0;
    setCurrentDay(targetDay);
    const keyNote = preset.keyTerms.find((k) => k.termIndex === termIndex);
    setActiveKeyNoteIdx(keyNote ? keyNote.termIndex : null);
    if (keyNote) visitedKeyTermsRef.current.add(termIndex);
  };

  const activeKeyNote = useMemo(
    () => (activeKeyNoteIdx !== null ? preset.keyTerms.find((k) => k.termIndex === activeKeyNoteIdx) ?? null : null),
    [activeKeyNoteIdx, preset.keyTerms]
  );

  const dayRecords = useMemo(
    () => results.map((res) => res.records[Math.min(currentDay, res.records.length - 1)]),
    [results, currentDay]
  );

  const prescription = useMemo(
    () => buildFarmingPrescription(preset, currentTermObj.index, dayRecords),
    [preset, currentTermObj.index, dayRecords]
  );

  if (!open) return null;

  return (
    <>
      <div
        className={`pointer-events-auto fixed left-3 right-3 bottom-3 z-40 mx-auto max-w-6xl rounded-2xl border border-emerald-400/40 bg-slate-950/90 text-slate-100 shadow-2xl backdrop-blur-md transition-all ${
          folded ? 'max-h-[3.5rem] overflow-hidden' : 'max-h-[74vh] overflow-y-auto'
        }`}
      >
        {/* 顶栏：标题 + 作物选择 + 播放倍速控制 */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/95 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="text-sm font-bold text-white">📚 四田平行对比·全周期教学模式</span>
            <span className="hidden md:inline-block rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] text-emerald-300">
              南农 CropGrow 引擎 · 实时联动 3D 四田
            </span>
          </div>

          {/* 4 种作物一键切换 */}
          <div className="flex flex-wrap items-center gap-1">
            {CROP_TABS.map((tab) => (
              <button
                key={tab.crop}
                onClick={() => setCrop(tab.crop)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  crop === tab.crop
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* 播放控制与工具按钮 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                if (currentDay >= totalDays - 1) handleReset();
                setActiveKeyNoteIdx(null);
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? '暂停' : currentDay >= totalDays - 1 ? '重播' : '推演'}
            </button>

            <button
              onClick={handleReset}
              className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
              title="重置到播种节气"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[10px]">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`rounded px-1.5 py-0.5 font-mono transition ${
                    speed === s ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <label className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPauseKeyTerm}
                onChange={(e) => setAutoPauseKeyTerm(e.target.checked)}
                className="accent-emerald-400"
              />
              关键节气暂停讲解
            </label>

            <button
              onClick={() => setShowSummary(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
            >
              <Table2 className="h-3.5 w-3.5" />
              总结表
            </button>

            <button
              onClick={onOpenAcademicModal}
              className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-violet-400/40 bg-violet-500/15 px-2 py-1 text-xs text-violet-200 hover:bg-violet-500/25"
            >
              🎓 公式与文献
            </button>

            <button
              onClick={() => setFolded((f) => !f)}
              className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
              title={folded ? '展开教学面板' : '折叠欣赏3D农田'}
            >
              {folded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            <button
              onClick={handleClose}
              className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:bg-rose-500/30 hover:text-rose-200"
              title="退出教学模式"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!folded && (
          <div className="space-y-3 p-3.5">
            {/* 二十四节气全周期时间轴 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-amber-300">
                    当前节气：{currentTermObj.name}
                  </span>
                  <span className="text-slate-400">
                    第 {currentDay + 1} / {totalDays} 天 · 日均温 {currentRecord0?.tMean ?? currentTermObj.defaultTemp}℃ · 降水 {currentRecord0?.rainMm ?? 0} mm
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">{preset.subtitle}</span>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {preset.termIndices.map((tIdx) => {
                  const t = SOLAR_TERMS[tIdx];
                  const isCurrent = tIdx === currentTermObj.index;
                  const isKey = preset.keyTerms.some((k) => k.termIndex === tIdx);
                  const termStart = termDayMap.get(tIdx) ?? 0;
                  const isPassed = currentDay >= termStart;
                  return (
                    <button
                      key={tIdx}
                      onClick={() => handleJumpToTerm(tIdx)}
                      className={`relative shrink-0 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                        isCurrent
                          ? 'border-amber-400 bg-amber-400/25 text-amber-200 shadow'
                          : isPassed
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                          : 'border-slate-700/70 bg-slate-800/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.name}
                      {isKey && (
                        <span
                          className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle"
                          title="关键农事节气（自动暂停讲解）"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 关键节气暂停讲解卡 */}
            {activeKeyNote && (
              <div className="rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-emerald-500/10 p-3 shadow-lg">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 max-w-4xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                      <span className="text-sm font-bold text-amber-200">{activeKeyNote.title}</span>
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] text-amber-200">
                        「{activeKeyNote.proverb}」
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-200">
                      <strong className="text-emerald-300">物候机理：</strong>
                      {activeKeyNote.mechanism}
                    </p>
                    <p className="text-xs leading-relaxed text-sky-200">
                      <strong className="text-sky-300">四田对比看点：</strong>
                      {activeKeyNote.compareTip}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setActiveKeyNoteIdx(null);
                        if (currentDay < totalDays - 1) setPlaying(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Play className="h-3.5 w-3.5" />
                      继续推演
                    </button>
                    <button
                      onClick={() => setActiveKeyNoteIdx(null)}
                      className="rounded-lg bg-slate-800 px-2 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
                    >
                      收起
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 主体两栏：左/上为四田动态对比折线图，右/下为实时农事指导处方笺 */}
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
              <div className="xl:col-span-8">
                <FourPlotCharts
                  results={results}
                  conditions={preset.conditions}
                  currentDay={currentDay}
                  totalDays={totalDays}
                />
              </div>

              {/* 实时农事指导处方笺 */}
              <div className="xl:col-span-4 rounded-xl border border-teal-500/35 bg-slate-900/80 p-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-2">
                    <div className="flex items-center gap-1.5">
                      <ClipboardList className="h-4 w-4 text-teal-400" />
                      <h3 className="text-xs font-bold text-teal-200">📋 实时农事指导处方笺</h3>
                    </div>
                    <span className="rounded bg-teal-500/15 px-1.5 py-0.5 text-[10px] text-teal-300">
                      {prescription.solarTermName}
                    </span>
                  </div>
                  <div className="mt-2 rounded-lg bg-slate-800/70 px-2.5 py-1.5 text-[11px] font-medium text-amber-200">
                    {prescription.headline}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                    {prescription.agronomyTip}
                  </p>

                  <div className="mt-2.5 space-y-1.5">
                    {prescription.items.map((item) => {
                      const badgeCls =
                        item.level === 'danger'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : item.level === 'warn'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
                      return (
                        <div key={item.plotIndex} className="rounded-lg border border-slate-700/60 bg-slate-950/60 p-2 text-[11px]">
                          <div className="flex items-center justify-between gap-1">
                            <span className="flex items-center gap-1.5 font-semibold text-slate-100">
                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                              {item.plotIndex + 1}号·{item.plotName}
                            </span>
                            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${badgeCls}`}>
                              {item.levelLabel}
                            </span>
                          </div>
                          <div className="mt-1 text-slate-400">{item.diagnosis}</div>
                          <div className="mt-0.5 text-teal-200">💊 处方：{item.action}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <TeachingSummaryModal
        open={showSummary}
        preset={preset}
        results={results}
        onClose={() => setShowSummary(false)}
        onReplay={() => {
          handleReset();
          setPlaying(true);
        }}
      />
    </>
  );
};
