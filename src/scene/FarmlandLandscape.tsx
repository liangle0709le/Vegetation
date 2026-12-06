// ============================================================================
// 周边大田景观带 —— 教学四块田之外，村落谷地里的商品粮大田
// 非交互背景农田：稻/麦/玉米/棉/豆五大种植区，InstancedMesh 千株级批量种植，
// 生长阶段随节气变化——让整个世界读起来就是"农业生产的山谷"。
// ============================================================================
import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { assetUrl } from './dracoConfig';
import { CROP_METADATA } from '../engine/phenologyEngine';

// 地形高度采样：谷地地面并非 y=0 平地（0.18~1.1m 起伏），
// 用射线向下打到 Village_Ground 网格取真实地表高度——否则作物半埋地下。
// 地面网格在大 glb 里异步到达，未就绪时返回 null（田块暂缓渲染）。
function useGroundSampler() {
  const scene = useThree((s) => s.scene);
  const [ground, setGround] = React.useState<THREE.Mesh | null>(null);
  React.useEffect(() => {
    if (ground) return;
    let raf = 0;
    let tries = 0;
    const check = () => {
      let found: THREE.Mesh | null = null;
      scene.traverse((o) => {
        if (!found && (o as THREE.Mesh).isMesh && /Village_Ground/.test(o.name)) found = o as THREE.Mesh;
      });
      if (found) setGround(found);
      else if (++tries < 600) raf = requestAnimationFrame(check);
    };
    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, [scene, ground]);
  return useMemo(() => {
    if (!ground) return null;
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const g = ground;
    return (x: number, z: number): number => {
      ray.set(new THREE.Vector3(x, 30, z), down);
      const hits = ray.intersectObject(g, false);
      return hits.length ? hits[0].point.y : 0;
    };
  }, [ground]);
}

type CropKey = 'rice' | 'wheat' | 'maize' | 'cotton' | 'soybean';

interface Patch {
  crop: CropKey;
  cx: number; cz: number;   // 中心
  w: number; d: number;     // 宽深（米）
  rows: number; cols: number;
  water?: boolean;          // 水田灌溉面
  soil: string;
}

// 谷地开阔区五大田块——选址经 Village_Water 河道点云逐点验证（margin 1.2m 零冲突）：
// 河道在 x>12 东侧向南拐弯泛滥（z 覆盖 -18~33），东侧不可布田；
// 南侧 z26-38 为干燥开阔谷地，北带 z-25~-35 夹在河道(z-19~-12)与北侧水库(z-40)之间。
const PATCHES: Patch[] = [
  { crop: 'rice', cx: 2, cz: 34, w: 15, d: 8, rows: 7, cols: 13, water: true, soil: '#5a4a38' },
  { crop: 'wheat', cx: -20, cz: 30, w: 14, d: 9, rows: 7, cols: 12, soil: '#6e5a42' },
  { crop: 'maize', cx: 8, cz: -30, w: 12, d: 9, rows: 6, cols: 10, soil: '#655040' },
  { crop: 'cotton', cx: -2, cz: 20, w: 13, d: 9, rows: 6, cols: 10, soil: '#6a5138' },
  { crop: 'soybean', cx: -14, cz: 19, w: 11, d: 8, rows: 6, cols: 9, soil: '#6e5a42' },
];

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// 节气→生长阶段粗略映射（作物按江南茬口：稻麦轮作、玉米夏季、棉豆春播秋收）
function stageFor(crop: CropKey, doy: number): number {
  switch (crop) {
    case 'rice': return doy < 160 ? 0 : doy < 190 ? 1 : doy < 230 ? 2 : doy < 265 ? 3 : doy < 300 ? 4 : 0;
    case 'wheat': return doy < 60 ? 1 : doy < 100 ? 2 : doy < 140 ? 3 : doy < 160 ? 4 : doy > 300 ? 1 : 0;
    case 'maize': return doy < 150 ? 0 : doy < 180 ? 1 : doy < 220 ? 2 : doy < 250 ? 3 : doy < 285 ? 4 : 0;
    case 'cotton': return doy < 110 ? 0 : doy < 150 ? 1 : doy < 200 ? 2 : doy < 250 ? 3 : doy < 310 ? 4 : 0;
    case 'soybean': return doy < 120 ? 0 : doy < 160 ? 1 : doy < 210 ? 2 : doy < 260 ? 3 : doy < 300 ? 4 : 0;
  }
}

const STAGE_LABELS = ['萌发/备耕', '幼苗出土', '营养生长', '生殖生长(抽穗/现蕾)', '成熟收获'];

const FLAT_SAMPLER = () => 0;

// 地形贴合土面：细分平面逐顶点下沉到地表高度 +0.02m 防 z-fighting
function useHuggingPlane(patch: Patch, yOffset: number, sampler: (x: number, z: number) => number, seg = 10) {
  return useMemo(() => {
    const geo = new THREE.PlaneGeometry(patch.w + 1.2, patch.d + 1.2, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + patch.cx;
      const wz = pos.getZ(i) + patch.cz;
      pos.setY(i, sampler(wx, wz) + yOffset);
    }
    geo.computeVertexNormals();
    return geo;
  }, [patch, yOffset, sampler, seg]);
}

const FieldPatch: React.FC<{ patch: Patch; stage: number; onInspect?: (crop: CropKey) => void }> = ({ patch, stage, onInspect }) => {
  const sampler = useGroundSampler();
  const gltf = useGLTF(assetUrl(`models/crops/${patch.crop}/${patch.crop}_stage_${stage}.glb`));

  const { geometry, material } = useMemo(() => {
    let geo: THREE.BufferGeometry | null = null;
    let mat: THREE.Material | null = null;
    gltf.scene.traverse((o) => {
      if (!geo && (o as THREE.Mesh).isMesh) {
        geo = (o as THREE.Mesh).geometry;
        mat = (o as THREE.Mesh).material as THREE.Material;
      }
    });
    return { geometry: geo, material: mat };
  }, [gltf]);

  const count = patch.rows * patch.cols;
  const instRef = React.useRef<THREE.InstancedMesh>(null);

  React.useLayoutEffect(() => {
    const inst = instRef.current;
    if (!inst || !sampler) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eu = new THREE.Euler();
    let idx = 0;
    for (let rI = 0; rI < patch.rows; rI++) {
      for (let cI = 0; cI < patch.cols; cI++) {
        const sd = seeded(idx * 3 + patch.cx);
        const x = patch.cx - patch.w / 2 + (cI + 0.5) * (patch.w / patch.cols) + (sd - 0.5) * 0.35;
        const z = patch.cz - patch.d / 2 + (rI + 0.5) * (patch.d / patch.rows) + ((sd * 7) % 1 - 0.5) * 0.35;
        eu.set(0, sd * Math.PI * 2, 0);
        q.setFromEuler(eu);
        const s = 0.85 + sd * 0.35;
        m.compose(new THREE.Vector3(x, sampler(x, z), z), q, new THREE.Vector3(s, s, s));
        inst.setMatrixAt(idx++, m);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [patch, geometry, sampler]);

  const soilGeo = useHuggingPlane(patch, 0.02, sampler ?? FLAT_SAMPLER);
  const waterGeo = useHuggingPlane(patch, 0.09, sampler ?? FLAT_SAMPLER);

  if (!geometry || !material || !sampler) return null;
  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onInspect?.(patch.crop);
  };
  return (
    <group>
      {/* 田块土壤基底：逐顶点贴合地形起伏——点击弹出作物卡 */}
      <mesh position={[patch.cx, 0, patch.cz]} geometry={soilGeo} receiveShadow onClick={handleClick}>
        <meshStandardMaterial color={patch.soil} roughness={0.95} />
      </mesh>
      {patch.water && (
        <mesh position={[patch.cx, 0, patch.cz]} geometry={waterGeo} onClick={handleClick}>
          <meshStandardMaterial color="#4a7a8e" roughness={0.15} metalness={0.3} transparent opacity={0.75} />
        </mesh>
      )}
      <instancedMesh ref={instRef} args={[geometry, material, count]} castShadow onClick={handleClick} />
    </group>
  );
};

// 大田作物信息卡——风格对齐 SpeciesCard，数据源自农学元数据与实时节气物候
export function CropCard({ crop, stage, onClose }: { crop: CropKey; stage: number; onClose: () => void }) {
  const meta = CROP_METADATA[crop];
  if (!meta) return null;
  return (
    <section aria-label="大田作物观察" className="species-observation" onKeyDown={(e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    }}>
      <header>
        <div className="min-w-0 flex-1">
          <strong>{meta.label}</strong>
          <i className="block text-xs text-slate-300">周边商品粮大田 · 当前物候：{STAGE_LABELS[stage] ?? '收获后'}</i>
        </div>
        <button type="button" aria-label="关闭作物观察" onClick={onClose} autoFocus>关闭</button>
      </header>
      <div>
        <div className="mt-2 text-xs text-slate-200 leading-relaxed">{meta.summary}</div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] text-slate-400">
          <div className="rounded bg-slate-800/70 px-1.5 py-1">三基点 {meta.baseTemp}/{meta.optTemp}/{meta.maxTemp}℃</div>
          <div className="rounded bg-slate-800/70 px-1.5 py-1">标准亩产 {meta.baseYield}kg · {meta.preferPaddy ? '水田作物' : '旱地作物'}</div>
        </div>
        <div className="mt-1.5 text-[10px] text-sky-400/90">这块大田随节气自动演替生长阶段——翻节气时间轴观察全年茬口</div>
      </div>
    </section>
  );
}

export const FarmlandLandscape: React.FC<{ dayOfYear: number; onInspectCrop?: (crop: CropKey) => void }> = ({ dayOfYear, onInspectCrop }) => {
  return (
    <group>
      {PATCHES.map((p) => (
        <Suspense key={p.crop} fallback={null}>
          <FieldPatch patch={p} stage={stageFor(p.crop, dayOfYear)} onInspect={onInspectCrop} />
        </Suspense>
      ))}
    </group>
  );
};

export type { CropKey };
export { stageFor as landscapeStageFor };
