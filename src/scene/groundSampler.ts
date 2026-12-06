// 地形高度采样共享钩子：谷地地面并非 y=0 平地（0.18~1.1m 起伏），
// 用射线向下打到 Village_Ground 网格取真实地表高度。
// 地面网格在大 glb 里异步到达，未就绪时返回 null（调用方暂缓渲染）。
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

export function useGroundSampler() {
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
