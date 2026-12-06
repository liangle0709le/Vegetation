// ============================================================================
// 昆虫世界 —— 农田微观生态系统
// 按节气月份 + 昼夜节律决定什么昆虫出现：白天蝴蝶蜜蜂蜻蜓、夏夜萤火虫流萤、
// 傍晚锹甲独角仙上树、蝉鸣午后。飞行昆虫有漫游路径，蝶/蜻蜓翅膀关节扇动。
// 点击任意昆虫弹出该物种的文献溯源卡片（数据来自 engine/bio 数据库）。
// ============================================================================
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { useGroundSampler } from './groundSampler';
import { ALL_INSECTS } from '../engine/bio/epidemiology';
import { PlotState } from '../types/simulation';
import { sharedWindUniforms } from './windShader';
import { attachToCrop, CROP_PESTS, CropAttachment, cropSurfaces, createCropInsectModel, insectSeed, LADYBUG, PROCEDURAL_INSECTS, updateCropAttachment } from './cropInsects';

// ── 虫型 → 数据库代表种 ──
const ARCH_SPECIES: Record<string, string> = {
  locust: 'oriental-migratory-locust',
  butterfly: 'cabbage-butterfly',
  ladybug: 'ladybug-seven',
  longhorn: 'citrus-longhorn',
  stagbeetle: 'stag-beetle-dorcus',
  rhinobeetle: 'rhinoceros-beetle',
  dragonfly: 'dragonfly-orthetrum',
  bee: 'honeybee-chinese',
  mantis: 'mantis-chinese',
  firefly: 'firefly-yellow-edge',
  cicada: 'cicada-black',
  caterpillar: 'cabbage-butterfly', // 菜青虫=菜粉蝶幼虫，卡片用蝴蝶条目并注明
  aphid: 'wheat-aphid',
  moth: 'armyworm',
  spider: 'spider-orb',
};
const TYPE_COLOR: Record<string, string> = { pest: '#e8654a', beneficial: '#4ac85a', neutral: '#c8a84a' };
const TYPE_LABEL: Record<string, string> = { pest: '害虫', beneficial: '天敌/益虫', neutral: '生态' };

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// ── 萤光径向渐变贴图（共享一份，canvas 程序生成）──
let _glowTex: THREE.Texture | null = null;
function glowTexture(): THREE.Texture {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(240,255,160,1)');
  g.addColorStop(0.25, 'rgba(200,240,110,0.75)');
  g.addColorStop(0.6, 'rgba(140,200,70,0.22)');
  g.addColorStop(1, 'rgba(120,180,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
}

interface Spawn {
  arch: string;
  pos: [number, number, number];
  scale: number;
  flying: boolean;
  radius: number;   // 漫游半径
  speed: number;
  phase: number;
  perchTilt?: number;
  glow?: boolean;
  speciesKey?: string;
  color?: string;
  larva?: boolean;
  attachment?: CropAttachment;
}

// ── 生态栖息地规划：什么节气、什么时间、哪里有什么虫 ──
function planInsects(month: number, hour: number, weather: string): Spawn[] {
  const out: Spawn[] = [];
  const isDay = hour >= 5.5 && hour <= 18.5;
  const isDusk = hour >= 17.5 && hour <= 21.5;
  const isNight = hour >= 19 || hour <= 4.5;
  const warm = month >= 5 && month <= 10;
  const summer = month >= 6 && month <= 8;
  const spring = month >= 3 && month <= 5;
  if (weather === 'rainy' || weather === 'snowy') {
    // 雨天雪天昆虫避雨——只留极少数静态的
    return out;
  }
  let n = 0;
  const R = () => seeded(n * 7.13 + 3.7);
  const add = (arch: string, pos: [number, number, number], scale: number, flying: boolean, radius: number, speed: number, glow = false, perchTilt = 0) => {
    n++;
    out.push({ arch, pos, scale, flying, radius, speed, phase: R() * Math.PI * 2, glow, perchTilt });
  };

  // —— 水田上空：蜻蜓巡逻（白天，5-10月）——
  if (isDay && warm) {
    for (let i = 0; i < 2 + (summer ? 1 : 0); i++) {
      add('dragonfly', [-5 + i * 7, 1.6 + R(), -4 + i * 3], 4.2, true, 4 + R() * 3, 0.5 + R() * 0.4);
    }
  }
  // —— 作物冠层：蝴蝶蜜蜂（白天）、夜蛾（夜晚）——
  if (isDay && (spring || warm)) {
    for (let i = 0; i < 3; i++) add('butterfly', [-6 + i * 5.5, 1.3 + R() * 0.5, -5 + (i % 2) * 9], 4.0, true, 3 + R() * 2.5, 0.35 + R() * 0.3);
    for (let i = 0; i < 2; i++) add('bee', [-4 + i * 8, 1.0 + R() * 0.4, 4 - i * 7], 4.0, true, 2 + R() * 2, 0.55 + R() * 0.3);
  }
  if (isNight && warm) {
    for (let i = 0; i < 2; i++) add('moth', [-3 + i * 6, 1.4, -3 + i * 5], 4.0, true, 2.5 + R() * 2, 0.4 + R() * 0.3);
  }
  // —— 春季花期：蜂群转场果园授粉（惊蛰-谷雨，与 OrchardBand 花期同步）——
  // 教学点：果树依赖传粉者，蜂群在花季聚集果园是"互惠关系"的直观演示
  const blossom = month === 3 || month === 4; // 惊蛰-谷雨，与 OrchardBand 花期(day 65-115)吻合
  if (isDay && blossom) {
    // 梨行(z-14)白花期最早，蜂最多；苹果行(z-19)粉白花次之
    for (let i = 0; i < 3; i++) add('bee', [-26 - i * 4.5, 2.4 + R() * 0.8, -14 + (i % 2) * 1.5], 4.0, true, 1.5 + R() * 1.5, 0.5 + R() * 0.3);
    for (let i = 0; i < 2; i++) add('bee', [-27 - i * 5.5, 2.3 + R() * 0.7, -19 + i * 0.8], 4.0, true, 1.5 + R() * 1.2, 0.45 + R() * 0.3);
    add('butterfly', [-28, 2.6, 12.3], 4.0, true, 2.5 + R(), 0.3); // 桃园粉花间蝶舞
  }
  // —— 果园树干昆虫（锚定 OrchardBand 实际树位：梨 z-14/苹果 z-19/桃 z12/柑橘 z17，x -25~-40）——
  // 生态精确匹配：星天牛是梨树苹果头号蛀干害虫、蝉栖苹果枝、锹甲独角仙傍晚聚集桃树流汁处
  if (summer && isDay) {
    add('cicada', [-27.5, 2.6, -19.2], 2.8, false, 0, 0);      // 苹果行第1株树干
    add('cicada', [-33.8, 2.5, -18.8], 2.8, false, 0, 0);      // 苹果行第3株
    add('longhorn', [-26.3, 1.9, -14.1], 2.8, false, 0, 0);    // 梨树干——星天牛经典寄主
  }
  if (summer && isDusk) {
    add('stagbeetle', [-25.4, 1.7, 12.2], 2.6, false, 0, 0);   // 桃树流汁——锹甲聚集
    add('rhinobeetle', [-28.6, 1.8, 11.8], 2.6, false, 0, 0);  // 独角仙争食树汁
    if (isNight) add('stagbeetle', [-31.8, 1.9, 12.4], 2.6, false, 0, 0);
  }
  // —— 夏夜稻田流萤（19-24时 & 4-5时，6-8月）——
  if ((summer || month === 9) && (hour >= 19 || hour <= 4.5)) {
    for (let i = 0; i < 10; i++) {
      add('firefly', [-8 + R() * 16, 0.7 + R() * 1.1, -7 + R() * 14], 2.8, true, 2.5 + R() * 3, 0.25 + R() * 0.25, true);
    }
  }
  // —— 木牌上的园蛛（常年常驻彩蛋）——
  add('spider', [-8.8, 1.15, -8.8], 3.5, false, 0, 0);
  return out;
}

// ── 单个昆虫实体 ──
const Insect: React.FC<{ spawn: Spawn; sourceScene: THREE.Group; onClick: (arch: string) => void; night: boolean }> = ({ spawn, sourceScene, onClick, night }) => {
  const group = useRef<THREE.Group>(null);
  const { gltfScene, ownedGeometries } = useMemo(() => {
    const clone = sourceScene.clone(true);
    const ownedGeometries: THREE.BufferGeometry[] = [];
    const root = new THREE.Group();
    if (!PROCEDURAL_INSECTS.has(spawn.arch)) clone.rotation.x = Math.PI / 2;
    root.add(clone);
    if (spawn.speciesKey) {
      const target = new THREE.Color(spawn.color);
      const tint = target.getHSL({ h: 0, s: 0, l: 0 });
      const vertex = new THREE.Color();
      const hsl = { h: 0, s: 0, l: 0 };
      clone.traverse(object => {
        if (!(object instanceof THREE.Mesh) || spawn.arch === 'ladybug') return;
        const colors = object.geometry.getAttribute('color');
        if (!colors) return;
        object.geometry = object.geometry.clone();
        ownedGeometries.push(object.geometry);
        const adjusted = object.geometry.getAttribute('color');
        for (let i = 0; i < adjusted.count; i++) {
          vertex.fromBufferAttribute(adjusted, i).getHSL(hsl);
          if (hsl.l < 0.025) continue;
          vertex.setHSL(tint.h, tint.s, THREE.MathUtils.clamp(tint.l * (0.65 + hsl.l * 1.8), 0.03, 0.8));
          adjusted.setXYZ(i, vertex.r, vertex.g, vertex.b);
        }
        adjusted.needsUpdate = true;
      });
      const bounds = new THREE.Box3().setFromObject(root);
      const size = bounds.getSize(new THREE.Vector3());
      const normalization = 1 / Math.max(size.x, size.z);
      clone.position.set(-(bounds.min.x + bounds.max.x) / 2, -bounds.min.y, -(bounds.min.z + bounds.max.z) / 2).multiplyScalar(normalization);
      clone.scale.multiplyScalar(normalization);
    }
    return { gltfScene: root, ownedGeometries };
  }, [sourceScene, spawn.arch, spawn.speciesKey, spawn.color]);
  useEffect(() => () => {
    ownedGeometries.forEach(geometry => geometry.dispose());
  }, [ownedGeometries]);
  const wings = useMemo(() => {
    const w: THREE.Object3D[] = [];
    gltfScene.traverse((o) => {
      if (o.name === 'WingL' || o.name === 'WingR') w.push(o);
    });
    return w;
  }, [gltfScene]);
  const glowRef = useRef<THREE.Sprite>(null);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;

    if (spawn.attachment) {
      updateCropAttachment(spawn.attachment, sharedWindUniforms.uTime.value, sharedWindUniforms.uWindStrength.value, g.position, g.quaternion);
    } else if (spawn.flying) {
      // 三维漫游：利萨茹轨迹 + 上下浮动
      const a = t * spawn.speed + spawn.phase;
      const x = spawn.pos[0] + Math.cos(a) * spawn.radius;
      const z = spawn.pos[2] + Math.sin(a * 0.83) * spawn.radius * 0.8;
      const y = spawn.pos[1] + Math.sin(a * 1.7) * 0.35;
      // 朝运动方向转头
      const dx = -Math.sin(a) * spawn.radius;
      const dz = Math.cos(a * 0.83) * spawn.radius * 0.8 * 0.83;
      g.rotation.y = Math.atan2(dx, dz);
      g.position.set(x, y, z);
    } else {
      g.position.set(...spawn.pos);
    }
    // 翅膀扇动：蝶类慢速大摆、蜻蜓高速小摆
    if (wings.length) {
      const freq = spawn.arch === 'butterfly' ? 9 : 30;
      const amp = spawn.arch === 'butterfly' ? 0.9 : 0.35;
      const flap = Math.sin(t * freq + spawn.phase) * amp;
      for (const w of wings) {
        w.rotation.z = (w.name === 'WingL' ? 1 : -1) * (0.15 + Math.abs(flap)) * (spawn.arch === 'butterfly' ? 1 : 0.4);
      }
    }
    // 萤火虫呼吸式明灭
    if (spawn.glow && glowRef.current) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + spawn.phase * 3);
      (glowRef.current.material as THREE.SpriteMaterial).opacity = night ? 0.25 + pulse * 0.75 : 0;
    }
  });

  const hitSize = 0.09 * spawn.scale;
  return (
    <group
      name={'insect-' + (spawn.speciesKey ?? spawn.arch)}
      userData={{ speciesKey: spawn.speciesKey, archetype: spawn.arch, attached: !!spawn.attachment }}
      ref={group}
      scale={spawn.scale}
      rotation={[spawn.perchTilt ?? 0, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick(spawn.speciesKey ? `${spawn.larva ? 'larva:' : ''}${spawn.speciesKey} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = 'auto'; }}` : spawn.arch);
      }}
    >
      <primitive object={gltfScene} />
      {spawn.glow && (
        <sprite ref={glowRef} position={[0, 0.02, 0]} scale={[0.09, 0.09, 1]}>
          <spriteMaterial map={glowTexture()} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      )}
      {/* 放大隐形点击热区，方便点中小虫子 */}
      <mesh visible={false}>
        <sphereGeometry args={[spawn.attachment ? 0.6 : hitSize / spawn.scale + 0.012, 4, 4]} />
        <meshBasicMaterial />
      </mesh>
    </group>
  );
};

// ── 物种信息弹出卡（文献溯源，自包含）──
export function SpeciesCard({ arch, onClose }: { arch: string; onClose: () => void }) {
  const isLarva = arch === 'caterpillar' || arch.startsWith('larva:');
  const speciesKey = arch.startsWith('larva:') ? arch.slice(6) : ARCH_SPECIES[arch] ?? arch;
  const sp = ALL_INSECTS.find(item => item.key === speciesKey);
  const [expanded, setExpanded] = useState(() => !window.matchMedia('(max-width: 767px), (max-height: 520px)').matches);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    const button = closeRef.current;
    if (!button) return;
    button.focus({ preventScroll: true });
    return () => {
      if (button.closest('section')?.contains(document.activeElement) && previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);
  if (!sp) return null;
  const note = isLarva ? `当前观察为${sp.name}的幼虫。${sp.detail}` : sp.detail;
  return (
  <section aria-label="物种观察" className="species-observation" onKeyDown={e => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
  }}>
    <header>
      <div className="min-w-0 flex-1">
        <strong>{isLarva ? `${sp.name}（幼虫）` : sp.name}</strong>
        <i className="block text-xs text-slate-300">{sp.latin}</i>
      </div>
      <button type="button" aria-controls="species-detail" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{expanded ? '收起资料' : '展开资料'}</button>
      <button ref={closeRef} type="button" aria-label="关闭物种观察" onClick={onClose}>关闭</button>
    </header>
    <div id="species-detail" hidden={!expanded}>
    <span style={{ color: TYPE_COLOR[sp.type] }}>{TYPE_LABEL[sp.type]}</span> · {sp.order} · {sp.family}
    <div className="mt-2 text-xs text-slate-200 leading-relaxed">{note}</div>
    <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] text-slate-400">
      {arch !== 'spider' && <div className="rounded bg-slate-800/70 px-1.5 py-1">{sp.metamorphosis === 'complete' ? '完全变态 卵→幼虫→蛹→成虫' : '不完全变态 卵→若虫→成虫'}</div>}
      <div className="rounded bg-slate-800/70 px-1.5 py-1">起点{sp.baseTemp}℃ · 一代{sp.degreeDays}日度</div>
    </div>
    <div className="mt-1.5 text-[10px] text-sky-400/90">{sp.citeKeys.map((k) => `[${k}]`).join('')} 文献溯源见「📖 生物百科」</div>
    </div>
  </section>
  );
}

function InsectGroup({ arch, insects, night, onInspect }: {
  arch: string; insects: Spawn[]; night: boolean; onInspect: (arch: string) => void;
}) {
  const { scene } = useGLTF(assetUrl(`models/insects/${arch}.glb`));
  return <>{insects.map((spawn, index) =>
    <Insect key={index} spawn={spawn} sourceScene={scene} onClick={onInspect} night={night} />)}</>;
}

interface Props {
  timeOfDay: number;
  dayOfYear: number;
  weather: string;
  onInspect: (arch: string) => void;
}

function ProceduralInsect({ spawn, onInspect }: { spawn: Spawn; onInspect: (species: string) => void }) {
  const scene = useMemo(() => createCropInsectModel(spawn.arch, spawn.color!), [spawn.arch, spawn.color]);
  useEffect(() => () => {
    const materials = new Set<THREE.Material>();
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => materials.add(material));
    });
    materials.forEach(material => material.dispose());
  }, [scene]);
  return <Insect spawn={spawn} sourceScene={scene} onClick={onInspect} night={false} />;
}

export function CropInsects({ plot, parts, matrices, dayOfYear, weather, onInspect }: {
  plot: PlotState;
  parts: { geometry: THREE.BufferGeometry }[];
  matrices: THREE.Matrix4[];
  dayOfYear: number;
  weather: string;
  onInspect: (species: string) => void;
}) {
  const month = Math.min(12, Math.max(1, Math.ceil(dayOfYear / 30.4)));
  const surfaceData = useMemo(() => cropSurfaces(parts.map(part => part.geometry)), [parts]);
  const spawns = useMemo<Spawn[]>(() => {
    if (!matrices.length || !surfaceData.surfaces.length || month < 3 || month > 11 || weather === 'rainy' || weather === 'snowy') return [];
    const species = CROP_PESTS[plot.cropType];
    const count = 2 + Math.round(Math.max(0, plot.pestRisk - 25) / 75 * 4);
    const occupants = Array.from({ length: count }, (_, index) => species[index % species.length]);
    if (plot.pestRisk > 45) occupants.push(LADYBUG);
    const cropSeed = Array.from(plot.cropType).reduce((seed, character) => seed + character.charCodeAt(0), 0);
    return occupants.map((occupant, index) => {
      const seed = cropSeed + plot.plotId * 197 + index * 37;
      const plantIndex = Math.floor((index + insectSeed(seed)) / occupants.length * matrices.length);
      const matrix = matrices[plantIndex];
      const plantScale = new THREE.Vector3().setFromMatrixScale(matrix);
      return {
        ...occupant,
        pos: [0, 0, 0],
        scale: Math.min(occupant.length, surfaceData.height * plantScale.y * 0.28),
        flying: false, radius: 0, speed: 0, phase: insectSeed(seed) * Math.PI * 2,
        attachment: attachToCrop(surfaceData.surfaces, matrix, seed),
      };
    });
  }, [plot.cropType, plot.plotId, plot.pestRisk, matrices, surfaceData, month, weather]);
  return <group name={`crop-insects-${plot.plotId}`} userData={{ crop: plot.cropType, stage: plot.growthStage }}>
    {spawns.map((spawn, index) => <Suspense key={`${plot.cropType}-${spawn.speciesKey}-${index}`} fallback={null}>
      {PROCEDURAL_INSECTS.has(spawn.arch)
        ? <ProceduralInsect spawn={spawn} onInspect={onInspect} />
        : <InsectGroup arch={spawn.arch} insects={[spawn]} night={false} onInspect={onInspect} />}
    </Suspense>)}
  </group>;
}

// 果园树干昆虫的离地支配高度（相对局部地表，而非固定标高）
const TRUNK_LIFT: Record<string, number> = { cicada: 1.6, longhorn: 1.2, stagbeetle: 1.1, rhinobeetle: 1.15 };

export const InsectWorld: React.FC<Props> = ({ timeOfDay, dayOfYear, weather, onInspect }) => {
  const month = Math.min(12, Math.max(1, Math.ceil(dayOfYear / 30.4)));
  const night = timeOfDay >= 19 || timeOfDay <= 5;
  const sampler = useGroundSampler();

  const spawns = useMemo(() => {
    const plan = planInsects(month, timeOfDay, weather);
    if (!sampler) return plan;
    // 果园区域 (x<-22) 的树干栖息虫随地形抬升——果树已改为贴地种植，昆虫同步
    return plan.map((spawn) => {
      const lift = TRUNK_LIFT[spawn.arch];
      if (!lift || spawn.flying || spawn.pos[0] > -22) return spawn;
      const gy = sampler(spawn.pos[0], spawn.pos[2]);
      return { ...spawn, pos: [spawn.pos[0], gy + lift, spawn.pos[2]] as [number, number, number] };
    });
  }, [month, timeOfDay, weather, sampler]);

  const groups = useMemo(() => {
    const byModel = new Map<string, Spawn[]>();
    for (const spawn of spawns) {
      const group = byModel.get(spawn.arch);
      if (group) group.push(spawn);
      else byModel.set(spawn.arch, [spawn]);
    }
    return Array.from(byModel);
  }, [spawns]);
  return <group>{groups.map(([arch, insects]) =>
    <Suspense key={arch} fallback={null}>
      <InsectGroup arch={arch} insects={insects} night={night} onInspect={onInspect} />
    </Suspense>)}</group>;
};
