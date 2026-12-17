import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, useCursor, useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { atmosphere, mistUniforms } from './atmosphere';
import { createWaterMaterial } from './waterMaterial';
import { detailedSurface } from './surfaceDetail';
import { scatterLeafCards, buildLeafCardMesh, tintForSpecies } from './leafEruption';
import type { Field as PlotState } from './sandbox';
import { PlotId } from '../types/simulation';
import {stageList,visualIndex} from './atlasCrop';
import { CROP_METADATA,canLift } from './sandbox';

interface Props {
  timeOfDay: number;
  plots: [PlotState, PlotState, PlotState, PlotState];
  activePlotId: PlotId;
  showAll: boolean;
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

// Soft drifting valley mist for the Village_Mist sheet: per-vertex alpha from the
// GLB marks where mist pools between ridges, a world-space noise breaks it up.
function createMistMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: mistUniforms,
    vertexColors: true,
    vertexShader: /* glsl */ `
      varying float vAlpha;
      varying vec3 vWorld;
      void main() {
        #ifdef USE_COLOR_ALPHA
          vAlpha = color.a;
        #else
          vAlpha = 0.6;
        #endif
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      uniform vec3 uColor;
      varying float vAlpha;
      varying vec3 vWorld;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      void main() {
        vec2 p = vWorld.xz * 0.018 + vec2(uTime * 0.006, uTime * 0.0025);
        float n = vnoise(p) * 0.55 + vnoise(p * 2.3 + 7.1) * 0.3 + vnoise(p * 5.1 - 3.7) * 0.15;
        float a = vAlpha * smoothstep(0.22, 0.72, n) * uStrength;
        gl_FragColor = vec4(uColor, clamp(a, 0.0, 0.92));
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
}

// Meshes that should never cast shadows (flat ground layers, water, far forest, mist)
const NO_SHADOW_CAST = ['Water', 'Ground', 'Mist', 'Forest_Far', 'Fields', 'Roads'];

/**
 * Independent ~1 MB Jiangnan Countryside Diorama backdrop + foliage leaf cards.
 * Mounted inside its own non-blocking <Suspense fallback={null}> so the core
 * farmland and crops appear immediately without waiting for the distant village.
 */
export const VillageBackdrop: React.FC = () => {
  const villageGltf = useGLTF(assetUrl('models/terrain/village_backdrop.glb'));

  const { villageClone, nightGlowMats, leafMesh } = useMemo(() => {
    const clone = villageGltf.scene.clone(true);
    const glowMats: THREE.MeshStandardMaterial[] = [];
    const mistMat = createMistMaterial();
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = !NO_SHADOW_CAST.some((key) => m.name.includes(key));
        m.receiveShadow = true;
        if (m.name.includes('Mist')) {
          m.material = mistMat;
          m.receiveShadow = false;
          m.renderOrder = 5;
          return;
        }
        const mat = m.material as THREE.MeshStandardMaterial;
        m.material = detailedSurface(mat);
        if (mat && mat.name.includes('Water')) {
          m.material = createWaterMaterial(mat);
          return;
        }
        if (mat && (mat.name.includes('WarmWindow') || mat.name.includes('RedLantern'))) {
          const clonedMat = mat.clone();
          clonedMat.emissive = new THREE.Color(mat.name.includes('RedLantern') ? '#ff3b24' : '#ffbe55');
          m.material = clonedMat;
          glowMats.push(clonedMat);
        }
      }
    });
    // 叶簇爆发：扫描所有 VF_Foliage  blob 冠面，撒 dense alpha 叶卡
    clone.updateMatrixWorld(true);
    const data = { positions: [] as THREE.Vector3[], normals: [] as THREE.Vector3[],
      scales: [] as number[], spins: [] as number[], tiles: [] as number[], tints: [] as THREE.Color[] };
    let seed = 3;
    clone.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh) return;
      // InstancedMesh 的 matrixWorld 是原点单位阵，实际树木分布在 instanceMatrix 中；
      // 若直接按 matrixWorld 撒叶卡，会在原点 (0,0,0) 气象站正上方叠出一整团树冠！
      if ((m as THREE.InstancedMesh).isInstancedMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const isFoliageBlob = mats.some((mt) => mt && /^VF_Foliage/.test(mt.name || ''));
      if (!isFoliageBlob) return;
      // 从顶点色估计叶色（前 40 顶点均值）
      let tint = new THREE.Color('#67a348');
      const colAttr = m.geometry.getAttribute('color');
      if (colAttr) {
        const c = new THREE.Color(0, 0, 0); const tmp = new THREE.Color();
        const n = Math.min(40, colAttr.count);
        for (let i = 0; i < n; i++) { tmp.fromBufferAttribute(colAttr, i); c.add(tmp); }
        c.multiplyScalar(1 / n);
        if (c.g > 0.05) tint = c;
      }
      scatterLeafCards({
        geometry: m.geometry, matrixWorld: m.matrixWorld,
        tint: tintForSpecies(tint), density: 30, cardScale: 0.6, minY: 0.8,
      }, data, seed += 17);
    });
    const leafMesh = buildLeafCardMesh(data);
    return { villageClone: clone, nightGlowMats: glowMats, leafMesh };
  }, [villageGltf.scene]);

  // Automatically brighten farmhouse lattice windows & red lanterns at dusk/night!
  useFrame(() => {
    const nightFactor = atmosphere.nightFactor;
    nightGlowMats.forEach((mat) => {
      // Legacy VB_* lattice/lantern materials keep a faint daytime glow; new village glass stays dark by day
      const dayGlow = mat.name.startsWith('VB_') ? 0.25 : 0.0;
      mat.emissiveIntensity = THREE.MathUtils.lerp(dayGlow, 3.2, nightFactor);
    });
  });

  return (
    <group>
      <primitive object={villageClone} position={[0, 0, 0]} />
      {leafMesh && <primitive object={leafMesh} />}
    </group>
  );
};

export const WorldEnvironment: React.FC<Props> = ({
  plots,
  activePlotId,showAll,
  onSelectPlot,
  onClickWeatherStation,
}) => {
  const [frameGltf, wsGltf, signGltf] = useGLTF([
    assetUrl('models/terrain/farmland_base.glb'),
    assetUrl('models/props/weather_station.glb'),
    assetUrl('models/props/wooden_sign.glb'),
  ]);

  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  useCursor(hoveredItem !== null);

  const frameClone = useMemo(() => {
    const clone = frameGltf.scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const detailed = mats.map(mt => mt.name.includes('Water')
          ? createWaterMaterial(mt, mt.name.includes('Drain') ? '#2a4f56' : '#2e5d68')
          : detailedSurface(mt));
        m.material = Array.isArray(m.material) ? detailed : detailed[0];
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

  return (
    <group>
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
          <Html position={[0, 1.9, 0]} center zIndexRange={[5, 0]}>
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
        const cropLabel = (CROP_METADATA[plot.cropType] ?? CROP_METADATA.wheat).label.split(' ')[0];
        return (
          <React.Fragment key={spec.plotId}>
          {showAll&&<Html position={[spec.plotId%2?5.2:-5.2,1.2,spec.plotId<2?-1.6:8.8]} center zIndexRange={[5,0]}>
            <button className="bed-label" data-bed={spec.plotId} onClick={()=>onSelectPlot(spec.plotId,false)}>
              {spec.plotId+1}号 · {cropLabel} · {stageList(plot.cropType)[visualIndex(plot)].label}
              {plot.lifted&&canLift(plot.cropType,visualIndex(plot))&&<small className="block text-amber-200">整株提起</small>}
            </button>
          </Html>}
          <group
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
            {!showAll && (hoveredItem === `sign_${spec.plotId}` || isSelected) && (
              <Html position={[0, 1.32, 0]} center zIndexRange={[5, 0]}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPlot(spec.plotId, true);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-medium whitespace-nowrap shadow-md transition border ${
                    isSelected
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                      : 'bg-slate-900/85 border-slate-600 text-slate-200'
                  }`}
                >
                  {spec.plotId + 1}号田 · {cropLabel} · {stageList(plot.cropType)[visualIndex(plot)].label}
                </button>
              </Html>
            )}
          </group>
          </React.Fragment>
        );
      })}
    </group>
  );
};
