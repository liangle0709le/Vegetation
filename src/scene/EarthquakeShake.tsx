// ============================================================================
// 地震晃动：触发后 3.5 秒指数衰减的相机抖动（含次声低频大晃动+高频碎震）。
// ============================================================================
import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

const DURATION = 3.5;

export function EarthquakeShake() {
  const camera = useThree((s) => s.camera);
  const startRef = useRef<number | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const elapsed = t - startRef.current;
    if (elapsed > DURATION) return;
    const decay = Math.exp(-elapsed * 1.6);
    const amp = 0.32 * decay;
    // 低频主震 + 高频碎震叠加
    camera.position.x += (Math.sin(elapsed * 9.2) * 0.7 + Math.sin(elapsed * 31) * 0.3) * amp;
    camera.position.y += (Math.sin(elapsed * 7.4 + 1.3) * 0.5 + Math.sin(elapsed * 37) * 0.25) * amp * 0.6;
    camera.position.z += Math.sin(elapsed * 8.1 + 2.1) * amp * 0.5;
  });
  return null;
}
