// ============================================================================
// 病斑/霉层可视化层 —— 植保教学的核心视觉：
// 当田块病虫害压力(pestRisk)升高时，冠层叶片上出现该作物特征病害的真实症状：
// 稻瘟病梭形斑 / 纹枯病云纹斑 / 小麦条锈粉疱 / 白粉霉层 / 通用叶斑。
// 病斑密度随压力递增，病害的"发生-发展"过程在田里肉眼可见。
// ============================================================================
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { lesionTexture, lesionsForCrop, LesionKind } from './lesionTextures';

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface LesionInstance {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  size: number;
  kind: LesionKind;
}

const KindLayer: React.FC<{ kind: LesionKind; items: LesionInstance[]; onClick?: () => void }> = ({ kind, items, onClick }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const inst = ref.current;
    if (!inst) return;
    const m = new THREE.Matrix4();
    items.forEach((it, i) => {
      m.compose(it.pos, it.quat, new THREE.Vector3(it.size, it.size, it.size));
      inst.setMatrixAt(i, m);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return (
    <instancedMesh key={items.length} ref={ref} args={[undefined, undefined, items.length]} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = 'auto'; }}>
      <planeGeometry args={[1, 1]} />
      <meshLambertMaterial
        map={lesionTexture(kind)}
        transparent
        alphaTest={0.18}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  );
};

interface Props {
  cropType: string;
  matrices: THREE.Matrix4[];   // 健康植株矩阵（取自 ModularPlot）
  pestRisk: number;            // 0-100
  growthStage: number;         // 0-4
  plotId: number;
  onInspect?: (cropType: string) => void;
}

export const LesionLayer: React.FC<Props> = ({ cropType, matrices, pestRisk, growthStage, plotId, onInspect }) => {
  const items = useMemo(() => {
    // 压力阈值：20% 以下无症状（潜伏期），80% 达到全密度
    const intensity = THREE.MathUtils.clamp((pestRisk - 20) / 60, 0, 1);
    if (intensity <= 0 || growthStage < 1 || !matrices.length) return [];
    const kinds = lesionsForCrop(cropType);
    const out: LesionInstance[] = [];
    const affectedFrac = 0.12 + intensity * 0.5;
    const canopyH = 0.35 + growthStage * 0.16; // 冠层近似高度

    const pos = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const eu = new THREE.Euler();

    matrices.forEach((mat, pi) => {
      const sd = seeded(pi * 3.7 + plotId * 91);
      if (sd > affectedFrac) return;
      mat.decompose(pos, q, s);
      const lesionsHere = 1 + Math.floor(intensity * 3 * seeded(pi * 7.1 + 5));
      for (let li = 0; li < lesionsHere; li++) {
        const r1 = seeded(pi * 13 + li * 7 + 1);
        const r2 = seeded(pi * 17 + li * 11 + 2);
        const r3 = seeded(pi * 23 + li * 5 + 3);
        // 按权重选病斑类型
        let acc = 0;
        let kind = kinds[0];
        for (const k of kinds) {
          acc += k.weight;
          if (r1 * kinds.reduce((a, b) => a + b.weight, 0) <= acc) { kind = k; break; }
        }
        // 病斑位置：冠层中上部，围绕植株微偏移
        const hFrac = 0.45 + r2 * 0.45;
        const px = pos.x + (r3 - 0.5) * 0.12;
        const py = pos.y + canopyH * hFrac * s.y;
        const pz = pos.z + (r1 - 0.5) * 0.12;
        // 朝向：随机方位角 + 叶片倾角（20°~60°）
        eu.set(
          -Math.PI / 2 + (0.35 + r2 * 0.7),
          r3 * Math.PI * 2,
          0,
          'YXZ'
        );
        const quat = new THREE.Quaternion().setFromEuler(eu);
        // 沿病斑平面法线外扩 2.5cm：避免与叶片共面被作物射线遮挡（点击可达性）
        const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(quat);
        out.push({
          pos: new THREE.Vector3(px + normal.x * 0.025, py + normal.y * 0.025, pz + normal.z * 0.025),
          quat,
          size: kind.size * (0.85 + r2 * 0.5) * 1.15,
          kind: kind.kind,
        });
      }
    });
    return out;
  }, [cropType, matrices, pestRisk, growthStage, plotId]);

  const groups = useMemo(() => {
    const m = new Map<LesionKind, LesionInstance[]>();
    for (const it of items) {
      if (!m.has(it.kind)) m.set(it.kind, []);
      m.get(it.kind)!.push(it);
    }
    return [...m.entries()];
  }, [items]);

  if (!items.length) return null;
  return (
    <group>
      {groups.map(([kind, arr]) => (
        <KindLayer key={kind} kind={kind} items={arr}  onClick={onInspect ? () => onInspect(cropType) : undefined}/>
      ))}
    </group>
  );
};
