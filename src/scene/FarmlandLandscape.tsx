// Surrounding stands use the same atlas crop and phase as the matching plot.
import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { detailTexture } from './textureLib';
import { useHoverCursor } from './hoverCursor';
import { soilPBR } from './realTextures';
import { useGroundSampler } from './groundSampler';
import { assetUrl } from './dracoConfig';
import { crowdGeometry,crowdPath,stageInfo,stageList,stageLink,visualIndex } from './atlasCrop';
import type { Field as PlotState } from './sandbox';

type CropKey = 'rice' | 'wheat' | 'maize' | 'cotton' | 'soybean';

interface Patch {
  crop: CropKey;
  cx: number; cz: number;   // 中心
  w: number; d: number;     // 宽深（米）
  rows: number; cols: number;
  water?: boolean;          // 水田灌溉面
  soil: string;
}

// 谷地开阔区五大田块——装箱求解器定址：河道/道路/房屋三重零冲突 + 坡度≤0.55m + 互不重叠，
// 在南谷聚集成自然农业区（北带 z-22~-38 被路网与村落占满，不可布田）。
const PATCHES: Patch[] = [
  { crop: 'rice', cx: -10, cz: 24, w: 14, d: 8, rows: 7, cols: 12, water: true, soil: '#5a4a38' },
  { crop: 'wheat', cx: 6, cz: 29, w: 13, d: 8, rows: 7, cols: 11, soil: '#6e5a42' },
  { crop: 'maize', cx: -25, cz: 25, w: 12, d: 8, rows: 6, cols: 10, soil: '#655040' },
  { crop: 'cotton', cx: -12, cz: 35, w: 12, d: 8, rows: 6, cols: 10, soil: '#6a5138' },
  { crop: 'soybean', cx: 6, cz: 19, w: 11, d: 8, rows: 6, cols: 9, soil: '#6e5a42' },
];

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function stageFor(crop:CropKey,plots:PlotState[]){
  const example=plots.find(p=>p.cropType===crop);
  return example?visualIndex(example):stageList(crop).length-1;
}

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


const soilTexCache = new Map<string, THREE.CanvasTexture>();
function soilTexFor(patch: Patch): THREE.Texture {
  return soilPBR(patch.w / 5, patch.d / 5).map;
}

const FieldPatch: React.FC<{ patch: Patch; stage: number; onInspect?: (crop: CropKey) => void }> = ({ patch, stage, onInspect }) => {
  const hover = useHoverCursor();
  const sampler = useGroundSampler();
  const gltf=useGLTF(assetUrl(crowdPath(patch.crop,stage)));
  const geometry=useMemo(()=>crowdGeometry(gltf.scene),[gltf.scene]);
  const material=useMemo(()=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),[]);
  React.useEffect(()=>()=>material.dispose(),[material]);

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
      <mesh position={[patch.cx, 0, patch.cz]} geometry={soilGeo} receiveShadow onClick={handleClick} {...hover}>
        <meshStandardMaterial color={'#c8bca8'} roughness={0.95} map={soilTexFor(patch)} normalMap={soilPBR().normalMap} normalScale={new THREE.Vector2(0.7, 0.7)} />
      </mesh>
      {patch.water && (
        <mesh position={[patch.cx, 0, patch.cz]} geometry={waterGeo} onClick={handleClick} {...hover}>
          <meshStandardMaterial color="#6a9aae" roughness={0.15} metalness={0.3} transparent opacity={0.75} map={detailTexture('waterRipple')} />
        </mesh>
      )}
      <instancedMesh ref={instRef} args={[geometry, material, count]} dispose={null} onClick={handleClick} {...hover} />
    </group>
  );
};

const labels={rice:'水稻',wheat:'冬小麦',maize:'玉米',cotton:'棉花',soybean:'大豆'};
export function CropCard({crop,plots,onClose}:{crop:CropKey;plots:PlotState[];onClose:()=>void}){
 const stage=stageFor(crop,plots),item=stageInfo(crop,stage);
 const example=plots.find(p=>p.cropType===crop);
 return <section aria-label="大田作物观察" className="species-observation">
   <header><strong>{labels[crop]} · {item.label}</strong><button onClick={onClose} autoFocus>关闭</button></header>
   <div><p>{item.note}</p><p>{example?`跟随 ${example.plotId+1} 号田的形态。`:'展示图鉴最后一个阶段。'}</p>
   <a href={stageLink(crop,stage)} target="_blank" rel="noreferrer">打开图鉴 ↗</a>　<a href={item.url} target="_blank" rel="noreferrer">{item.citation} ↗</a></div>
 </section>;
}

export const FarmlandLandscape: React.FC<{ plots:PlotState[]; onInspectCrop?: (crop: CropKey) => void }> = ({ plots, onInspectCrop }) => {
  return (
    <group>
      {PATCHES.map((p) => (
        <Suspense key={p.crop} fallback={null}>
          <FieldPatch patch={p} stage={stageFor(p.crop, plots)} onInspect={onInspectCrop} />
        </Suspense>
      ))}
    </group>
  );
};

export type { CropKey };
