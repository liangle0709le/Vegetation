// ============================================================================
// 周边大田景观带 —— 教学四块田之外，村落谷地里的商品粮大田
// 非交互背景农田：稻/麦/玉米/棉/豆五大种植区，InstancedMesh 千株级批量种植，
// 生长阶段随节气变化——让整个世界读起来就是"农业生产的山谷"。
// ============================================================================
import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';

type CropKey = 'rice' | 'wheat' | 'maize' | 'cotton' | 'soybean';

interface Patch {
  crop: CropKey;
  cx: number; cz: number;   // 中心
  w: number; d: number;     // 宽深（米）
  rows: number; cols: number;
  water?: boolean;          // 水田灌溉面
  soil: string;
}

// 谷地开阔区五大田块（避开村落建筑群与河道，分布在东/南/北三面缓坡下）
const PATCHES: Patch[] = [
  { crop: 'rice', cx: 22, cz: 12, w: 16, d: 11, rows: 9, cols: 13, water: true, soil: '#5a4a38' },
  { crop: 'wheat', cx: 24, cz: -8, w: 17, d: 12, rows: 8, cols: 14, soil: '#6e5a42' },
  { crop: 'maize', cx: 12, cz: -18, w: 14, d: 9, rows: 6, cols: 10, soil: '#655040' },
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

const FieldPatch: React.FC<{ patch: Patch; stage: number }> = ({ patch, stage }) => {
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
    if (!inst) return;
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
        m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s));
        inst.setMatrixAt(idx++, m);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [patch, geometry]);

  if (!geometry || !material) return null;
  return (
    <group>
      {/* 田块土壤基底（水田带灌溉水面） */}
      <mesh position={[patch.cx, -0.02, patch.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[patch.w + 1.2, patch.d + 1.2]} />
        <meshStandardMaterial color={patch.soil} roughness={0.95} />
      </mesh>
      {patch.water && (
        <mesh position={[patch.cx, 0.03, patch.cz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[patch.w + 0.6, patch.d + 0.6]} />
          <meshStandardMaterial color="#4a7a8e" roughness={0.15} metalness={0.3} transparent opacity={0.75} />
        </mesh>
      )}
      <instancedMesh ref={instRef} args={[geometry, material, count]} castShadow />
    </group>
  );
};

export const FarmlandLandscape: React.FC<{ dayOfYear: number }> = ({ dayOfYear }) => {
  return (
    <group>
      {PATCHES.map((p) => (
        <Suspense key={p.crop} fallback={null}>
          <FieldPatch patch={p} stage={stageFor(p.crop, dayOfYear)} />
        </Suspense>
      ))}
    </group>
  );
};
