import React, { Suspense, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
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
import { FarmlandLandscape, CropCard, landscapeStageFor } from './FarmlandLandscape';
import { DiseaseCard } from './DiseaseCard';
import type { CropKey } from './FarmlandLandscape';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { CameraPreset, CropType, PlotId, SimulationState, WeatherType } from '../types/simulation';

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

const LoadingOverlay: React.FC = () => (
  <Html center zIndexRange={[5, 0]}>
    <div className="px-6 py-4 rounded-2xl bg-slate-900/90 border border-emerald-500/40 text-emerald-200 shadow-2xl backdrop-blur-md flex flex-col items-center gap-2 min-w-[240px]">
      <div className="w-7 h-7 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
      <div className="text-sm font-medium">正在加载 3D 数字农田与乡村沙盘...</div>
      <div className="text-[11px] text-slate-400">本地离线 Draco 解码引擎已就绪</div>
    </div>
  </Html>
);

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
  activePlotId,
  cameraPreset,
  autoRotateCamera,
  disaster = null,
  disasterKey = 0,
  onSelectPlot,
  onClickWeatherStation,
}) => {
  const [observed, setObserved] = useState<InsectObservation | null>(null);
  const [cropObserved, setCropObserved] = useState<CropKey | null>(null);
  const [diseaseObserved, setDiseaseObserved] = useState<string | null>(null);
  // 全局 ESC 关闭所有观察卡
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setCropObserved(null); setFruitObserved(null); setObserved(null); setDiseaseObserved(null); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const [fruitObserved, setFruitObserved] = useState<FruitSpecies | null>(null);
  const observedCrop = observed?.source === 'crop'
    ? state.plots.find(plot => plot.plotId === observed.plotId)?.cropType
    : undefined;

  useEffect(() => {
    if (observed?.source === 'crop' && observed.cropType !== observedCrop) setObserved(null);
  }, [observed, observedCrop]);

  return (
    <>
    <ErrorBoundary fallbackTitle="3D 农田场景加载或渲染异常">
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [-14, 22, 58], fov: 42, near: 0.2, far: 1200 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
    >
      <WindShaderClock weather={state.weather} />
      <CameraRig preset={cameraPreset} autoRotate={autoRotateCamera} />
      <DevSceneHook />
            
      {/* Core scene: sky + 24m×24m farmland base (~120 KB total) — renders first */}
      <Suspense fallback={<LoadingOverlay />}>
        <CelestialAndLighting
          timeOfDay={state.timeOfDay}
          solarTermIndex={state.solarTermIndex}
          weather={state.weather}
          disaster={disaster}
        />

        <WorldEnvironment
          timeOfDay={state.timeOfDay}
          plots={state.plots}
          activePlotId={activePlotId}
          onSelectPlot={onSelectPlot}
          onClickWeatherStation={onClickWeatherStation}
        />

        <WeatherParticles weather={state.weather} rainfall={state.rainfall} disaster={disaster} />
        {disaster === 'locust' && <LocustSwarm />}
        {disaster === 'earthquake' && <EarthquakeShake key={disasterKey} />}
      </Suspense>

      {/* Individual plots load & swap independently without flashing the whole scene */}
      {state.plots.map((plot) => (
        <Suspense key={plot.plotId} fallback={null}>
          <ModularPlot
            plot={plot}
            cameraPreset={cameraPreset}
            dayOfYear={state.dayOfYear}
            weather={state.weather}
            onInspectInsect={species => setObserved({ species, source: 'crop', plotId: plot.plotId, cropType: plot.cropType })}
            onInspectDisease={(crop) => { setDiseaseObserved(crop); setCropObserved(null); setFruitObserved(null); setObserved(null); }}
            onSelectPlot={(id) => onSelectPlot(id, false)}
          />
        </Suspense>
      ))}

      {/* Secondary distant backdrop & ecosystem layers stream in without blocking first paint */}
      <Suspense fallback={null}>
        <VillageBackdrop />
      </Suspense>
      <Suspense fallback={null}>
        <OrchardBand dayOfYear={state.dayOfYear} onInspect={(sp) => { setFruitObserved(sp); setCropObserved(null); setObserved(null); }} />
      </Suspense>
      <Suspense fallback={null}>
        <FarmlandLandscape dayOfYear={state.dayOfYear} onInspectCrop={(c) => { setCropObserved(c); setFruitObserved(null); setObserved(null); }} />
      </Suspense>
      <Suspense fallback={null}>
        <InsectWorld timeOfDay={state.timeOfDay} dayOfYear={state.dayOfYear} weather={state.weather} onInspect={species => { setObserved({ species, source: 'ambient' }); setCropObserved(null); setFruitObserved(null); }} />
      </Suspense>
    </Canvas>
    </ErrorBoundary>
    {observed && <SpeciesCard key={observed.species} arch={observed.species} onClose={() => setObserved(null)} />}
    {cropObserved && (
      <CropCard
        key={cropObserved}
        crop={cropObserved}
        stage={landscapeStageFor(cropObserved, state.dayOfYear)}
        onClose={() => setCropObserved(null)}
      />
    )}
    {fruitObserved && (
      <FruitTreeCard key={fruitObserved} species={fruitObserved} onClose={() => setFruitObserved(null)} />
    )}
    {diseaseObserved && (
      <DiseaseCard cropType={diseaseObserved} month={Math.min(12, Math.max(1, Math.ceil(state.dayOfYear / 30.4)))} onClose={() => setDiseaseObserved(null)} />
    )}
    </>
  );
};
