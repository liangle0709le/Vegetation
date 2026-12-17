import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import * as THREE from 'three';

const built=await build({entryPoints:['src/scene/groundIndex.ts'],bundle:true,platform:'node',format:'esm',write:false});
const {groundIndex}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'));

for(const indexed of [true,false])test('terrain heights match full raycasts · '+(indexed?'indexed':'non-indexed'),()=>{
  const grid=new THREE.PlaneGeometry(27,18,36,30).rotateX(-Math.PI/2);
  const p=grid.getAttribute('position');
  for(let i=0;i<p.count;i++)p.setY(i,Math.sin(p.getX(i)*.27)+Math.cos(p.getZ(i)*.48));
  for(const side of [THREE.FrontSide,THREE.BackSide,THREE.DoubleSide]){
    const mesh=new THREE.Mesh(indexed?grid:grid.toNonIndexed(),new THREE.MeshBasicMaterial({side}));
    mesh.scale.set(indexed?1.05:-1.05,.82,1.22);
    mesh.rotation.y=.25;mesh.position.set(-5.5,1.4,.78);
    const sample=groundIndex(mesh);
    assert.equal(sample,groundIndex(mesh));
    const cast=new THREE.Raycaster();
    for(let i=0;i<500;i++){
      const x=(i%25)-18,z=Math.floor(i/25)-9;
      cast.set(new THREE.Vector3(x,30,z),new THREE.Vector3(0,-1,0));
      const expected=cast.intersectObject(mesh,false)[0]?.point.y??0;
      assert.ok(Math.abs(sample(x,z)-expected)<1e-6,'at '+x+','+z);
    }
    assert.equal(sample(900,-5),0);
  }
});
test('overlapping terraces keep the topmost hit',()=>{
 const geometry=new THREE.BoxGeometry(2,4,2);
 const sample=groundIndex(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})));
 assert.equal(sample(0,0),2);
});
