import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  CloudRain,
  Compass,
  Droplets,
  Flame,
  HelpCircle,
  Info,
  Layers,
  Leaf,
  Moon,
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
import {
  HighlightZone,
  OnboardingGuide,
  PresetScenarioId,
  SCENARIO_CARDS,
} from './components/OnboardingGuide';
import {
  CROP_METADATA,
  createInitialSimulationState,
  evaluateSimulation,
  SOLAR_TERMS,
  TERRAIN_METADATA,
} from './engine/phenologyEngine';
import {
  CameraPreset,
  CropType,
  GrowthStage,
  PlotId,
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
  const [showLeftWeather, setShowLeftWeather] = useState<boolean>(true);
  const [highlightZone, setHighlightZone] = useState<HighlightZone>('none');

  // Auto-open Beginner Guide on first visit!
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem('farmland_onboarding_seen_v1') !== '1';
    } catch {
      return true;
    }
  });

  const currentSolarTerm = SOLAR_TERMS[simState.solarTermIndex] || SOLAR_TERMS[0];
  const activePlot = simState.plots[activePlotId];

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
          weather: term.defaultWeather,
        },
        prev.plots,
        autoSyncStageWithTerm
      )
    );
  };

  const updateGlobalEnv = (
    patch: Partial<Pick<SimulationState, 'temperature' | 'rainfall' | 'sunlight' | 'weather' | 'timeOfDay'>>
  ) => {
    setSimState((prev) =>
      evaluateSimulation(
        {
          solarTermIndex: prev.solarTermIndex,
          solarTermName: prev.solarTermName,
          dayOfYear: prev.dayOfYear,
          timeOfDay: patch.timeOfDay ?? prev.timeOfDay,
          temperature: patch.temperature ?? prev.temperature,
          rainfall: patch.rainfall ?? prev.rainfall,
          sunlight: patch.sunlight ?? prev.sunlight,
          weather: patch.weather ?? prev.weather,
        },
        prev.plots,
        false
      )
    );
  };

  const updatePlot = (plotId: PlotId, patch: Partial<typeof activePlot>) => {
    setSimState((prev) => {
      const nextPlots = prev.plots.map((p) =>
        p.plotId === plotId ? { ...p, ...patch } : p
      ) as SimulationState['plots'];
      return evaluateSimulation(
        {
          solarTermIndex: prev.solarTermIndex,
          solarTermName: prev.solarTermName,
          dayOfYear: prev.dayOfYear,
          timeOfDay: prev.timeOfDay,
          temperature: prev.temperature,
          rainfall: prev.rainfall,
          sunlight: prev.sunlight,
          weather: prev.weather,
        },
        nextPlots,
        false
      );
    });
  };

  // One-click beginner-friendly story scenarios!
  const applyScenario = (scenario: PresetScenarioId) => {
    setCameraPreset('overview');
    if (scenario === 'autumn_harvest') {
      setSimState(createInitialSimulationState());
      setActivePlotId(2);
      return;
    }
    if (scenario === 'spring_blossom') {
      const term = SOLAR_TERMS[3]; // 春分
      setSimState((prev) => {
        const nextPlots = prev.plots.map((p, i) => {
          if (i === 0) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'wheat' as CropType, growthStage: 2 as GrowthStage, irrigated: false };
          if (i === 1) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'rapeseed' as CropType, growthStage: 3 as GrowthStage, irrigated: false };
          if (i === 2) return { ...p, terrainType: 'paddy' as PlotTerrainType, cropType: 'rice' as CropType, growthStage: 1 as GrowthStage, irrigated: true };
          return { ...p, terrainType: 'greenhouse' as PlotTerrainType, cropType: 'rapeseed' as CropType, growthStage: 3 as GrowthStage, irrigated: true };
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
      const term = SOLAR_TERMS[20]; // 大雪 (2°C -> -3°C cold snap!)
      setSimState((prev) => {
        const nextPlots = prev.plots.map((p, i) => {
          // Plot 0: Maize in open dryland freezes & withers! Plot 1: Maize in Greenhouse stays warm & healthy!
          if (i === 0) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'maize' as CropType, growthStage: 2 as GrowthStage, irrigated: false };
          if (i === 1) return { ...p, terrainType: 'greenhouse' as PlotTerrainType, cropType: 'maize' as CropType, growthStage: 2 as GrowthStage, irrigated: true };
          if (i === 2) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'wheat' as CropType, growthStage: 1 as GrowthStage, irrigated: false };
          return { ...p, terrainType: 'mulch' as PlotTerrainType, cropType: 'rapeseed' as CropType, growthStage: 1 as GrowthStage, irrigated: false };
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
      const term = SOLAR_TERMS[9]; // 夏至
      setSimState((prev) => {
        const nextPlots = prev.plots.map((p, i) => {
          // Plot 0 (NW): short rapeseed shaded by Plot 2's tall maize!
          if (i === 0) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'rapeseed' as CropType, growthStage: 2 as GrowthStage, irrigated: false };
          // Plot 1 (NE): Rice planted on un-irrigated dryland -> drought mismatch!
          if (i === 1) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'rice' as CropType, growthStage: 2 as GrowthStage, irrigated: false };
          // Plot 2 (SW): Tall maize on South side shading North Plot 0!
          if (i === 2) return { ...p, terrainType: 'dryland' as PlotTerrainType, cropType: 'maize' as CropType, growthStage: 4 as GrowthStage, irrigated: false };
          // Plot 3 (SE): Winter Wheat drowned inside a flooded paddy -> waterlogging mismatch!
          return { ...p, terrainType: 'paddy' as PlotTerrainType, cropType: 'wheat' as CropType, growthStage: 3 as GrowthStage, irrigated: true };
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

  const handleSelectPlotFrom3D = (plotId: PlotId, openModal?: boolean) => {
    setActivePlotId(plotId);
    setCameraPreset(`plot_${plotId}` as CameraPreset);
    if (openModal) {
      setShowScienceModal(true);
    }
  };

  const isNight = simState.timeOfDay < 6 || simState.timeOfDay > 18.5;
  const ringClass = 'ring-2 ring-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.55)]';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Fullscreen Web 3D Canvas */}
      <div className="absolute inset-0">
        <FarmlandCanvas
          state={simState}
          activePlotId={activePlotId}
          cameraPreset={cameraPreset}
          autoRotateCamera={autoRotateCamera}
          onSelectPlot={handleSelectPlotFrom3D}
          onClickWeatherStation={() => setShowLeftWeather(true)}
        />
      </div>

      {/* Subtle Mouse Gesture Hint Pill at Top-Center for Complete Beginners */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-10 pointer-events-none hidden lg:flex items-center gap-3 px-3.5 py-1 rounded-full bg-slate-900/60 backdrop-blur-sm border border-slate-700/50 text-[11px] text-slate-300">
        <span>🖱️ 左键拖动：旋转沙盘</span>
        <span>·</span>
        <span>🔍 滚轮：推近看穗子</span>
        <span>·</span>
        <span>🪧 点击田间木牌：查看农谚解析</span>
      </div>

      {/* TOP BAR */}
      <header
        className={`absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none rounded-2xl transition ${
          highlightZone === 'top' ? ringClass : ''
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 shadow-xl">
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

          {/* Beginner Guide & Fun Preset Scenarios Buttons */}
          <div className="flex items-center gap-1.5 ml-2 pl-2.5 border-l border-slate-700/80">
            <button
              onClick={() => setShowOnboarding(true)}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-xs font-semibold flex items-center gap-1 transition"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              新手指引
            </button>
            <div className="relative">
              <button
                onClick={() => setShowScenarioDrawer((v) => !v)}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-xs font-semibold flex items-center gap-1 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                趣味实验剧本
              </button>
              {showScenarioDrawer && (
                <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-amber-400/50 p-2.5 shadow-2xl space-y-1.5 z-40">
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
          </div>
        </div>

        {/* Day / Night ("日月更迭") Controller + Camera Switcher */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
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
              className="w-24 accent-amber-400 cursor-pointer"
              title="左右拖动切换白昼与星月夜景"
            />
            <button
              onClick={() => setAutoCycleDayNight((v) => !v)}
              className={`px-2 py-1 rounded-lg text-xs flex items-center gap-1 transition ${
                autoCycleDayNight
                  ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="自动播放太阳东升西落与月夜灯火"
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
              title="自动环绕航拍"
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* LEFT PANEL: Global Meteorological & Proverb Card */}
      {showLeftWeather && (
        <aside
          className={`absolute left-3 top-20 z-20 w-72 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 p-3.5 shadow-2xl space-y-3 max-h-[calc(100vh-175px)] overflow-y-auto transition ${
            highlightZone === 'left' ? ringClass : ''
          }`}
        >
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
                max={42}
                value={simState.temperature}
                onChange={(e) => updateGlobalEnv({ temperature: Number(e.target.value) })}
                className="w-full accent-rose-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-0.5">
                <span className="flex items-center gap-1">
                  <CloudRain className="w-3.5 h-3.5 text-sky-400" /> 降雨量
                </span>
                <span className="font-mono text-white">{simState.rainfall} mm</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={simState.rainfall}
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
                min={10}
                max={100}
                value={simState.sunlight}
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
      )}

      {/* RIGHT PANEL: Beginner-Friendly Modular Plot & Crop Controller */}
      <aside
        className={`absolute right-3 top-20 z-20 w-80 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 p-3.5 shadow-2xl space-y-3 max-h-[calc(100vh-175px)] overflow-y-auto transition ${
          highlightZone === 'right' ? ringClass : ''
        }`}
      >
        {/* Step-numberedPlot Tabs */}
        <div>
          <div className="text-[11px] text-slate-400 mb-1">点击选择要改造的农田地块：</div>
          <div className="grid grid-cols-4 gap-1 bg-slate-950/60 p-1 rounded-xl">
            {simState.plots.map((p) => (
              <button
                key={p.plotId}
                onClick={() => setActivePlotId(p.plotId)}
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

        {/* 1. Beginner-friendly Farmland Tile Selector */}
        <div className="space-y-1">
          <label className="text-[11px] text-emerald-300 font-medium flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            ① 换农田类型（给庄稼选“房子”）
          </label>
          <select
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
          <p className="text-[10px] text-slate-400 leading-snug">
            {TERRAIN_METADATA[activePlot.terrainType].desc}
          </p>
        </div>

        {/* 2. Crop Selector */}
        <div className="space-y-1">
          <label className="text-[11px] text-lime-300 font-medium flex items-center gap-1">
            <Leaf className="w-3.5 h-3.5" />
            ② 换种植庄稼（水稻喜水，麦/油/玉怕淹）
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

        {/* 3. Growth Stage & Water/Fertilizer */}
        <div className="space-y-2 pt-1 border-t border-slate-800 text-xs">
          <div>
            <div className="flex justify-between text-slate-300 mb-1">
              <span>③ 成长阶段（发芽 → 成熟）</span>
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
              <span>施肥量（太少缺营养，太多易生虫）</span>
              <span className="font-mono text-white">{activePlot.fertilizer}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={activePlot.fertilizer}
              onChange={(e) => updatePlot(activePlotId, { fertilizer: Number(e.target.value) })}
              className="w-full accent-lime-400"
            />
          </div>
        </div>

        {/* 4. Plain-language Telemetry with Tooltips */}
        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800 text-[11px]">
          <div className="p-2 rounded-xl bg-slate-950/60" title="低于 55 分时田里会出现发黄枯萎倒伏的受灾植株">
            <div className="text-slate-400">庄稼健康分</div>
            <div
              className={`text-sm font-bold ${
                activePlot.healthScore < 55 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {activePlot.healthScore} 分
            </div>
          </div>
          <div className="p-2 rounded-xl bg-slate-950/60" title="根据健康度、光照与肥水估算的每亩收获重量">
            <div className="text-slate-400">预计每亩收成</div>
            <div className="text-sm font-bold text-amber-300">{activePlot.estimatedYield} 公斤</div>
          </div>
          <div
            className="p-2 rounded-xl bg-slate-950/60"
            title="有效积温：庄稼每天攒下的“温暖热量积分”，攒够分数才能开花结果！"
          >
            <div className="text-slate-400 flex items-center gap-1">
              温暖积分(积温) <Info className="w-3 h-3 text-slate-500" />
            </div>
            <div className="text-xs font-mono text-sky-300">{activePlot.accumulatedTemp} °C·d</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-950/60" title="土壤湿润程度与高温高湿引发害虫的概率">
            <div className="text-slate-400">土壤湿度 / 招虫率</div>
            <div className="text-xs font-mono text-slate-200">
              {activePlot.soilMoisture}% · {activePlot.pestRisk}%
            </div>
          </div>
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
                    ? '水稻喜欢泡在水里，现在太干了！快把上面“农田类型”换成【水田板块】或打开水闸吧。'
                    : '旱地庄稼泡在水里会烂根（渍害）！快把上面“农田类型”换成【旱地高畦/地膜/小拱棚】吧。'}
                </span>
              </div>
            )}
            {activePlot.shadingPenalty && (
              <div className="flex items-start gap-1.5">
                <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>阳光被挡住啦：</strong>南边种了 1.8 米高的玉米，把北边矮庄稼的太阳挡住了（老农常说“北高南矮”才不挡光哦）！
                </span>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* BOTTOM BAR: 24 Solar Terms Timeline */}
      <footer
        className={`absolute bottom-3 left-3 right-3 z-20 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 px-3 py-2 shadow-2xl transition ${
          highlightZone === 'bottom' ? ringClass : ''
        }`}
      >
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="text-[11px] text-slate-300 font-medium">
            📅 二十四节气时间轴（点选任意节气，体验春夏秋冬气候与生长变化）
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-emerald-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSyncStageWithTerm}
              onChange={(e) => setAutoSyncStageWithTerm(e.target.checked)}
              className="rounded accent-emerald-400"
            />
            点节气时自动让庄稼跟着长大
          </label>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {SOLAR_TERMS.map((term) => {
            const active = simState.solarTermIndex === term.index;
            return (
              <button
                key={term.index}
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
      </footer>

      {/* Beginner Interactive Onboarding Guide */}
      <OnboardingGuide
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onHighlightChange={setHighlightZone}
        onApplyScenario={applyScenario}
        onDemoNightToggle={() =>
          updateGlobalEnv({ timeOfDay: isNight ? 10.5 : 21.5 })
        }
        onOpenScienceModal={() => setShowScienceModal(true)}
      />

      {/* Agronomic Proverb & Science Explanation Modal */}
      {showScienceModal && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowScienceModal(false)}
        >
          <div
            className="max-w-lg w-full rounded-3xl bg-slate-900 border border-emerald-500/40 p-6 shadow-2xl space-y-4"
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
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-xs font-semibold text-sky-300">
                当前查看作物：{activePlot.plotName} · {CROP_METADATA[activePlot.cropType].label}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {CROP_METADATA[activePlot.cropType].summary}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
