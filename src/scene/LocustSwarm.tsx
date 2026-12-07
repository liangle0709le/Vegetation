// ============================================================================
// 蝗灾虫群：实例化蝗虫编队迁飞——流带状掠过农田上空，正弦扑翼抖动。
// 单 InstancedMesh = 1 次绘制调用，事件结束自动消散。
// ============================================================================
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const COUNT = 160;
const SWARM_WIDTH = 70;

export const LocustSwarm: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(() =>
    Array.from({ length: COUNT }, (_, i) => ({
      lane: (Math.random() - 0.5) * SWARM_WIDTH,
      alt: 5 + Math.random() * 9,
      phase: Math.random() * Math.PI * 2,
      speed: 5.5 + Math.random() * 3.5,
      offset: Math.random() * 120,
      scale: 1.6 + Math.random() * 1.4,
    })), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      // 迁飞方向：从西北向东南斜穿谷地
      const x = ((s.offset + t * s.speed) % 140) - 70;
      const z = s.lane - x * 0.35;
      const y = s.alt + Math.sin(t * 2.4 + s.phase) * 0.8;
      dummy.position.set(x, y, z);
      // 扑翼高频抖动 + 航向对齐
      dummy.rotation.set(
        Math.sin(t * 24 + s.phase) * 0.35,
        Math.atan2(-0.35, 1) + Math.PI / 2 + Math.sin(t * 1.3 + s.phase) * 0.2,
        Math.sin(t * 18 + s.phase) * 0.15
      );
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      {/* 蝗虫简化体：细长椭圆躯干——群飞远看足够 */}
      <capsuleGeometry args={[0.05, 0.16, 3, 6]} />
      <meshStandardMaterial color="#4a3d1e" roughness={0.85} />
    </instancedMesh>
  );
};
