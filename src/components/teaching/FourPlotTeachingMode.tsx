import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ClipboardList,
  LineChart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { SOLAR_TERMS } from '../../engine/phenologyEngine';
import { generateWeatherSeries, simulateTrial } from '../../engine/trialEngine';
import type { CropType, WeatherType } from '../../types/simulation';
import type { PlotSync } from '../lab/ExperimentLab';
import { FourPlotCharts } from './FourPlotCharts';
import type { TeachingHighlightZone } from './TeachingGuide';
import { TeachingDockHeader, startWithFieldView } from './TeachingDockHeader';
import { TeachingSummaryModal } from './TeachingSummaryModal';
import { TermTooltip } from './TermTooltip';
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

import type { CollegeId } from './courseDemoPresets';

interface FourPlotTeachingModeProps {
  open: boolean;
  collegeId?: CollegeId | null;
  highlightZone?: TeachingHighlightZone;
  onClose: () => void;
  onSyncPlots: (plots: PlotSync[] | null, env?: TeachingEnvSync) => void;
  onOpenAcademicModal: () => void;
}

const CROP_TABS: Array<{ crop: CropType; label: string; icon: string; college: 'agronomy' | 'horticulture' }> = [
  { crop: 'wheat', label: '冬小麦', icon: '🌾', college: 'agronomy' },
  { crop: 'rice', label: '水稻', icon: '🌱', college: 'agronomy' },
  { crop: 'rapeseed', label: '油菜', icon: '🌼', college: 'agronomy' },
  { crop: 'maize', label: '夏玉米', icon: '🌽', college: 'agronomy' },
  { crop: 'tomato', label: '番茄', icon: '🍅', college: 'horticulture' },
  { crop: 'strawberry', label: '草莓', icon: '🍓', college: 'horticulture' },
  { crop: 'cucumber', label: '黄瓜', icon: '🥒', college: 'horticulture' },
  { crop: 'eggplant', label: '茄子', icon: '🍆', college: 'horticulture' },
];

const SPEEDS = [0.5, 1, 2, 4] as const;

export const FourPlotTeachingMode: React.FC<FourPlotTeachingModeProps> = ({
  open,
  collegeId,
  highlightZone = 'none',
  onClose,
  onSyncPlots,
  onOpenAcademicModal,
}) => {
  const visibleCropTabs = useMemo(() => {
    if (collegeId === 'horticulture') return CROP_TABS.filter((t) => t.college === 'horticulture');
    if (collegeId === 'agronomy') return CROP_TABS.filter((t) => t.college === 'agronomy');
    return CROP_TABS;
  }, [collegeId]);

  const [crop, setCrop] = useState<CropType>(() => visibleCropTabs[0]?.crop ?? 'wheat');

  useEffect(() => {
    if (!visibleCropTabs.some((t) => t.crop === crop)) {
      const first = visibleCropTabs[0];
      if (first) setCrop(first.crop);
    }
  }, [visibleCropTabs, crop]);
  const [currentDay, setCurrentDay] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [autoPauseKeyTerm, setAutoPauseKeyTerm] = useState<boolean>(true);
  const [folded, setFolded] = useState(startWithFieldView);
  const [dockTab, setDockTab] = useState<'charts' | 'events' | 'prescription'>('charts');
  const [showSummary, setShowSummary] = useState<boolean>(false);
  const [activeKeyNoteIdx, setActiveKeyNoteIdx] = useState<number | null>(null);
  const visitedKeyTermsRef = useRef<Set<number>>(new Set());

  const preset = TEACHING_CROP_PRESETS[crop];

  const { results, termDayMap } = useMemo(() => {
    const startDoy = SOLAR_TERMS[preset.sowTermIndex].dayOfYear;
    const weather = generateWeatherSeries(startDoy, preset.durationDays, preset.weatherControl, preset.seed);
    const res = preset.conditions.map((cond, idx) =>
      simulateTrial(cond.config, weather, preset.seed + idx * 17)
    );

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

  useEffect(() => {
    if (!open) return;
    setCurrentDay(0);
    setPlaying(false);
    setShowSummary(false);
    visitedKeyTermsRef.current = new Set([preset.sowTermIndex]);
    const firstKey = preset.keyTerms.find((k) => k.termIndex === preset.sowTermIndex);
    setActiveKeyNoteIdx(firstKey ? firstKey.termIndex : null);
  }, [open, crop, preset]);

  const currentRecord0 = results[0]?.records[Math.min(currentDay, totalDays - 1)];
  const currentTermObj = useMemo(() => {
    const name = currentRecord0?.solarTerm ?? SOLAR_TERMS[preset.sowTermIndex].name;
    return SOLAR_TERMS.find((t) => t.name === name) ?? SOLAR_TERMS[preset.sowTermIndex];
  }, [currentRecord0, preset.sowTermIndex]);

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
        lai: rec.lai,
        fertilizer: cond.config.fertilizer,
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

  const timelineEvents = useMemo(() => {
    const list: Array<{ key: string; day: number; plotIndex: number; plotName: string; color: string; message: string }> = [];
    results.forEach((res, idx) => {
      const cond = preset.conditions[idx];
      res.events.forEach((ev, eIdx) => {
        if (ev.day <= currentDay) {
          list.push({
            key: `${idx}-${ev.day}-${eIdx}`,
            day: ev.day,
            plotIndex: idx,
            plotName: cond.shortName,
            color: cond.color,
            message: ev.message,
          });
        }
      });
    });
    return list.sort((a, b) => b.day - a.day || a.plotIndex - b.plotIndex).slice(0, 40);
  }, [results, preset.conditions, currentDay]);

  const togglePlayback = () => {
    if (currentDay >= totalDays - 1) handleReset();
    setActiveKeyNoteIdx(null);
    setPlaying(value => !value);
  };

  if (!open) return null;

  return (
    <>
      {/* 左侧竖排四田实时 HUD（完全让开中间四块 3D 农田） */}
      <aside className={`pointer-events-auto fixed left-3 top-[8.2rem] z-20 hidden md:flex w-48 lg:w-52 flex-col gap-1.5 rounded-2xl p-1 transition ${folded ? '!hidden' : ''} ${highlightZone === 'left-hud' ? 'guide-highlight-zone' : ''}`}>
        <div className="rounded-xl border border-slate-700/70 bg-slate-950/75 px-2.5 py-1.5 backdrop-blur-md">
          <div className="text-[11px] font-bold text-amber-300">
            {currentTermObj.name} · 第 {currentDay + 1}/{totalDays} 天
          </div>
          <div className="mt-0.5 text-[10px] text-slate-300">
            均温 {currentRecord0?.tMean ?? currentTermObj.defaultTemp}℃ · 降水 {currentRecord0?.rainMm ?? 0} mm
          </div>
        </div>
        {preset.conditions.map((cond, idx) => {
          const rec = dayRecords[idx];
          return (
            <div
              key={cond.plotIndex}
              className="rounded-xl border border-slate-700/70 bg-slate-950/72 px-2.5 py-2 backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span className="flex items-center gap-1.5 font-bold text-white truncate">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: cond.color }} />
                  {idx + 1}号·{cond.shortName}
                </span>
                <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[9px] text-slate-300 shrink-0">
                  {rec?.stageName ?? '播种'}
                </span>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] tabular-nums text-slate-300">
                <span>LAI <strong className="text-sky-300">{rec?.lai.toFixed(2) ?? '0.00'}</strong></span>
                <span>PVT <strong className="text-emerald-300">{rec?.pvt.toFixed(0) ?? '0'}%</strong></span>
                <span>健康 <strong className={(rec?.health ?? 90) < 60 ? 'text-rose-400' : 'text-emerald-300'}>{rec?.health ?? 90}</strong></span>
                <span>产 <strong className="text-amber-300">{rec?.estimatedYieldNow ?? 0}kg</strong></span>
              </div>
            </div>
          );
        })}
      </aside>

      {/* 右侧贴边停靠栏（中间 3D 四块农田 100% 无遮挡！） */}
      <aside aria-label="四田全周期推演" data-folded={folded}
        className={`teaching-dock pointer-events-auto fixed right-3 z-30 flex flex-col rounded-2xl border border-emerald-400/40 bg-slate-950/90 text-slate-100 shadow-2xl backdrop-blur-md transition-all ${
          folded
            ? 'bottom-3 w-auto max-w-[22rem]'
            : 'top-[5.2rem] bottom-3 w-[min(25.5rem,calc(100vw-1.5rem))]'
        } ${highlightZone === 'right-dock' ? 'guide-highlight-zone' : ''}`}
      >
        <TeachingDockHeader title={collegeId === 'horticulture' ? '🏡 园艺作物四田推演' : collegeId === 'agronomy' ? '🌾 大田作物四田推演' : '四田全周期推演'} lesson={(visibleCropTabs.find(tab => tab.crop === crop) ?? visibleCropTabs[0]).label + " · 四田推演"} term={currentTermObj.name}
          day={currentDay + 1} days={totalDays} panelId="four-plot-controls" folded={folded} playing={playing}
          onFold={() => setFolded(value => !value)} onPlay={togglePlayback} onSummary={() => setShowSummary(true)} onClose={handleClose} />
        <div id="four-plot-controls" hidden={folded} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
            {/* 本学院作物切换 */}
            <div className="grid grid-cols-4 gap-1">
              {visibleCropTabs.map((tab) => (
                <button
                  key={tab.crop}
                  onClick={() => setCrop(tab.crop)}
                  className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                    crop === tab.crop
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>

            {/* 播放控制 */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-800 bg-slate-900/75 p-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={togglePlayback}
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
                <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[10px]">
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
              </div>
              <label className="inline-flex items-center gap-1 text-[10px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPauseKeyTerm}
                  onChange={(e) => setAutoPauseKeyTerm(e.target.checked)}
                  className="accent-emerald-400"
                />
                关键节气停顿
              </label>
            </div>

            {/* 二十四节气时间轴 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-amber-300">
                  {currentTermObj.name} · 第 {currentDay + 1}/{totalDays} 天
                </span>
                <button
                  onClick={onOpenAcademicModal}
                  className="text-[10px] text-violet-300 hover:text-violet-200 underline underline-offset-2"
                >
                  🎓 公式与文献
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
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
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition ${
                        isCurrent
                          ? 'border-amber-400 bg-amber-400/25 text-amber-200'
                          : isPassed
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-slate-700/70 bg-slate-800/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.name}
                      {isKey && <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 关键节气暂停讲解卡 */}
            {activeKeyNote && (
              <div className="rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-500/15 via-slate-900/90 to-emerald-500/10 p-2.5 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                    <span className="text-xs font-bold text-amber-200">{activeKeyNote.title}</span>
                  </div>
                  <button
                    onClick={() => {
                      setActiveKeyNoteIdx(null);
                      if (currentDay < totalDays - 1) setPlaying(true);
                    }}
                    className="shrink-0 rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    继续
                  </button>
                </div>
                <p className="text-[11px] text-slate-200 leading-relaxed">
                  <strong className="text-emerald-300">机理：</strong>{activeKeyNote.mechanism}
                </p>
                <p className="text-[11px] text-sky-200 leading-relaxed">
                  <strong className="text-sky-300">看点：</strong>{activeKeyNote.compareTip}
                </p>
              </div>
            )}

            {/* 侧边栏三 Tab：折线图 / 事件轴 / 农事处方笺 */}
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
              <button
                onClick={() => setDockTab('charts')}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  dockTab === 'charts' ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LineChart className="h-3.5 w-3.5" />
                对比折线
              </button>
              <button
                onClick={() => setDockTab('events')}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  dockTab === 'events' ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                事件轴({timelineEvents.length})
              </button>
              <button
                onClick={() => setDockTab('prescription')}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  dockTab === 'prescription' ? 'bg-teal-500/25 text-teal-200 border border-teal-400/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                农事处方
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg border border-slate-800/80 bg-slate-900/50 px-2.5 py-1 text-[10px] text-slate-400">
              <span className="text-slate-500">术语速查:</span>
              <TermTooltip term="lai" label="LAI" className="text-sky-300" />
              <TermTooltip term="pvt" label="PVT" className="text-emerald-300" />
              <TermTooltip term="gdd" label="GDD" className="text-amber-300" />
              <TermTooltip term="sundry" label="晒田" className="text-teal-300" />
              <TermTooltip term="yield3" label="三要素" className="text-pink-300" />
            </div>

            {dockTab === 'charts' ? (
              <FourPlotCharts
                results={results}
                conditions={preset.conditions}
                currentDay={currentDay}
                totalDays={totalDays}
                compact
              />
            ) : dockTab === 'events' ? (
              <div className="space-y-1.5 rounded-xl border border-amber-500/30 bg-slate-900/80 p-2.5">
                <div className="flex items-center justify-between text-[11px] border-b border-slate-800 pb-1.5">
                  <span className="font-bold text-amber-200">📌 农情关键事件因果轴</span>
                  <span className="text-[10px] text-slate-400">点击条目跳回当天</span>
                </div>
                {timelineEvents.length === 0 ? (
                  <p className="py-4 text-center text-[11px] text-slate-400">
                    点击「推演」后实时记录四田的发育阶段转换、晒田、渍害与病虫害事件。
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-[22rem] overflow-y-auto pr-0.5">
                    {timelineEvents.map((ev) => (
                      <button
                        key={ev.key}
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setCurrentDay(ev.day);
                        }}
                        className="w-full rounded-lg border border-slate-800 bg-slate-950/70 hover:border-amber-400/50 p-2 text-left text-[11px] transition"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1.5 font-semibold text-slate-100">
                            <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: ev.color }} />
                            {ev.plotIndex + 1}号·{ev.plotName}
                          </span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                            第 {ev.day + 1} 天
                          </span>
                        </div>
                        <div className="mt-1 text-slate-300 leading-relaxed">{ev.message}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-teal-500/35 bg-slate-900/80 p-2.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-1.5">
                  <span className="text-xs font-bold text-teal-200">📋 实时农事指导处方笺</span>
                  <span className="rounded bg-teal-500/15 px-1.5 py-0.5 text-[10px] text-teal-300">
                    {prescription.solarTermName}
                  </span>
                </div>
                <div className="mt-1.5 rounded-lg bg-slate-800/70 px-2 py-1 text-[11px] font-medium text-amber-200">
                  {prescription.headline}
                </div>
                <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">{prescription.agronomyTip}</p>
                <div className="mt-2 space-y-1.5">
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
                          <span className={`rounded border px-1.5 py-0.2 text-[10px] font-medium ${badgeCls}`}>
                            {item.levelLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 text-slate-400">{item.diagnosis}</div>
                        <div className="mt-0.5 text-teal-200">💊 处方：{item.action}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
        </div>
      </aside>

      <TeachingSummaryModal
        open={showSummary && !folded}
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
