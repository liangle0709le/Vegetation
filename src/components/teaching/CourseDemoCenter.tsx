import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Eye,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  Sparkles,
  Table2,
} from 'lucide-react';
import { SOLAR_TERMS } from '../../engine/phenologyEngine';
import { generateWeatherSeries, simulateTrial } from '../../engine/trialEngine';
import type { CameraPreset, WeatherType } from '../../types/simulation';
import type { PlotSync } from '../lab/ExperimentLab';
import { FourPlotCharts } from './FourPlotCharts';
import type { TeachingEnvSync } from './FourPlotTeachingMode';
import { TeachingSummaryModal } from './TeachingSummaryModal';
import { buildFarmingPrescription } from './teachingPresets';
import { CollegeId, NJAU_COURSE_DEMOS } from './courseDemoPresets';

interface CourseDemoCenterProps {
  open: boolean;
  cameraPreset: CameraPreset;
  onCameraChange: (preset: CameraPreset) => void;
  onSyncPlots: (plots: PlotSync[] | null, env?: TeachingEnvSync) => void;
  onOpenAcademicModal: () => void;
  onOpenBioModal: () => void;
}

const SPEEDS = [0.5, 1, 2, 4] as const;

export const CourseDemoCenter: React.FC<CourseDemoCenterProps> = ({
  open,
  cameraPreset,
  onCameraChange,
  onSyncPlots,
  onOpenAcademicModal,
  onOpenBioModal,
}) => {
  const [collegeId, setCollegeId] = useState<CollegeId>('agronomy');
  const [currentDay, setCurrentDay] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [autoPauseKeyTerm, setAutoPauseKeyTerm] = useState<boolean>(true);
  const [folded, setFolded] = useState<boolean>(false);
  const [showSummary, setShowSummary] = useState<boolean>(false);
  const [activeKeyNoteIdx, setActiveKeyNoteIdx] = useState<number | null>(null);
  const visitedKeyTermsRef = useRef<Set<number>>(new Set());

  const demo = useMemo(
    () => NJAU_COURSE_DEMOS.find((d) => d.id === collegeId) ?? NJAU_COURSE_DEMOS[0],
    [collegeId]
  );
  const preset = demo.teachingPreset;

  // 为 4 块对照田分别生成天气（支持单田 weatherOverride，如未春化暖冬组）并运行 CropGrow 引擎
  const { results, termDayMap } = useMemo(() => {
    const startDoy = SOLAR_TERMS[preset.sowTermIndex].dayOfYear;
    const baseWeather = generateWeatherSeries(startDoy, preset.durationDays, preset.weatherControl, preset.seed);
    const res = preset.conditions.map((cond, idx) => {
      const plotWeather = cond.config.weatherOverride
        ? generateWeatherSeries(
            startDoy,
            preset.durationDays,
            { ...preset.weatherControl, ...cond.config.weatherOverride },
            preset.seed
          )
        : baseWeather;
      return simulateTrial(cond.config, plotWeather, preset.seed + idx * 17);
    });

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

  // 切换学院课例或打开时重置进度并恢复四田全景
  useEffect(() => {
    if (!open) return;
    setCurrentDay(0);
    setPlaying(false);
    setShowSummary(false);
    visitedKeyTermsRef.current = new Set([preset.sowTermIndex]);
    const firstKey = preset.keyTerms.find((k) => k.termIndex === preset.sowTermIndex);
    setActiveKeyNoteIdx(firstKey ? firstKey.termIndex : null);
    onCameraChange('overview');
  }, [open, collegeId, preset, onCameraChange]);

  const currentRecord0 = results[0]?.records[Math.min(currentDay, totalDays - 1)];
  const currentTermObj = useMemo(() => {
    const name = currentRecord0?.solarTerm ?? SOLAR_TERMS[preset.sowTermIndex].name;
    return SOLAR_TERMS.find((t) => t.name === name) ?? SOLAR_TERMS[preset.sowTermIndex];
  }, [currentRecord0, preset.sowTermIndex]);

  // 播放定时器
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

  // 实时同步 4 块 3D 田块 + 二十四节气气象氛围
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
      (currentRecord0?.rainMm ?? 0) >= 5
        ? 'rainy'
        : (currentRecord0?.tMean ?? 15) <= 1.5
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

  const dayRecords = useMemo(
    () => results.map((res) => res.records[Math.min(currentDay, res.records.length - 1)]),
    [results, currentDay]
  );

  const prescription = useMemo(
    () => buildFarmingPrescription(preset, currentTermObj.index, dayRecords),
    [preset, currentTermObj.index, dayRecords]
  );

  const activeKeyNote = useMemo(
    () => (activeKeyNoteIdx !== null ? preset.keyTerms.find((k) => k.termIndex === activeKeyNoteIdx) ?? null : null),
    [activeKeyNoteIdx, preset.keyTerms]
  );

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

  if (!open) return null;

  return (
    <>
      {/* 顶部大屏悬浮四田实时对照 HUD（不挡 3D 农田，投屏时学生一眼对照作物形态与数据） */}
      <div className="pointer-events-auto fixed top-[4.6rem] left-3 right-3 z-20 mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
          {preset.conditions.map((cond, idx) => {
            const rec = dayRecords[idx];
            const isFocused = cameraPreset === `plot_${idx}`;
            return (
              <button
                key={cond.plotIndex}
                type="button"
                onClick={() => onCameraChange(isFocused ? 'overview' : (`plot_${idx}` as CameraPreset))}
                className={`rounded-xl border px-2.5 py-1.5 text-left backdrop-blur-md transition ${
                  isFocused
                    ? 'border-amber-400 bg-slate-900/90 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                    : 'border-slate-700/70 bg-slate-950/72 hover:border-slate-500'
                }`}
                title="点击一键推近/拉回该田块 3D 特写镜头"
              >
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="flex items-center gap-1.5 font-bold text-white truncate">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: cond.color }} />
                    {idx + 1}号·{cond.shortName}
                  </span>
                  <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300 shrink-0">
                    {rec?.stageName ?? '播种'}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] tabular-nums text-slate-300">
                  <span>LAI <strong className="text-sky-300">{rec?.lai.toFixed(2) ?? '0.00'}</strong></span>
                  <span>健康 <strong className={(rec?.health ?? 90) < 60 ? 'text-rose-400' : 'text-emerald-300'}>{rec?.health ?? 90}</strong></span>
                  <span>病险 <strong className={(rec?.diseaseRisk ?? 10) >= 55 ? 'text-amber-300' : 'text-slate-300'}>{rec?.diseaseRisk ?? 0}%</strong></span>
                  <span>产 <strong className="text-amber-300">{rec?.estimatedYieldNow ?? 0}kg</strong></span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 底部讲台课程演示抽屉（支持一键大屏净视折叠，让 3D 农田占满 85%+ 屏幕） */}
      <div
        className={`pointer-events-auto fixed left-3 right-3 bottom-3 z-30 mx-auto max-w-6xl rounded-2xl border border-teal-400/40 bg-slate-950/90 text-slate-100 shadow-2xl backdrop-blur-md transition-all ${
          folded ? 'max-h-[3.5rem] overflow-hidden' : 'max-h-[58vh] overflow-y-auto'
        }`}
      >
        {/* 顶栏：南农三大学院课例切换 + 播放与镜头工具 */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/95 px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Presentation className="h-4 w-4 text-teal-400 shrink-0" />
            <span className="text-xs font-bold text-white mr-1">南农课程演示中心</span>
            {NJAU_COURSE_DEMOS.map((item) => (
              <button
                key={item.id}
                onClick={() => setCollegeId(item.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  collegeId === item.id
                    ? 'bg-teal-400 text-slate-950 shadow'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {item.id === 'agronomy' && '🌾 农学院 · 作物栽培学'}
                {item.id === 'plant-protection' && '🛡️ 植保学院 · 植物病理学'}
                {item.id === 'horticulture' && '🏡 园艺学院 · 设施园艺学'}
              </button>
            ))}
          </div>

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
              {playing ? '暂停' : currentDay >= totalDays - 1 ? '重播' : '开始演示'}
            </button>

            <button
              onClick={handleReset}
              className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
              title="重置本课例"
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

            <button
              onClick={() => onCameraChange('overview')}
              className={`hidden md:inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition ${
                cameraPreset === 'overview'
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
              }`}
              title="切回四田全景视角"
            >
              <Camera className="h-3 w-3" />
              全景
            </button>

            {demo.focusPlotHint && (
              <button
                onClick={() => onCameraChange(`plot_${demo.focusPlotHint!.plotIndex}` as CameraPreset)}
                className={`hidden md:inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition ${
                  cameraPreset === `plot_${demo.focusPlotHint.plotIndex}`
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                🎯 {demo.focusPlotHint.label}
              </button>
            )}

            <button
              onClick={() => setShowSummary(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
            >
              <Table2 className="h-3.5 w-3.5" />
              总结表
            </button>

            <button
              onClick={() => setFolded((f) => !f)}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-400/40 bg-teal-500/15 px-2 py-1 text-xs font-semibold text-teal-200 hover:bg-teal-500/25"
              title={folded ? '展开数据与讲台面板' : '折叠面板，大屏净视 3D 作物生长变化'}
            >
              <Eye className="h-3.5 w-3.5" />
              {folded ? '展开面板' : '大屏净视'}
              {folded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {!folded && (
          <div className="space-y-2.5 p-3">
            {/* 课程教案信息卡 + 3D 观察提示 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1 max-w-4xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-teal-500/20 border border-teal-400/40 px-2 py-0.5 text-[10px] font-semibold text-teal-200">
                    {demo.collegeName}
                  </span>
                  <span className="text-xs font-bold text-white">
                    {demo.courseName} · {demo.demoTitle}
                  </span>
                  <span className="text-[11px] text-slate-400">{demo.chapterTitle}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  <strong className="text-emerald-300">教学目标：</strong>{demo.teachingGoal}
                </p>
                <p className="text-[11px] text-amber-200/95 leading-relaxed">
                  <strong className="text-amber-300">👀 3D 作物形态看点：</strong>{demo.visualFocusTip}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <label className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950/70 px-2 py-1 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPauseKeyTerm}
                    onChange={(e) => setAutoPauseKeyTerm(e.target.checked)}
                    className="accent-teal-400"
                  />
                  关键节气停顿讲解
                </label>
                {demo.openBioKeyword && (
                  <button
                    onClick={onOpenBioModal}
                    className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[11px] text-emerald-200 hover:bg-emerald-500/25"
                  >
                    📖 调出病虫害图鉴
                  </button>
                )}
                <button
                  onClick={onOpenAcademicModal}
                  className="rounded-lg border border-violet-400/40 bg-violet-500/15 px-2 py-1 text-[11px] text-violet-200 hover:bg-violet-500/25"
                >
                  🎓 公式与文献
                </button>
              </div>
            </div>

            {/* 二十四节气时间轴 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-2.5 py-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-amber-300">
                  当前节气：{currentTermObj.name} · 第 {currentDay + 1}/{totalDays} 天 · {currentRecord0?.tMean ?? currentTermObj.defaultTemp}℃ · 降水 {currentRecord0?.rainMm ?? 0} mm
                </span>
                <span className="text-slate-400">点击任意节气节点可直接跳转，橙点为关键教学停顿节点</span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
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
                      className={`shrink-0 rounded-lg border px-2 py-0.5 text-[11px] font-medium transition ${
                        isCurrent
                          ? 'border-amber-400 bg-amber-400/25 text-amber-200 shadow'
                          : isPassed
                          ? 'border-teal-500/40 bg-teal-500/10 text-teal-200 hover:bg-teal-500/20'
                          : 'border-slate-700/70 bg-slate-800/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.name}
                      {isKey && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 关键节气停顿讲解卡 */}
            {activeKeyNote && (
              <div className="rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-teal-500/10 p-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 max-w-4xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                      <span className="text-xs font-bold text-amber-200">{activeKeyNote.title}</span>
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] text-amber-200">
                        「{activeKeyNote.proverb}」
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-relaxed">
                      <strong className="text-emerald-300">授课机理：</strong>{activeKeyNote.mechanism}
                    </p>
                    <p className="text-[11px] text-sky-200 leading-relaxed">
                      <strong className="text-sky-300">大屏观察引导：</strong>{activeKeyNote.compareTip}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setActiveKeyNoteIdx(null);
                        if (currentDay < totalDays - 1) setPlaying(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Play className="h-3.5 w-3.5" />
                      继续推演
                    </button>
                    <button
                      onClick={() => setActiveKeyNoteIdx(null)}
                      className="rounded-lg bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
                    >
                      收起
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 动态对比折线图 + 实时农事指导处方笺 */}
            <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-12">
              <div className="xl:col-span-8">
                <FourPlotCharts
                  results={results}
                  conditions={preset.conditions}
                  currentDay={currentDay}
                  totalDays={totalDays}
                />
              </div>
              <div className="xl:col-span-4 rounded-xl border border-teal-500/35 bg-slate-900/80 p-2.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <ClipboardList className="h-4 w-4 text-teal-400" />
                    <h3 className="text-xs font-bold text-teal-200">📋 实时农事指导处方笺</h3>
                  </div>
                  <span className="rounded bg-teal-500/15 px-1.5 py-0.5 text-[10px] text-teal-300">
                    {prescription.solarTermName}
                  </span>
                </div>
                <div className="mt-1.5 rounded-lg bg-slate-800/70 px-2 py-1 text-[11px] font-medium text-amber-200">
                  {prescription.headline}
                </div>
                <div className="mt-2 space-y-1.5">
                  {prescription.items.map((item) => {
                    const badgeCls =
                      item.level === 'danger'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : item.level === 'warn'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
                    return (
                      <div key={item.plotIndex} className="rounded-lg border border-slate-700/60 bg-slate-950/60 p-1.5 text-[11px]">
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
