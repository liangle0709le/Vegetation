import { CULTIVARS } from '../engine/cultivars';
import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { useGroundSampler } from './groundSampler';
import {crowdGeometry,crowdPath,stageInfo,stageLink} from './atlasCrop';
import { useHoverCursor } from './hoverCursor';

import {fruits, orchardRows, type FruitSpecies as Species} from './atlasCrop';
const rows=fruits.map(species=>({species,...orchardRows[species]}));

function OrchardRow({row,phase,onInspect}:{row:(typeof rows)[number];phase:number;onInspect?:(species:Species)=>void}){
  const {scene}=useGLTF(assetUrl(crowdPath(row.species,phase)));
  const geometry=useMemo(()=>crowdGeometry(scene),[scene]);
  const material=useMemo(()=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),[]);
  useLayoutEffect(()=>()=>material.dispose(),[material]);
  const ref=useRef<THREE.InstancedMesh>(null);
  const hover=useHoverCursor();
  const sampler=useGroundSampler();
  // 逐株采样坡地高度，避免树干悬空。
  const placements = useMemo(() => {
    if (!sampler) return [];
    return Array.from({ length: 3 }, (_, i) => {
      const r = Math.abs(Math.sin((row.firstSeed + i) * 91.7)) % 1;
      const x = row.x;
      const z = row.z + (i-1)*3;
      const tree = new THREE.Object3D();
      tree.position.set(x, sampler(x, z) - 0.06, z);
      tree.rotation.y = r * Math.PI * 2;
      tree.scale.setScalar(.72 + r * .055);
      tree.updateMatrix();
      return tree.matrix;
    });
  }, [row, sampler]);
  useLayoutEffect(()=>{
    const batch=ref.current;
    if(!batch)return;
    placements.forEach((m,i)=>batch.setMatrixAt(i,m));
    batch.instanceMatrix.needsUpdate=true;
    batch.computeBoundingSphere();
  },[geometry,placements]);
  if(!placements.length)return null;
  return <instancedMesh name={`orchard-${row.species}-${phase}`} ref={ref} args={[geometry,material,placements.length]} dispose={null}
   castShadow receiveShadow onClick={e=>{e.stopPropagation();onInspect?.(row.species)}} {...hover}/>;
}


export function FruitTreeCard({species,phase,onClose}:{species:Species;phase:number;onClose:()=>void}){
 const item=stageInfo(species,phase);
 return <section className="species-observation" aria-label="果树观察">
   <header><strong>{orchardRows[species].name} · {CULTIVARS[species].name}</strong><button type="button" onClick={onClose} autoFocus>关闭</button></header>
   <div><p>{item.label} · {item.note}</p><p>各树种按形态并排展示，真实花期和果期可能不同。</p>
    <a href={stageLink(species,phase)} target="_blank" rel="noreferrer">看果枝细节 ↗</a>　<a href={item.url} target="_blank" rel="noreferrer">{item.citation} ↗</a></div>
 </section>;
}

export type { Species as FruitSpecies };
export function OrchardBand({phase,onInspect}:{phase:number;onInspect?:(species:Species)=>void}){
 return <group name="orchard">{rows.map(row=><Suspense key={row.species} fallback={null}>
   <OrchardRow row={row} phase={phase} onInspect={onInspect}/>
 </Suspense>)}</group>;
}
