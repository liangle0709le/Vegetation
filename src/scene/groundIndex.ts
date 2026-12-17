import * as THREE from 'three';

type HeightAt=(x:number,z:number)=>number;
const samplers=new WeakMap<THREE.Mesh,HeightAt>();

// Only the static village terrain is sampled. Index triangles once in world
// XZ so the crops, soil tiles and orchard all share the same height queries.
export function groundIndex(mesh:THREE.Mesh):HeightAt {
  const previous=samplers.get(mesh);
  if(previous)return previous;
  mesh.updateWorldMatrix(true,false);
  const g=mesh.geometry;
  const positions=g.getAttribute('position');
  const index=g.index;
  const points=Array.from({length:positions.count},(_,i)=>
    new THREE.Vector3().fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld));
  const at=(i:number)=>points[index?index.getX(i):i];
  const tile=(v:number)=>Math.floor(v/4);
  const grid=new Map<number,Map<number,number[]>>();
  const count=index?.count??positions.count;
  for(let i=0;i<count;i+=3){
    const a=at(i),b=at(i+1),c=at(i+2);
    const x1=tile(Math.min(a.x,b.x,c.x)),x2=tile(Math.max(a.x,b.x,c.x));
    const z1=tile(Math.min(a.z,b.z,c.z)),z2=tile(Math.max(a.z,b.z,c.z));
    for(let x=x1;x<=x2;x++){
      let row=grid.get(x);
      if(!row){row=new Map();grid.set(x,row);}
      for(let z=z1;z<=z2;z++){
        const cell=row.get(z);
        if(cell)cell.push(i);
        else row.set(z,[i]);
      }
    }
  }
  const material=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
  const reverse=(material.side===THREE.BackSide)!==(mesh.matrixWorld.determinant()<0);
  const cull=material.side!==THREE.DoubleSide;
  const ray=new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  const hit=new THREE.Vector3();
  const sample:HeightAt=(x,z)=>{
    const triangles=grid.get(tile(x))?.get(tile(z));
    if(!triangles)return 0;
    ray.origin.set(x,30,z);
    let height=-Infinity;
    for(const i of triangles){
      const a=at(i),b=at(i+1),c=at(i+2);
      if(ray.intersectTriangle(reverse?c:a,b,reverse?a:c,cull,hit))height=Math.max(height,hit.y);
    }
    return height===-Infinity?0:height;
  };
  samplers.set(mesh,sample);
  return sample;
}
