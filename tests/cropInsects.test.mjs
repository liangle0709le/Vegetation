import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';
import * as THREE from 'three';

const result = await build({
  entryPoints: [fileURLToPath(new URL('../src/scene/cropInsects.ts', import.meta.url))],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
const { insectLesson, insectSelection, CROP_PESTS, LADYBUG, PROCEDURAL_INSECTS, cropSurfaces, attachToCrop, updateCropAttachment, createCropInsectModel } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].contents).toString('base64')}`);

function leafGeometry(indexed = false) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, 0, 1, 0, 0, 0.5, 0,
    -0.2, 0.4, -0.1, 0.2, 0.6, -0.1, 0, 0.5, 0.3,
    -0.2, 0.7, 0, 0.2, 0.9, 0, 0, 0.8, 0.3,
  ], 3));
  if (indexed) geometry.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  return geometry;
}

function gpuVertex(vertex, matrix, time, strength) {
  const phasePosition = vertex.clone().applyMatrix4(matrix);
  const phase = time * 2.1 + phasePosition.x * 0.65 + phasePosition.z * 0.45;
  const weight = Math.max(0, vertex.y - 0.02) ** 1.45 * 0.085 * strength;
  return vertex.clone().add(new THREE.Vector3(
    (Math.sin(phase) + 0.42 * Math.sin(phase * 2.15 + 1.3)) * weight,
    0,
    Math.cos(phase * 0.85) * weight * 0.55,
  )).applyMatrix4(matrix);
}

test('all ten crops have distinct host-specific species and available models', () => {
  assert.equal(Object.keys(CROP_PESTS).length, 10);
  assert.equal(new Set(Object.values(CROP_PESTS).map(species => species.map(s => s.speciesKey).join(','))).size, 10);
  for (const species of [...Object.values(CROP_PESTS).flat(), LADYBUG]) {
    assert.match(species.color, /^#[a-f0-9]{6}$/i);
    assert.ok(species.length > 0 && species.length <= 0.12);
    assert.ok(PROCEDURAL_INSECTS.has(species.arch) || existsSync(new URL(`../public/models/insects/${species.arch}.glb`, import.meta.url)));
    if (species.arch === 'caterpillar') assert.equal(species.larva, true);
  }
});

test('indexed and non-indexed crop meshes produce real surface anchors', () => {
  for (const indexed of [false, true]) {
    const { surfaces, height } = cropSurfaces([leafGeometry(indexed)]);
    assert.equal(height, 1);
    assert.equal(surfaces.length, 2);
    const first = attachToCrop(surfaces, new THREE.Matrix4(), 8);
    const repeated = attachToCrop(surfaces, new THREE.Matrix4(), 8);
    assert.deepEqual(first.weights, repeated.weights);
    assert.equal(first.surface, repeated.surface);
    const locations = new Set();
    for (let seed = 0; seed < 20; seed++) {
      const anchor = attachToCrop(surfaces, new THREE.Matrix4(), seed);
      assert.ok(anchor.weights.every(weight => weight > 0));
      assert.ok(Math.abs(anchor.weights.reduce((a, b) => a + b) - 1) < 1e-12);
      locations.add(anchor.weights.join(','));
    }
    assert.equal(locations.size, 20);
  }
});

test('attachment follows the exact wind-deformed triangle under scaling and lodging', () => {
  const { surfaces } = cropSurfaces([leafGeometry()]);
  let checks = 0;
  for (const scale of [0.2, 0.8, 1.4]) for (const tilt of [0, 0.4, 0.9]) for (const time of [0, 1.3, 25]) for (const strength of [0, 1, 2.1]) {
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(2.3, 0.05, -3.1),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 2.1, tilt * 0.4)),
      new THREE.Vector3(scale, scale * 1.2, scale),
    );
    const anchor = attachToCrop(surfaces, matrix, 43);
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    updateCropAttachment(anchor, time, strength, position, quaternion);
    const [a, b, c] = [anchor.surface.a, anchor.surface.b, anchor.surface.c].map(v => gpuVertex(v, matrix, time, strength));
    const normal = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    const expected = a.clone().multiplyScalar(anchor.weights[0]).addScaledVector(b, anchor.weights[1]).addScaledVector(c, anchor.weights[2]).addScaledVector(normal, 0.0006);
    assert.ok(position.distanceTo(expected) < 1e-10);
    assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion).distanceTo(normal) < 1e-10);
    assert.ok(Math.abs(quaternion.length() - 1) < 1e-10);
    checks++;
  }
  assert.equal(checks, 81);
});

test('empty or degenerate meshes cannot create floating fallback anchors', () => {
  const empty = new THREE.BufferGeometry();
  empty.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
  assert.equal(cropSurfaces([empty]).surfaces.length, 0);
  assert.equal(cropSurfaces([]).surfaces.length, 0);
});

test('small pest archetypes have distinct silhouettes and valid bounds', () => {
  const silhouettes = new Set();
  for (const arch of PROCEDURAL_INSECTS) {
    const model = createCropInsectModel(arch, '#80985e');
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    assert.ok(size.toArray().every(value => Number.isFinite(value) && value > 0));
    silhouettes.add(`${model.children.length}:${size.toArray().map(value => value.toFixed(3)).join(',')}`);
    const materials = new Set();
    model.traverse(object => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      materials.add(object.material);
    });
    materials.forEach(material => material.dispose());
  }
  assert.ok(silhouettes.size >= 5);
});

test('all clickable crop visitors resolve to a species and a working lesson route',()=>{
  for(const visitor of [...Object.values(CROP_PESTS).flat(),LADYBUG]){
    const key=insectSelection(visitor);
    assert.equal(key,(visitor.larva?'larva:':'')+visitor.speciesKey);
    assert.match(insectLesson(visitor.speciesKey).href,/^\.\/index\.html#(health-(aphid|fly|mite)|green|ladybird)$/);
  }
  assert.equal(insectLesson('honeybee-chinese').href,'./atlas.html?find=pollen#cucumber');
  assert.equal(insectSelection({arch:'spider'}),'spider');
  assert.equal(insectLesson('whitefly-bemisia').href,'./index.html#health-fly');
});

test('sandbox shares the observation lens anatomy and keeps local feet on the leaf',()=>{
 const parts={aphid:'腹管',whitefly:'翅',mite:'体侧斑',ladybug:'中间斑'};
 for(const [id,part] of Object.entries(parts)){
   const group=createCropInsectModel(id,'#eee');
   assert(PROCEDURAL_INSECTS.has(id));
   assert.equal(group.children.length,1);
   assert(group.userData.parts.includes(part));
   assert.equal(group.userData.parts.filter(k=>k.startsWith('足')).length,id==='mite'?4:3);
   const mesh=group.children[0],g=mesh.geometry;
   assert(g.index.count/3<6000);
   g.computeBoundingBox();
   assert(Math.abs(g.boundingBox.min.y)<1e-5);
   assert(Math.abs(g.boundingBox.max.z-g.boundingBox.min.z-1)<1e-5);
   g.dispose();mesh.material.dispose();
 }
 assert.equal(insectLesson(LADYBUG.speciesKey).href,'./index.html#ladybird');
});
