// Rebuild the instanced sandbox models from the student atlas. No dimensions,
// spacing, organ counts or calendar dates in these drawings are field estimates.
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import {schedules} from '../src/atlas/stages.js';
import {specimen} from '../src/atlas/plants.js';
import {criterion} from '../src/atlas/criteria.js';

const out='public/atlas/crowds';
import {trees,ground} from '../src/atlas/fieldShape.js';
const crops=Object.keys(schedules);
const digest=createHash('sha256');
for(const path of ['src/atlas/plants.js','src/atlas/fieldShape.js','src/atlas/stages.js','src/atlas/criteria.js','public/atlas/wheat.glb.gz','scripts/crowd-models.mjs']){
 const data=await readFile(path);
 digest.update(path.endsWith('.gz')?data:data.toString().replaceAll('\r\n','\n'));
}
const manifest={digest:digest.digest('hex'),entries:{}};
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready]);

function collect(meshes){
 const box=new T.Box3();
 for(const mesh of meshes)box.expandByObject(mesh);
 return box;
}
async function source(id,index){
 if(id==='wheat'&&schedules[id].stages[index].key==='full'){
   const bytes=gunzipSync(await readFile('public/atlas/wheat.glb.gz'));
   const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
   return gltf.scene.children;
 }
 return specimen(id,index,!trees.includes(id)).meshes;
}
// Simplify each organ independently so the blades cannot swallow thin awns,
// tendrils, petals or small fruit. Preserve the original vertex colors.
// Open seams can survive simplification as lines with many indices and no
// surface (notably tubers and grain). Check triangle area per named part.
const tri=new T.Triangle();
function area(points,indices){
 let sum=0;
 for(let i=0;i<indices.length;i+=3){
   tri.setFromAttributeAndIndices(points,indices[i],indices[i+1],indices[i+2]);
   sum+=tri.getArea();
 }
 return sum;
}
function simplify(mesh,budget){
 const g=mesh.geometry,attr=g.attributes,color=attr.color,points=attr.position;
 const initial=new Uint32Array(g.index.array);
 const surface=area(points,initial);
 if(!(surface>0))throw Error('Empty source part: '+mesh.name);
 const threshold=['块茎','荚果','种薯','肉质根','鳞茎'].includes(mesh.name)?.78:.54;
 let idx=initial,kept=1;
 for(const tolerance of [.055,.022,.009,.004,.0015,.0005]){
   const [simpler]=MeshoptSimplifier.simplify(initial,points.array,3,3*budget,tolerance);
   const ratio=area(points,simpler)/surface;
   if(simpler.length>=12&&simpler.length<initial.length&&ratio>=threshold){
     idx=simpler;kept=ratio;break;
   }
 }
 const vert=[],rgb=[],order=[],map=new Map();
 for(const a of idx){
   if(!map.has(a)){
     map.set(a,map.size);
     vert.push(points.getX(a),points.getY(a),points.getZ(a));
     rgb.push(color.getX(a),color.getY(a),color.getZ(a));
   }
   order.push(map.get(a));
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vert,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(order);
 geo.userData.areaRatio=kept;
 return geo;
}
function compose(list){
 const points=[],tints=[],indices=[];
 for(const g of list){
   const base=points.length/3;
   for(const x of g.attributes.position.array)points.push(x);
   for(const x of g.attributes.color.array)tints.push(Math.round(Math.min(1,Math.max(0,x))*255));
   for(const i of g.index.array)indices.push(base+i);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Uint8BufferAttribute(tints,3,true));
 g.setIndex(indices);g.computeBoundingBox();
 return g;
}
function branch(a,b,r1,r2){
 const d=b.clone().sub(a),g=new T.CylinderGeometry(r2,r1,d.length(),7);
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
 g.translate(...a.clone().lerp(b,.5).toArray());
 const rgb=new Float32Array(g.attributes.position.count*3);
 const bark=new T.Color(0x724428);
 for(let i=0;i<rgb.length;i+=3)bark.toArray(rgb,i);
 g.setAttribute('color',new T.BufferAttribute(rgb,3));
 return g;
}
function orchard(parts,key){
 const V=(...a)=>new T.Vector3(...a);
 const sections=[branch(V(0,0,0),V(0,2.43,0),.14,.048)];
 // Join each shoot at the same first point used by the atlas branch.
 const root=key==='sprout'?V(-2.4,-.9,0):V(-3,1.55,-.35);
 for(let i=0;i<10;i++){
   const t=i*2.4,length=.78-.036*i,end=V(length*Math.cos(t),1.4+i*.154,length*Math.sin(t));
   sections.push(branch(V(0,.59+i*.2,0),end,.062,.025));
   for(const g of parts)sections.push(g.clone().translate(...root.clone().negate().toArray()).scale(.136,.136,.136)
     .rotateZ(.06+i*.04).rotateY(-t).translate(...end.toArray()));
 }
 return compose(sections);
}
function normalize(id,key,parts){
 if(trees.includes(id))return orchard(parts,key);
 const g=compose(parts),box=g.boundingBox,extent=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 const mature=({wheat:1.12,rice:1.13,maize:1.95,rapeseed:1.23,cotton:1.18,soybean:1.02,strawberry:.58})[id]||1;
 const factor=({sprout:.29,tillers:.48,leaf:.52,stem:.77,rosette:.42,bud:.84})[key]||1;
 const level=ground(id,key)??box.min.y;
 const scale=Math.min(mature*factor/(box.max.y-level),.86/Math.max(extent.z,extent.x));
 g.translate(-center.x,-level,-center.z).scale(scale,scale,scale);g.computeBoundingBox();
 return g;
}
function glb(g,id,key,parts){
 const name=id+'-'+key,buffers=[],accessors=[],bufferViews=[];
 let total=0;
 function add(a,componentType,type,meta={}){
   const index=buffers.length,src=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
   const aligned=Buffer.alloc((src.length+3)&~3);src.copy(aligned);
   buffers.push(aligned);bufferViews.push({buffer:0,byteOffset:total,byteLength:src.length});
   total+=aligned.length;
   accessors.push({bufferView:index,componentType,type,count:a.count,...meta});return index;
 }
 const position=add(g.attributes.position,5126,'VEC3',{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()});
 // Keep each vertex 4-byte aligned in glTF.
 const rgb=g.attributes.color;
 const rgba=new Uint8Array(rgb.count*4).fill(255);
 for(let i=0;i<rgb.count;i++)rgba.set(rgb.array.subarray(i*3,i*3+3),i*4);
 const color=add(new T.BufferAttribute(rgba,4),5121,'VEC4',{normalized:true});
 const indices=add(g.index,g.index.array instanceof Uint32Array?5125:5123,'SCALAR');
 const body={asset:{version:'2.0',generator:'Digital Farm / atlas'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name}],
   meshes:[{name,extras:{id,key,parts,...(ground(id,key)==null?{}:{lift:-g.boundingBox.min.y})},primitives:[{attributes:{POSITION:position,COLOR_0:color},indices,material:0}]}],
   materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.82}}],
   buffers:[{byteLength:total}],bufferViews,accessors};
 // The sandbox's useGLTF already includes a local meshopt decoder. Keep the
 // mature wheat marker readable by the smaller, standalone file:// classroom.
 // Encode the existing buffers without quantizing positions or vertex colors.
 if(name!=='wheat-full'){
   const ext='EXT_meshopt_compression';
   body.extensionsUsed=[ext];
   body.extensionsRequired=[ext];
   body.buffers.push({byteLength:total,extensions:{[ext]:{fallback:true}}});
   total=0;
   for(const [i,view] of bufferViews.entries()){
     const count=accessors[i].count,byteStride=view.byteLength/count;
     const mode=accessors[i].type==='SCALAR'?'TRIANGLES':'ATTRIBUTES';
     const packed=MeshoptEncoder.encodeGltfBuffer(buffers[i].subarray(0,view.byteLength),count,byteStride,mode);
     view.buffer=1;
     view.extensions={[ext]:{buffer:0,byteOffset:total,byteLength:packed.length,byteStride,count,mode}};
     const aligned=Buffer.alloc((packed.length+3)&~3);
     aligned.set(packed);
     buffers[i]=aligned;
     total+=aligned.length;
   }
   body.buffers[0].byteLength=total;
 }
 const json=Buffer.from(JSON.stringify(body)),aligned=Buffer.alloc((json.length+3)&~3,32);json.copy(aligned);
 const header=Buffer.alloc(20);header.write('glTF');header.writeUInt32LE(2,4);
 header.writeUInt32LE(28+aligned.length+total,8);header.writeUInt32LE(aligned.length,12);header.write('JSON',16);
 const bin=Buffer.alloc(8);bin.writeUInt32LE(total);bin.write('BIN',4);
 return Buffer.concat([header,aligned,bin,...buffers]);
}

await mkdir(out,{recursive:true});
for(const id of crops){
 let bytes=0,max=0;
 for(const [i,s] of schedules[id].stages.entries()){
   const tree=trees.includes(id);
   // Microscopic pores are only visible in the full atlas. Don't duplicate
   // thousands of sub-pixel spheres on every branch of the distant trees.
   const meshes=(await source(id,i)).filter(m=>!tree||!['油胞','果点'].includes(m.name));
   const weights=meshes.map(m=>Math.sqrt(m.geometry.index.count));
   const sum=weights.reduce((a,b)=>a+b,0);
   const parts=meshes.map((m,j)=>simplify(m,Math.max(tree?12:24,Math.round(weights[j]/sum*(tree?420:1450)))));
   const g=normalize(id,s.key,parts);
   const data=glb(g,id,s.key,meshes.map(m=>m.name));
   const path=id+'-'+s.key+'.glb';
   await writeFile(out+'/'+path,data);
   bytes+=data.length;max=Math.max(max,g.index.count/3);
   manifest.entries[path]={id,key:s.key,phase:i,label:s.label,reference:criterion(id,i).url,minPartArea:Math.min(...parts.map(p=>p.userData.areaRatio)),triangles:g.index.count/3,bytes:data.length};
 }
 console.log(id,bytes,'bytes max',max,'triangles');
}
await writeFile(out+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');
