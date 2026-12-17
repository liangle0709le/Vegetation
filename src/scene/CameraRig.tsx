import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CameraPreset } from '../types/simulation';

import {orchardRows,type FruitSpecies} from './atlasCrop';

interface Props {
  orchardFocus: FruitSpecies;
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
    pos: [-14, 22, 58],
    target: [2, 6, -14],
  },
  fields: {
    pos: [0, 30, 15],
    target: [0, .6, 0],
  },
  plot_0: {
    pos: [-8.75, 2.45, -1.75],
    target: [-5.2, 0.7, -5.2],
  },
  plot_1: {
    pos: [8.75, 2.45, -1.75],
    target: [5.2, 0.8, -5.2],
  },
  plot_2: {
    pos: [-8.75, 2.45, 8.65],
    target: [-5.2, 0.5, 5.2],
  },
  plot_3: {
    pos: [8.75, 2.45, 8.65],
    target: [5.2, 0.5, 5.2],
  },
  orchard: {
    pos: [-12, 11.5, 4.5],
    target: [-26, 2.5, -14],
  },
};

export const CameraRig: React.FC<Props> = ({ preset, autoRotate, orchardFocus }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const portraitAspect = Math.min(1, size.width / Math.max(1, size.height));

  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const isTransitioning = useRef(true);

  useEffect(() => {
    const spec = CAMERA_PRESETS[preset];
    desiredPos.current.set(...spec.pos);
    desiredTarget.current.set(...spec.target);
    if (preset==='orchard') {
      const row=orchardRows[orchardFocus];
      desiredTarget.current.set(row.x,1.65,row.z);
      desiredPos.current.set(row.x+.6,5.7,row.z-4.2);
    }
    if(preset==='fields'){
      // Frame the 2x2 square inside the space left by both desktop panels.
      const w=size.width,h=size.height;
      const usableWidth=Math.max(260,w-(w>=1024?680:24));
      const usableHeight=Math.max(240,h-(w>=1024?270:225));
      const fraction=Math.min(usableWidth/h,usableHeight/h);
      const distance=10.5/(Math.tan(THREE.MathUtils.degToRad(21))*fraction)+3.6;
      desiredPos.current.set(0,.6+.8944*distance,.4472*distance);
    }
    const portraitOverview = preset === 'overview' && portraitAspect < 0.8;
    if (portraitOverview) desiredTarget.current.set(1, 4.5, -5);
    if (camera instanceof THREE.PerspectiveCamera) {
      // Widen the lens on tall phones without moving the eye into the foreground trees.
      const zoomOut = portraitOverview ? THREE.MathUtils.clamp(0.60 / portraitAspect, 1, 1.48) : 1;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(21)) * zoomOut));
      camera.updateProjectionMatrix();
    }
    isTransitioning.current = true;
  }, [preset, camera, portraitAspect, orchardFocus,size.width,size.height]);

  useEffect(() => {
    if (import.meta.env.DEV && controlsRef.current) {
      (window as unknown as { __CONTROLS?: OrbitControlsImpl }).__CONTROLS = controlsRef.current;
    }
  });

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
      minDistance={0.25}
      maxDistance={100}
      maxPolarAngle={Math.PI * 0.46}
      onStart={() => {
        // Immediately yield control to user drag/zoom!
        isTransitioning.current = false;
      }}
    />
  );
};
