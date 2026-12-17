import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { createWindSwayMaterial } from './windShader';
import {trees} from '../atlas/fieldShape.js';
import { crowdGeometry,crowdPath,visualIndex } from './atlasCrop';
import { createWaterMaterial } from './waterMaterial';
import { detailedSurface } from './surfaceDetail';
import type {Field as PlotState} from './sandbox';
import { CameraPreset, PlotId } from '../types/simulation';
import { CropInsects } from './InsectWorld';


// SPEC.md Section 2.1 Socket Center Coordinates (X, Y, Z in Three.js)
export const PLOT_CENTERS: Record<PlotId, [number, number, number]> = {
  0: [-5.2, 0, -5.2], // 西北 1 号田 (NW)
  1: [5.2, 0, -5.2],  // 东北 2 号田 (NE)
  2: [-5.2, 0, 5.2],  // 西南 3 号田 (SW)
  3: [5.2, 0, 5.2],   // 东南 4 号田 (SE)
};

const TOTAL_INSTANCES = 64;
interface MeshPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

// Deterministic pseudo-random helper so plant jitter never flickers on re-render
function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface InstancedLayerProps {
  parts: MeshPart[];
  matrices: THREE.Matrix4[];
  inspect?:()=>void;
}



const InstancedCropLayer: React.FC<InstancedLayerProps> = ({ parts, matrices, inspect }) => {
  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

  useLayoutEffect(() => {
    parts.forEach((_, pIdx) => {
      const imesh = meshRefs.current[pIdx];
      if (!imesh) return;
      matrices.forEach((mat4, i) => {
        imesh.setMatrixAt(i, mat4);

      });
      imesh.count = matrices.length;
      imesh.instanceMatrix.needsUpdate = true;
      imesh.computeBoundingSphere();

    });
  }, [parts, matrices]);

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
          onClick={inspect?e=>{e.stopPropagation();inspect()}:undefined}
          dispose={null}
          receiveShadow
        />
      ))}
    </group>
  );
};

interface PlotProps {
  plot: PlotState;
  cameraPreset: CameraPreset;
  onSelectPlot: (plotId: PlotId) => void;

  onInspectInsect: (species: string) => void;
  onInspectDisease?: (cropType: string) => void;
}

export const ModularPlot: React.FC<PlotProps> = ({ plot, cameraPreset, onSelectPlot, onInspectInsect, onInspectDisease }) => {
  const center = PLOT_CENTERS[plot.plotId];

  // Request both independent GLBs together. useGLTF caches each URL, so
  // terrain swaps and stage changes still reuse the unchanged model.
  const phase=visualIndex(plot);
  const plantURL=assetUrl(crowdPath(plot.cropType,phase));
  useGLTF.preload(plantURL);
  const tileGltf = useGLTF(assetUrl(`models/terrain/plots/plot_${plot.terrainType}.glb`));
  const plant=useGLTF(plantURL);
  const canvas=useThree(s=>s.gl.domElement);
  useLayoutEffect(()=>{
    const key='data-plot-'+plot.plotId;
    canvas.setAttribute(key,plot.cropType+'-'+phase);
    return ()=>canvas.removeAttribute(key);
  },[canvas,plot.cropType,plot.plotId,phase]);
  // Preserve a stable stand across the slider. Larger grain crops have
  // very fine ears, so they share fewer instances rather than losing organs.
  const tree=trees.includes(plot.cropType);
  // Use one density for every phase of a species. Keep complex panicles,
  // clusters and flower heads legible without drawing a million triangles per bed.
  const grid=tree?3:['sorghum','grape','sunflower'].includes(plot.cropType)?4:
    ['rice','maize','wheat','marigold','peanut','potato','carrot','radish'].includes(plot.cropType)?6:8;
  // The atlas magnifies a single seed tuber to frame its eyes. In the
  // four-bed view keep it on the same visual scale as the later tubers.
  const displayScale=tree ? .61 : plot.cropType==='potato'&&phase===0 ? .29 : 1;
  const lift=plot.lifted?Number(plant.scene.children[0].userData.lift??0):0;
  useLayoutEffect(()=>{
    const key='data-lift-'+plot.plotId;
    canvas.setAttribute(key,String(lift));
    return ()=>canvas.removeAttribute(key);
  },[canvas,lift,plot.plotId]);
  const effect=plot.display==='spots'||plot.display==='yellow'?plot.display:'plain';
  const healthyParts=useMemo(()=>[{
    geometry:crowdGeometry(plant.scene),
    material:createWindSwayMaterial(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),effect),
  }],[plant.scene,effect]);
  useEffect(()=>()=>healthyParts.forEach(p=>p.material.dispose()),[healthyParts]);
  useLayoutEffect(()=>{
    const key='data-sample-'+plot.plotId;
    canvas.setAttribute(key,plot.display);
    return ()=>canvas.removeAttribute(key);
  },[canvas,plot.plotId,plot.display]);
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
        // 薄膜/水面射线穿透：让点击到达棚内/水下作物、昆虫与病斑（田块选择由地面/作物承接）
        if (isFilmOrWater) {
          m.raycast = () => { /* pass-through */ };
        }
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

  const fanRefs = useRef<THREE.Object3D[]>([]);

  useEffect(() => {
    const fans: THREE.Object3D[] = [];
    tileClone.traverse((obj) => {
      if (obj.name.includes('GlassGH_Fan_')) {
        fans.push(obj);
      }
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (m.name.includes('Paddy_Water')) {
          m.visible = true;
          m.position.y = plot.irrigated ? 0 : -0.025;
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
    fanRefs.current = fans;
  }, [tileClone, plot.irrigated, isCloseUp]);

  // 玻璃连栋温室负压风机实时转动动画
  useFrame((_, delta) => {
    if (fanRefs.current.length === 0) return;
    const spin = delta * 8.5;
    for (const fan of fanRefs.current) {
      fan.rotation.z += spin;
    }
  });



  // Identical spacing, rotation and scale across comparable plots. Growth
  // comes from the new atlas meshes. All example appearances are explicit.
  const matrices = useMemo(() => {
    const instances:THREE.Matrix4[]=[];
    const step = 8.0 / grid;
    const dummy = new THREE.Object3D();

    // 1) 地表高度基准
    const baseY =
      plot.terrainType === 'mulch'
        ? 0.05
        : plot.terrainType === 'dryland' || plot.terrainType.includes('greenhouse')
        ? 0.036
        : 0.0;

    const jitterAmp = plot.terrainType === 'paddy' ? 0.095 : 0.045;

    for (let ix = 0; ix < grid; ix++) {
      for (let iz = 0; iz < grid; iz++) {
        const idx = ix * grid + iz;
        const jx = (seededRand(idx * 3 + 1) - 0.5) * 2 * jitterAmp;
        const jz = (seededRand(idx * 3 + 2) - 0.5) * 2 * jitterAmp;
        const rotY = seededRand(idx * 3 + 3) * Math.PI * 2;
        const randSize = (0.9 + seededRand(idx * 5 + 7) * 0.2)*displayScale;

        const lx = -4.0 + (ix + 0.5) * step + jx;
        const lz = -4.0 + (iz + 0.5) * step + jz;

        // 日光温室避让东侧缓冲耳房操作间与北侧厚蓄热墙；球形穹顶温室避让圆形穹壳外角，彻底杜绝作物穿模
        if (plot.terrainType === 'solar_greenhouse' && ((lx > 2.65 && lz < -1.75) || lz < -3.55)) {
          continue;
        }
        if (plot.terrainType === 'geodesic_dome_greenhouse' && lx * lx + lz * lz > 3.55 * 3.55) {
          continue;
        }

        dummy.position.set(lx,baseY+lift*randSize,lz);
        dummy.rotation.set(0,rotY,plot.display==='lean'?.68:0);
        dummy.scale.setScalar(randSize);
        dummy.updateMatrix();
        instances.push(dummy.matrix.clone());
      }
    }
    return instances;
  },[grid,displayScale,lift,plot.terrainType,plot.display]);

  return (
    <group
      name={`plot-${plot.plotId}-${plot.cropType}-${phase}`}
      position={center}
      onClick={(e) => {
        e.stopPropagation();
        onSelectPlot(plot.plotId);
      }}
    >
      <primitive object={tileClone} />
      {plot.irrigated&&<WaterFlow/>}
      <InstancedCropLayer parts={healthyParts} matrices={matrices}
        inspect={plot.display==='spots'&&onInspectDisease?()=>onInspectDisease(plot.cropType):undefined}/>
      {plot.display==='visitors'&&<CropInsects plot={plot} parts={healthyParts} matrices={matrices} onInspect={onInspectInsect} />}
    </group>
  );
};

// One animated row of blue markers at the edge of the plot. A diagram of
// the gate state, with no implied flow rate, dose or watering prescription.
function WaterFlow(){
 const flow=useRef<THREE.InstancedMesh>(null);
 const marker=useMemo(()=>new THREE.Object3D(),[]);
 useFrame(({clock})=>{
   if(!flow.current)return;
   for(let i=0;i<18;i++){
     const t=(i/18+clock.elapsedTime*.4)%1;
     marker.position.set(-3.95+7.9*t,.13+Math.sin(t*12.56)*.025,4.07);
     marker.scale.set(.12,.045,.07);
     marker.updateMatrix();flow.current.setMatrixAt(i,marker.matrix);
   }
   flow.current.instanceMatrix.needsUpdate=true;
 });
 return <instancedMesh ref={flow} args={[undefined,undefined,18]} frustumCulled={false}>
    <sphereGeometry args={[1,8,5]}/><meshBasicMaterial color="#5cdfff"/>
 </instancedMesh>;
}
