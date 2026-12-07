import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { createWindSwayMaterial } from './windShader';
import { leafTextureForCrop } from './textureLib';
import { createWaterMaterial } from './waterMaterial';
import { detailedSurface } from './surfaceDetail';
import { CameraPreset, PlotId, PlotState } from '../types/simulation';
import { CropInsects } from './InsectWorld';
import { LesionLayer } from './LesionLayer';

// SPEC.md Section 2.1 Socket Center Coordinates (X, Y, Z in Three.js)
export const PLOT_CENTERS: Record<PlotId, [number, number, number]> = {
  0: [-5.2, 0, -5.2], // 西北 1 号田 (NW)
  1: [5.2, 0, -5.2],  // 东北 2 号田 (NE)
  2: [-5.2, 0, 5.2],  // 西南 3 号田 (SW)
  3: [5.2, 0, 5.2],   // 东南 4 号田 (SE)
};

const GRID_COUNT = 12; // 12 × 12 = 144 instances per plot (SPEC.md Section 3.2)
const TOTAL_INSTANCES = GRID_COUNT * GRID_COUNT;

interface MeshPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

function extractWindMeshParts(root: THREE.Object3D, cropType?: string): MeshPart[] {
  const parts: MeshPart[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const srcMat = Array.isArray(m.material) ? m.material[0] : m.material;
      const material = createWindSwayMaterial(srcMat);
      // 质感库注入：叶脉/纤维细节贴图 × 顶点色（乘法，不影响胁迫/物候变色体系）
      if (cropType && (material as THREE.MeshLambertMaterial).map === null) {
        (material as THREE.MeshLambertMaterial).map = leafTextureForCrop(cropType);
        material.needsUpdate = true;
      }
      parts.push({ geometry: m.geometry, material });
    }
  });
  return parts;
}

// Deterministic pseudo-random helper so plant jitter never flickers on re-render
function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface InstancedLayerProps {
  parts: MeshPart[];
  matrices: THREE.Matrix4[];
  colors?: THREE.Color[];
}

const DEFAULT_WHITE = new THREE.Color('#ffffff');

const InstancedCropLayer: React.FC<InstancedLayerProps> = ({ parts, matrices, colors }) => {
  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

  useEffect(() => {
    parts.forEach((_, pIdx) => {
      const imesh = meshRefs.current[pIdx];
      if (!imesh) return;
      matrices.forEach((mat4, i) => {
        imesh.setMatrixAt(i, mat4);
        imesh.setColorAt(i, colors?.[i] ?? DEFAULT_WHITE);
      });
      imesh.count = matrices.length;
      imesh.instanceMatrix.needsUpdate = true;
      if (imesh.instanceColor) imesh.instanceColor.needsUpdate = true;
    });
  }, [parts, matrices, colors]);

  if (matrices.length === 0) return null;

  return (
    <group>
      {parts.map((part, idx) => (
        <instancedMesh
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[part.geometry, part.material, TOTAL_INSTANCES]}
          castShadow
          receiveShadow
          frustumCulled={false}
        />
      ))}
    </group>
  );
};

interface PlotProps {
  plot: PlotState;
  cameraPreset: CameraPreset;
  onSelectPlot: (plotId: PlotId) => void;
  dayOfYear: number;
  weather: string;
  onInspectInsect: (species: string) => void;
  onInspectDisease?: (cropType: string) => void;
}

const WitheredCropLayer: React.FC<{
  cropType: PlotState['cropType'];
  matrices: THREE.Matrix4[];
  colors: THREE.Color[];
}> = ({ cropType, matrices, colors }) => {
  const witheredGltf = useGLTF(assetUrl(`models/crops/${cropType}/${cropType}_withered.glb`));
  const witheredParts = useMemo(
    () => extractWindMeshParts(witheredGltf.scene, cropType),
    [witheredGltf.scene, cropType]
  );
  return <InstancedCropLayer parts={witheredParts} matrices={matrices} colors={colors} />;
};

export const ModularPlot: React.FC<PlotProps> = ({ plot, cameraPreset, onSelectPlot, dayOfYear, weather, onInspectInsect, onInspectDisease }) => {
  const center = PLOT_CENTERS[plot.plotId];

  // 1. Dynamically load the swappable 8.8m×8.8m Farmland Tile GLB
  const tileGltf = useGLTF(assetUrl(`models/terrain/plots/plot_${plot.terrainType}.glb`));

  // 2. Dynamically load current growth stage GLB (withered GLB is loaded lazily only when stressed)
  const healthyGltf = useGLTF(
    assetUrl(`models/crops/${plot.cropType}/${plot.cropType}_stage_${plot.growthStage}.glb`)
  );

  const isCloseUp = cameraPreset === `plot_${plot.plotId}`;

  // Configure tile clone & programmable child sub-meshes (Paddy_Water & Greenhouse_Film)
  const tileClone = useMemo(() => {
    const clone = tileGltf.scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const isFilmOrWater = m.name.includes('Film') || m.name.includes('Water');
        m.castShadow = !isFilmOrWater;
        m.receiveShadow = !m.name.includes('Film');
        // 薄膜/水面射线穿透：让点击到达棚内/水下作物、昆虫与病斑（田块选择由地面/作物承接）
        if (isFilmOrWater) {
          m.raycast = () => { /* pass-through */ };
        }
        if (isFilmOrWater && m.material) {
          m.material = m.name.includes('Water')
            ? createWaterMaterial(m.material as THREE.Material, '#3e5d52', 0.78)
            : (m.material as THREE.Material).clone();
        } else {
          m.material = Array.isArray(m.material) ? m.material.map(detailedSurface) : detailedSurface(m.material);
        }
      }
    });
    return clone;
  }, [tileGltf.scene]);

  const fanRefs = useRef<THREE.Object3D[]>([]);

  useEffect(() => {
    const fans: THREE.Object3D[] = [];
    tileClone.traverse((obj) => {
      if (obj.name.includes('GlassGH_Fan_')) {
        fans.push(obj);
      }
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (m.name.includes('Paddy_Water')) {
          m.visible = plot.soilMoisture > 32;
          m.position.y = THREE.MathUtils.lerp(-0.03, 0.0, Math.min(1, plot.soilMoisture / 80));
        }
        if (m.name.includes('Greenhouse_Film')) {
          const mat = m.material as THREE.MeshStandardMaterial;
          mat.transparent = true;
          // Lower film opacity slightly in close-up view so users can inspect indoor crops clearly (SPEC.md Section 5.1)
          mat.opacity = isCloseUp ? 0.16 : 0.30;
          mat.depthWrite = false;
        }
      }
    });
    fanRefs.current = fans;
  }, [tileClone, plot.soilMoisture, isCloseUp]);

  // 玻璃连栋温室负压风机实时转动动画
  useFrame((_, delta) => {
    if (fanRefs.current.length === 0) return;
    const spin = delta * 8.5;
    for (const fan of fanRefs.current) {
      fan.rotation.z += spin;
    }
  });

  const healthyParts = useMemo(() => extractWindMeshParts(healthyGltf.scene, plot.cropType), [healthyGltf.scene, plot.cropType]);

  // 4 维程序化形态渲染：逐株叶色渐变 + 株高矮化/旺长 + 缺苗断垄疏密 + 倒伏倾角与渐进枯萎
  const { healthyMatrices, healthyColors, witheredMatrices, witheredColors } = useMemo(() => {
    const hMats: THREE.Matrix4[] = [];
    const hCols: THREE.Color[] = [];
    const wMats: THREE.Matrix4[] = [];
    const wCols: THREE.Color[] = [];
    const step = 8.0 / GRID_COUNT;
    const dummy = new THREE.Object3D();

    const hp = plot.healthScore;
    const fert = plot.fertilizer;
    const pest = plot.pestRisk;

    // 1) 地表高度基准
    const baseY =
      plot.terrainType === 'mulch'
        ? 0.05
        : plot.terrainType === 'dryland' || plot.terrainType.includes('greenhouse')
        ? 0.036
        : 0.0;

    // 2) 株高与株型联动（健康度矮化 + 缺肥矮瘦 / 高氮徒长）
    const stageScale = 0.86 + plot.stageProgress * 0.20;
    const healthScaleY =
      hp >= 80 ? 1.0 : 0.62 + 0.38 * THREE.MathUtils.clamp((hp - 15) / 65, 0, 1);
    const healthScaleXZ =
      hp >= 80 ? 1.0 : 0.72 + 0.28 * THREE.MathUtils.clamp((hp - 15) / 65, 0, 1);
    const fertScaleY = fert < 30 ? 0.78 + (fert / 30) * 0.2 : fert > 85 ? 1.12 : 1.0;
    const fertScaleXZ = fert < 30 ? 0.82 + (fert / 30) * 0.16 : fert > 85 ? 1.05 : 1.0;

    // 3) 群体疏密（缺苗断垄）：健康<72开始出现零星缺苗，重度受灾缺苗达 40%
    const gapRatio =
      hp >= 72
        ? 0
        : hp >= 45
        ? ((72 - hp) / 27) * 0.16
        : 0.16 + ((45 - hp) / 45) * 0.26;

    // 4) 渐进枯萎比例：不再等到 30 分才突变，58 分以下即开始零星混入枯萎株
    const witherRatio =
      hp >= 58
        ? 0
        : hp >= 30
        ? ((58 - hp) / 28) * 0.28
        : 0.28 + ((30 - hp) / 30) * 0.62;

    // 5) 倒伏倾角概率与幅度（高氮旺长 + 病害偏高，或健康度 < 55 时触发倒伏）
    const isOverLushLodging = plot.growthStage >= 2 && fert > 85 && pest >= 42;
    const isStressLodging = plot.growthStage >= 2 && hp < 55;
    const lodgeProb = isStressLodging
      ? THREE.MathUtils.clamp((55 - hp) / 55, 0.18, 0.65)
      : isOverLushLodging
      ? THREE.MathUtils.clamp((pest - 35) / 80, 0.2, 0.5)
      : 0;

    const jitterAmp = plot.terrainType === 'paddy' ? 0.095 : 0.045;

    // 预定义农学叶色锚点
    const colWhite = new THREE.Color('#ffffff');
    const colLushN = new THREE.Color('#c7ebd0');     // 高氮贪青偏深绿
    const colLowN = new THREE.Color('#ecf0a8');      // 缺氮浅黄绿
    const colYellow = new THREE.Color('#e3c15c');    // 亚健康失绿泛黄
    const colScorch = new THREE.Color('#b5823b');    // 中重度胁迫焦黄
    const colDead = new THREE.Color('#8c6d46');      // 重灾枯褐
    const colWitherBase = new THREE.Color('#d6c29c');

    for (let ix = 0; ix < GRID_COUNT; ix++) {
      for (let iz = 0; iz < GRID_COUNT; iz++) {
        const idx = ix * GRID_COUNT + iz + plot.plotId * 1000;

        // 缺苗断垄判定
        if (gapRatio > 0 && seededRand(idx * 17 + 23) < gapRatio) {
          continue;
        }

        const jx = (seededRand(idx * 3 + 1) - 0.5) * 2 * jitterAmp;
        const jz = (seededRand(idx * 3 + 2) - 0.5) * 2 * jitterAmp;
        const rotY = seededRand(idx * 3 + 3) * Math.PI * 2;
        const randSize = 0.9 + seededRand(idx * 5 + 7) * 0.2;

        const sx = randSize * stageScale * healthScaleXZ * fertScaleXZ;
        const sy = randSize * stageScale * healthScaleY * fertScaleY;
        const sz = sx;

        const lx = -4.0 + (ix + 0.5) * step + jx;
        const lz = -4.0 + (iz + 0.5) * step + jz;

        // 日光温室避让东侧缓冲耳房操作间与北侧厚蓄热墙；球形穹顶温室避让圆形穹壳外角，彻底杜绝作物穿模
        if (plot.terrainType === 'solar_greenhouse' && ((lx > 2.65 && lz < -1.75) || lz < -3.55)) {
          continue;
        }
        if (plot.terrainType === 'geodesic_dome_greenhouse' && lx * lx + lz * lz > 3.55 * 3.55) {
          continue;
        }

        // 倒伏倾斜计算（部分植株呈 16°~52° 不规则倾倒）
        let tiltX = 0;
        let tiltZ = 0;
        if (lodgeProb > 0 && seededRand(idx * 13 + 31) < lodgeProb) {
          const mag = 0.28 + seededRand(idx * 19 + 5) * 0.62; // ~16° ~ 52°
          const dir = seededRand(idx * 23 + 11) * Math.PI * 2;
          tiltX = Math.cos(dir) * mag;
          tiltZ = Math.sin(dir) * mag;
        }

        dummy.position.set(lx, baseY, lz);
        dummy.rotation.set(tiltX, rotY, tiltZ);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();

        const isWithered = witherRatio > 0 && seededRand(idx * 11 + 19) < witherRatio;
        if (isWithered) {
          wMats.push(dummy.matrix.clone());
          const shade = 0.85 + seededRand(idx * 7 + 13) * 0.22;
          wCols.push(colWitherBase.clone().multiplyScalar(shade));
        } else {
          hMats.push(dummy.matrix.clone());
          // 逐株连续叶色计算（带斑块感差异）
          const patchJitter = (seededRand(idx * 29 + 3) - 0.5) * 0.18;
          const plantColor = colWhite.clone();

          if (hp >= 80) {
            if (fert > 85 && plot.growthStage < 4) {
              plantColor.lerp(colLushN, 0.35);
            } else if (fert < 28) {
              plantColor.lerp(colLowN, 0.45);
            }
          } else if (hp >= 55) {
            const t = THREE.MathUtils.clamp((80 - hp) / 25 + patchJitter, 0, 1);
            plantColor.lerp(colYellow, t * 0.58);
          } else if (hp >= 30) {
            const t = THREE.MathUtils.clamp((55 - hp) / 25 + patchJitter, 0, 1);
            plantColor.copy(colYellow).lerp(colScorch, t * 0.78);
          } else {
            const t = THREE.MathUtils.clamp((30 - hp) / 30 + patchJitter, 0, 1);
            plantColor.copy(colScorch).lerp(colDead, t * 0.85);
          }

          // 轻微自然明暗变化
          const lum = 0.94 + seededRand(idx * 31 + 7) * 0.12;
          plantColor.multiplyScalar(lum);
          hCols.push(plantColor);
        }
      }
    }

    return {
      healthyMatrices: hMats,
      healthyColors: hCols,
      witheredMatrices: wMats,
      witheredColors: wCols,
    };
  }, [plot.plotId, plot.terrainType, plot.growthStage, plot.stageProgress, plot.healthScore, plot.fertilizer, plot.pestRisk]);

  return (
    <group
      position={center}
      onClick={(e) => {
        e.stopPropagation();
        onSelectPlot(plot.plotId);
      }}
    >
      <primitive object={tileClone} />
      <InstancedCropLayer parts={healthyParts} matrices={healthyMatrices} colors={healthyColors} />
      {witheredMatrices.length > 0 && (
        <Suspense fallback={null}>
          <WitheredCropLayer
            cropType={plot.cropType}
            matrices={witheredMatrices}
            colors={witheredColors}
          />
        </Suspense>
      )}
      <LesionLayer cropType={plot.cropType} matrices={healthyMatrices} pestRisk={plot.pestRisk} growthStage={plot.growthStage} plotId={plot.plotId} onInspect={onInspectDisease} />
      <CropInsects plot={plot} parts={healthyParts} matrices={healthyMatrices} dayOfYear={dayOfYear} weather={weather} onInspect={onInspectInsect} />
    </group>
  );
};
