import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  ClipboardList,
  FlaskConical,
  LineChart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Wand2,
  Wind,
} from 'lucide-react';
import { SOLAR_TERMS } from '../../engine/phenologyEngine';
import { generateWeatherSeries, simulateTrial, TrialConfig, TrialTerrain } from '../../engine/trialEngine';
import type { CameraPreset, WeatherType } from '../../types/simulation';
import type { PlotSync } from '../lab/ExperimentLab';
import { FourPlotCharts } from './FourPlotCharts';
import type { TeachingEnvSync } from './FourPlotTeachingMode';
import type { TeachingHighlightZone } from './TeachingGuide';
import type { GreenhouseTeardownType } from './GreenhouseTeardownModal';
import { TeachingDockHeader, startWithFieldView } from './TeachingDockHeader';
import { TeachingSummaryModal } from './TeachingSummaryModal';
import { TermTooltip } from './TermTooltip';
import { buildFarmingPrescription } from './teachingPresets';
import { CollegeId, NJAU_COURSE_DEMOS } from './courseDemoPresets';

interface CourseDemoCenterProps {
  open: boolean;
  collegeId: CollegeId;
  cameraPreset: CameraPreset;
  highlightZone?: TeachingHighlightZone;
  onCameraChange: (preset: CameraPreset) => void;
  onSyncPlots: (plots: PlotSync[] | null, env?: TeachingEnvSync) => void;
  onOpenAcademicModal: () => void;
  onOpenBioModal: () => void;
  onOpenTeardownModal?: (type: GreenhouseTeardownType) => void;
  onOpenLab?: () => void;
  onOpenFourPlot?: () => void;
  onSwitchCollege?: () => void;
}

const SPEEDS = [0.5, 1, 2, 4] as const;

const COLLEGE_HEADER_META: Record<CollegeId, { icon: string; name: string; sub: string; badgeClass: string }> = {
  agronomy: {
    icon: '🌾',
    name: '农学院',
    sub: '作物栽培学与耕作学',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  },
  'plant-protection': {
    icon: '🛡️',
    name: '植物保护学院',
    sub: '植物病理学与农业昆虫学',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
  horticulture: {
    icon: '🏡',
    name: '园艺学院',
    sub: '设施园艺学与微气候调控',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  },
};

export const CourseDemoCenter: React.FC<CourseDemoCenterProps> = ({
  open,
  collegeId,
  cameraPreset,
  highlightZone = 'none',
  onCameraChange,
  onSyncPlots,
  onOpenAcademicModal,
  onOpenBioModal,
  onOpenTeardownModal,
  onOpenLab,
  onOpenFourPlot,
  onSwitchCollege,
}) => {
  const [lessonId, setLessonId] = useState<string>(() => {
    const first = NJAU_COURSE_DEMOS.find((d) => d.id === collegeId);
    return first?.lessonId ?? 'agronomy-wheat';
  });
  const [currentDay, setCurrentDay] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [autoPauseKeyTerm, setAutoPauseKeyTerm] = useState<boolean>(true);
  const [folded, setFolded] = useState(startWithFieldView);
  const [dockTab, setDockTab] = useState<'guide' | 'whatif' | 'events' | 'charts'>('guide');
  const [showSummary, setShowSummary] = useState<boolean>(false);
  const [activeKeyNoteIdx, setActiveKeyNoteIdx] = useState<number | null>(null);
  const [selectedEditPlot, setSelectedEditPlot] = useState<number>(2);
  const [plotOverrides, setPlotOverrides] = useState<Record<number, Partial<Pick<TrialConfig, 'terrain' | 'fertilizer' | 'irrigated' | 'ventilation'>>>>({});
  const visitedKeyTermsRef = useRef<Set<number>>(new Set());

  const collegeLessons = useMemo(
    () => NJAU_COURSE_DEMOS.filter((d) => d.id === collegeId),
    [collegeId]
  );

  // 切换学院时自动切至该学院第一门课例，确保不显示其他学院课程
  useEffect(() => {
    if (!collegeLessons.some((d) => d.lessonId === lessonId)) {
      const first = collegeLessons[0];
      if (first) setLessonId(first.lessonId);
    }
  }, [collegeLessons, lessonId]);

  const collegeMeta = COLLEGE_HEADER_META[collegeId];

  const demo = useMemo(
    () => collegeLessons.find((d) => d.lessonId === lessonId) ?? collegeLessons[0] ?? NJAU_COURSE_DEMOS[0],
    [collegeLessons, lessonId]
  );
  const preset = demo.teachingPreset;

  // 原始预设基线结果（用于计算 What-If 处方干预前后的精准增减产对比）
  const { baselineResults, weatherByPlot } = useMemo(() => {
    const startDoy = SOLAR_TERMS[preset.sowTermIndex].dayOfYear;
    const baseWeather = generateWeatherSeries(startDoy, preset.durationDays, preset.weatherControl, preset.seed);
    const weatherByPlot = preset.conditions.map(cond => cond.config.weatherOverride
        ? generateWeatherSeries(
            startDoy,
            preset.durationDays,
            { ...preset.weatherControl, ...cond.config.weatherOverride },
            preset.seed
          )
        : baseWeather);
    const baselineResults = preset.conditions.map((cond, idx) =>
      simulateTrial(cond.config, weatherByPlot[idx], preset.seed + idx * 17));
    return { baselineResults, weatherByPlot };
  }, [preset]);

  // 结合学生/老师在「处方干预」中的自定义参数实时重算 4 块田
  const { results, termDayMap, effectiveConditions } = useMemo(() => {
    const effConds = preset.conditions.map((cond, idx) => {
      const ov = plotOverrides[idx];
      if (!ov) return cond;
      return {
        ...cond,
        config: { ...cond.config, ...ov },
      };
    });
    const res = effConds.map((cond, idx) => cond === preset.conditions[idx] ? baselineResults[idx]
      : simulateTrial(cond.config, weatherByPlot[idx], preset.seed + idx * 17));

    const map = new Map<number, number>();
    const recs = res[0]?.records ?? [];
    for (const termIdx of preset.termIndices) {
      const termName = SOLAR_TERMS[termIdx].name;
      const found = recs.findIndex((r) => r.solarTerm === termName);
      map.set(termIdx, found >= 0 ? found : 0);
    }
    return { results: res, termDayMap: map, effectiveConditions: effConds };
  }, [preset, plotOverrides, baselineResults, weatherByPlot]);

  const totalDays = results[0]?.records.length ?? preset.durationDays;

  useEffect(() => {
    if (!open) return;
    setCurrentDay(0);
    setPlaying(false);
    setShowSummary(false);
    setPlotOverrides({});
    setSelectedEditPlot(demo.focusPlotHint?.plotIndex ?? 1);
    visitedKeyTermsRef.current = new Set([preset.sowTermIndex]);
    const firstKey = preset.keyTerms.find((k) => k.termIndex === preset.sowTermIndex);
    setActiveKeyNoteIdx(firstKey ? firstKey.termIndex : null);
    onCameraChange('overview');
  }, [open, demo.lessonId, demo.focusPlotHint?.plotIndex, preset, onCameraChange]);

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
              setDockTab('guide');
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
      const cond = effectiveConditions[idx];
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
  }, [open, currentDay, totalDays, results, effectiveConditions, currentRecord0, currentTermObj, onSyncPlots]);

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

  // 汇总截至当前天的四田关键农情事件流（把 3D 变化、折线拐点与机理/文献串成因果链）
  const timelineEvents = useMemo(() => {
    const list: Array<{
      key: string;
      day: number;
      plotIndex: number;
      plotName: string;
      color: string;
      type: string;
      message: string;
    }> = [];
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
            type: ev.type,
            message: ev.message,
          });
        }
      });
    });
    return list.sort((a, b) => b.day - a.day || a.plotIndex - b.plotIndex).slice(0, 40);
  }, [results, preset.conditions, currentDay]);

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

  const togglePlayback = () => {
    if (currentDay >= totalDays - 1) handleReset();
    setActiveKeyNoteIdx(null);
    setPlaying(value => !value);
  };

  if (!open) return null;

  return (
    <>
      {/* 左侧竖排四田实时对照 HUD（位于顶栏与时间条下方，完全不遮挡中间四块农田） */}
      <aside className={`pointer-events-auto fixed left-3 top-[8.2rem] z-20 hidden md:flex w-48 lg:w-52 flex-col gap-1.5 rounded-2xl p-1 transition ${folded ? '!hidden' : ''} ${highlightZone === 'left-hud' ? 'guide-highlight-zone' : ''}`}>
        <div className="rounded-xl border border-slate-700/70 bg-slate-950/75 px-2.5 py-1.5 backdrop-blur-md">
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
            <span>{currentTermObj.name} · 第 {currentDay + 1}/{totalDays} 天</span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-300">
            均温 {currentRecord0?.tMean ?? currentTermObj.defaultTemp}℃ · 降水 {currentRecord0?.rainMm ?? 0} mm
          </div>
        </div>

        {preset.conditions.map((cond, idx) => {
          const rec = dayRecords[idx];
          const isFocused = cameraPreset === `plot_${idx}`;
          return (
            <button
              key={cond.plotIndex}
              type="button"
              onClick={() => onCameraChange(isFocused ? 'overview' : (`plot_${idx}` as CameraPreset))}
              className={`rounded-xl border px-2.5 py-2 text-left backdrop-blur-md transition ${
                isFocused
                  ? 'border-amber-400 bg-slate-900/92 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                  : 'border-slate-700/70 bg-slate-950/72 hover:border-slate-500'
              }`}
              title="点击一键推近/拉回该田块 3D 特写镜头"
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
                <span>健康 <strong className={(rec?.health ?? 90) < 60 ? 'text-rose-400' : 'text-emerald-300'}>{rec?.health ?? 90}</strong></span>
                <span>病险 <strong className={(rec?.diseaseRisk ?? 10) >= 55 ? 'text-amber-300' : 'text-slate-300'}>{rec?.diseaseRisk ?? 0}%</strong></span>
                <span>产 <strong className="text-amber-300">{rec?.estimatedYieldNow ?? 0}kg</strong></span>
              </div>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onCameraChange('overview')}
          className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-md transition ${
            cameraPreset === 'overview'
              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
              : 'border-slate-700 bg-slate-950/75 text-slate-300 hover:text-white'
          }`}
        >
          <Camera className="h-3.5 w-3.5" />
          回四田全景
        </button>
      </aside>

      {/* 右侧贴边停靠栏（中间 3D 四块农田 100% 无遮挡！） */}
      <aside aria-label="课程演示中心" data-folded={folded}
        className={`teaching-dock pointer-events-auto fixed right-3 z-30 flex flex-col rounded-2xl border border-teal-400/40 bg-slate-950/90 text-slate-100 shadow-2xl backdrop-blur-md transition-all ${
          folded
            ? 'bottom-3 w-auto max-w-[22rem]'
            : 'top-[5.2rem] bottom-3 w-[min(25.5rem,calc(100vw-1.5rem))]'
        } ${highlightZone === 'right-dock' ? 'guide-highlight-zone' : ''}`}
      >
        {/* 顶栏 */}
        <TeachingDockHeader title={`${collegeMeta.icon} ${collegeMeta.name}课程`} lesson={demo.demoTitle} term={currentTermObj.name}
          day={currentDay + 1} days={totalDays} panelId="course-controls" folded={folded} playing={playing}
          onFold={() => setFolded(value => !value)} onPlay={togglePlayback} onSummary={() => setShowSummary(true)} />
        <div id="course-controls" hidden={folded} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
            {/* 当前学院横幅 + 院内专属课例列表（仅展示本学院课程） */}
            <div className="space-y-1.5">
              <div className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${collegeMeta.badgeClass}`}>
                <div className="min-w-0">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>{collegeMeta.icon}</span>
                    <span>{collegeMeta.name}</span>
                    <span className="rounded-full bg-slate-950/50 px-1.5 py-0.5 text-[9px] font-medium">
                      {collegeLessons.length} 门课例
                    </span>
                  </div>
                  <div className="text-[10px] opacity-85 truncate mt-0.5">{collegeMeta.sub}</div>
                </div>
                {onSwitchCollege && (
                  <button
                    type="button"
                    onClick={onSwitchCollege}
                    className="shrink-0 rounded-lg border border-white/20 bg-slate-950/50 px-2 py-1 text-[10px] font-semibold text-white hover:bg-slate-900 transition"
                  >
                    ⇄ 切换学院
                  </button>
                )}
              </div>

              {collegeLessons.length > 0 && (
                <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-900/75 p-1">
                  {collegeLessons.map((item) => (
                    <button
                      key={item.lessonId}
                      onClick={() => setLessonId(item.lessonId)}
                      className={`flex-1 min-w-[6.2rem] rounded-md px-2 py-1.5 text-[10px] font-semibold transition ${
                        demo.lessonId === item.lessonId
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50 shadow-sm'
                          : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {item.shortLessonLabel}
                    </button>
                  ))}
                </div>
              )}

              {/* 院内融合工具直达（探究实验 / 四田推演 / 生物百科 / 温室拆解） */}
              <div className="flex flex-wrap gap-1">
                {onOpenLab && (
                  <button
                    type="button"
                    onClick={onOpenLab}
                    className="flex-1 min-w-[5.8rem] rounded-lg border border-purple-400/40 bg-purple-500/15 hover:bg-purple-500/30 px-2 py-1 text-[10px] font-semibold text-purple-200 transition"
                  >
                    🔬 院内探究实验
                  </button>
                )}
                {onOpenFourPlot && (collegeId === 'agronomy' || collegeId === 'horticulture') && (
                  <button
                    type="button"
                    onClick={onOpenFourPlot}
                    className="flex-1 min-w-[5.8rem] rounded-lg border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/30 px-2 py-1 text-[10px] font-semibold text-emerald-200 transition"
                  >
                    📚 {collegeId === 'horticulture' ? '园艺四田推演' : '大田四田推演'}
                  </button>
                )}
                {collegeId === 'plant-protection' && (
                  <button
                    type="button"
                    onClick={onOpenBioModal}
                    className="flex-1 min-w-[5.8rem] rounded-lg border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/30 px-2 py-1 text-[10px] font-semibold text-amber-200 transition"
                  >
                    📖 病虫害生物百科
                  </button>
                )}
                {collegeId === 'horticulture' && onOpenTeardownModal && (
                  <button
                    type="button"
                    onClick={() => onOpenTeardownModal('solar')}
                    className="flex-1 min-w-[5.8rem] rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/30 px-2 py-1 text-[10px] font-semibold text-sky-200 transition"
                  >
                    🏗️ 温室 3D 拆解
                  </button>
                )}
              </div>

              {/* 园艺学院设施拱棚专属交互开关：春季放风降湿 */}
              {demo.supportsVentilationToggle && (() => {
                const vIdx = demo.supportsVentilationToggle.plotIndex;
                const ventOn = Boolean(effectiveConditions[vIdx]?.config.ventilation);
                const baseRec = baselineResults[vIdx]?.records[Math.min(currentDay, totalDays - 1)];
                const nowRec = results[vIdx]?.records[Math.min(currentDay, totalDays - 1)];
                const riskDrop = (baseRec?.diseaseRisk ?? 0) - (nowRec?.diseaseRisk ?? 0);
                const yieldGain = (results[vIdx]?.estimatedYield ?? 0) - (baselineResults[vIdx]?.estimatedYield ?? 0);
                return (
                  <div className="rounded-xl border border-sky-400/45 bg-gradient-to-r from-sky-950/70 via-slate-900/90 to-teal-950/60 p-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-200">
                        <Wind className={`h-3.5 w-3.5 ${ventOn ? 'text-emerald-300 animate-pulse' : 'text-sky-400'}`} />
                        <span>{demo.supportsVentilationToggle.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPlotOverrides((prev) => ({
                            ...prev,
                            [vIdx]: { ...(prev[vIdx] ?? {}), ventilation: !ventOn },
                          }))
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                          ventOn
                            ? 'bg-emerald-400 text-slate-950 shadow'
                            : 'bg-slate-800 text-slate-300 border border-slate-600 hover:bg-slate-700'
                        }`}
                      >
                        {ventOn ? '🌬️ 已开棚放风' : '已关闭（点击放风）'}
                      </button>
                    </div>
                    <div className="mt-1 text-[10px] text-slate-300 leading-snug">
                      {ventOn ? (
                        <span className="text-emerald-200">
                          春季升温自动揭膜通风：当前病害风险 {riskDrop > 0 ? `降低 ${riskDrop}%` : '已受控'}，全期预计增产{' '}
                          <strong className="text-amber-300">{yieldGain >= 0 ? `+${yieldGain}` : yieldGain} kg/亩</strong>！
                        </span>
                      ) : (
                        <span>
                          未开启通风：春季升温后棚内高温高湿易诱发病害。点击右侧开关亲手体验“放风降湿”效果！
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 播放控制 + 倍速 + 关键节气暂停 */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-800 bg-slate-900/75 p-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={togglePlayback}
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
                  className="accent-teal-400"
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
                <span className="text-[10px] text-slate-400">
                  {currentRecord0?.tMean ?? currentTermObj.defaultTemp}℃ · 雨 {currentRecord0?.rainMm ?? 0}mm
                </span>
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
                          ? 'border-teal-500/40 bg-teal-500/10 text-teal-200'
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

            {/* 关键节气停顿讲解卡 */}
            {activeKeyNote && (
              <div className="rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-500/15 via-slate-900/90 to-teal-500/10 p-2.5 space-y-1.5">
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

            {/* 侧边栏四 Tab：教案处方 / 处方干预 / 事件轴 / 对比折线 */}
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
              <button
                onClick={() => setDockTab('guide')}
                className={`inline-flex items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                  dockTab === 'guide' ? 'bg-teal-500/25 text-teal-200 border border-teal-400/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ClipboardList className="h-3 w-3 shrink-0" />
                教案处方
              </button>
              <button
                onClick={() => setDockTab('whatif')}
                className={`inline-flex items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                  dockTab === 'whatif' ? 'bg-pink-500/25 text-pink-200 border border-pink-400/50' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FlaskConical className="h-3 w-3 shrink-0" />
                处方干预{Object.keys(plotOverrides).length > 0 ? '●' : ''}
              </button>
              <button
                onClick={() => setDockTab('events')}
                className={`inline-flex items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                  dockTab === 'events' ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Activity className="h-3 w-3 shrink-0" />
                事件({timelineEvents.length})
              </button>
              <button
                onClick={() => setDockTab('charts')}
                className={`inline-flex items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                  dockTab === 'charts' ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LineChart className="h-3 w-3 shrink-0" />
                折线图
              </button>
            </div>

            {/* 面向零基础大一新生的农学术语随手释义条 */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg border border-slate-800/80 bg-slate-900/50 px-2.5 py-1 text-[10px] text-slate-400">
              <span className="text-slate-500">术语速查:</span>
              <TermTooltip term="lai" label="LAI" className="text-sky-300" />
              <TermTooltip term="pvt" label="PVT" className="text-emerald-300" />
              <TermTooltip term="vernalization" label="春化" className="text-amber-300" />
              <TermTooltip term="scab" label="赤霉病" className="text-rose-300" />
              <TermTooltip term="yield3" label="三要素" className="text-teal-300" />
            </div>

            {dockTab === 'guide' ? (
              <div className="space-y-2.5">
                {/* 课程教案与 3D 观察重点 */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-1.5">
                  <div className="text-xs font-bold text-white">
                    {demo.courseName} · {demo.demoTitle}
                  </div>
                  <div className="text-[10px] text-slate-400">{demo.chapterTitle}</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <strong className="text-emerald-300">教学目标：</strong>{demo.teachingGoal}
                  </p>
                  <p className="text-[11px] text-amber-200/95 leading-relaxed">
                    <strong className="text-amber-300">👀 3D 观察点：</strong>{demo.visualFocusTip}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {demo.focusPlotHint && (
                      <button
                        onClick={() => onCameraChange(`plot_${demo.focusPlotHint!.plotIndex}` as CameraPreset)}
                        className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-[10px] text-amber-200 hover:bg-amber-500/25"
                      >
                        🎯 {demo.focusPlotHint.label}
                      </button>
                    )}
                    {demo.openBioKeyword && (
                      <button
                        onClick={onOpenBioModal}
                        className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[10px] text-emerald-200 hover:bg-emerald-500/25"
                      >
                        📖 调出病虫害图鉴
                      </button>
                    )}
                    {collegeId === 'horticulture' && onOpenTeardownModal && (
                      <>
                        <button
                          onClick={() => onOpenTeardownModal('plastic-arch')}
                          className="rounded-md border border-emerald-400/50 bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                        >
                          🏗️ 8种温室拆解库
                        </button>
                        <button
                          onClick={() => onOpenTeardownModal('solar')}
                          className="rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30"
                        >
                          🌞 日光温室
                        </button>
                        <button
                          onClick={() => onOpenTeardownModal('glass')}
                          className="rounded-md border border-sky-400/50 bg-sky-500/15 px-2 py-1 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/30"
                        >
                          🏛️ 玻璃连栋
                        </button>
                      </>
                    )}
                    <button
                      onClick={onOpenAcademicModal}
                      className="rounded-md border border-violet-400/40 bg-violet-500/15 px-2 py-1 text-[10px] text-violet-200 hover:bg-violet-500/25"
                    >
                      🎓 公式与文献
                    </button>
                  </div>
                </div>

                {/* 实时农事指导处方笺 */}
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
              </div>
            ) : dockTab === 'whatif' ? (
              (() => {
                const idx = selectedEditPlot;
                const eff = effectiveConditions[idx];
                const baseRes = baselineResults[idx];
                const nowRes = results[idx];
                const yieldDiff = nowRes.estimatedYield - baseRes.estimatedYield;
                const healthDiff = nowRes.finalHealth - baseRes.finalHealth;
                const hasOverride = Boolean(plotOverrides[idx]);
                const updatePlotOverride = (patch: Partial<Pick<TrialConfig, 'terrain' | 'fertilizer' | 'irrigated'>>) => {
                  setPlotOverrides((prev) => ({
                    ...prev,
                    [idx]: { ...(prev[idx] ?? {}), ...patch },
                  }));
                };
                return (
                  <div className="space-y-2.5 rounded-xl border border-pink-500/35 bg-slate-900/85 p-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                      <span className="text-xs font-bold text-pink-200 flex items-center gap-1">
                        <FlaskConical className="h-3.5 w-3.5 text-pink-400" />
                        课堂假设干预（What-If 试错）
                      </span>
                      {Object.keys(plotOverrides).length > 0 && (
                        <button
                          type="button"
                          onClick={() => setPlotOverrides({})}
                          className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 hover:bg-slate-700"
                        >
                          全部还原
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      选定任意一块受灾/对照田，尝试修改它的板块、施肥或灌溉，3D 农田与全周期曲线将实时重算，直观验证农艺处方能救回多少产量！
                    </p>

                    {/* 选择要干预的田块 */}
                    <div className="grid grid-cols-2 gap-1">
                      {preset.conditions.map((c, i) => (
                        <button
                          key={c.plotIndex}
                          type="button"
                          onClick={() => {
                            setSelectedEditPlot(i);
                            onCameraChange(`plot_${i}` as CameraPreset);
                          }}
                          className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition ${
                            selectedEditPlot === i
                              ? 'border-pink-400 bg-pink-500/20 text-white'
                              : 'border-slate-700/70 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <span className="inline-block h-2 w-2 rounded-full mr-1" style={{ backgroundColor: c.color }} />
                          {i + 1}号·{c.shortName}
                          {plotOverrides[i] && <span className="ml-1 text-[9px] text-pink-300">(已改)</span>}
                        </button>
                      ))}
                    </div>

                    {/* 干预参数控件 */}
                    <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-[11px]">
                      <div>
                        <div className="mb-1 text-slate-300 font-medium">农田与设施温室板块（11 种）</div>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              { id: 'dryland', label: '旱地高畦' },
                              { id: 'paddy', label: '水田' },
                              { id: 'mulch', label: '地膜滴灌' },
                              { id: 'greenhouse', label: '塑料大棚' },
                              { id: 'solar_greenhouse', label: '日光温室' },
                              { id: 'glass_greenhouse', label: '玻璃连栋' },
                              { id: 'multispan_film_greenhouse', label: '连栋薄膜' },
                              { id: 'pc_sheet_greenhouse', label: 'PC阳光板' },
                              { id: 'sawtooth_greenhouse', label: '锯齿形' },
                              { id: 'photovoltaic_greenhouse', label: '光伏温室' },
                              { id: 'geodesic_dome_greenhouse', label: '穹顶温室' },
                            ] as Array<{ id: TrialTerrain; label: string }>
                          ).map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => updatePlotOverride({ terrain: t.id })}
                              className={`rounded-md py-1 text-[10px] font-semibold transition ${
                                eff.config.terrain === t.id
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between text-slate-300">
                          <span className="font-medium">施肥量调控</span>
                          <span className="font-mono font-bold text-amber-300">{eff.config.fertilizer}%</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          step={5}
                          value={eff.config.fertilizer}
                          onChange={(e) => updatePlotOverride({ fertilizer: Number(e.target.value) })}
                          className="w-full accent-pink-400"
                        />
                        <div className="flex justify-between text-[9px] text-slate-500">
                          <span>10% 缺肥</span>
                          <span>65–75% 均衡高产</span>
                          <span>100% 过量徒长</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <label className="inline-flex items-center gap-1.5 text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={eff.config.irrigated}
                            onChange={(e) => updatePlotOverride({ irrigated: e.target.checked })}
                            className="accent-emerald-400"
                          />
                          开启按需灌溉
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            updatePlotOverride({
                              terrain: preset.crop === 'rice' ? 'paddy' : 'dryland',
                              fertilizer: 70,
                              irrigated: true,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/35"
                        >
                          <Wand2 className="h-3 w-3" />
                          一键套用推荐处方
                        </button>
                      </div>
                    </div>

                    {/* 干预前后量化对比结果卡 */}
                    <div className="rounded-xl border border-emerald-500/35 bg-gradient-to-br from-slate-950/90 to-emerald-950/30 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-emerald-200">
                          📊 {idx + 1}号田全周期干预收益对比
                        </span>
                        {hasOverride && (
                          <span className="rounded bg-pink-500/20 px-1.5 py-0.5 text-[10px] text-pink-200">
                            已生效
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                        <div className="rounded-lg bg-slate-900/80 p-2">
                          <div className="text-[10px] text-slate-400">最终预估亩产</div>
                          <div className="mt-0.5 flex items-baseline gap-1.5">
                            <span className="text-slate-400 line-through text-[10px]">{baseRes.estimatedYield}kg</span>
                            <span className="text-sm font-bold text-amber-300">{nowRes.estimatedYield}kg</span>
                          </div>
                          <div className={`text-[10px] font-semibold ${yieldDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {yieldDiff === 0 ? '无变化' : `${yieldDiff > 0 ? '+' : ''}${yieldDiff} kg (${baseRes.estimatedYield > 0 ? `${yieldDiff > 0 ? '+' : ''}${Math.round((yieldDiff / baseRes.estimatedYield) * 100)}%` : '—'})`}
                          </div>
                        </div>
                        <div className="rounded-lg bg-slate-900/80 p-2">
                          <div className="text-[10px] text-slate-400">收获期健康度</div>
                          <div className="mt-0.5 flex items-baseline gap-1.5">
                            <span className="text-slate-400 line-through text-[10px]">{baseRes.finalHealth}</span>
                            <span className="text-sm font-bold text-emerald-300">{nowRes.finalHealth} 分</span>
                          </div>
                          <div className={`text-[10px] font-semibold ${healthDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {healthDiff === 0 ? '无变化' : `${healthDiff > 0 ? '+' : ''}${healthDiff} 分`}
                          </div>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-300 tabular-nums">
                        三要素变化：穗数 {baseRes.yieldComponents.paniclesPerMu}→<strong className="text-white">{nowRes.yieldComponents.paniclesPerMu}</strong> · 粒数 {baseRes.yieldComponents.grainsPerPanicle}→<strong className="text-white">{nowRes.yieldComponents.grainsPerPanicle}</strong> · 千粒重 {baseRes.yieldComponents.thousandGrainWeight}→<strong className="text-white">{nowRes.yieldComponents.thousandGrainWeight}g</strong>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : dockTab === 'events' ? (
              <div className="space-y-1.5 rounded-xl border border-amber-500/30 bg-slate-900/80 p-2.5">
                <div className="flex items-center justify-between text-[11px] border-b border-slate-800 pb-1.5">
                  <span className="font-bold text-amber-200">📌 农情关键事件因果轴</span>
                  <span className="text-[10px] text-slate-400">点击条目可跳回发生当天</span>
                </div>
                {timelineEvents.length === 0 ? (
                  <p className="py-4 text-center text-[11px] text-slate-400">
                    点击上方「开始演示」或点击任意节气，即可实时追踪各田块的春化、抽穗、渍害与病害触发事件。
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
              <FourPlotCharts
                results={results}
                conditions={preset.conditions}
                currentDay={currentDay}
                totalDays={totalDays}
                compact
              />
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
