import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';

type Species = 'pear' | 'apple' | 'peach' | 'citrus';
type Season = 'spring' | 'winter' | 'base';

// Keep the original terrace positions and deterministic rotation/scale for every tree.
const rows: { species: Species; z: number; x: number; count: number; height: number; firstSeed: number }[] = [
  { species: 'pear', z: -14, x: -26, count: 5, height: .6, firstSeed: 1 },
  { species: 'apple', z: -19, x: -27, count: 5, height: 1.3, firstSeed: 6 },
  { species: 'peach', z: 12, x: -25, count: 4, height: .4, firstSeed: 11 },
  { species: 'citrus', z: 17, x: -26, count: 4, height: 1, firstSeed: 15 },
];

function seasonOf(day: number): Season {
  if (day >= 65 && day <= 115) return 'spring';
  if (day >= 340 || day <= 55) return 'winter';
  return 'base';
}

function OrchardPart({ source, placements }: { source: THREE.Mesh; placements: THREE.Matrix4[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const batch = ref.current;
    if (!batch) return;
    const matrix = new THREE.Matrix4();
    placements.forEach((placement, i) => batch.setMatrixAt(i, matrix.multiplyMatrices(placement, source.matrixWorld)));
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [source, placements]);
  return <instancedMesh name={source.name} ref={ref} args={[source.geometry, source.material, placements.length]}
    castShadow={source.castShadow} receiveShadow={source.receiveShadow} />;
}

function OrchardRow({ row, season }: { row: (typeof rows)[number]; season: Season }) {
  const variant = row.species === 'citrus' || season === 'base' ? row.species : row.species + '_' + season;
  const { scene } = useGLTF(assetUrl('models/trees/' + variant + '.glb'));
  const parts = useMemo(() => {
    const meshes: THREE.Mesh[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse(obj => { if (obj instanceof THREE.Mesh) meshes.push(obj); });
    return meshes;
  }, [scene]);
  const placements = useMemo(() => Array.from({ length: row.count }, (_, i) => {
    const r = Math.abs(Math.sin((row.firstSeed + i) * 91.7)) % 1;
    const tree = new THREE.Object3D();
    tree.position.set(row.x - i * 3.2 + (r - .5) * .8, row.height, row.z + (r - .5) * 1.2);
    tree.rotation.y = r * Math.PI * 2;
    tree.scale.setScalar(.85 + r * .4);
    tree.updateMatrix();
    return tree.matrix;
  }), [row]);
  return <group name={'orchard-' + variant}>{parts.map(part =>
    <OrchardPart key={part.uuid} source={part} placements={placements} />)}</group>;
}

export function OrchardBand({ dayOfYear = 200 }: { dayOfYear?: number }) {
  const season = seasonOf(dayOfYear);
  return <group name="orchard">{rows.map(row =>
    <Suspense key={row.species} fallback={null}><OrchardRow row={row} season={season} /></Suspense>)}</group>;
}
