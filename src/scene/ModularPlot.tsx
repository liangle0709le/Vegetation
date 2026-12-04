import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { createWindSwayMaterial } from './windShader';
import { createWaterMaterial } from './waterMaterial';
import { detailedSurface } from './surfaceDetail';
import { CameraPreset, PlotId, PlotState } from '../types/simulation';

// SPEC.md Section 2.1 Socket Center Coordinates (X, Y, Z in Three.js)
export const PLOT_CENTERS: Record<PlotId, [number, number, number]> = {
  0: [-5.2, 0, -5.2], // 西北 1 号田 (NW)
  1: [5.2, 0, -5.2],  // 东北 2 号田 (NE)
  2: [-5.2, 0, 5.2],  // 西南 3 号田 (SW)
  3: [5.2, 0, 5.2],   // 东南 4 号田 (SE)
};

const GRID_COUNT = 12; // 12 × 12 = 144 instances per plot (SPEC.md Section 3.2)
const TOTAL_INSTANCES = GRID_COUNT * GRID_COUNT;

interface MeshPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

function extractWindMeshParts(root: THREE.Object3D): MeshPart[] {
  const parts: MeshPart[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const srcMat = Array.isArray(m.material) ? m.material[0] : m.material;
      parts.push({
        geometry: m.geometry,
        material: createWindSwayMaterial(srcMat),
      });
    }
  });
  return parts;
}

// Deterministic pseudo-random helper so plant jitter never flickers on re-render
function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface InstancedLayerProps {
  parts: MeshPart[];
  matrices: THREE.Matrix4[];
  tintColor?: THREE.Color;
}

const InstancedCropLayer: React.FC<InstancedLayerProps> = ({ parts, matrices, tintColor }) => {
  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

  useEffect(() => {
    parts.forEach((_, pIdx) => {
      const imesh = meshRefs.current[pIdx];
      if (!imesh) return;
      matrices.forEach((mat4, i) => {
        imesh.setMatrixAt(i, mat4);
        if (tintColor) {
          imesh.setColorAt(i, tintColor);
        }
      });
      imesh.count = matrices.length;
      imesh.instanceMatrix.needsUpdate = true;
      if (imesh.instanceColor) imesh.instanceColor.needsUpdate = true;
    });
  }, [parts, matrices, tintColor]);

  if (matrices.length === 0) return null;

  return (
    <group>
      {parts.map((part, idx) => (
        <instancedMesh
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[part.geometry, part.material, TOTAL_INSTANCES]}
          castShadow
          receiveShadow
          frustumCulled={false}
        />
      ))}
    </group>
  );
};

interface PlotProps {
  plot: PlotState;
  cameraPreset: CameraPreset;
  onSelectPlot: (plotId: PlotId) => void;
}

export const ModularPlot: React.FC<PlotProps> = ({ plot, cameraPreset, onSelectPlot }) => {
  const center = PLOT_CENTERS[plot.plotId];

  // 1. Dynamically load the swappable 8.8m×8.8m Farmland Tile GLB
  const tileGltf = useGLTF(assetUrl(`models/terrain/plots/plot_${plot.terrainType}.glb`));

  // 2. Dynamically load current growth stage GLB + withered GLB for stress blending
  const healthyGltf = useGLTF(
    assetUrl(`models/crops/${plot.cropType}/${plot.cropType}_stage_${plot.growthStage}.glb`)
  );
  const witheredGltf = useGLTF(
    assetUrl(`models/crops/${plot.cropType}/${plot.cropType}_withered.glb`)
  );

  const isCloseUp = cameraPreset === `plot_${plot.plotId}`;

  // Configure tile clone & programmable child sub-meshes (Paddy_Water & Greenhouse_Film)
  const tileClone = useMemo(() => {
    const clone = tileGltf.scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const isFilmOrWater = m.name.includes('Film') || m.name.includes('Water');
        m.castShadow = !isFilmOrWater;
        m.receiveShadow = !m.name.includes('Film');
        if (isFilmOrWater && m.material) {
          m.material = m.name.includes('Water')
            ? createWaterMaterial(m.material as THREE.Material, '#3e5d52', 0.78)
            : (m.material as THREE.Material).clone();
        } else {
          m.material = Array.isArray(m.material) ? m.material.map(detailedSurface) : detailedSurface(m.material);
        }
      }
    });
    return clone;
  }, [tileGltf.scene]);

  useEffect(() => {
    tileClone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (m.name.includes('Paddy_Water')) {
          m.visible = plot.soilMoisture > 32;
          m.position.y = THREE.MathUtils.lerp(-0.03, 0.0, Math.min(1, plot.soilMoisture / 80));
        }
        if (m.name.includes('Greenhouse_Film')) {
          const mat = m.material as THREE.MeshStandardMaterial;
          mat.transparent = true;
          // Lower film opacity slightly in close-up view so users can inspect indoor crops clearly (SPEC.md Section 5.1)
          mat.opacity = isCloseUp ? 0.16 : 0.30;
          mat.depthWrite = false;
        }
      }
    });
  }, [tileClone, plot.soilMoisture, isCloseUp]);

  const healthyParts = useMemo(() => extractWindMeshParts(healthyGltf.scene), [healthyGltf.scene]);
  const witheredParts = useMemo(() => extractWindMeshParts(witheredGltf.scene), [witheredGltf.scene]);

  // Compute 12 × 12 = 144 plant matrices inside local [-4.0, +4.0] × [-4.0, +4.0]
  // Split between healthy instances and withered instances based on plot.healthScore!
  const { healthyMatrices, witheredMatrices, stressTint } = useMemo(() => {
    const hMats: THREE.Matrix4[] = [];
    const wMats: THREE.Matrix4[] = [];
    const step = 8.0 / GRID_COUNT;
    const dummy = new THREE.Object3D();

    // Base elevation on ridges/beds so roots never float or clip
    const baseY =
      plot.terrainType === 'mulch'
        ? 0.05
        : plot.terrainType === 'dryland' || plot.terrainType === 'greenhouse'
        ? 0.032
        : 0.0;

    // Smooth growth-stage internal scale progression (0.86 -> 1.06 across stageProgress 0..1)
    const stageScale = 0.86 + plot.stageProgress * 0.20;

    // Fraction of withered plants when healthScore drops below 30 (SPEC.md Section 5.1)
    const witherRatio =
      plot.healthScore >= 30 ? 0 : ((30 - plot.healthScore) / 30) * 0.95;

    const jitterAmp = plot.terrainType === 'paddy' ? 0.095 : 0.045;

    for (let ix = 0; ix < GRID_COUNT; ix++) {
      for (let iz = 0; iz < GRID_COUNT; iz++) {
        const idx = ix * GRID_COUNT + iz + plot.plotId * 1000;
        const jx = (seededRand(idx * 3 + 1) - 0.5) * 2 * jitterAmp;
        const jz = (seededRand(idx * 3 + 2) - 0.5) * 2 * jitterAmp;
        const rotY = seededRand(idx * 3 + 3) * Math.PI * 2;
        const varScale = (0.91 + seededRand(idx * 5 + 7) * 0.18) * stageScale;

        const lx = -4.0 + (ix + 0.5) * step + jx;
        const lz = -4.0 + (iz + 0.5) * step + jz;

        dummy.position.set(lx, baseY, lz);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(varScale, varScale, varScale);
        dummy.updateMatrix();

        if (seededRand(idx * 11 + 19) < witherRatio) {
          wMats.push(dummy.matrix.clone());
        } else {
          hMats.push(dummy.matrix.clone());
        }
      }
    }

    // Subtle yellowing stress tint when healthScore is moderate-low (35..70)
    let tint: THREE.Color | undefined = undefined;
    if (plot.healthScore < 72) {
      const t = THREE.MathUtils.clamp((30 - plot.healthScore) / 30, 0, 1);
      tint = new THREE.Color('#ffffff').lerp(new THREE.Color('#d9b85f'), t * 0.65);
    }

    return { healthyMatrices: hMats, witheredMatrices: wMats, stressTint: tint };
  }, [plot.plotId, plot.terrainType, plot.stageProgress, plot.healthScore]);

  return (
    <group
      position={center}
      onClick={(e) => {
        e.stopPropagation();
        onSelectPlot(plot.plotId);
      }}
    >
      <primitive object={tileClone} />
      <InstancedCropLayer parts={healthyParts} matrices={healthyMatrices} tintColor={stressTint} />
      <InstancedCropLayer parts={witheredParts} matrices={witheredMatrices} />
    </group>
  );
};
