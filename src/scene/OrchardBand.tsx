import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { useGroundSampler } from './groundSampler';
import { detailTexture } from './textureLib';
import { barkPBR } from './realTextures';
import { useHoverCursor } from './hoverCursor';

type Species = 'pear' | 'apple' | 'peach' | 'citrus';
type Season = 'spring' | 'winter' | 'base';

// Keep the original terrace positions and deterministic rotation/scale for every tree.
const rows: { species: Species; z: number; x: number; count: number; height: number; firstSeed: number }[] = [
  { species: 'pear', z: -14, x: -26, count: 5, height: .6, firstSeed: 1 },
  { species: 'apple', z: -19, x: -27, count: 5, height: 1.3, firstSeed: 6 },
  { species: 'peach', z: 12, x: -25, count: 4, height: .4, firstSeed: 11 },
  { species: 'citrus', z: 17, x: -26, count: 4, height: 1, firstSeed: 15 },
];

function seasonOf(day: number): Season {
  if (day >= 65 && day <= 115) return 'spring';
  if (day >= 340 || day <= 55) return 'winter';
  return 'base';
}

function OrchardPart({ source, placements, onInspect }: { source: THREE.Mesh; placements: THREE.Matrix4[]; onInspect?: () => void }) {
  const hover = useHoverCursor();
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const batch = ref.current;
    if (!batch) return;
    const matrix = new THREE.Matrix4();
    placements.forEach((placement, i) => batch.setMatrixAt(i, matrix.multiplyMatrices(placement, source.matrixWorld)));
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [source, placements]);
  const texturedMat = useMemo(() => {
    const m = (source.material as THREE.MeshLambertMaterial).clone();
    // 双材质分离：真实树皮 PBR 贴树干，簇叶质感贴树冠（按 blender 材质名识别）
    if (m.name.toLowerCase().includes('bark')) {
      const pbr = barkPBR(1, 2);
      m.map = pbr.map;
      (m as unknown as THREE.MeshStandardMaterial).normalMap = pbr.normalMap;
      // 树皮真实色已含棕色，顶点色乘法会过暗——提亮补偿
      m.color.setRGB(1.35, 1.25, 1.15);
    } else if (m.map === null) {
      m.map = detailTexture('canopy');
    }
    return m;
  }, [source.material]);
  return <instancedMesh name={source.name} ref={ref} args={[source.geometry, texturedMat, placements.length]}
    castShadow={source.castShadow} receiveShadow={source.receiveShadow}
    onClick={onInspect ? (e) => { e.stopPropagation(); onInspect(); } : undefined} {...hover} />;
}

function OrchardRow({ row, season, onInspect }: { row: (typeof rows)[number]; season: Season; onInspect?: (species: Species) => void }) {
  const variant = row.species === 'citrus' || season === 'base' ? row.species : row.species + '_' + season;
  const { scene } = useGLTF(assetUrl('models/trees/' + variant + '.glb'));
  const sampler = useGroundSampler();
  const parts = useMemo(() => {
    const meshes: THREE.Mesh[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse(obj => { if (obj instanceof THREE.Mesh) meshes.push(obj); });
    return meshes;
  }, [scene]);
  // 树干基部贴合地表：梯田坡地高差大（柑橘行地表比 row.height 高 0.6-0.7m），
  // 固定标高会悬空/埋树——逐株射线采样真实地形
  const placements = useMemo(() => {
    if (!sampler) return [];
    return Array.from({ length: row.count }, (_, i) => {
      const r = Math.abs(Math.sin((row.firstSeed + i) * 91.7)) % 1;
      const x = row.x - i * 3.2 + (r - .5) * .8;
      const z = row.z + (r - .5) * 1.2;
      const tree = new THREE.Object3D();
      tree.position.set(x, sampler(x, z) - 0.06, z);
      tree.rotation.y = r * Math.PI * 2;
      tree.scale.setScalar(.85 + r * .4);
      tree.updateMatrix();
      return tree.matrix;
    });
  }, [row, sampler]);
  if (!placements.length) return null; // 等地形就绪后一次性正确挂载（instancedMesh 数量不可变）
  return <group name={'orchard-' + variant}>{parts.map(part =>
    <OrchardPart key={part.uuid} source={part} placements={placements} onInspect={onInspect ? () => onInspect(row.species) : undefined} />)}</group>;
}

// 果树物种卡——联动植保数据库：寄主病害/害虫与天牛蛀干等生态关系
const FRUIT_META: Record<Species, { label: string; latin: string; summary: string; disease: string; insect: string; seasonNote: string }> = {
  pear: {
    label: '梨树', latin: 'Pyrus pyrifolia',
    summary: '蔷薇科梨属落叶乔木，江南砂梨系统。春季白花先叶开放， 依赖蜂类传粉坐果。',
    disease: '梨黑星病：阴雨48h+5mm降水即可侵染，适温17℃——梅雨期是高发窗口',
    insect: '星天牛蛀干害虫——夏日在梨树干可见，幼虫蛀食木质部',
    seasonNote: '惊蛰-谷雨繁花 · 夏秋挂果 · 冬季落叶',
  },
  apple: {
    label: '苹果树', latin: 'Malus domestica',
    summary: '蔷薇科苹果属，粉白花冠。花后疏果定产，秋季着色采收。',
    disease: '苹果轮纹病/炭疽病：果实近成熟期高温高湿诱发烂果',
    insect: '蝉夏季栖于枝干刺吸汁液，鸣声是盛夏标志',
    seasonNote: '清明花期粉白 · 秋季红果 · 冬季只剩骨架枝',
  },
  peach: {
    label: '桃树', latin: 'Prunus persica',
    summary: '蔷薇科李属，先花后叶，花粉红色。树体易流胶，是鞘翅目甲虫的"食堂"。',
    disease: '桃褐腐病/疮痂病：雨季果实腐烂与枝枯',
    insect: '夏夜锹甲/独角仙聚集流汁处争食——傍晚来桃园能撞见',
    seasonNote: '惊蛰粉花满树 · 夏季挂果 · 落叶早',
  },
  citrus: {
    label: '柑橘树', latin: 'Citrus reticulata',
    summary: '芸香科常绿小乔木——冬季依然绿叶，是果园里唯一的常绿树种（物候对照教学点）。',
    disease: '柑橘黄龙病（木虱传播，毁灭性）/溃疡病',
    insect: '柑橘凤蝶幼虫（花椒凤蝶）啃食嫩叶',
    seasonNote: '四季常绿 · 秋冬橙果挂枝',
  },
};

export function FruitTreeCard({ species, onClose }: { species: Species; onClose: () => void }) {
  const meta = FRUIT_META[species];
  if (!meta) return null;
  return (
    <section aria-label="果树观察" className="species-observation" onKeyDown={(e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    }}>
      <header>
        <div className="min-w-0 flex-1">
          <strong>{meta.label}</strong>
          <i className="block text-xs text-slate-300">{meta.latin} · 西坡梯田果园</i>
        </div>
        <button type="button" aria-label="关闭果树观察" onClick={onClose} autoFocus>关闭</button>
      </header>
      <div>
        <div className="mt-2 text-xs text-slate-200 leading-relaxed">{meta.summary}</div>
        <div className="mt-2 grid grid-cols-1 gap-1.5 text-[10px] text-slate-400">
          <div className="rounded bg-slate-800/70 px-1.5 py-1">🦠 {meta.disease}</div>
          <div className="rounded bg-slate-800/70 px-1.5 py-1">🐛 {meta.insect}</div>
          <div className="rounded bg-slate-800/70 px-1.5 py-1">📅 {meta.seasonNote}</div>
        </div>
        <div className="mt-1.5 text-[10px] text-sky-400/90">翻节气时间轴看四季形态变换：春花/夏果/冬枝</div>
      </div>
    </section>
  );
}

export type { Species as FruitSpecies };

export function OrchardBand({ dayOfYear = 200, onInspect }: { dayOfYear?: number; onInspect?: (species: Species) => void }) {
  const season = seasonOf(dayOfYear);
  return <group name="orchard">{rows.map(row =>
    <Suspense key={row.species} fallback={null}><OrchardRow row={row} season={season} onInspect={onInspect} /></Suspense>)}</group>;
}
