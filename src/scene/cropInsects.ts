import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {ladyModel} from '../atlas/ladyModel.js';
import {bodyParts} from '../atlas/animalModels.js';
import { visitors } from './visitors';
import type {FieldCrop} from '../school/fieldPlan.js';

export interface CropPest {
  speciesKey: string;
  arch: string;
  color: string;
  length: number;
  larva?: boolean;
}

const pest = (speciesKey: string, arch?: string, larvalColor?: string): CropPest => {
  const species = visitors[speciesKey]!;
  return {
    speciesKey,
    arch: arch ?? species.archetype,
    color: larvalColor ?? species.color,
    // Display-space sizes keep visitors visible. No physical length is inferred.
    length: species.archetype==='locust'?0.09:(arch??species.archetype)==='caterpillar'?0.06:species.archetype==='stinkbug'?0.035:0.024,
    larva: (arch ?? species.archetype) === 'caterpillar',
  };
};

export const CROP_PESTS: Partial<Record<FieldCrop, CropPest[]>> = {
  rice: [pest('brown-planthopper'), pest('rice-grasshopper'), pest('armyworm')],
  wheat: [pest('wheat-aphid'), pest('oriental-migratory-locust'), pest('armyworm')],
  rapeseed: [pest('cabbage-aphid'), pest('cabbage-butterfly', 'caterpillar', '#7AB648')],
  maize: [pest('corn-aphid'), pest('fall-armyworm', 'caterpillar', '#806A46'), pest('oriental-migratory-locust')],
  cotton: [pest('cotton-aphid'), pest('cotton-bollworm', 'caterpillar', '#AD8753'), pest('cotton-leafhopper')],
  soybean: [pest('soybean-aphid'), pest('bean-hawk-moth'), pest('rice-green-stinkbug')],
  eggplant: [pest('cotton-leafhopper'), pest('whitefly-greenhouse'), pest('spider-mite-red')],
  tomato: [pest('whitefly-bemisia'), pest('green-peach-aphid'), pest('cotton-bollworm', 'caterpillar', '#AD8753')],
  strawberry: [pest('spider-mite-two-spotted'), pest('western-flower-thrips'), pest('green-peach-aphid')],
  cucumber: [pest('cotton-aphid'), pest('melon-thrips'), pest('spider-mite-two-spotted')],
};

export function insectSelection(spawn:{arch:string;speciesKey?:string;larva?:boolean}){
  if(!spawn.speciesKey)return spawn.arch;
  return (spawn.larva?'larva:':'')+spawn.speciesKey;
}

export function insectLesson(key:string){
  if(key==='honeybee-chinese')return {href:'./atlas.html?find=pollen#cucumber',label:'观察黄瓜传粉'};
  if(key==='ladybug-seven')return {href:'./index.html#ladybird',label:'观察七星瓢虫生活史'};
  if(key.endsWith('-aphid'))return {href:'./index.html#health-aphid',label:'观察蚜虫'};
  if(key.startsWith('whitefly-'))return {href:'./index.html#health-fly',label:'观察粉虱'};
  if(key.startsWith('spider-mite-'))return {href:'./index.html#health-mite',label:'观察叶螨'};
  return {href:'./index.html#green',label:'去四田巡查'};
}

export const LADYBUG = pest('ladybug-seven');

export function insectSeed(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

export interface CropSurface {
  a: THREE.Vector3;
  b: THREE.Vector3;
  c: THREE.Vector3;
  cumulativeArea: number;
}

export interface CropAttachment {
  surface: CropSurface;
  weights: [number, number, number];
  matrix: THREE.Matrix4;
  heading: number;
}

export function cropSurfaces(geometries: THREE.BufferGeometry[]) {
  const bounds = new THREE.Box3();
  for (const geometry of geometries) {
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox!);
  }
  const height = bounds.max.y - bounds.min.y;
  const surfaces: CropSurface[] = [];
  let cumulativeArea = 0;
  for (const geometry of geometries) {
    const positions = geometry.getAttribute('position');
    const indices = geometry.index;
    const count = indices?.count ?? positions.count;
    for (let index = 0; index < count; index += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(positions, indices?.getX(index) ?? index);
      let b = new THREE.Vector3().fromBufferAttribute(positions, indices?.getX(index + 1) ?? index + 1);
      let c = new THREE.Vector3().fromBufferAttribute(positions, indices?.getX(index + 2) ?? index + 2);
      const normal = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
      const area = normal.length() / 2;
      const y = (a.y + b.y + c.y) / 3;
      if (area < 1e-8 || Math.abs(normal.normalize().y) < 0.18 || y < bounds.min.y + height * 0.18 || y > bounds.min.y + height * 0.88) continue;
      if (normal.y < 0) [b, c] = [c, b];
      cumulativeArea += area;
      surfaces.push({ a, b, c, cumulativeArea });
    }
  }
  return { surfaces, height };
}

export function attachToCrop(surfaces: CropSurface[], matrix: THREE.Matrix4, seed: number): CropAttachment {
  const area = insectSeed(seed) * surfaces[surfaces.length - 1].cumulativeArea;
  const surface = surfaces.find(item => item.cumulativeArea >= area)!;
  const u = 0.22 + insectSeed(seed + 1) * 0.25;
  const v = 0.22 + insectSeed(seed + 2) * 0.25;
  return { surface, matrix, weights: [u, v, 1 - u - v], heading: insectSeed(seed + 3) * Math.PI * 2 };
}

const va = new THREE.Vector3();
const vb = new THREE.Vector3();
const vc = new THREE.Vector3();
const phasePosition = new THREE.Vector3();
const normal = new THREE.Vector3();
const edge = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const turn = new THREE.Quaternion();

function windVertex(source: THREE.Vector3, matrix: THREE.Matrix4, time: number, strength: number, target: THREE.Vector3) {
  phasePosition.copy(source).applyMatrix4(matrix);
  const bend = Math.pow(Math.max(0, source.y - 0.02), 1.45) * 0.085 * strength;
  const phase = time * 2.1 + phasePosition.x * 0.65 + phasePosition.z * 0.45;
  target.copy(source);
  target.x += (Math.sin(phase) + 0.42 * Math.sin(phase * 2.15 + 1.3)) * bend;
  target.z += Math.cos(phase * 0.85) * bend * 0.55;
  target.applyMatrix4(matrix);
}

export function updateCropAttachment(attachment: CropAttachment, time: number, strength: number, position: THREE.Vector3, quaternion: THREE.Quaternion) {
  const { surface, matrix, weights, heading } = attachment;
  // Interpolate displaced vertices, not the centroid, to stay on the GPU-deformed triangle.
  windVertex(surface.a, matrix, time, strength, va);
  windVertex(surface.b, matrix, time, strength, vb);
  windVertex(surface.c, matrix, time, strength, vc);
  normal.crossVectors(edge.subVectors(vb, va), phasePosition.subVectors(vc, va)).normalize();
  position.copy(va).multiplyScalar(weights[0]).addScaledVector(vb, weights[1]).addScaledVector(vc, weights[2]).addScaledVector(normal, 0.0006);
  quaternion.setFromUnitVectors(up, normal).multiply(turn.setFromAxisAngle(up, heading));
}

export const PROCEDURAL_INSECTS = new Set(['aphid','ladybug','planthopper', 'leafhopper', 'whitefly', 'thrips', 'mite', 'stinkbug']);

export function createCropInsectModel(arch: string, color: string): THREE.Group {
  const group = new THREE.Group();
  if(['ladybug','aphid','whitefly','mite'].includes(arch)){
    // Share the classroom anatomy. Rotate +Z (dorsal) to the leaf normal
    // and scale by display length, not real-world body size.
    const parts=arch==='ladybug'?ladyModel('adult',true):bodyParts(arch==='whitefly'?'fly':arch,true);
    const geometry=mergeGeometries(parts);
    group.userData.parts=[...new Set(parts.map(g=>g.name))];
    for(const g of parts)g.dispose();
    geometry.rotateX(-Math.PI/2);
    geometry.computeBoundingBox();
    const box=geometry.boundingBox!;
    const length=box.max.z-box.min.z;
    geometry.translate(0,-box.min.y,-(box.max.z+box.min.z)/2);
    geometry.scale(1/length,1/length,1/length);
    group.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.61,side:THREE.DoubleSide})));
    return group;
  }
  const body = new THREE.MeshStandardMaterial({ color, roughness: 0.68 });
  const dark = new THREE.MeshStandardMaterial({ color: '#24271e', roughness: 0.8 });
  const wing = ['planthopper', 'leafhopper', 'thrips'].includes(arch)
    ? new THREE.MeshStandardMaterial({ color, roughness: 0.45, transparent: true, opacity: 0.72 })
    : body;
  const ellipsoid = (position: [number, number, number], scale: [number, number, number], material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    group.add(mesh);
    return mesh;
  };
  const leg = (start: THREE.Vector3, end: THREE.Vector3) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, start.distanceTo(end), 5), dark);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(up, end.clone().sub(start).normalize());
    group.add(mesh);
  };
  const slim = arch === 'thrips';
  const shield = arch === 'stinkbug';
  const width = shield ? 0.25 : slim ? 0.07 : 0.15;
  ellipsoid([0, 0.15, 0.06], [width, 0.14, 0.34], body);
  ellipsoid([0, 0.17, -0.3], [width * 0.8, 0.1, 0.12], body);
  for (const side of [-1, 1]) {
    ellipsoid([side * width * 0.66, 0.21, -0.35], [0.03, 0.035, 0.035], dark);
    const count = 3;
    for (let index = 0; index < count; index++) {
      const z = -0.2 + index * 0.15;
      const reach = !slim && index === 2 ? 0.44 : width + 0.14;
      const hip = new THREE.Vector3(side * width * 0.6, 0.13, z);
      const knee = new THREE.Vector3(side * reach, 0.15, z + 0.1);
      leg(hip, knee);
      leg(knee, new THREE.Vector3(side * (reach + 0.03), 0, z + 0.2));
    }
    leg(new THREE.Vector3(side * 0.05, 0.2, -0.35), new THREE.Vector3(side * 0.16, 0.3, -0.55));
    if (arch === 'planthopper' || arch === 'leafhopper' || slim) {
      const w = ellipsoid([side * width * 0.5, 0.25, 0.08], [width * 0.65, 0.025, 0.32], wing);
      w.rotation.z = side * -0.48;
    }

  }
  if (shield) {
    const scutellum = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 3), dark);
    scutellum.rotation.x = Math.PI / 2;
    scutellum.position.set(0, 0.29, 0.05);
    group.add(scutellum);
  }
  return group;
}
