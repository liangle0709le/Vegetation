import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CameraPreset } from '../types/simulation';

interface Props {
  preset: CameraPreset;
  autoRotate: boolean;
}

// SPEC.md Section 5.3: 1 Overview + 4 Plot Close-Up Presets
// Recall Three.js coordinates: +Z is South (front approach), -Z is North (mountains/houses), +Y is Up!
const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: {
    pos: [-8.5, 12.8, 29.5],
    target: [1.5, 1.8, -4.5],
  },
  plot_0: {
    pos: [-11.2, 4.2, 2.2],
    target: [-5.2, 0.7, -5.2],
  },
  plot_1: {
    pos: [11.2, 4.2, 2.2],
    target: [5.2, 0.8, -5.2],
  },
  plot_2: {
    pos: [-10.8, 3.6, 12.6],
    target: [-5.2, 0.5, 5.2],
  },
  plot_3: {
    pos: [10.8, 3.6, 12.6],
    target: [5.2, 0.5, 5.2],
  },
};

export const CameraRig: React.FC<Props> = ({ preset, autoRotate }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const isTransitioning = useRef(true);

  useEffect(() => {
    const spec = CAMERA_PRESETS[preset];
    desiredPos.current.set(...spec.pos);
    desiredTarget.current.set(...spec.target);
    isTransitioning.current = true;
  }, [preset]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    if (isTransitioning.current) {
      const t = 1 - Math.exp(-delta * 4.2);
      camera.position.lerp(desiredPos.current, t);
      controlsRef.current.target.lerp(desiredTarget.current, t);
      if (
        camera.position.distanceTo(desiredPos.current) < 0.08 &&
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08
      ) {
        isTransitioning.current = false;
      }
    }
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      autoRotate={autoRotate && !isTransitioning.current}
      autoRotateSpeed={0.45}
      minDistance={3.2}
      maxDistance={68}
      maxPolarAngle={Math.PI * 0.485}
      onStart={() => {
        // Immediately yield control to user drag/zoom!
        isTransitioning.current = false;
      }}
    />
  );
};
