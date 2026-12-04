import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  CloudRain,
  CloudSnow,
  Compass,
  Droplets,
  Flame,
  Layers,
  Leaf,
  Moon,
  Pause,
  Play,
  Sprout,
  Sun,
  Thermometer,
  TriangleAlert,
  Wind,
} from 'lucide-react';
import { FarmlandCanvas } from './scene/FarmlandCanvas';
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
  0: '阶段0 · 播种/出苗',
  1: '阶段1 · 幼苗/越冬',
  2: '阶段2 · 分蘖/拔节/抽薹',
  3: '阶段3 · 抽穗/盛花/吐丝',
  4: '阶段4 · 灌浆完熟',
};

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const App: React.FC = () => {
  const [simState, setSimState] = useState<SimulationState>(() => createInitialSimulationState());
  const [activePlotId, setActivePlotId] = useState<PlotId>(2); // Default highlight SW Rice Paddy
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [autoRotateCamera, setAutoRotateCamera] = useState<boolean>(false);
  const [autoCycleDayNight, setAutoCycleDayNight] = useState<boolean>(false);
  const [autoSyncStageWithTerm, setAutoSyncStageWithTerm] = useState<boolean>(false);
  const [showScienceModal, setShowScienceModal] = useState<boolean>(false);
  const [showLeftWeather, setShowLeftWeather] = useState<boolean>(true);

  const currentSolarTerm = SOLAR_TERMS[simState.solarTermIndex] || SOLAR_TERMS[0];
  const activePlot = simState.plots[activePlotId];

  // Optional live Day-Night cycle animation ("日月更迭")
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

  const handleSelectPlotFrom3D = (plotId: PlotId, openModal?: boolean) => {
    setActivePlotId(plotId);
    setCameraPreset(`plot_${plotId}` as CameraPreset);
    if (openModal) {
      setShowScienceModal(true);
    }
  };

  const isNight = simState.timeOfDay < 6 || simState.timeOfDay > 18.5;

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

      {/* TOP BAR: Title + Day/Night Clock + Camera Presets */}
      <header className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-700/70 shadow-xl">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm md:text-base font-bold tracking-wide text-white flex items-center gap-2">
              二十四节气 · 数字农田
              <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                当前节气：{simState.solarTermName}
              </span>
            </h1>
            <p className="text-[11px] text-slate-300 hidden sm:block">
              物候模拟与高标准四区农田科普实验台 · 点击木牌或农田可切换特写
            </p>
          </div>
        </div>

        {/* Day / Night ("日月更迭") Controller + Camera Switcher */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-700/70 shadow-xl">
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
              title="拖动体验日月更迭与昼夜灯火"
            />
            <button
              onClick={() => setAutoCycleDayNight((v) => !v)}
              className={`px-2 py-1 rounded-lg text-xs flex items-center gap-1 transition ${
                autoCycleDayNight
                  ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="自动演示日月更迭"
            >
              {autoCycleDayNight ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              日月更迭
            </button>
          </div>

          <div className="flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-700/70 shadow-xl">
            <Camera className="w-3.5 h-3.5 text-sky-300 ml-1 mr-0.5" />
            {(
              [
                ['overview', '全景鸟瞰'],
                ['plot_0', '1号西北'],
                ['plot_1', '2号东北'],
                ['plot_2', '3号西南'],
                ['plot_3', '4号东南'],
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
              title="开启/关闭环绕航拍"
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* LEFT PANEL: Global Meteorological & Proverb Quick Card */}
      {showLeftWeather && (
        <aside className="absolute left-3 top-20 z-20 w-72 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-700/70 p-3.5 shadow-2xl space-y-3 max-h-[calc(100vh-175px)] overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
              <Wind className="w-4 h-4" />
              全局气象站参数
            </div>
            <button
              onClick={() => setShowScienceModal(true)}
              className="text-[11px] px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30 flex items-center gap-1"
            >
              <BookOpen className="w-3 h-3" />
              农谚解析
            </button>
          </div>

          {/* Weather Selector */}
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

          {/* Sliders */}
          <div className="space-y-2 text-xs">
            <div>
              <div className="flex justify-between text-slate-300 mb-0.5">
                <span className="flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-rose-400" /> 气温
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
                  <CloudRain className="w-3.5 h-3.5 text-sky-400" /> 日降水量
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
                  <Sun className="w-3.5 h-3.5 text-amber-300" /> 日照强度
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

          {/* Proverb mini banner */}
          <div
            onClick={() => setShowScienceModal(true)}
            className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 cursor-pointer hover:border-emerald-400/60 transition"
          >
            <div className="text-[11px] text-emerald-300 font-semibold mb-0.5">
              「{currentSolarTerm.proverb}」
            </div>
            <div className="text-[11px] text-slate-300 line-clamp-3 leading-relaxed">
              {currentSolarTerm.agronomyPrinciple}
            </div>
          </div>
        </aside>
      )}

      {/* RIGHT PANEL: Modular Farmland Tile & Crop Swapper for the 4 Plots */}
      <aside className="absolute right-3 top-20 z-20 w-80 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-700/70 p-3.5 shadow-2xl space-y-3 max-h-[calc(100vh-175px)] overflow-y-auto">
        {/* 4 Plot Tabs */}
        <div className="grid grid-cols-4 gap-1 bg-slate-950/60 p-1 rounded-xl">
          {simState.plots.map((p) => (
            <button
              key={p.plotId}
              onClick={() => setActivePlotId(p.plotId)}
              className={`py-1.5 rounded-lg text-xs font-medium transition ${
                activePlotId === p.plotId
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {p.plotId + 1}号田
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white">{activePlot.plotName}</span>
          <button
            onClick={() => setCameraPreset(`plot_${activePlotId}` as CameraPreset)}
            className="text-[11px] text-sky-300 hover:underline"
          >
            拉近特写 →
          </button>
        </div>

        {/* 1. Swappable Farmland Tile Selector */}
        <div className="space-y-1">
          <label className="text-[11px] text-slate-300 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            更换农田板块模型 (`plot_*.glb`)
          </label>
          <select
            value={activePlot.terrainType}
            onChange={(e) =>
              updatePlot(activePlotId, { terrainType: e.target.value as PlotTerrainType })
            }
            className="w-full px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-xs text-white focus:outline-none focus:border-emerald-400"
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
          <label className="text-[11px] text-slate-300 flex items-center gap-1">
            <Leaf className="w-3.5 h-3.5 text-lime-400" />
            种植作物种类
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

        {/* 3. Growth Stage Slider & Sluice Irrigation Toggle */}
        <div className="space-y-2 pt-1 border-t border-slate-800 text-xs">
          <div>
            <div className="flex justify-between text-slate-300 mb-1">
              <span>物候生育期</span>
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
              独立分田水闸灌溉
            </span>
            <button
              onClick={() => updatePlot(activePlotId, { irrigated: !activePlot.irrigated })}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                activePlot.irrigated
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 border border-slate-600'
              }`}
            >
              {activePlot.irrigated ? '水闸已开启' : '水闸已关闭'}
            </button>
          </div>

          <div>
            <div className="flex justify-between text-slate-300 mb-0.5">
              <span>氮磷钾施肥水平</span>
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

        {/* 4. Real-time Agronomic Output Telemetry */}
        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800 text-[11px]">
          <div className="p-2 rounded-xl bg-slate-950/60">
            <div className="text-slate-400">植株健康度</div>
            <div
              className={`text-sm font-bold ${
                activePlot.healthScore < 50 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {activePlot.healthScore} / 100
            </div>
          </div>
          <div className="p-2 rounded-xl bg-slate-950/60">
            <div className="text-slate-400">预估折合亩产</div>
            <div className="text-sm font-bold text-amber-300">{activePlot.estimatedYield} kg</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-950/60">
            <div className="text-slate-400">有效积温 (GDD)</div>
            <div className="text-xs font-mono text-sky-300">{activePlot.accumulatedTemp} °C·d</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-950/60">
            <div className="text-slate-400">土壤含水 / 病虫风险</div>
            <div className="text-xs font-mono text-slate-200">
              {activePlot.soilMoisture}% · {activePlot.pestRisk}%
            </div>
          </div>
        </div>

        {/* Agronomic Warnings (水旱错配 / 南高北矮遮阴) */}
        {(activePlot.terrainMismatchWarning || activePlot.shadingPenalty) && (
          <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-[11px] text-rose-200 space-y-1">
            {activePlot.terrainMismatchWarning && (
              <div className="flex items-start gap-1.5">
                <TriangleAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong>农艺立地错配警示：</strong>
                  {activePlot.cropType === 'rice'
                    ? '水稻处于旱地缺水状态，请切换至【水田板块】或开启水闸灌溉！'
                    : '旱作根系忌长期淹水渍害，请更换为【旱地高畦/地膜/拱棚】板块！'}
                </span>
              </div>
            )}
            {activePlot.shadingPenalty && (
              <div className="flex items-start gap-1.5">
                <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>采光遮阴提示：</strong>南侧地块高秆玉米遮挡北排阳光（违背“北高南矮”间作原则），光合效率折损！
                </span>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* BOTTOM BAR: 24 Solar Terms Interactive Timeline */}
      <footer className="absolute bottom-3 left-3 right-3 z-20 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 px-3 py-2 shadow-2xl">
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="text-[11px] text-slate-300 font-medium">
            二十四节气物候时间轴（点击节气切换气象环境）
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-emerald-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSyncStageWithTerm}
              onChange={(e) => setAutoSyncStageWithTerm(e.target.checked)}
              className="rounded accent-emerald-400"
            />
            随节气自动推演四区作物生长阶段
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

      {/* Agronomic Proverb & Science Explanation Modal */}
      {showScienceModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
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
              <div className="text-xs text-amber-300/90 mb-1">传统农谚</div>
              <div className="text-lg font-bold text-white">“{currentSolarTerm.proverb}”</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
              <div className="text-xs font-semibold text-emerald-300">农学与植保科学原理解析</div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {currentSolarTerm.agronomyPrinciple}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-xs font-semibold text-sky-300">
                当前选中：{activePlot.plotName} · {CROP_METADATA[activePlot.cropType].label}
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
