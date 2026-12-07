import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Droplets,
  Flame,
  GraduationCap,
  HelpCircle,
  Info,
  Layers,
  Leaf,
  Moon,
  PanelBottomClose,
  PanelBottomOpen,
  Pause,
  Play,
  Sparkles,
  Sprout,
  Sun,
  Thermometer,
  TriangleAlert,
  Wind,
} from 'lucide-react';
import { FarmlandCanvas } from './scene/FarmlandCanvas';
import { DISASTERS, rollDisaster, rollWeatherForTerm, seasonOfDayOfYear, type ActiveDisaster, type DisasterType } from './engine/disasters';
import {
  HighlightZone,
  OnboardingGuide,
  PresetScenarioId,
  SCENARIO_CARDS,
} from './components/OnboardingGuide';
import type { GranularSpotlight } from './components/AdvancedTutorial';
import type { PlotSync } from './components/lab/ExperimentLab';
import type { TeachingEnvSync } from './components/teaching/FourPlotTeachingMode';
import type { GreenhouseTeardownType } from './components/teaching/GreenhouseTeardownModal';
import type { CollegeId } from './components/teaching/courseDemoPresets';
import type { TeachingHighlightZone } from './components/teaching/TeachingGuide';
import { AppMode, ModeSelectorModal } from './components/ModeSelectorModal';

const COLLEGE_LABELS: Record<CollegeId, string> = {
  agronomy: '🌾 农学院',
  'plant-protection': '🛡️ 植物保护学院',
  horticulture: '🏡 园艺学院',
};

const CollegeSelectorModal = lazy(() =>
  import('./components/teaching/CollegeSelectorModal').then((m) => ({ default: m.CollegeSelectorModal }))
);

const AdvancedTutorial = lazy(() =>
  import('./components/AdvancedTutorial').then((m) => ({ default: m.AdvancedTutorial }))
);
const PlotComparison = lazy(() =>
  import('./components/PlotComparison').then((m) => ({ default: m.PlotComparison }))
);
const ExperimentLab = lazy(() =>
  import('./components/lab/ExperimentLab').then((m) => ({ default: m.ExperimentLab }))
);
const BioEncyclopedia = lazy(() =>
  import('./components/bio/BioEncyclopedia').then((m) => ({ default: m.BioEncyclopedia }))
);
const ReferencesPanel = lazy(() =>
  import('./components/lab/ReferencesPanel').then((m) => ({ default: m.ReferencesPanel }))
);
const FourPlotTeachingMode = lazy(() =>
  import('./components/teaching/FourPlotTeachingMode').then((m) => ({ default: m.FourPlotTeachingMode }))
);
const CourseDemoCenter = lazy(() =>
  import('./components/teaching/CourseDemoCenter').then((m) => ({ default: m.CourseDemoCenter }))
);
const GreenhouseTeardownModal = lazy(() =>
  import('./components/teaching/GreenhouseTeardownModal').then((m) => ({ default: m.GreenhouseTeardownModal }))
);
const TeachingGuide = lazy(() =>
  import('./components/teaching/TeachingGuide').then((m) => ({ default: m.TeachingGuide }))
);
import {
  advanceSimulation,
  CROP_METADATA,
  createInitialSimulationState,
  evaluateSimulation,
  setGrowthStage,
  SOLAR_TERMS,
  TERRAIN_METADATA,
} from './engine/phenologyEngine';
import {
  CameraPreset,
  CropType,
  GrowthStage,
  PlotId,
  PlotState,
  PlotTerrainType,
  SimulationState,
  WeatherType,
} from './types/simulation';

const WEATHER_OPTIONS: Array<{ value: WeatherType; label: string }> = [
  { value: 'sunny', label: '☀️ 晴朗' },
  { value: 'cloudy', label: '⛅ 多云' },
  { value: 'rainy', label: '🌧️ 降雨' },
  { value: 'snowy', label: '❄️ 瑞雪' },
  { value: 'drought', label: '🔥 伏旱' },
];

const STAGE_NAMES: Record<GrowthStage, string> = {
  0: '阶段0 · 刚播种发芽',
  1: '阶段1 · 嫩绿幼苗期',
  2: '阶段2 · 枝叶茂盛期',
  3: '阶段3 · 抽穗/开花期',
  4: '阶段4 · 金黄成熟期',
};

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const App: React.FC = () => {
  const [simState, setSimState] = useState<SimulationState>(() => createInitialSimulationState());
  const [activePlotId, setActivePlotId] = useState<PlotId>(2);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [autoRotateCamera, setAutoRotateCamera] = useState<boolean>(false);
  const [autoCycleDayNight, setAutoCycleDayNight] = useState<boolean>(false);
  const [autoSyncStageWithTerm, setAutoSyncStageWithTerm] = useState<boolean>(true);
  const [showScienceModal, setShowScienceModal] = useState<boolean>(false);
  const [showScenarioDrawer, setShowScenarioDrawer] = useState<boolean>(false);
  const [mobilePanel, setMobilePanel] = useState<'none' | 'tools' | 'weather' | 'plot' | 'calendar'>('none');
  const [disaster, setDisaster] = useState<ActiveDisaster | null>(null);
  const [disasterKey, setDisasterKey] = useState(0);
  const [disasterDismissed, setDisasterDismissed] = useState(false);
  const [consoleFolded, setConsoleFolded] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [highlightZone, setHighlightZone] = useState<HighlightZone>('none');
  const [granularSpotlight, setGranularSpotlight] = useState<GranularSpotlight>('none');
  const [showAdvancedTutorial, setShowAdvancedTutorial] = useState<boolean>(false);
  const [showDataLegendTip, setShowDataLegendTip] = useState<string | null>(null);
  const [appMode, setAppMode] = useState<AppMode | null>(() => {
    // DEV 调试捷径：?mode=free|teaching 跳过模式选择（生产构建完全不受影响）
    if (import.meta.env.DEV) {
      const q = new URLSearchParams(window.location.search).get('mode');
      if (q === 'free' || q === 'teaching') return q;
    }
    return null;
  });
  const [teachingTab, setTeachingTab] = useState<'course' | 'fourplot' | 'lab'>('course');
  const [activeCollege, setActiveCollege] = useState<CollegeId | null>(null);
  const [showTeachingGuide, setShowTeachingGuide] = useState<boolean>(false);
  const [teachingHighlightZone, setTeachingHighlightZone] = useState<TeachingHighlightZone>('none');
  const [showLab, setShowLab] = useState<boolean>(false);
  const [showTeachingMode, setShowTeachingMode] = useState<boolean>(false);
  const [showBio, setShowBio] = useState<boolean>(false);
  const [labFolded, setLabFolded] = useState(false);
  const [showReferences, setShowReferences] = useState<boolean>(false);
  const [teardownModal, setTeardownModal] = useState<{ open: boolean; type: GreenhouseTeardownType }>({ open: false, type: 'solar' });
  const preLabSnapshot = useRef<SimulationState | null>(null);

  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);

  const handleEnterMode = useCallback((mode: AppMode) => {
    setAppMode(mode);
    setMobilePanel('none');
    setShowScenarioDrawer(false);
    setShowAdvancedTutorial(false);
    if (mode === 'teaching') {
      setShowOnboarding(false);
      setConsoleFolded(false);
      setCameraPreset('overview');
      setTeachingTab('course');
      setActiveCollege(null);
      setShowLab(false);
      setShowTeachingMode(false);
      setShowTeachingGuide(false);
    } else {
      // 切回自由模式：恢复进入教学/实验前的自由沙盘状态
      setActiveCollege(null);
      setShowTeachingGuide(false);
      setTeachingHighlightZone('none');
      setShowLab(false);
      setShowTeachingMode(false);
      if (preLabSnapshot.current) {
        setSimState(preLabSnapshot.current);
        preLabSnapshot.current = null;
      }
      try {
        const shouldGuide =
          !window.matchMedia('(max-width: 1023px)').matches &&
          localStorage.getItem('farmland_onboarding_seen_v1') !== '1';
        setShowOnboarding(shouldGuide);
      } catch {
        setShowOnboarding(false);
      }
    }
  }, []);

  const handleSelectCollege = useCallback((college: CollegeId) => {
    setActiveCollege(college);
    setTeachingTab('course');
    setShowLab(false);
    setShowTeachingMode(false);
    setCameraPreset('overview');
    try {
      setShowTeachingGuide(
        !window.matchMedia('(max-width: 1023px)').matches &&
          localStorage.getItem('farmland_teaching_guide_seen_v1') !== '1'
      );
    } catch {
      setShowTeachingGuide(!window.matchMedia('(max-width: 1023px)').matches);
    }
  }, []);

  const handleOpenCollegeDirectory = useCallback(() => {
    setMobilePanel('none');
    setShowLab(false);
    setShowTeachingMode(false);
    setShowTeachingGuide(false);
    setActiveCollege(null);
  }, []);

  const handleSelectTeachingTab = useCallback((tab: 'course' | 'fourplot' | 'lab') => {
    setMobilePanel('none');
    setTeachingTab(tab);
    setCameraPreset('overview');
    if (tab === 'lab') {
      setShowTeachingMode(false);
      setLabFolded(false);
      setShowLab(true);
    } else if (tab === 'fourplot') {
      setShowLab(false);
      setShowTeachingMode(true);
    } else {
      setShowLab(false);
      setShowTeachingMode(false);
    }
  }, []);

  const handleHighlightChange = useCallback((zone: HighlightZone) => {
    setHighlightZone(zone);
    if (zone === 'left') setMobilePanel('weather');
    if (zone === 'right') setMobilePanel('plot');
    if (zone === 'bottom') setMobilePanel('calendar');
    if (zone === 'top') setMobilePanel('tools');
  }, []);

  const handleSpotlightChange = useCallback((target: GranularSpotlight) => {
    setGranularSpotlight(target);
    if (target !== 'none') setMobilePanel('plot');
  }, []);

  const currentSolarTerm = SOLAR_TERMS[simState.solarTermIndex] || SOLAR_TERMS[0];
  const activePlot = simState.plots[activePlotId];
  const activeCropMeta = CROP_METADATA[activePlot.cropType] ?? CROP_METADATA.wheat;

  useEffect(() => {
    const timeline = timelineRef.current;
    const selected = timeline?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!timeline || !selected) return;
    timeline.scrollLeft = selected.offsetLeft - (timeline.clientWidth - selected.offsetWidth) / 2;
  }, [simState.solarTermIndex, mobilePanel]);

  useEffect(() => {
    if (!autoCycleDayNight) return;
    const timer = window.setInterval(() => {
      setSimState((prev) => ({
        ...prev,
        timeOfDay: (prev.timeOfDay + 0.08) % 24,
      }));
    }, 50);
    return () => window.clearInterval(timer);
  }, [autoCycleDayNight]);

  const handleSelectSolarTerm = (idx: number) => {
    const term = SOLAR_TERMS[idx];
    // 天气不再按节气固定——按季节概率 roll（冬季也有晴天！）
    const season = seasonOfDayOfYear(term.dayOfYear);
    const rolledWeather = rollWeatherForTerm(term.defaultWeather, season) as SimulationState['weather'];
    // 灾害 roll：无活跃灾害时按季节概率判定
    if (!disaster) {
      const rolled = rollDisaster(term.dayOfYear);
      if (rolled) {
        // 延迟一拍触发，先让节气切换完成
        window.setTimeout(() => triggerDisaster(rolled), 60);
      }
    }
    setSimState((prev) =>
      evaluateSimulation(
        {
          solarTermIndex: term.index,
          solarTermName: term.name,
          dayOfYear: term.dayOfYear,
          timeOfDay: prev.timeOfDay,
          temperature: term.defaultTemp,
          rainfall: term.defaultRainfall,
          sunlight: term.defaultSunlight,
          weather: rolledWeather,
        },
        prev.plots,
        autoSyncStageWithTerm
      )
    );
  };

  // 触发灾害：环境改写 + 作物损害一次结算（健康损失持续——灾害的"灾后遗症"）
  const triggerDisaster = (type: DisasterType) => {
    const spec = DISASTERS[type];
    setDisaster({ type, remainingDays: spec.durationDays, triggeredAtTerm: simState.solarTermName });
    setDisasterKey((k) => k + 1);
    setDisasterDismissed(false);
    setSimState((prev) => {
      const { plots, ...environment } = prev;
      const env = { ...environment };
      if (spec.env.sunlightMul) env.sunlight = Math.round(env.sunlight * spec.env.sunlightMul);
      if (spec.env.tempAdd) env.temperature = Math.round((env.temperature + spec.env.tempAdd) * 10) / 10;
      if (spec.env.rainfallSet) env.rainfall = spec.env.rainfallSet;
      if (spec.env.weatherOverride) env.weather = spec.env.weatherOverride;
      // 先让 sandbox 按灾后环境重算，再在结果上结算灾害直接损害（否则会被重算覆盖）
      const evaluated = evaluateSimulation(env, plots, false);
      const hitPlots = evaluated.plots.map((plot) => {
        let hit = spec.impact.healthHit;
        // 台风对高秆作物（玉米/水稻 3 期以上）倒伏加重
        if (spec.impact.extraForTallCrops && (plot.cropType === 'maize' || plot.cropType === 'rice') && plot.growthStage >= 3) {
          hit += spec.impact.extraForTallCrops;
        }
        if (spec.impact.greenhouseHit && plot.terrainType === 'greenhouse') {
          hit += spec.impact.greenhouseHit;
        }
        return {
          ...plot,
          healthScore: Math.max(5, Math.round((plot.healthScore - hit) * 10) / 10),
          estimatedYield: Math.round(plot.estimatedYield * spec.impact.yieldMul),
        };
      }) as SimulationState['plots'];
      return { ...evaluated, plots: hitPlots };
    });
  };

  const updateGlobalEnv = (
    patch: Partial<Pick<SimulationState, 'temperature' | 'rainfall' | 'sunlight' | 'weather' | 'timeOfDay'>>
  ) => {
    setSimState((prev) => {
      const { plots, ...environment } = prev;
      if (Object.keys(patch).length === 1 && patch.timeOfDay !== undefined) {
        return { ...prev, timeOfDay: patch.timeOfDay };
      }
      return evaluateSimulation({ ...environment, ...patch }, plots, false);
    });
  };

  const updatePlot = (
    plotId: PlotId,
    patch: Partial<Pick<PlotState, 'terrainType' | 'cropType' | 'irrigated' | 'fertilizer' | 'growthStage'>>
  ) => {
    setSimState((prev) => {
      const { plots, ...environment } = prev;
      const nextPlots = [...plots] as SimulationState['plots'];
      const previous = plots[plotId];
      const updated = { ...previous, ...patch };
      const cropChanged = previous.cropType !== updated.cropType;
      nextPlots[plotId] = cropChanged || patch.growthStage !== undefined
        ? { ...updated, ...setGrowthStage(updated.cropType, patch.growthStage ?? 0) }
        : updated;
      return evaluateSimulation(environment, nextPlots, false);
    });
  };

  // 探究实验室 → 3D 田块联动：实验组的逐日生长状态直接写入前 4 块实体田。
  // 实验室数值（文献驱动的每日步进模拟）为权威数据，不经 sandbox 启发式重算；
  // 实验关闭时恢复快照，回到自由探索。
  const handleLabSync = useCallback((sync: PlotSync[] | null) => {
    if (sync === null) {
      setCameraPreset('overview');
      if (preLabSnapshot.current) {
        setSimState(preLabSnapshot.current);
        preLabSnapshot.current = null;
      }
      return;
    }
    const isOrchardTrial = sync.some((x) => !(x.cropType in CROP_METADATA));
    if (isOrchardTrial) {
      setCameraPreset('orchard');
    }
    setSimState((prev) => {
      if (!preLabSnapshot.current) preLabSnapshot.current = prev;
      const nextPlots = prev.plots.map((plot, i) => {
        const sy = sync.find((x) => x.plotIndex === i);
        if (!sy) return plot;
        const safeCrop = (sy.cropType in CROP_METADATA ? sy.cropType : plot.cropType) as CropType;
        const safeTerrain = (sy.terrainType in TERRAIN_METADATA ? sy.terrainType : plot.terrainType) as PlotTerrainType;
        return {
          ...plot,
          terrainType: safeTerrain,
          cropType: safeCrop,
          growthStage: Math.max(0, Math.min(4, Math.round(sy.stage))) as GrowthStage,
          stageProgress: sy.stageProgress,
          accumulatedTemp: sy.gdd,
          healthScore: sy.health,
          soilMoisture: sy.soilMoisture,
          pestRisk: sy.pestRisk,
          estimatedYield: sy.estimatedYield,
          ...(sy.lai !== undefined ? { lai: sy.lai } : {}),
          ...(sy.fertilizer !== undefined ? { fertilizer: sy.fertilizer } : {}),
        };
      }) as SimulationState['plots'];
      const syncedDoy = sync[0]?.dayOfYear;
      return {
        ...prev,
        ...(syncedDoy !== undefined ? { dayOfYear: syncedDoy } : {}),
        plots: nextPlots,
      };
    });
  }, []);

  // 四田平行对比·全周期教学模式 → 3D 四田 + 二十四节气天气同步
  const handleTeachingSync = useCallback((sync: PlotSync[] | null, env?: TeachingEnvSync) => {
    if (sync === null) {
      if (preLabSnapshot.current) {
        setSimState(preLabSnapshot.current);
        preLabSnapshot.current = null;
      }
      return;
    }
    setSimState((prev) => {
      if (!preLabSnapshot.current) preLabSnapshot.current = prev;
      const nextPlots = prev.plots.map((plot, i) => {
        const sy = sync.find((x) => x.plotIndex === i);
        if (!sy) return plot;
        const safeCrop = (sy.cropType in CROP_METADATA ? sy.cropType : plot.cropType) as CropType;
        const safeTerrain = (sy.terrainType in TERRAIN_METADATA ? sy.terrainType : plot.terrainType) as PlotTerrainType;
        return {
          ...plot,
          terrainType: safeTerrain,
          cropType: safeCrop,
          growthStage: Math.max(0, Math.min(4, Math.round(sy.stage))) as GrowthStage,
          stageProgress: sy.stageProgress,
          accumulatedTemp: sy.gdd,
          healthScore: sy.health,
          soilMoisture: sy.soilMoisture,
          pestRisk: sy.pestRisk,
          estimatedYield: sy.estimatedYield,
          ...(sy.lai !== undefined ? { lai: sy.lai } : {}),
          ...(sy.fertilizer !== undefined ? { fertilizer: sy.fertilizer } : {}),
        };
      }) as SimulationState['plots'];
      return {
        ...prev,
        ...(env ? env : {}),
        plots: nextPlots,
      };
    });
  }, []);

  const applyScenario = (scenario: PresetScenarioId) => {
    setCameraPreset('overview');
    setAutoCycleDayNight(false);
    if (scenario === 'autumn_harvest') {
      setSimState(createInitialSimulationState());
      setActivePlotId(2);
      return;
    }
    if (scenario === 'spring_blossom') {
      const term = SOLAR_TERMS[3];
      setSimState(() => {
        const nextPlots = createInitialSimulationState().plots.map((p, i) => {
          if (i === 0) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'wheat' as CropType, ...setGrowthStage('wheat', 2, 0.6), irrigated: false };
          if (i === 1) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'rapeseed' as CropType, ...setGrowthStage('rapeseed', 3, 0.6), irrigated: false };
          if (i === 2) return { ...p, terrainType: 'paddy' as PlotTerrainType, cropType: 'rice' as CropType, ...setGrowthStage('rice', 1, 0.6), irrigated: true };
          return { ...p, terrainType: 'greenhouse' as PlotTerrainType, cropType: 'rapeseed' as CropType, ...setGrowthStage('rapeseed', 3, 0.6), irrigated: true };
        }) as SimulationState['plots'];
        return evaluateSimulation(
          {
            solarTermIndex: term.index,
            solarTermName: term.name,
            dayOfYear: term.dayOfYear,
            timeOfDay: 10.2,
            temperature: term.defaultTemp,
            rainfall: term.defaultRainfall,
            sunlight: term.defaultSunlight,
            weather: 'sunny',
          },
          nextPlots,
          false
        );
      });
      setActivePlotId(1);
      return;
    }
    if (scenario === 'winter_greenhouse') {
      const term = SOLAR_TERMS[20];
      setSimState(() => {
        const nextPlots = createInitialSimulationState().plots.map((p, i) => {
          if (i === 0) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'maize' as CropType, ...setGrowthStage('maize', 2, 0.6), irrigated: false };
          if (i === 1) return { ...p, terrainType: 'greenhouse' as PlotTerrainType, cropType: 'maize' as CropType, ...setGrowthStage('maize', 2, 0.6), irrigated: true };
          if (i === 2) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'wheat' as CropType, ...setGrowthStage('wheat', 1, 0.6), irrigated: false };
          return { ...p, terrainType: 'mulch' as PlotTerrainType, cropType: 'rapeseed' as CropType, ...setGrowthStage('rapeseed', 1, 0.6), irrigated: false };
        }) as SimulationState['plots'];
        return evaluateSimulation(
          {
            solarTermIndex: term.index,
            solarTermName: term.name,
            dayOfYear: term.dayOfYear,
            timeOfDay: 11.0,
            temperature: 2,
            rainfall: 18,
            sunlight: 45,
            weather: 'snowy',
          },
          nextPlots,
          false
        );
      });
      setActivePlotId(1);
      return;
    }
    if (scenario === 'mismatch_lesson') {
      const term = SOLAR_TERMS[9];
      setSimState(() => {
        const nextPlots = createInitialSimulationState().plots.map((p, i) => {
          if (i === 0) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'rapeseed' as CropType, ...setGrowthStage('rapeseed', 2, 0.6), irrigated: false };
          if (i === 1) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'rice' as CropType, ...setGrowthStage('rice', 2, 0.6), irrigated: false };
          if (i === 2) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'maize' as CropType, ...setGrowthStage('maize', 4, 0.6), irrigated: false };
          return { ...p, terrainType: 'paddy' as PlotTerrainType, cropType: 'wheat' as CropType, ...setGrowthStage('wheat', 3, 0.6), irrigated: true };
        }) as SimulationState['plots'];
        return evaluateSimulation(
          {
            solarTermIndex: term.index,
            solarTermName: term.name,
            dayOfYear: term.dayOfYear,
            timeOfDay: 13.5,
            temperature: 26,
            rainfall: 10,
            sunlight: 88,
            weather: 'sunny',
          },
          nextPlots,
          false
        );
      });
      setActivePlotId(3);
    }
  };

  // Setup sick field challenge for Advanced Tutorial Lesson 5!
  const setupSickFieldChallenge = () => {
    const term = SOLAR_TERMS[7]; // 小满 27°C
    setSimState((prev) => {
      const nextPlots = prev.plots.map((p, i) =>
        i === 3
          ? {
              ...p,
              terrainType: 'paddy' as PlotTerrainType,
              cropType: 'wheat' as CropType,
              irrigated: true,
              fertilizer: 95,
              ...setGrowthStage('wheat', 3, 0.6),
            }
          : p
      ) as SimulationState['plots'];
      return evaluateSimulation(
        {
          solarTermIndex: term.index,
          solarTermName: term.name,
          dayOfYear: term.dayOfYear,
          timeOfDay: 11.0,
          temperature: 27,
          rainfall: 32,
          sunlight: 82,
          weather: 'sunny',
        },
        nextPlots,
        false
      );
    });
    setActivePlotId(3);
    setCameraPreset('plot_3');
  };

  const handleSelectPlotFrom3D = (plotId: PlotId, openModal?: boolean) => {
    setActivePlotId(plotId);
    setCameraPreset(`plot_${plotId}` as CameraPreset);
    if (showLab) return;
    setMobilePanel('plot');
    if (openModal) {
      setShowScienceModal(true);
    }
  };

  const isNight = simState.timeOfDay < 6 || simState.timeOfDay > 18.5;
  const weatherPanelOpen = mobilePanel === 'weather';
  const plotPanelOpen = mobilePanel === 'plot';
  const toolsOpen = mobilePanel === 'tools';
  const calendarOpen = mobilePanel === 'calendar';
  const ringClass = 'guide-highlight-zone';
  const amberSpotlightClass = 'guide-spotlight-item';

  const yieldRatioPct = Math.min(
    100,
    Math.round((activePlot.estimatedYield / activeCropMeta.baseYield) * 100)
  );

  return (
    <div
      className="farmland-layout relative w-full overflow-hidden bg-slate-950"
      data-lab-open={showLab}
      data-teaching-mode={appMode === 'teaching'}
      data-console-folded={consoleFolded}
    >
      {/* Fullscreen Web 3D Canvas (isolated at z-0 so 3D Html labels never overlap UI panels/modals) */}
      <div className="absolute inset-0 z-0 isolate">
        <FarmlandCanvas
          state={simState}
          activePlotId={activePlotId}
          cameraPreset={cameraPreset}
          autoRotateCamera={autoRotateCamera || appMode === null || (appMode === 'teaching' && activeCollege === null)}
          disaster={disaster?.type ?? null}
          disasterKey={disasterKey}
          onSelectPlot={handleSelectPlotFrom3D}
          onClickWeatherStation={() => {
            if (!showLab && appMode === 'free') {
              setConsoleFolded(false);
              setMobilePanel('weather');
            }
          }}
        />

        {/* 灾害事件横幅——机理/农谚/防御教学卡 */}
        {disaster && !disasterDismissed && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[45] w-[min(30rem,calc(100%-2rem))] rounded-2xl border border-amber-500/50 bg-slate-900/92 backdrop-blur-md shadow-2xl p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{DISASTERS[disaster.type].icon}</span>
                <div>
                  <strong className="text-amber-300 text-base">{DISASTERS[disaster.type].name}来袭</strong>
                  <div className="text-[10px] text-slate-400">触发于{disaster.triggeredAtTerm} · 预计持续{disaster.remainingDays}天</div>
                </div>
              </div>
              <button type="button" onClick={() => setDisasterDismissed(true)}
                className="text-xs px-2 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 shrink-0">知道了</button>
            </div>
            <div className="text-xs text-amber-100/90 leading-relaxed border-l-2 border-amber-500/60 pl-2">
              {DISASTERS[disaster.type].folklore}
            </div>
            <div className="text-xs text-slate-300 leading-relaxed">
              <span className="text-rose-300 font-medium">灾害机理：</span>{DISASTERS[disaster.type].mechanism}
            </div>
            <div className="text-xs text-slate-300 leading-relaxed">
              <span className="text-emerald-300 font-medium">农业防御：</span>{DISASTERS[disaster.type].defense}
            </div>
            <div className="text-[10px] text-slate-500">四田健康度与产量预估已按灾害强度结算——点「模拟 7 天」观察灾后恢复</div>
          </div>
        )}
      </div>

      {/* Mouse Gesture Hint Pill */}
      <div className="scene-gesture-hint absolute top-16 left-1/2 -translate-x-1/2 z-10 pointer-events-none hidden xl:flex items-center gap-3 px-3.5 py-1 rounded-full bg-slate-900/60 backdrop-blur-sm border border-slate-700/50 text-[11px] text-slate-300">
        <span>🖱️ 左键拖动：旋转沙盘</span>
        <span>·</span>
        <span>🔍 滚轮：推近看穗子</span>
        <span>·</span>
        <span>🪧 点击田间木牌：查看农谚解析</span>
      </div>

      {/* TOP BAR */}
      <header
        id="console-header"
        data-open={toolsOpen}
        className={`farmland-header relative z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none rounded-2xl transition ${
          highlightZone === 'top' || teachingHighlightZone === 'top' ? ringClass : ''
        }`}
      >
        <div className="farmland-title pointer-events-auto flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 shadow-xl">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm md:text-base font-bold tracking-wide text-white flex items-center gap-2">
              二十四节气 · 数字农田
              <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                {simState.solarTermName}
              </span>
            </h1>
            <p className="text-[11px] text-slate-300 hidden sm:block">
              零门槛 3D 农学物候互动沙盘
            </p>
          </div>

          <button type="button" className="mobile-fold mobile-tools-toggle" aria-expanded={toolsOpen}
            aria-controls="lesson-tools view-tools" onClick={() => {
              setShowScenarioDrawer(false);
              setMobilePanel(toolsOpen ? 'none' : 'tools');
            }}>
            {toolsOpen ? '收起工具' : '任务与视角'}
            {toolsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {/* Mode-Specific Top Navigation */}
          <div id="lesson-tools" className="farmland-lessons flex flex-wrap items-center gap-1.5 lg:ml-1 lg:pl-2.5 lg:border-l border-slate-700/80">
            {appMode === 'teaching' ? (
              <>
                <button
                  onClick={handleOpenCollegeDirectory}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
                    activeCollege === null
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow'
                      : 'bg-cyan-500/20 hover:bg-cyan-500/35 border-cyan-400/50 text-cyan-100'
                  }`}
                  title="返回学院子目录，在农学院 / 植物保护学院 / 园艺学院间切换"
                >
                  🏛️ {activeCollege ? `${COLLEGE_LABELS[activeCollege]} ▾` : '选择学院'}
                </button>

                {activeCollege !== null && (
                  <>
                    <button
                      onClick={() => handleSelectTeachingTab('course')}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
                        teachingTab === 'course' && !showLab && !showTeachingMode
                          ? 'bg-teal-400 text-slate-950 border-teal-300 shadow'
                          : 'bg-teal-500/20 hover:bg-teal-500/35 border-teal-400/50 text-teal-100'
                      }`}
                      title="当前学院专属示范课例"
                    >
                      🎯 示范课例
                    </button>

                    <button
                      onClick={() => handleSelectTeachingTab('lab')}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
                        teachingTab === 'lab' && showLab
                          ? 'bg-purple-400 text-slate-950 border-purple-300 shadow'
                          : 'bg-purple-500/25 hover:bg-purple-500/40 border-purple-400/50 text-purple-100'
                      }`}
                      title="当前学院专属对照探究实验 · 自定义天气参数 · CSV导出"
                    >
                      🔬 院内实验
                    </button>

                    {(activeCollege === 'agronomy' || activeCollege === 'horticulture') && (
                      <button
                        onClick={() => handleSelectTeachingTab('fourplot')}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
                          teachingTab === 'fourplot' && showTeachingMode
                            ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow'
                            : 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/50 text-emerald-100'
                        }`}
                        title={
                          activeCollege === 'horticulture'
                            ? '园艺作物（番茄/草莓/黄瓜/茄子）四田全周期平行推演'
                            : '大田作物（冬小麦/水稻/油菜/夏玉米）四田全周期平行推演'
                        }
                      >
                        📚 {activeCollege === 'horticulture' ? '园艺四田' : '大田四田'}
                      </button>
                    )}

                    {activeCollege === 'plant-protection' && (
                      <button
                        onClick={() => setShowBio(true)}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-amber-100 text-xs font-semibold flex items-center gap-1 transition"
                        title="232种昆虫/螨 + 122种病害图鉴 · 发生条件与文献溯源"
                      >
                        📖 生物百科
                      </button>
                    )}

                    {activeCollege === 'horticulture' && (
                      <button
                        onClick={() => { setMobilePanel('none'); setTeardownModal({ open: true, type: 'solar' }); }}
                        className="px-2.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-100 text-xs font-semibold flex items-center gap-1 transition"
                        title="打开日光温室 & 玻璃连栋温室交互式 3D 结构拆解教具"
                      >
                        🏗️ 温室拆解
                      </button>
                    )}
                  </>
                )}

                <button
                  onClick={() => setShowReferences(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-amber-400/40 text-amber-200 text-xs font-semibold flex items-center gap-1 transition"
                  title="CropGrow 公式说明 · 作物三基点参数表 · 标准参考文献目录"
                >
                  🎓 学术背书
                </button>

                <button
                  onClick={() => { setMobilePanel('none'); setShowTeachingGuide(true); }}
                  className="p-1.5 rounded-xl bg-pink-500/20 hover:bg-pink-500/35 border border-pink-400/50 text-pink-200 transition"
                  title="查看教学模式 4 步使用说明"
                  aria-label="教学指引"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleEnterMode('free')}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-semibold flex items-center gap-1 transition"
                  title="切换至自由探索 3D 农田沙盘"
                >
                  ⇄ 自由模式
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleEnterMode('teaching')}
                  className="px-2.5 py-1.5 rounded-xl bg-teal-500/25 hover:bg-teal-500/40 border border-teal-400/50 text-teal-100 text-xs font-semibold flex items-center gap-1 transition"
                  title="切换至高校课堂教学演示模式（课程演示中心 / 四田推演 / 探究实验室 / 生物百科）"
                >
                  🎓 进入教学模式
                </button>

                <button
                  onClick={() => {
                    setShowAdvancedTutorial(false);
                    setShowOnboarding(true);
                    setMobilePanel('none');
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-xs font-semibold flex items-center gap-1 transition"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  新手指引
                </button>

                <button
                  onClick={() => {
                    setShowOnboarding(false);
                    setHighlightZone('none');
                    setShowAdvancedTutorial((v) => !v);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
                    showAdvancedTutorial
                      ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                      : 'bg-sky-500/20 hover:bg-sky-500/35 border-sky-400/50 text-sky-200'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  进阶实操课
                </button>

                <div className="relative">
                  <button
                    onClick={() => setShowScenarioDrawer((v) => !v)}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    趣味剧本
                  </button>
                  {showScenarioDrawer && (
                    <div className="farmland-scenarios absolute left-0 mt-2 w-72 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-amber-400/50 p-2.5 shadow-2xl space-y-1.5 z-40">
                      <div className="text-[11px] font-semibold text-amber-200 px-1">
                        点击一键切换经典农学场景：
                      </div>
                      {SCENARIO_CARDS.map((sc) => (
                        <button
                          key={sc.id}
                          onClick={() => {
                            applyScenario(sc.id);
                            setShowScenarioDrawer(false);
                          }}
                          className="w-full p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/60 text-left transition"
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-white">
                            <span>{sc.title}</span>
                            <span className="text-[10px] font-normal text-amber-300">{sc.badge}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                            {sc.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Day / Night Controller + Camera Switcher */}
        <div id="view-tools" className="farmland-view-controls pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 shadow-xl">
            {isNight ? (
              <Moon className="w-4 h-4 text-indigo-300" />
            ) : (
              <Sun className="w-4 h-4 text-amber-300" />
            )}
            <span className="text-xs font-mono text-slate-200 w-11">
              {formatClock(simState.timeOfDay)}
            </span>
            <input
              type="range"
              min={0}
              max={23.9}
              step={0.1}
              value={simState.timeOfDay}
              onChange={(e) => updateGlobalEnv({ timeOfDay: parseFloat(e.target.value) })}
              aria-label="昼夜时间"
              className="w-24 min-w-0 accent-amber-400 cursor-pointer"
            />
            <button
              onClick={() => setAutoCycleDayNight((v) => !v)}
              className={`px-2 py-1 rounded-lg text-xs flex items-center gap-1 transition ${
                autoCycleDayNight
                  ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {autoCycleDayNight ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              日月更迭
            </button>
          </div>

          <div className="flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 shadow-xl">
            <Camera className="w-3.5 h-3.5 text-sky-300 ml-1 mr-0.5" />
            {(
              [
                ['overview', '全景鸟瞰'],
                ['plot_0', '1号田'],
                ['plot_1', '2号田'],
                ['plot_2', '3号田'],
                ['plot_3', '4号田'],
              ] as Array<[CameraPreset, string]>
            ).map(([presetKey, label]) => (
              <button
                key={presetKey}
                onClick={() => {
                  setCameraPreset(presetKey);
                  if (presetKey.startsWith('plot_')) {
                    setActivePlotId(Number(presetKey.split('_')[1]) as PlotId);
                  }
                }}
                aria-pressed={cameraPreset === presetKey}
                className={`px-2.5 py-1 rounded-xl text-xs transition ${
                  cameraPreset === presetKey
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              onClick={() => setAutoRotateCamera((v) => !v)}
              className={`px-2 py-1 rounded-xl text-xs transition ${
                autoRotateCamera ? 'bg-emerald-500/30 text-emerald-200' : 'text-slate-400 hover:bg-slate-800'
              }`}
              aria-label="自动环绕航拍"
              aria-pressed={autoRotateCamera}
              title="自动环绕航拍"
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* LEFT PANEL */}
      <aside
        id="weather-panel"
        aria-label="全场气象"
        data-open={weatherPanelOpen}
        className={`farmland-panel farmland-weather z-20 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 p-3.5 shadow-2xl space-y-3 overflow-y-auto transition ${
          highlightZone === 'left' ? ringClass : ''
        }`}
      >
        <div className="mobile-panel-heading"><strong>全场气象</strong>
          <button type="button" className="mobile-fold" aria-label="收起气象面板" onClick={() => setMobilePanel('none')}>收起 <ChevronDown size={15} /></button>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
            <Wind className="w-4 h-4" />
            老天爷天气台（全场共享）
          </div>
          <button
            onClick={() => setShowScienceModal(true)}
            className="text-[11px] px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30 flex items-center gap-1"
          >
            <BookOpen className="w-3 h-3" />
            农谚锦囊
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {WEATHER_OPTIONS.map((w) => (
            <button
              key={w.value}
              onClick={() => updateGlobalEnv({ weather: w.value })}
              className={`py-1.5 rounded-xl text-[11px] transition border ${
                simState.weather === w.value
                  ? 'bg-sky-500/30 border-sky-400 text-white font-medium'
                  : 'bg-slate-800/70 border-transparent text-slate-300 hover:bg-slate-800'
              }`}
            >
              {w.label.split(' ')[0]}
              <div className="text-[10px]">{w.label.split(' ')[1]}</div>
            </button>
          ))}
        </div>

        {/* 灾害演练——教学演示手动触发 */}
        <div className="rounded-xl bg-slate-800/50 border border-slate-700/60 p-2">
          <div className="text-[10px] text-slate-400 mb-1.5 flex items-center justify-between">
            <span>⚠️ 灾害演练（教学演示）</span>
            {disaster && <span className="text-amber-300">进行中：{DISASTERS[disaster.type].name} 余{disaster.remainingDays}天</span>}
          </div>
          <div className="grid grid-cols-6 gap-1">
            {(Object.keys(DISASTERS) as DisasterType[]).map((key) => (
              <button
                key={key}
                type="button"
                title={DISASTERS[key].name}
                onClick={() => triggerDisaster(key)}
                className={`py-1 rounded-lg text-sm transition border ${
                  disaster?.type === key
                    ? 'bg-amber-500/30 border-amber-400'
                    : 'bg-slate-800/70 border-transparent hover:bg-slate-700'
                }`}
              >
                {DISASTERS[key].icon}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div>
            <div className="flex justify-between text-slate-300 mb-0.5">
              <span className="flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-rose-400" /> 空气温度
              </span>
              <span className="font-mono text-white">{simState.temperature} °C</span>
            </div>
            <input
              type="range"
              min={-10}
              max={45}
              value={simState.temperature}
              aria-label="空气温度"
              onChange={(e) => updateGlobalEnv({ temperature: Number(e.target.value) })}
              className="w-full accent-rose-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-slate-300 mb-0.5">
              <span className="flex items-center gap-1">
                <CloudRain className="w-3.5 h-3.5 text-sky-400" /> 降雨量
              </span>
              <span className="font-mono text-white">{simState.rainfall} mm/日</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={simState.rainfall}
              aria-label="降雨量"
              onChange={(e) => updateGlobalEnv({ rainfall: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-slate-300 mb-0.5">
              <span className="flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-300" /> 阳光充足度
              </span>
              <span className="font-mono text-white">{simState.sunlight}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={simState.sunlight}
              aria-label="日照强度"
              onChange={(e) => updateGlobalEnv({ sunlight: Number(e.target.value) })}
              className="w-full accent-amber-300"
            />
          </div>
        </div>

        <div
          onClick={() => setShowScienceModal(true)}
          className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 cursor-pointer hover:border-emerald-400/60 transition"
        >
          <div className="flex items-center justify-between text-[11px] text-emerald-300 font-semibold mb-0.5">
            <span>📜 节气农谚（点我展开）</span>
          </div>
          <div className="text-xs text-white font-medium mb-1">「{currentSolarTerm.proverb}」</div>
          <div className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
            {currentSolarTerm.agronomyPrinciple}
          </div>
        </div>
      </aside>

      {/* RIGHT PANEL: Granular Spotlight-Ready Plot & Data Dashboard */}
      <aside
        id="plot-panel"
        aria-label="地块管理"
        data-open={plotPanelOpen}
        className={`farmland-panel farmland-plot z-20 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 p-3.5 shadow-2xl space-y-3 overflow-y-auto transition ${
          highlightZone === 'right' ? ringClass : ''
        }`}
      >
        {/* Plot Tabs */}
        <div className="mobile-panel-heading"><strong>{activePlot.plotId + 1} 号田 · 地块管理</strong>
          <button type="button" className="mobile-fold" aria-label="收起地块面板" onClick={() => setMobilePanel('none')}>收起 <ChevronDown size={15} /></button>
        </div>
        <div className={granularSpotlight === 'plot_tabs' ? amberSpotlightClass : ''}>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
            <span>点击选择要改造的农田地块：</span>
            {granularSpotlight === 'plot_tabs' && (
              <span className="text-amber-300 font-bold animate-pulse">👈 点选此处</span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1 bg-slate-950/60 p-1 rounded-xl">
            {simState.plots.map((p) => (
              <button
                key={p.plotId}
                onClick={() => {
                  setActivePlotId(p.plotId);
                  if (showAdvancedTutorial) {
                    setCameraPreset(`plot_${p.plotId}` as CameraPreset);
                  }
                }}
                className={`py-1.5 rounded-lg text-xs font-medium transition relative ${
                  activePlotId === p.plotId
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {p.plotId + 1}号田
                {(p.terrainMismatchWarning || p.healthScore < 50) && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white">{activePlot.plotName}</span>
          <button
            onClick={() => setCameraPreset(`plot_${activePlotId}` as CameraPreset)}
            className="text-[11px] text-sky-300 hover:underline"
          >
            🔍 镜头拉近这块田 →
          </button>
        </div>

        {/* 1. Farmland Style Selector */}
        <div
          className={`space-y-1 ${
            granularSpotlight === 'terrain_select' ? amberSpotlightClass : ''
          }`}
        >
          <label className="text-[11px] text-emerald-300 font-medium flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              ① 换农田样式（给庄稼选“房子”）
            </span>
            {granularSpotlight === 'terrain_select' && (
              <span className="text-amber-300 font-bold animate-pulse">👈 换这里</span>
            )}
          </label>
          <select
            aria-label="农田板块"
            value={activePlot.terrainType}
            onChange={(e) =>
              updatePlot(activePlotId, { terrainType: e.target.value as PlotTerrainType })
            }
            className="w-full px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-xs text-white focus:outline-none focus:border-emerald-400 cursor-pointer"
          >
            {(Object.keys(TERRAIN_METADATA) as PlotTerrainType[]).map((tKey) => (
              <option key={tKey} value={tKey}>
                {TERRAIN_METADATA[tKey].label}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            <span className="rounded-md bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 text-amber-200">
              增温 +{TERRAIN_METADATA[activePlot.terrainType].tempBonus.toFixed(1)}℃
            </span>
            <span className="rounded-md bg-sky-500/15 border border-sky-400/30 px-1.5 py-0.5 text-sky-200">
              透光 {Math.round(TERRAIN_METADATA[activePlot.terrainType].lightTransmittance * 100)}%
            </span>
            <span className="rounded-md bg-emerald-500/15 border border-emerald-400/30 px-1.5 py-0.5 text-emerald-200">
              通风除湿 {Math.round(TERRAIN_METADATA[activePlot.terrainType].ventilationScore * 100)}%
            </span>
          </div>
          <p className="text-[10px] text-slate-400 leading-snug">
            {TERRAIN_METADATA[activePlot.terrainType].desc}
          </p>
        </div>

        {/* 2. Seed Selector + Stage + Irrigation */}
        <div
          className={`space-y-2.5 ${
            granularSpotlight === 'crop_select' ? amberSpotlightClass : ''
          }`}
        >
          <div className="space-y-1">
            <label className="text-[11px] text-lime-300 font-medium flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5" />
                ② 换种子（水稻喜水，麦/油/玉怕淹）
              </span>
              {granularSpotlight === 'crop_select' && (
                <span className="text-amber-300 font-bold animate-pulse">👈 选种子</span>
              )}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(CROP_METADATA) as CropType[]).map((cKey) => (
                <button
                  key={cKey}
                  onClick={() => updatePlot(activePlotId, { cropType: cKey })}
                  className={`px-2.5 py-1.5 rounded-xl text-xs text-left border transition ${
                    activePlot.cropType === cKey
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 font-semibold'
                      : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {CROP_METADATA[cKey].label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-800/80 text-xs">
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>③ 成长阶段</span>
                <span className="text-emerald-300 font-medium">
                  {STAGE_NAMES[activePlot.growthStage]}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                step={1}
                value={activePlot.growthStage}
                aria-label="生长阶段"
                onChange={(e) =>
                  updatePlot(activePlotId, { growthStage: Number(e.target.value) as GrowthStage })
                }
                className="w-full accent-emerald-400"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-slate-300">
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
                田边水闸放水灌溉
              </span>
              <button
                onClick={() => updatePlot(activePlotId, { irrigated: !activePlot.irrigated })}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                  activePlot.irrigated
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-slate-800 text-slate-300 border border-slate-600'
                }`}
              >
                {activePlot.irrigated ? '💧 放水中' : '已关闸'}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-0.5">
                <span>施肥量（推荐 60%~80%）</span>
                <span
                  className={`font-mono ${
                    activePlot.fertilizer > 85 || activePlot.fertilizer < 20
                      ? 'text-amber-300 font-bold'
                      : 'text-white'
                  }`}
                >
                  {activePlot.fertilizer}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={activePlot.fertilizer}
                aria-label="施肥水平"
                onChange={(e) => updatePlot(activePlotId, { fertilizer: Number(e.target.value) })}
                className="w-full accent-lime-400"
              />
            </div>
          </div>
        </div>

        {/* 4. Visualized Telemetry Dashboard with Click-to-Explain Data Tips! */}
        <div
          className={`pt-1.5 border-t border-slate-800 space-y-1.5 ${
            granularSpotlight === 'telemetry_grid' ? amberSpotlightClass : ''
          }`}
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-300 font-semibold flex items-center gap-1">
              📊 农田实时体检表
              <span className="text-[10px] font-normal text-slate-400">(点格子看解读)</span>
            </span>
            {granularSpotlight === 'telemetry_grid' && (
              <span className="text-amber-300 font-bold animate-pulse">👈 观察此处数据</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {/* Card 1: Health */}
            <button
              type="button"
              onClick={() =>
                setShowDataLegendTip(
                  showDataLegendTip === 'health' ? null : 'health'
                )
              }
              className="p-2 rounded-xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 text-left space-y-1 transition"
            >
              <div className="flex items-center justify-between text-slate-400">
                <span>庄稼健康分</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded ${
                    activePlot.healthScore >= 80
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : activePlot.healthScore >= 55
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/25 text-rose-300 font-bold'
                  }`}
                >
                  {activePlot.healthScore >= 80
                    ? '健康优'
                    : activePlot.healthScore >= 55
                    ? '亚健康'
                    : '受灾枯黄'}
                </span>
              </div>
              <div
                className={`text-sm font-bold ${
                  activePlot.healthScore < 55
                    ? 'text-rose-400'
                    : activePlot.healthScore < 80
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                {activePlot.healthScore} <span className="text-[10px] font-normal">/ 100分</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    activePlot.healthScore < 55
                      ? 'bg-rose-500'
                      : activePlot.healthScore < 80
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${activePlot.healthScore}%` }}
                />
              </div>
            </button>

            {/* Card 2: Yield */}
            <button
              type="button"
              onClick={() =>
                setShowDataLegendTip(showDataLegendTip === 'yield' ? null : 'yield')
              }
              className="p-2 rounded-xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 text-left space-y-1 transition"
            >
              <div className="flex items-center justify-between text-slate-400">
                <span>预计亩收成</span>
                <span className="text-[10px] text-amber-300/90">达标 {yieldRatioPct}%</span>
              </div>
              <div className="text-sm font-bold text-amber-300">
                {activePlot.estimatedYield}{' '}
                <span className="text-[10px] font-normal text-slate-400">
                  / {activeCropMeta.baseYield}kg
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all"
                  style={{ width: `${yieldRatioPct}%` }}
                />
              </div>
            </button>

            {/* Card 3: GDD Accumulated Temp */}
            <button
              type="button"
              onClick={() => setShowDataLegendTip(showDataLegendTip === 'gdd' ? null : 'gdd')}
              className="p-2 rounded-xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 text-left space-y-0.5 transition"
            >
              <div className="text-slate-400 flex items-center justify-between">
                <span>温暖积分(积温)</span>
                <Info className="w-3 h-3 text-sky-400/70" />
              </div>
              <div className="text-xs font-mono font-bold text-sky-300">
                {activePlot.accumulatedTemp.toFixed(1)} °C·d
              </div>
              <div className="text-[10px] text-slate-500">
                底线 &gt;{activeCropMeta.baseTemp}°C 才涨分
              </div>
            </button>

            {/* Card 4: Moisture & Pest Risk */}
            <button
              type="button"
              onClick={() => setShowDataLegendTip(showDataLegendTip === 'pest' ? null : 'pest')}
              className="p-2 rounded-xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 text-left space-y-0.5 transition"
            >
              <div className="text-slate-400 flex items-center justify-between">
                <span>湿度 / 招虫率</span>
                <span
                  className={`text-[10px] px-1 rounded ${
                    activePlot.pestRisk > 55
                      ? 'bg-rose-500/25 text-rose-300 font-bold'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {activePlot.pestRisk > 55 ? '虫害高危' : '虫害低'}
                </span>
              </div>
              <div className="text-xs font-mono font-bold text-slate-200">
                湿{activePlot.soilMoisture}% ·{' '}
                <span className={activePlot.pestRisk > 55 ? 'text-rose-400' : 'text-emerald-300'}>
                  虫{activePlot.pestRisk}%
                </span>
              </div>
              <div className="text-[10px] text-slate-500">高温高湿浓肥易招虫</div>
            </button>

            {/* Card 5: CropGrow LAI & PVT */}
            <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80 text-left space-y-0.5">
              <div className="text-slate-400 flex items-center justify-between">
                <span>叶面积 LAI / PVT</span>
                <span className="text-[10px] text-emerald-300">CropGrow</span>
              </div>
              <div className="text-xs font-mono font-bold text-teal-300">
                LAI {activePlot.lai.toFixed(2)} · PVT {activePlot.pvt.toFixed(0)}%
              </div>
              <div className="text-[10px] text-slate-500">冠层绿叶面积与发育进度</div>
            </div>

            {/* Card 6: Yield 3 Components */}
            <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80 text-left space-y-0.5">
              <div className="text-slate-400 flex items-center justify-between">
                <span>产量构成三要素</span>
                <span className="text-[10px] text-amber-300">穗×粒×重</span>
              </div>
              <div className="text-[11px] font-mono font-bold text-amber-200">
                {activePlot.yieldComponents.paniclesPerMu}万 · {activePlot.yieldComponents.grainsPerPanicle}粒 · {activePlot.yieldComponents.thousandGrainWeight}g
              </div>
              <div className="text-[10px] text-slate-500">有效穗数 / 穗粒数 / 千粒重</div>
            </div>
          </div>

          {/* Inline Plain-Language Data Decoder Popover when clicking any data card! */}
          {showDataLegendTip && (
            <div className="p-2.5 rounded-xl bg-sky-950/80 border border-sky-400/40 text-[11px] text-sky-100 leading-relaxed">
              {showDataLegendTip === 'health' &&
                '💚【健康分解读】80分以上庄稼翠绿挺拔；低于30分时植株会逐渐出现枯萎倒伏！检查是否选错了水旱农田，或者遇到了严寒/酷暑。'}
              {showDataLegendTip === 'yield' &&
                `🌾【亩收成解读】${activeCropMeta.label.split(' ')[0]}的标准丰收亩产约为 ${activeCropMeta.baseYield} 公斤（比如油菜籽轻，200公斤就是大丰收！）。把健康分拉满、施肥调到 60%~80% 收成最高！`}
              {showDataLegendTip === 'gdd' &&
                `🌡️【温暖积分解读】专业名叫“有效积温”。${activeCropMeta.label.split(' ')[0]}在 ${activeCropMeta.baseTemp}°C 至 ${activeCropMeta.maxTemp}°C 的模型温度区间内累积热量，接近最适温度时积累较快。点击底部“模拟 7 天”推进。`}
              {showDataLegendTip === 'pest' &&
                '🐛【湿度与招虫率解读】水稻喜欢 75%+ 高湿，麦/油/玉喜欢 45%~70% 透气土壤。若“温度高 + 水太多 + 施肥超80%”，招虫率就会飙红报警！'}
            </div>
          )}
        </div>

        {/* Friendly Agronomic Warnings */}
        {(activePlot.terrainMismatchWarning || activePlot.shadingPenalty) && (
          <div className="p-2.5 rounded-xl bg-rose-950/75 border border-rose-500/50 text-[11px] text-rose-200 space-y-1">
            {activePlot.terrainMismatchWarning && (
              <div className="flex items-start gap-1.5">
                <TriangleAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong>庄稼住错地方啦：</strong>
                  {activePlot.cropType === 'rice'
                    ? '水稻喜欢泡在水里，现在太干了！快把上面“农田样式”换成【水田板块】或打开水闸吧。'
                    : '旱地庄稼泡在水里会烂根（渍害）！快把上面“农田样式”换成【旱地高畦/地膜/小拱棚】吧。'}
                </span>
              </div>
            )}
            {activePlot.shadingPenalty && (
              <div className="flex items-start gap-1.5">
                <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>阳光被挡住啦：</strong>南侧高秆玉米或拱棚挡住了部分日照，北侧作物的模拟健康分会下降。
                </span>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* BOTTOM BAR */}
      <footer
        data-open={calendarOpen}
        className={`farmland-footer relative z-20 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 px-3 py-2 shadow-2xl transition ${
          highlightZone === 'bottom' ? ringClass : ''
        }`}
      >
        <button type="button" className="console-toggle"
          aria-expanded={!consoleFolded} aria-controls="console-header weather-panel plot-panel calendar-panel"
          aria-label={consoleFolded ? '展开控制台' : '收起控制台'}
          onClick={() => setConsoleFolded(folded => !folded)}>
          {consoleFolded ? <PanelBottomOpen size={16} /> : <PanelBottomClose size={16} />}
          {consoleFolded ? '展开控制台' : <span>收起<span className="console-long-label">控制台</span></span>}
        </button>
        <div className="mobile-panel-tabs" role="group" aria-label="农田面板">
          <button type="button" aria-controls="weather-panel" aria-expanded={weatherPanelOpen}
            onClick={() => setMobilePanel(weatherPanelOpen ? 'none' : 'weather')}><CloudRain size={16} />气象</button>
          <button type="button" aria-controls="plot-panel" aria-expanded={plotPanelOpen}
            onClick={() => setMobilePanel(plotPanelOpen ? 'none' : 'plot')}><Layers size={16} />地块</button>
          <button type="button" aria-controls="calendar-panel" aria-expanded={calendarOpen}
            onClick={() => setMobilePanel(calendarOpen ? 'none' : 'calendar')}><Sun size={16} />节气 · {simState.solarTermName}</button>
        </div>
        <div id="calendar-panel">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 mb-1.5">
          <span className="text-xs text-slate-200 font-medium">
            二十四节气 · {simState.solarTermName}
            <span className="ml-2 text-[11px] font-normal text-slate-400">年内第 {simState.dayOfYear} 天</span>
          </span>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <button
              type="button"
              onClick={() => setShowComparison(true)}
              className="rounded-lg px-2 py-1 text-xs text-sky-200 bg-sky-950 hover:bg-sky-900"
            >
              四田对照
            </button>
            <button
              type="button"
              onClick={() => {
                setSimState((state) => {
                  const next = advanceSimulation(state, 7);
                  // 7 天后天气随季节重新 roll——晴天不再缺席冬天
                  const season = seasonOfDayOfYear(next.dayOfYear);
                  next.weather = rollWeatherForTerm(next.weather, season) as SimulationState['weather'];
                  return next;
                });
                // 灾害持续天数消耗
                setDisaster((d) => {
                  if (!d) {
                    // 无活跃灾害时，7 天推进也有小概率遭遇灾害
                    return d;
                  }
                  const left = d.remainingDays - 7;
                  return left > 0 ? { ...d, remainingDays: left } : null;
                });
              }}
              className="rounded-lg px-2 py-1 text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300"
              title="按当前气象与管理条件推进七天"
            >
              模拟 7 天
            </button>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSyncStageWithTerm}
                onChange={(e) => setAutoSyncStageWithTerm(e.target.checked)}
                className="rounded accent-emerald-400"
              />
              切节气时载入典型生长期
            </label>
          </div>
        </div>
        <div ref={timelineRef} className="relative flex items-center gap-1 overflow-x-auto pb-1">
          {SOLAR_TERMS.map((term) => {
            const active = simState.solarTermIndex === term.index;
            return (
              <button
                key={term.index}
                aria-pressed={active}
                onClick={() => handleSelectSolarTerm(term.index)}
                className={`px-2.5 py-1 rounded-xl text-xs shrink-0 transition ${
                  active
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {term.name}
              </button>
            );
          })}
        </div>
        </div>
      </footer>

      {/* Basic Beginner Intro Guide */}
      <OnboardingGuide
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onHighlightChange={handleHighlightChange}
        onApplyScenario={applyScenario}
        onDemoNightToggle={() => updateGlobalEnv({ timeOfDay: isNight ? 10.5 : 21.5 })}
        onOpenScienceModal={() => setShowScienceModal(true)}
        onStartAdvancedTutorial={() => {
          setShowOnboarding(false);
          setHighlightZone('none');
          setShowAdvancedTutorial(true);
        }}
      />

      {/* Hands-On Advanced Course (Swap Tiles, Swap Seeds, Read Data & Rescue Challenge!) */}
      <Suspense fallback={null}>
        {showAdvancedTutorial && (
          <AdvancedTutorial
            isOpen={showAdvancedTutorial}
            simState={simState}
            activePlotId={activePlotId}
            onClose={() => setShowAdvancedTutorial(false)}
            onSpotlightChange={handleSpotlightChange}
            onFocusPlot4={() => {
              setActivePlotId(3);
              setCameraPreset('plot_3');
            }}
            onSetupSickFieldChallenge={setupSickFieldChallenge}
          />
        )}

        {showComparison && (
          <PlotComparison open={showComparison} plots={simState.plots} onClose={() => setShowComparison(false)} />
        )}
      </Suspense>

      <ModeSelectorModal open={appMode === null} onSelectMode={handleEnterMode} />

      <Suspense fallback={null}>
        {appMode === 'teaching' && activeCollege === null && !showLab && !showTeachingMode && (
          <CollegeSelectorModal
            open={true}
            onSelectCollege={handleSelectCollege}
            onBackToModeSelector={() => {
              setActiveCollege(null);
              setAppMode(null);
            }}
            onSwitchToFreeMode={() => handleEnterMode('free')}
          />
        )}

        {appMode === 'teaching' && activeCollege !== null && teachingTab === 'course' && !showLab && !showTeachingMode && (
          <CourseDemoCenter
            open={true}
            collegeId={activeCollege}
            cameraPreset={cameraPreset}
            highlightZone={teachingHighlightZone}
            onCameraChange={setCameraPreset}
            onSyncPlots={handleTeachingSync}
            onOpenAcademicModal={() => setShowReferences(true)}
            onOpenBioModal={() => setShowBio(true)}
            onOpenTeardownModal={(type) => setTeardownModal({ open: true, type })}
            onOpenLab={() => handleSelectTeachingTab('lab')}
            onOpenFourPlot={() => handleSelectTeachingTab('fourplot')}
            onSwitchCollege={handleOpenCollegeDirectory}
          />
        )}

        {teardownModal.open && (
          <GreenhouseTeardownModal
            open={teardownModal.open}
            initialType={teardownModal.type}
            onClose={() => setTeardownModal((s) => ({ ...s, open: false }))}
          />
        )}

        {appMode === 'teaching' && teachingTab === 'fourplot' && showTeachingMode && (
          <FourPlotTeachingMode
            open={true}
            collegeId={activeCollege}
            highlightZone={teachingHighlightZone}
            onClose={() => handleSelectTeachingTab('course')}
            onSyncPlots={handleTeachingSync}
            onOpenAcademicModal={() => setShowReferences(true)}
          />
        )}

        {appMode === 'teaching' && showTeachingGuide && !showLab && (
          <TeachingGuide
            open={true}
            onClose={() => setShowTeachingGuide(false)}
            onHighlightChange={setTeachingHighlightZone}
          />
        )}

        {showLab && (
          <ExperimentLab
            open={showLab}
            folded={labFolded}
            collegeId={appMode === 'teaching' ? activeCollege : null}
            onFoldChange={setLabFolded}
            onClose={() => {
              setShowLab(false);
              if (appMode === 'teaching') setTeachingTab('course');
            }}
            onSyncPlots={handleLabSync}
            onOpenReferences={() => setShowReferences(true)}
          />
        )}
        {showReferences && <ReferencesPanel open={showReferences} onClose={() => setShowReferences(false)} />}
        {showBio && <BioEncyclopedia open={showBio} onClose={() => setShowBio(false)} />}
      </Suspense>

      {/* Agronomic Proverb & Science Modal */}
      {showScienceModal && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowScienceModal(false)}
        >
          <div
            className="max-w-lg max-h-full overflow-y-auto w-full rounded-3xl bg-slate-900 border border-emerald-500/40 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
                {currentSolarTerm.season}季 · 第 {currentSolarTerm.index + 1} 节气「
                {currentSolarTerm.name}」
              </span>
              <button
                onClick={() => setShowScienceModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                关闭 ✕
              </button>
            </div>

            <div>
              <div className="text-xs text-amber-300/90 mb-1">流传千年的民间农谚</div>
              <div className="text-lg font-bold text-white">“{currentSolarTerm.proverb}”</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
              <div className="text-xs font-semibold text-emerald-300">大白话农学原理解析</div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {currentSolarTerm.agronomyPrinciple}
              </p>
              <button
                onClick={() => setShowReferences(true)}
                className="text-[11px] text-amber-300/90 hover:text-amber-200 underline underline-offset-2"
              >
                📚 查看支撑这些原理的参考文献
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-xs font-semibold text-sky-300">
                当前查看作物：{activePlot.plotName} · {activeCropMeta.label}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{activeCropMeta.summary}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
