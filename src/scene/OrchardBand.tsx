// ============================================================================
// 果园梯田带 —— 村落西侧/南侧缓坡上的经济林果带
// 梨树/苹果/桃/柑橘成行梯级种植，随节气呈现四季形态：
// 春天满树繁花（梨白/桃粉/苹果粉白）、夏秋绿叶挂果、冬季落叶 skeletal 枝桠（柑橘常绿）
// ============================================================================
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';

const ROWS: { species: 'pear' | 'apple' | 'peach' | 'citrus'; z: number; x0: number; n: number; dy: number }[] = [
  { species: 'pear', z: -14, x0: -26, n: 5, dy: 0.6 },
  { species: 'apple', z: -19, x0: -27, n: 5, dy: 1.3 },
  { species: 'peach', z: 12, x0: -25, n: 4, dy: 0.4 },
  { species: 'citrus', z: 17, x0: -26, n: 4, dy: 1.0 },
];

type Season = 'spring' | 'winter' | 'base';

function seasonOf(doy: number): Season {
  // 惊蛰-谷雨（3-4月）满树繁花；大雪-雨水（12-2月）落叶休眠；其余绿叶挂果
  if (doy >= 65 && doy <= 115) return 'spring';
  if (doy >= 340 || doy <= 55) return 'winter';
  return 'base';
}

export const OrchardBand: React.FC<{ dayOfYear?: number }> = ({ dayOfYear = 200 }) => {
  const season = seasonOf(dayOfYear);
  const load = (n: string) => useGLTF(assetUrl(`models/trees/${n}.glb`)).scene;
  // hooks 数量固定——落叶树三个形态全加载，按季节选用；柑橘只有常态
  const pearB = load('pear'); const pearS = load('pear_spring'); const pearW = load('pear_winter');
  const appleB = load('apple'); const appleS = load('apple_spring'); const appleW = load('apple_winter');
  const peachB = load('peach'); const peachS = load('peach_spring'); const peachW = load('peach_winter');
  const citrusB = load('citrus');

  const scenes = useMemo(() => ({
    pear: season === 'spring' ? pearS : season === 'winter' ? pearW : pearB,
    apple: season === 'spring' ? appleS : season === 'winter' ? appleW : appleB,
    peach: season === 'spring' ? peachS : season === 'winter' ? peachW : peachB,
    citrus: citrusB, // 常绿
  }), [season, pearB, pearS, pearW, appleB, appleS, appleW, peachB, peachS, peachW, citrusB]);

  const trees = useMemo(() => {
    const out: { key: string; species: 'pear' | 'apple' | 'peach' | 'citrus'; pos: [number, number, number]; rot: number; s: number }[] = [];
    let seed = 1;
    for (const row of ROWS) {
      for (let i = 0; i < row.n; i++) {
        const r = Math.abs(Math.sin(seed * 91.7)) % 1;
        out.push({
          key: `${row.species}_${i}`,
          species: row.species,
          pos: [row.x0 - i * 3.2 + (r - 0.5) * 0.8, row.dy, row.z + (r - 0.5) * 1.2],
          rot: r * Math.PI * 2,
          s: 0.85 + r * 0.4,
        });
        seed++;
      }
    }
    return out;
  }, []);

  return (
    <group>
      {trees.map((t) => (
        <primitive
          key={t.key + season}
          object={useMemoClone(scenes[t.species])}
          position={t.pos}
          rotation={[0, t.rot, 0]}
          scale={t.s}
        />
      ))}
    </group>
  );
};

// 每棵树独立 clone（共享几何但独立变换节点）
function useMemoClone(src: THREE.Group): THREE.Group {
  return useMemo(() => src.clone(true), [src]);
}
