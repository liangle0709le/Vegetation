import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, useCursor, useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { PlotId, PlotState } from '../types/simulation';
import { CROP_METADATA } from '../engine/phenologyEngine';

interface Props {
  timeOfDay: number;
  plots: [PlotState, PlotState, PlotState, PlotState];
  activePlotId: PlotId;
  onSelectPlot: (plotId: PlotId, openProverbModal?: boolean) => void;
  onClickWeatherStation: () => void;
}

// SPEC.md Section 2.1 Signpost coordinates (X, Y, Z in Three.js)
const SIGN_SPECS: Array<{ plotId: PlotId; pos: [number, number, number]; rotY: number }> = [
  { plotId: 0, pos: [-1.15, 0.18, -1.15], rotY: Math.PI * 0.25 },
  { plotId: 1, pos: [1.15, 0.18, -1.15], rotY: -Math.PI * 0.25 },
  { plotId: 2, pos: [-1.15, 0.18, 1.15], rotY: Math.PI * 0.75 },
  { plotId: 3, pos: [1.15, 0.18, 1.15], rotY: -Math.PI * 0.75 },
];

export const WorldEnvironment: React.FC<Props> = ({
  timeOfDay,
  plots,
  activePlotId,
  onSelectPlot,
  onClickWeatherStation,
}) => {
  const villageGltf = useGLTF(assetUrl('models/terrain/village_backdrop.glb'));
  const frameGltf = useGLTF(assetUrl('models/terrain/farmland_base.glb'));
  const wsGltf = useGLTF(assetUrl('models/props/weather_station.glb'));
  const signGltf = useGLTF(assetUrl('models/props/wooden_sign.glb'));

  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  useCursor(hoveredItem !== null);

  const { villageClone, nightGlowMats } = useMemo(() => {
    const clone = villageGltf.scene.clone(true);
    const glowMats: THREE.MeshStandardMaterial[] = [];
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const isWater = m.name.includes('Water');
        m.castShadow = !isWater && !m.name.includes('Ground');
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat && (mat.name.includes('WarmWindow') || mat.name.includes('RedLantern'))) {
          const clonedMat = mat.clone();
          clonedMat.emissive = new THREE.Color(mat.name.includes('RedLantern') ? '#ff3b24' : '#ffbe55');
          m.material = clonedMat;
          glowMats.push(clonedMat);
        }
      }
    });
    return { villageClone: clone, nightGlowMats: glowMats };
  }, [villageGltf.scene]);

  const frameClone = useMemo(() => {
    const clone = frameGltf.scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return clone;
  }, [frameGltf.scene]);

  const wsClone = useMemo(() => {
    const clone = wsGltf.scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return clone;
  }, [wsGltf.scene]);

  const signClones = useMemo(
    () =>
      SIGN_SPECS.map(() => {
        const clone = signGltf.scene.clone(true);
        clone.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        return clone;
      }),
    [signGltf.scene]
  );

  // Automatically brighten farmhouse lattice windows & red lanterns at dusk/night!
  useFrame(() => {
    const dayAngle = ((timeOfDay - 6.0) / 24.0) * Math.PI * 2;
    const nightFactor = 1.0 - THREE.MathUtils.smoothstep(Math.sin(dayAngle), -0.15, 0.1);
    const targetGlow = THREE.MathUtils.lerp(0.25, 3.2, nightFactor);
    nightGlowMats.forEach((mat) => {
      mat.emissiveIntensity = targetGlow;
    });
  });

  return (
    <group>
      {/* 236m×236m Jiangnan Countryside Diorama */}
      <primitive object={villageClone} position={[0, 0, 0]} />

      {/* 24m×24m Modular 4-Socket Farmland Outer Frame */}
      <primitive object={frameClone} position={[0, 0, 0]} />

      {/* Central Meteorological Station at (0, 0.22, 0) */}
      <group
        position={[0, 0.22, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredItem('ws');
        }}
        onPointerOut={() => setHoveredItem(null)}
        onClick={(e) => {
          e.stopPropagation();
          onClickWeatherStation();
        }}
      >
        <primitive object={wsClone} />
        {hoveredItem === 'ws' && (
          <Html position={[0, 1.9, 0]} center distanceFactor={18}>
            <div className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-sky-400/60 text-xs text-sky-200 whitespace-nowrap shadow-lg pointer-events-none">
              农田自动气象站 · 点击调节全局节气气象
            </div>
          </Html>
        )}
      </group>

      {/* 4 Plot Corner Wooden Science Signs */}
      {SIGN_SPECS.map((spec, idx) => {
        const plot = plots[spec.plotId];
        const isSelected = activePlotId === spec.plotId;
        const cropLabel = CROP_METADATA[plot.cropType].label.split(' ')[0];
        return (
          <group
            key={spec.plotId}
            position={spec.pos}
            rotation={[0, spec.rotY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredItem(`sign_${spec.plotId}`);
            }}
            onPointerOut={() => setHoveredItem(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPlot(spec.plotId, true);
            }}
          >
            <primitive object={signClones[idx]} />
            {(hoveredItem === `sign_${spec.plotId}` || isSelected) && (
              <Html position={[0, 1.32, 0]} center distanceFactor={22}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPlot(spec.plotId, true);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shadow-md transition border ${
                    plot.healthScore < 45 || plot.terrainMismatchWarning
                      ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                      : isSelected
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                      : 'bg-slate-900/85 border-slate-600 text-slate-200'
                  }`}
                >
                  {spec.plotId + 1}号田 · {cropLabel} (阶段{plot.growthStage})
                </button>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
};
