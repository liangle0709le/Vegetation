import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { WeatherType } from '../types/simulation';

interface Props {
  weather: WeatherType;
  rainfall: number;
}

const PARTICLE_COUNT = 3200;
const AREA = 96; // covers the farmland plus the near village seen from the overview camera

export const WeatherParticles: React.FC<Props> = ({ weather, rainfall }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const isActive = weather === 'rainy' || weather === 'snowy';
  const isSnow = weather === 'snowy';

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
    const speed = isSnow ? 2.4 : 18.0 + (rainfall / 100) * 10.0;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let y = arr[i * 3 + 1] - speed * delta;
      let x = arr[i * 3 + 0];
      if (isSnow) {
        x += Math.sin(t * 1.6 + phases[i]) * delta * 0.9;
      } else {
        x += delta * 2.2; // slight wind slant
      }
      if (y < 0) {
        y = 30 + Math.random() * 4;
        x = (Math.random() - 0.5) * AREA;
      }
      arr[i * 3 + 0] = x;
      arr[i * 3 + 1] = y;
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
        color={isSnow ? '#ffffff' : '#b8dcff'}
        size={isSnow ? 0.3 : 0.18}
        transparent
        opacity={isSnow ? 0.88 : 0.62}
        depthWrite={false}
      />
    </points>
  );
};
