import React, { Suspense, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import './dracoConfig';
import { sharedWindUniforms } from './windShader';
import { CelestialAndLighting } from './CelestialAndLighting';
import { VillageBackdrop, WorldEnvironment } from './WorldEnvironment';
import { ModularPlot } from './ModularPlot';
import { WeatherParticles } from './WeatherParticles';
import { LocustSwarm } from './LocustSwarm';
import { EarthquakeShake } from './EarthquakeShake';
import { CameraRig } from './CameraRig';
import { InsectWorld, SpeciesCard } from './InsectWorld';
import { OrchardBand, FruitTreeCard } from './OrchardBand';
import type { FruitSpecies } from './OrchardBand';
import { FarmlandLandscape, CropCard } from './FarmlandLandscape';
import { DiseaseCard } from './DiseaseCard';
import type { CropKey } from './FarmlandLandscape';
import { ErrorBoundary } from '../components/ErrorBoundary';
import {DISASTERS, type Sandbox as SimulationState} from './sandbox';
import type {FieldCrop as CropType} from '../school/fieldPlan.js';
import { CameraPreset, PlotId, WeatherType } from '../types/simulation';

type InsectObservation =
  | { species: string; source: 'ambient' }
  | { species: string; source: 'crop'; plotId: PlotId; cropType: CropType };

interface WindTickerProps {
  weather: WeatherType;
}

const WindShaderClock: React.FC<WindTickerProps> = ({ weather }) => {
  useFrame((state) => {
    sharedWindUniforms.uTime.value = state.clock.elapsedTime;
    const targetStrength =
      weather === 'rainy' ? 2.1 : weather === 'cloudy' ? 1.35 : weather === 'snowy' ? 0.65 : 1.0;
    sharedWindUniforms.uWindStrength.value = THREE.MathUtils.lerp(
      sharedWindUniforms.uWindStrength.value,
      targetStrength,
      0.05
    );
  });
  return null;
};

// Keep the loading message outside the WebGL canvas, including while the
// graphics driver starts. Only dismiss it after the first lit scene frame.
function SceneReady({onReady}:{onReady:()=>void}){
  const shown=React.useRef(false);
  useFrame(()=>{
    if(!shown.current){
      shown.current=true;
      onReady();
    }
  });
  return null;
}

// 开发调试钩子：暴露 three 场景供外部脚本做几何审计（不影响生产行为）
const DevSceneHook: React.FC = () => {
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  React.useEffect(() => {
    if (import.meta.env.DEV) {
      const w = window as unknown as { __SCENE?: THREE.Scene; __CAMERA?: THREE.Camera; __THREE?: typeof THREE };
      w.__SCENE = scene;
      w.__CAMERA = camera;
      w.__THREE = THREE;
    }
  }, [scene, camera]);
  return null;
};

interface FarmlandCanvasProps {
  orchardPhase:number;
  orchardFocus:FruitSpecies;
  state: SimulationState;
  activePlotId: PlotId;
  cameraPreset: CameraPreset;
  autoRotateCamera: boolean;
  disaster?: import('../engine/disasters').DisasterType | null;
  disasterKey?: number;
  onSelectPlot: (plotId: PlotId, openProverbModal?: boolean) => void;
  onClickWeatherStation: () => void;
}

export const FarmlandCanvas: React.FC<FarmlandCanvasProps> = ({
  state,
  orchardPhase,orchardFocus,
  activePlotId,
  cameraPreset,
  autoRotateCamera,
  disaster = null,
  disasterKey = 0,
  onSelectPlot,
  onClickWeatherStation,
}) => {
  const sky=disaster?(DISASTERS[disaster].weather??state.weather):state.weather;
  const [ready,setReady]=useState(false);
  // Decoding the orchard and backdrop at the same time can stall the first
  // useful frame, even when those components have their own Suspense boundary.
  const [drawnPlots,setDrawnPlots]=useState(0);
  const loaded=state.plots.filter(plot=>drawnPlots&(1<<plot.plotId)).length;
  const [surroundings,setSurroundings]=useState(false);
  useEffect(()=>{
    if(surroundings)return;
    if(cameraPreset==='orchard'){setSurroundings(true);return}
    if(!ready||drawnPlots!==0b1111)return;
    const frame=requestAnimationFrame(()=>setSurroundings(true));
    return ()=>cancelAnimationFrame(frame);
  },[ready,drawnPlots,surroundings,cameraPreset]);
  const [software, setSoftware] = useState(false);
  const [observed, setObserved] = useState<InsectObservation | null>(null);
  const [cropObserved, setCropObserved] = useState<CropKey | null>(null);
  const [diseaseObserved, setDiseaseObserved] = useState<string | null>(null);
  useEffect(()=>{setDiseaseObserved(null);setObserved(null);setCropObserved(null)},[state.plots,cameraPreset]);
  // 全局 ESC 关闭所有观察卡
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setCropObserved(null); setFruitObserved(null); setObserved(null); setDiseaseObserved(null); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const [fruitObserved, setFruitObserved] = useState<FruitSpecies | null>(null);
  useEffect(()=>setFruitObserved(null),[orchardFocus,cameraPreset]);
  const observedCrop = observed?.source === 'crop'
    ? state.plots.find(plot => plot.plotId === observed.plotId)?.cropType
    : undefined;

  useEffect(() => {
    if (observed?.source === 'crop' && observed.cropType !== observedCrop) setObserved(null);
  }, [observed, observedCrop]);

  return (
    <>
    <ErrorBoundary fallbackTitle="3D 农田场景加载或渲染异常">
    <>
    <Canvas
      shadows={!software}
      dpr={software ? 1 : [1, 1.5]}
      onCreated={({gl})=>{
        const ctx=gl.getContext();
        const ext=ctx.getExtension('WEBGL_debug_renderer_info');
        if(ext && /swiftshader|llvmpipe|software renderer|microsoft basic render/i.test(
          ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL))) setSoftware(true);
      }}
      camera={{ position: [-14, 22, 58], fov: 42, near: 0.2, far: 1200 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
    >
      <WindShaderClock weather={sky} />
      <CameraRig orchardFocus={orchardFocus} preset={cameraPreset} autoRotate={autoRotateCamera} />
      <DevSceneHook />
            
      {/* Core scene: sky + 24m×24m farmland base (~120 KB total) — renders first */}
      <Suspense fallback={<>
        <color attach="background" args={['#cce0ee']} />
        <hemisphereLight args={['#fff6df','#b6bf93',1.8]} />
        <directionalLight position={[8,14,4]} intensity={1.2} />

      </>}>
        <SceneReady onReady={()=>setReady(true)} />
        <CelestialAndLighting
          timeOfDay={state.timeOfDay}
          solarTermIndex={state.solarTermIndex} sunlight={state.sunlight}
          weather={sky}
          disaster={disaster}
        />

        <WorldEnvironment
          showAll={cameraPreset==='fields'}
          timeOfDay={state.timeOfDay}
          plots={state.plots}
          activePlotId={activePlotId}
          onSelectPlot={onSelectPlot}
          onClickWeatherStation={onClickWeatherStation}
        />

        <WeatherParticles weather={sky} rainfall={state.rainfall} disaster={disaster} />
        {disaster === 'locust' && <LocustSwarm />}
        {disaster === 'earthquake' && <EarthquakeShake key={disasterKey} />}
      </Suspense>

      {/* Individual plots load & swap independently without flashing the whole scene */}
      {state.plots.map((plot) => (
        <Suspense key={plot.plotId} fallback={null}>
          {!surroundings&&<SceneReady onReady={()=>setDrawnPlots(mask=>mask|(1<<plot.plotId))} />}
          <ModularPlot
            plot={plot}
            cameraPreset={cameraPreset}
            onInspectInsect={species => { setDiseaseObserved(null);setCropObserved(null);setFruitObserved(null);setObserved({species,source:'crop',plotId:plot.plotId,cropType:plot.cropType}) }}
            onInspectDisease={(crop) => { setDiseaseObserved(crop); setCropObserved(null); setFruitObserved(null); setObserved(null); }}
            onSelectPlot={(id) => onSelectPlot(id, false)}
          />
        </Suspense>
      ))}

      {surroundings&&<>
      <Suspense fallback={null}>
        <VillageBackdrop />
      </Suspense>
      <Suspense fallback={null}>
        <OrchardBand phase={orchardPhase} onInspect={(sp) => { setDiseaseObserved(null);setFruitObserved(sp); setCropObserved(null); setObserved(null); }} />
      </Suspense>
      <Suspense fallback={null}>
        <FarmlandLandscape plots={state.plots} onInspectCrop={(c) => { setDiseaseObserved(null);setCropObserved(c); setFruitObserved(null); setObserved(null); }} />
      </Suspense>
      <Suspense fallback={null}>
        <InsectWorld orchardPhase={orchardPhase} timeOfDay={state.timeOfDay} season={Math.floor(state.solarTermIndex/6)} weather={sky} onInspect={species => { setDiseaseObserved(null);setObserved({ species, source: 'ambient' }); setCropObserved(null); setFruitObserved(null); }} />
      </Suspense>
      </>}
    </Canvas>
    {ready&&!surroundings&&loaded<state.plots.length&&<div role="status" className="plot-progress">
      田块已载入 {loaded} / {state.plots.length}
    </div>}
    {!ready&&<div role="status" className="farm-warmup"><span>正在载入三维农田…</span></div>}
    </>
    </ErrorBoundary>
    {observed && <SpeciesCard key={observed.species} arch={observed.species} onClose={() => setObserved(null)} />}
    {cropObserved && (
      <CropCard
        key={cropObserved}
        crop={cropObserved}
        plots={state.plots}
        onClose={() => setCropObserved(null)}
      />
    )}
    {fruitObserved && (
      <FruitTreeCard phase={orchardPhase} key={fruitObserved} species={fruitObserved} onClose={() => setFruitObserved(null)} />
    )}
    {diseaseObserved && (
      <DiseaseCard cropType={diseaseObserved} onClose={() => setDiseaseObserved(null)} />
    )}
    </>
  );
};
