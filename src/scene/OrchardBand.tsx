// ============================================================================
// 果园梯田带 —— 村落西侧/南侧缓坡上的经济林果带
// 梨树/苹果/桃/柑橘成行梯级种植，与病害数据库联动（梨黑星病/苹果炭疽的寄主就在这儿）
// ============================================================================
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';

const ROWS: { species: 'pear' | 'apple' | 'peach' | 'citrus'; z: number; x0: number; n: number; dy: number }[] = [
  // 西坡四行梯田：每行一个树种，行间落差 dy，株距 3.2m
  { species: 'pear', z: -14, x0: -26, n: 5, dy: 0.6 },
  { species: 'apple', z: -19, x0: -27, n: 5, dy: 1.3 },
  { species: 'peach', z: 12, x0: -25, n: 4, dy: 0.4 },
  { species: 'citrus', z: 17, x0: -26, n: 4, dy: 1.0 },
];

export const OrchardBand: React.FC = () => {
  const pear = useGLTF(assetUrl('models/trees/pear.glb'));
  const apple = useGLTF(assetUrl('models/trees/apple.glb'));
  const peach = useGLTF(assetUrl('models/trees/peach.glb'));
  const citrus = useGLTF(assetUrl('models/trees/citrus.glb'));
  const scenes = { pear: pear.scene, apple: apple.scene, peach: peach.scene, citrus: citrus.scene };

  const trees = useMemo(() => {
    const out: { key: string; species: string; pos: [number, number, number]; rot: number; s: number }[] = [];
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

  const clones = useMemo(() => {
    const m: Record<string, THREE.Group[]> = {};
    for (const t of trees) {
      (m[t.key] = m[t.key] || []).push(scenes[t.species as keyof typeof scenes].clone(true) as THREE.Group);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trees]);

  return (
    <group>
      {trees.map((t) => (
        <primitive key={t.key} object={clones[t.key][0]} position={t.pos} rotation={[0, t.rot, 0]} scale={t.s} />
      ))}
    </group>
  );
};
