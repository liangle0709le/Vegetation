import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { WeatherType } from '../types/simulation';

interface Props {
  weather: WeatherType;
  rainfall: number;
  disaster?: import('../engine/disasters').DisasterType | null;
}

const PARTICLE_COUNT = 3200;
const AREA = 96; // covers the farmland plus the near village seen from the overview camera

export const WeatherParticles: React.FC<Props> = ({ weather, rainfall, disaster }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const isDust = disaster === 'sandstorm';
  const isTyphoonRain = disaster === 'typhoon' || disaster === 'stormSurge';
  const isActive = (weather === 'rainy' && rainfall > 0) || weather === 'snowy' || isDust || isTyphoonRain;
  const isSnow = weather === 'snowy' && !isDust && !isTyphoonRain;

  const { positions, phases } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const ph = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * AREA;
      pos[i * 3 + 1] = Math.random() * 32;
      pos[i * 3 + 2] = (Math.random() - 0.5) * AREA;
      ph[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, phases: ph };
  }, []);

  useFrame((state, delta) => {
    if (!isActive || !pointsRef.current) return;
    const geom = pointsRef.current.geometry;
    const attr = geom.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = state.clock.elapsedTime;
    const speed = isDust ? 1.2 : isSnow ? 2.4 : isTyphoonRain ? 34.0 : 18.0 + (rainfall / 100) * 10.0;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let y = arr[i * 3 + 1] - speed * delta;
      let x = arr[i * 3 + 0];
      let z = arr[i * 3 + 2];
      if (isDust) {
        // 沙尘暴：水平高速裹挟 + 垂向湍流翻滚
        x += delta * (22 + Math.sin(t * 0.7 + phases[i]) * 7);
        y += Math.sin(t * 2.2 + phases[i] * 3) * delta * 3.2;
        z += Math.sin(t * 1.1 + phases[i]) * delta * 4;
        if (x > AREA / 2) { x = -AREA / 2; y = Math.random() * 26 + 1; }
        if (y < 0) y = 2; else if (y > 30) y = 28;
      } else if (isSnow) {
        x += Math.sin(t * 1.6 + phases[i]) * delta * 0.9;
      } else {
        x += delta * (isTyphoonRain ? 12.0 : 2.2); // 台风强降雨斜扫
      }
      if (y < 0) {
        y = 30 + Math.random() * 4;
        x = (Math.random() - 0.5) * AREA;
      }
      arr[i * 3 + 0] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    attr.needsUpdate = true;
  });

  if (!isActive) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={PARTICLE_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color={isDust ? '#c9a05c' : isSnow ? '#ffffff' : '#b8dcff'}
        size={isDust ? 0.55 : isSnow ? 0.3 : 0.18}
        transparent
        opacity={isDust ? 0.5 : isSnow ? 0.88 : 0.62}
        depthWrite={false}
      />
    </points>
  );
};
