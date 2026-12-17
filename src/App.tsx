import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Droplets,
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

  Wind,
} from 'lucide-react';
const FarmlandCanvas = lazy(() => import('./scene/FarmlandCanvas').then(m => ({ default: m.FarmlandCanvas })));
import type { DisasterType } from './engine/disasters';
import Heat from './components/Heat';
import { fieldLink, landGuide, housePages } from './school/fieldPlan.js';
import {
  PresetScenarioId,
  SCENARIO_CARDS,
} from './components/OnboardingGuide';
const PlotComparison = lazy(() =>
  import('./components/PlotComparison').then((m) => ({ default: m.PlotComparison }))
);
import type {FieldCrop} from './school/fieldPlan.js';
import {groups,canLift,undergroundBeds,CROP_METADATA, TERRAIN_METADATA, SOLAR_TERMS, DISASTERS, appearance,
 initialSandbox,selectTerm,selectedPhase,compareRows,changeField,
 type Field as PlotState,type Sandbox as SimulationState} from './scene/sandbox';
import {
  CameraPreset,CropType,PlotId,PlotTerrainType,
  WeatherType,
} from './types/simulation';

function CropPicker({selected,choose}:{selected:FieldCrop;choose:(id:FieldCrop)=>void}){
  const [group,setGroup]=useState(()=>groups.findIndex(ids=>ids.includes(selected)));
  return <>
    <div className="crop-groups" role="group" aria-label="作物分类">
      {['大田','花卉','果树','蔬菜'].map((label,i)=>
        <button type="button" key={label} data-category={i} aria-pressed={group===i}
          onClick={()=>setGroup(i)}>{label}</button>)}
    </div>
    <div className="crop-picks" role="group" aria-label="选择作物">
      {groups[group].map(id=>
        <button type="button" key={id} data-crop={id} aria-pressed={id===selected}
          onClick={()=>choose(id)}>{CROP_METADATA[id].label}</button>)}
    </div>
  </>;
}

const WEATHER_OPTIONS: Array<{ value: WeatherType; label: string }> = [
  { value: 'sunny', label: '☀️ 晴朗' },
  { value: 'cloudy', label: '⛅ 多云' },
  { value: 'rainy', label: '🌧️ 降雨' },
  { value: 'snowy', label: '❄️ 瑞雪' },
  { value: 'drought', label: '🔥 伏旱' },
];

import { fruits, orchardRows, type FruitSpecies, stageList,stageInfo,stageLink,visualIndex } from './scene/atlasCrop';

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const App: React.FC = () => {
  const [simState, setSimState] = useState<SimulationState>(() => initialSandbox());
  const [orchardFocus,setOrchardFocus]=useState<FruitSpecies>('pear');
  const [orchardPhase,setOrchardPhase]=useState(3);
  const [activePlotId, setActivePlotId] = useState<PlotId>(2);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [autoRotateCamera, setAutoRotateCamera] = useState<boolean>(false);
  const [autoCycleDayNight, setAutoCycleDayNight] = useState<boolean>(false);

  const [showScienceModal, setShowScienceModal] = useState<boolean>(false);
  const [savedFields,setSavedFields]=useState<SimulationState['plots']|null>(null);
  const [showScenarioDrawer, setShowScenarioDrawer] = useState<boolean>(false);
  const [mobilePanel, setMobilePanel] = useState<'none' | 'tools' | 'weather' | 'plot' | 'calendar'>('none');
  const [disaster, setDisaster] = useState<{type:DisasterType,triggeredAtTerm:string}|null>(null);
  const [disasterKey, setDisasterKey] = useState(0);
  const [disasterDismissed, setDisasterDismissed] = useState(false);
  const [consoleFolded, setConsoleFolded] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);
  const currentSolarTerm = SOLAR_TERMS[simState.solarTermIndex] || SOLAR_TERMS[0];
  const activePlot = simState.plots[activePlotId];
  const ground = landGuide[activePlot.terrainType];
  const index=visualIndex(activePlot);
  const currentStage=stageInfo(activePlot.cropType,index);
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
    setDisaster(null);
    setSimState(prev=>({...prev,...selectTerm(idx)}));
  };
  const endDisaster=()=>setDisaster(null);
  const triggerDisaster = (type:DisasterType)=>{
    setDisaster({type,triggeredAtTerm:simState.solarTermName});
    setDisasterKey(k=>k+1);
    setDisasterDismissed(false);
  };
  const updateGlobalEnv=(patch:Partial<Pick<SimulationState,'weather'|'rainfall'|'sunlight'|'timeOfDay'>>)=>{
    if(patch.weather)setDisaster(null);
    setSimState(prev=>({...prev,...patch}));
  };
  const updatePlot=(plotId:PlotId,patch:Parameters<typeof changeField>[1])=>{
    setSimState(prev=>{
      const plots=[...prev.plots] as SimulationState['plots'];
      plots[plotId]=changeField(plots[plotId],patch);
      return {...prev,plots};
    });
  };

  // Presets select atlas keys explicitly. Weather within a scene is illustrative.
  const applyScenario = (scenario: PresetScenarioId) => {
    setSavedFields(simState.plots);
    setCameraPreset('overview');
    setMobilePanel('none');
    setAutoCycleDayNight(false);
    setDisaster(null);
    const initial=initialSandbox();
    if(scenario==='underground'){
      setSimState(prev=>({...prev,plots:undergroundBeds()}));
      setCameraPreset('fields');
      setAutoRotateCamera(false);
      setActivePlotId(0);
      return;
    }
    if(scenario==='autumn_harvest'){
      setSimState(initial);
      setActivePlotId(2);
      return;
    }
    type Example=[CropType,string,PlotTerrainType];
    const examples:Record<typeof scenario,{term:number;rows:Example[];weather:SimulationState['weather']}> = {
      spring_blossom:{term:3,weather:'sunny',rows:[
        ['wheat','stem','dryland'],['rapeseed','flower','dryland'],
        ['rice','tillers','paddy'],['rapeseed','flower','greenhouse']
      ]},
      winter_greenhouse:{term:20,weather:'snowy',rows:[
        ['maize','stem','dryland'],['maize','stem','greenhouse'],
        ['wheat','tillers','dryland'],['wheat','tillers','greenhouse']
      ]},
      mismatch_lesson:{term:9,weather:'sunny',rows:[
        ['rice','stem','dryland'],['rice','stem','paddy'],
        ['wheat','stem','dryland'],['wheat','stem','paddy']
      ]},
    };
    const spec=examples[scenario];
    const fields=initial.plots.map((plot,i)=>{
      const [cropType,key,terrainType]=spec.rows[i];
      const phase=stageList(cropType).findIndex(s=>s.key===key);
      return {...plot,cropType,terrainType,irrigated:false,fertilizer:initial.plots[0].fertilizer,
        ...selectedPhase(cropType,phase)};
    }) as SimulationState['plots'];
    setSimState({...initial,...selectTerm(spec.term),weather:spec.weather,plots:fields});
    setActivePlotId(1);
  };

  const compare=(kind:'stage'|'appearance')=>{
    setSavedFields(simState.plots);
    setSimState(prev=>({...prev,plots:compareRows(prev.plots,activePlot,kind)}));
    setCameraPreset('fields');
    setAutoRotateCamera(false);
    setMobilePanel('none');
  };

  const handleSelectPlotFrom3D = (plotId: PlotId, openModal?: boolean) => {
    setActivePlotId(plotId);
    setCameraPreset(`plot_${plotId}` as CameraPreset);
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

  return (
    <div
      className="farmland-layout relative w-full overflow-hidden bg-slate-950"
      data-console-folded={consoleFolded}
    >
      {/* Fullscreen Web 3D Canvas (isolated at z-0 so 3D Html labels never overlap UI panels/modals) */}
      <div className="absolute inset-0 z-0 isolate">
        <Suspense fallback={<div className="farm-warmup" role="status"><span>正在载入三维农田…</span></div>}><FarmlandCanvas
          state={simState}
          orchardPhase={orchardPhase} orchardFocus={orchardFocus}
          activePlotId={activePlotId}
          cameraPreset={cameraPreset}
          autoRotateCamera={autoRotateCamera}
          disaster={disaster?.type ?? null}
          disasterKey={disasterKey}
          onSelectPlot={handleSelectPlotFrom3D}
          onClickWeatherStation={() => {
              setConsoleFolded(false);
              setMobilePanel('weather');
          }}
        />

        </Suspense>
        {/* 灾害事件横幅——机理/农谚/防御教学卡 */}
        {disaster && !disasterDismissed && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[45] w-[min(30rem,calc(100%-2rem))] rounded-2xl border border-amber-500/50 bg-slate-900/92 backdrop-blur-md shadow-2xl p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{DISASTERS[disaster.type].icon}</span>
                <div>
                  <strong className="text-amber-300 text-base">{DISASTERS[disaster.type].name}来袭</strong>
                  <div className="text-[10px] text-slate-400">{disaster.triggeredAtTerm} · 沙盘演示</div>
                </div>
              </div>
              <button type="button" onClick={() => setDisasterDismissed(true)}
                className="text-xs px-2 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 shrink-0">知道了</button>
            </div>
            <p className="text-sm text-slate-200">看看天空和四块田，哪些地方发生了变化？这些效果不能用来估算减产。</p>
            <button className="text-sm text-amber-200 underline" onClick={endDisaster}>结束演示</button>
          </div>
        )}
      </div>

      {cameraPreset==='orchard'&&<div className="orchard-timeline">
        <div className="orchard-rows">{fruits.map(id=><button key={id} data-fruit={id}
         aria-pressed={id===orchardFocus} onClick={()=>setOrchardFocus(id)}>{orchardRows[id].name}</button>)}</div>
        <label>{stageList(orchardFocus)[orchardPhase].label}
         <input type="range" min={0} max={stageList(orchardFocus).length-1} step={1} aria-label="果园生育期"
           aria-valuetext={stageList(orchardFocus)[orchardPhase].label} value={orchardPhase} onChange={e=>setOrchardPhase(+e.target.value)}/>
        </label>
        <a href={stageInfo(orchardFocus,orchardPhase).url} target="_blank" rel="noreferrer">分期依据 ↗</a>
        <button onClick={()=>setCameraPreset('overview')}>返回全景</button>
      </div>}

      {/* Mouse Gesture Hint Pill */}
      <div className="scene-gesture-hint absolute top-16 left-1/2 -translate-x-1/2 z-10 pointer-events-none hidden min-[1570px]:flex items-center gap-3 px-3.5 py-1 rounded-full bg-slate-900/60 backdrop-blur-sm border border-slate-700/50 text-[11px] text-slate-300">
        <span>🖱️ 左键拖动：旋转沙盘</span>
        <span>·</span>
        <span>🔍 滚轮：推近看穗子</span>
        <span>·</span>
        <span>🪧 点击田间木牌查看分期</span>
      </div>

      {/* TOP BAR */}
      <header
        id="console-header"
        data-open={toolsOpen}
        className={`farmland-header relative z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none rounded-2xl transition`}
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
              自由沙盘 · 场景模拟
            </p>
          </div>

          <button type="button" id="how" aria-haspopup="dialog" className="shrink-0 rounded-full bg-emerald-800 px-2 py-1.5 text-xs text-white" onClick={()=>import('./guide.js').then(m=>m.openGuide('classic'))}>新手教程</button>
          <button type="button" className="mobile-fold mobile-tools-toggle" aria-expanded={toolsOpen}
            aria-controls="lesson-tools view-tools" onClick={() => {
              setShowScenarioDrawer(false);
              setMobilePanel(toolsOpen ? 'none' : 'tools');
            }}>
            {toolsOpen ? '收起工具' : '任务与视角'}
            {toolsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          <div id="lesson-tools" className="farmland-lessons flex flex-wrap items-center gap-1.5 lg:ml-1 lg:pl-2.5 lg:border-l border-slate-700/80">
                <a className="text-sm underline" href="./index.html">返回农业课堂</a>

                <a className="rounded-xl px-3 py-1.5 bg-emerald-800 text-sm" target="_blank" rel="noreferrer" href={`./index.html#plots-${activePlot.cropType}`}>图鉴四田 ↗</a>
                <a className="rounded-xl px-3 py-1.5 bg-sky-900 text-sm" target="_blank" rel="noreferrer" id="sendFields" href={fieldLink(simState.plots)}>保存四田观察方案 ↗</a>
                <a className="rounded-xl px-3 py-1.5 bg-amber-800 text-sm" href="./index.html#lab">四田模拟实验 ↗</a>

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
                        沙盘预设 · 选择后重置四田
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
                ['overview', '全景'],
                ['fields','四田'],
                ['plot_0', '1号田'],
                ['plot_1', '2号田'],
                ['plot_2', '3号田'],
                ['plot_3', '4号田'],
                ['orchard','果园'],
              ] as Array<[CameraPreset, string]>
            ).map(([presetKey, label]) => (
              <button
                key={presetKey}
                data-camera={presetKey}
                onClick={() => {
                  setCameraPreset(presetKey);
                  setMobilePanel('none');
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
        className={`farmland-panel farmland-weather z-20 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 p-3.5 shadow-2xl space-y-3 overflow-y-auto transition`}
      >
        <div className="mobile-panel-heading"><strong>全场气象</strong>
          <button type="button" className="mobile-fold" aria-label="收起气象面板" onClick={() => setMobilePanel('none')}>收起 <ChevronDown size={15} /></button>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
            <Wind className="w-4 h-4" />
            天气预设 · 四田共享
          </div>
          <a href={`./terms.html#0-${simState.solarTermIndex}`} target="_blank" rel="noreferrer"
             className="text-xs text-amber-200 underline">历年农事 ↗</a>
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
            {disaster && <span className="text-amber-300">正在演示{DISASTERS[disaster.type].name}</span>}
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
                <CloudRain className="w-3.5 h-3.5 text-sky-400" /> 雨景强度
              </span>
              <span className="font-mono text-white">{simState.rainfall}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={simState.rainfall}
              aria-label="雨景强度"
              onChange={(e) => updateGlobalEnv({ weather:'rainy',rainfall: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-slate-300 mb-0.5">
              <span className="flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-300" /> 日光亮度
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

        <p className="text-xs leading-relaxed text-slate-300">历表从 2026 年立春排到次年大寒。换节气只看日照和景色，作物阶段由你选择。天气和灾害只作演示。</p>
        <Heat/>
      </aside>

      {/* RIGHT PANEL: Plot settings */}
      <aside
        id="plot-panel"
        aria-label="地块管理"
        data-open={plotPanelOpen}
        className={`farmland-panel farmland-plot z-20 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 p-3.5 shadow-2xl space-y-3 overflow-y-auto transition`}
      >
        {/* Plot Tabs */}
        <div className="mobile-panel-heading"><strong>{activePlot.plotId + 1} 号田 · {activeCropMeta.label}</strong>
          <button type="button" className="mobile-fold" aria-label="收起地块面板" onClick={() => setMobilePanel('none')}>收起 <ChevronDown size={15} /></button>
        </div>
        <div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
            <span>选择田块</span>
          </div>
          <div className="grid grid-cols-4 gap-1 bg-slate-950/60 p-1 rounded-xl">
            {simState.plots.map((p) => (
              <button
                key={p.plotId}
                onClick={() => {
                  setActivePlotId(p.plotId);
                }}
                className={`py-1.5 rounded-lg text-xs font-medium transition relative ${
                  activePlotId === p.plotId
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {p.plotId + 1}号田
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
          className={`space-y-1`}
        >
          <label className="text-[11px] text-emerald-300 font-medium flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              ① 田地与设施
            </span>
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
          {activePlot.terrainType==='paddy'&&activePlot.cropType!=='rice'&&
           <button className="block text-xs underline text-amber-200" onClick={()=>updatePlot(activePlotId,{terrainType:'dryland'})}>当前是水田，换到旱地观察</button>}
          {ground ? (
            <details key={activePlot.terrainType} data-ground={activePlot.terrainType} className="text-xs text-emerald-100 leading-relaxed">
              <summary className="cursor-pointer text-sky-200">{ground.question}</summary>
              <p className="my-1">{ground.answer}</p>
              <a className="underline" target="_blank" rel="noreferrer" href={ground.url}>{ground.ref} ↗</a>
            </details>
          ) : (
            <div className="flex flex-wrap gap-x-3 text-xs text-sky-200">
              <a className="underline" target="_blank" rel="noreferrer" href={`./facilities.html#${housePages[activePlot.terrainType]}`}>观察温室结构 ↗</a>
              <a className="underline" target="_blank" rel="noreferrer" href="./index.html#climate">对照荷兰温室实测 ↗</a>
            </div>
          )}
        </div>

        {/* 2. Seed Selector + Stage + Irrigation */}
        <div
          className={`space-y-2.5`}
        >
          <div className="space-y-1">
            <label className="text-[11px] text-lime-300 font-medium flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5" />
                ② 选择作物 · {activeCropMeta.label}
              </span>
            </label>
            <CropPicker key={activePlotId+activePlot.cropType} selected={activePlot.cropType}
              choose={cropType=>updatePlot(activePlotId,{cropType})}/>
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-800/80 text-xs">
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>③ 生育期</span>
                <span className="text-emerald-300 font-medium">
                  {currentStage.label} · {index+1}/{stageList(activePlot.cropType).length}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={stageList(activePlot.cropType).length-1}
                step={1}
                value={index}
                aria-label="生长阶段"
                aria-valuetext={currentStage.label}
                onChange={(e) =>updatePlot(activePlotId,{atlasPhase:Number(e.target.value)})}
                className="w-full accent-emerald-400"
              />
              <div className="flex flex-wrap justify-between gap-1 text-xs" data-stage={currentStage.key}>
                <a className="text-emerald-200 underline" href={stageLink(activePlot.cropType,index)} target="_blank" rel="noreferrer">{currentStage.note} ↗</a>
                <a className="text-sky-200 underline" href={currentStage.url} target="_blank" rel="noreferrer">{currentStage.citation} ↗</a>
              </div>
              <p className="mt-1 text-slate-400">阶段、株距和大小只作示意。</p>
              {canLift(activePlot.cropType,index)&&<div className="field-roots">
                <button type="button" data-lift aria-pressed={!!activePlot.lifted}
                  onClick={()=>updatePlot(activePlotId,{lifted:!activePlot.lifted})}>
                  {activePlot.lifted?'放回土中':'提起看地下部分'}</button>
                <span>{activePlot.lifted?'整株观察 · 示意':'地下部分藏在土里'}</span>
              </div>}
              <button type="button" className="mt-2 w-full rounded-lg px-2 py-2 text-xs text-slate-950 bg-emerald-300"
                onClick={()=>compare('stage')}>四田分期对照 · {activeCropMeta.label.split(' ')[0]}</button>
              {savedFields&&<button type="button" className="mt-1 underline text-sky-200 text-xs" onClick={()=>{
                const {plots,...env}=simState;
                setSimState({...env,plots:savedFields});
                setSavedFields(null);
              }}>恢复上次田块设置</button>}
            </div>

            <div className="space-y-2 rounded-xl bg-slate-950/60 p-2">
              <label className="block text-xs text-amber-200">观察样例
                <select aria-label="观察样例" className="ml-2 bg-slate-700 rounded p-1 text-white"
                  value={activePlot.display} onChange={e=>updatePlot(activePlotId,{display:e.target.value as PlotState['display']})}>
                  {Object.entries(appearance).map(([k,v])=><option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <button type="button" className="w-full rounded-lg py-2 text-xs text-sky-100 bg-sky-900" onClick={()=>compare('appearance')}>同一期 · 四田找不同</button>
              {activePlot.display==='visitors'&&<a className="block text-xs text-sky-200 underline" data-ladybird-link
                href="./index.html#ladybird" target="_blank" rel="noreferrer">放大观察七星瓢虫 ↗</a>}
              <p className="text-xs text-slate-300">小动物只作观察示例。叶色和斑点由你设置，不能据此诊断。</p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-slate-300">
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
                灌溉示意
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
                <span>施肥档位 · 实验设定</span>
                <span className="font-mono">{activePlot.fertilizer} / 100</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={activePlot.fertilizer}
                aria-label="施肥水平" aria-describedby="fertilizerNote"
                onChange={(e) => updatePlot(activePlotId, { fertilizer: Number(e.target.value) })}
                className="w-full accent-lime-400"
              />
              <p id="fertilizerNote" className="text-xs text-slate-400">档位只记录方案，不代表用量，也不改变模型。</p>
            </div>
          </div>
        </div>

        <section aria-label="四田观察" className={`pt-2 border-t border-slate-700 space-y-2`}>
          <h3 className="text-sm font-bold">四田观察</h3>
          <p className="text-xs text-slate-300">哪块田出现了新器官？点一块田，找找分期线索。</p>
          {simState.plots.map(p=>{
            const phase=visualIndex(p);
            const item=stageInfo(p.cropType,phase);
            return <button key={p.plotId} data-observe={p.plotId}
              className="block w-full rounded-xl bg-slate-800 hover:bg-slate-700 text-left text-xs p-2"
              onClick={()=>{setActivePlotId(p.plotId);setCameraPreset(`plot_${p.plotId}`);setMobilePanel('none')}}>
              <strong className="text-emerald-200">{p.plotId+1}号田 · {CROP_METADATA[p.cropType].label.split(' ')[0]} · {item.label} · {appearance[p.display]}</strong>
              <span className="mt-1 block">{item.note}</span>
            </button>
          })}
          <p className="text-xs text-slate-400">水肥档位是实验设定。观察不同外观时，要先排除哪些其他原因？</p>
          <a className="block text-xs underline text-sky-200" href="./index.html#health">病虫害观察 ↗</a>
        </section>
      </aside>

      {/* BOTTOM BAR */}
      <footer
        data-open={calendarOpen}
        className={`farmland-footer relative z-20 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 px-3 py-2 shadow-2xl transition`}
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
            {simState.solarTermName} · <a href={currentSolarTerm.source} data-calendar-date
              title="香港天文台 · 公历与农历日期对照表" target="_blank" rel="noreferrer"
              className="text-emerald-200 underline underline-offset-2">{currentSolarTerm.stamp} ↗</a>
            <span className="ml-2 text-[11px] font-normal text-slate-400">太阳位置示意</span>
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
                setSimState(({plots,...env})=>{
                  const next=plots.map(plot=>{
                    const last=stageList(plot.cropType).length-1;
                    const phase=Math.min(last,visualIndex(plot)+1);
                    return {...plot,...selectedPhase(plot.cropType,phase)};
                  }) as SimulationState['plots'];
                  return {...env,plots:next};
                });
              }}
              disabled={simState.plots.every(p=>visualIndex(p)===stageList(p.cropType).length-1)}
              className="rounded-lg px-2 py-1 text-xs font-semibold bg-emerald-400 text-slate-950 disabled:opacity-50"
              title="各田向后展示一个形态，已到最后阶段的田保持不变"
            >四田下一期</button>
            <button className="rounded-lg px-2 py-1 text-xs text-sky-100 bg-sky-950"
              onClick={()=>setSimState(prev=>({...prev,plots:prev.plots.map(plot=>({...plot,atlasPhase:0})) as SimulationState['plots']}))}>回到第一期</button>
            {disaster&&<button className="text-xs text-amber-200" onClick={endDisaster}>结束灾害</button>}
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

      <Suspense fallback={null}>
        {showComparison && (
          <PlotComparison open={showComparison} plots={simState.plots} onClose={() => setShowComparison(false)} />
        )}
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

            <h3>{activePlot.plotName} · {activeCropMeta.label} · {currentStage.label}</h3>
            <p>{currentStage.note}</p>
            <a className="block text-emerald-200 underline" href={stageLink(activePlot.cropType,index)} target="_blank" rel="noreferrer">看图鉴细节 ↗</a>
            <a className="block text-sky-200 underline" href={currentStage.url} target="_blank" rel="noreferrer">{currentStage.citation} ↗</a>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
