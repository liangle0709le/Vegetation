import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { build } from 'esbuild';
import { schedules } from '../src/atlas/stages.js';
import { criterion } from '../src/atlas/criteria.js';

const bundle=await build({entryPoints:['src/scene/atlasCrop.ts'],platform:'node',bundle:true,format:'esm',write:false});
const bridge=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const dir='public/atlas/crowds/';
const manifest=JSON.parse(await readFile(dir+'manifest.json','utf8'));
const crops=Object.keys(schedules);

test('sandbox assets match current atlas inputs and every selectable stage',async()=>{
 const digest=createHash('sha256');
 for(const path of ['src/atlas/plants.js','src/atlas/fieldShape.js','src/atlas/stages.js','src/atlas/criteria.js','public/atlas/wheat.glb.gz','scripts/crowd-models.mjs']){
   const data=await readFile(path);
   digest.update(path.endsWith('.gz')?data:data.toString().replaceAll('\r\n','\n'));
 }
 assert.equal(manifest.digest,digest.digest('hex'),'run npm run models:crowds after updating the atlas');
 const names=crops.flatMap(id=>schedules[id].stages.map(s=>id+'-'+s.key+'.glb')).sort();
 assert.deepEqual(Object.keys(manifest.entries).sort(),names);
 assert.deepEqual((await readdir(dir)).filter(name=>name.endsWith('.glb')).sort(),names);
});
import {MeshoptDecoder} from 'meshoptimizer';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
test('first four plants stay below the previous 619 kB baseline without removing any stages',()=>{
 const bytes=['maize-full','rice-full','wheat-full','rapeseed-flower'].reduce((sum,n)=>sum+manifest.entries[n+'.glb'].bytes,0);
 assert.ok(bytes<619000);
});
for(const id of crops)test(id+' · stage controls, reference, shape and colours', async()=>{
 const stages=schedules[id].stages;
 const reached=new Set();
 for(let i=0;i<=500;i++){
   const band=Math.min(4,Math.floor(i/100));
   reached.add(bridge.atlasIndex(id,band,i/100-band));
 }
 assert.deepEqual([...reached],stages.map((_,i)=>i));
 const shapes=new Set();
 for(const [i,{key,label}] of stages.entries()){
   const {band,progress}=bridge.bandForPhase(id,i);
   const plot={cropType:id,atlasPhase:i,growthStage:band,stageProgress:progress};
   assert.equal(bridge.visualIndex(plot),i);
   assert.equal(bridge.visualIndex({...plot,atlasPhase:undefined}),i);
   assert.equal(bridge.stageLink(id,i),'./atlas.html?stage='+key+'#'+id);
   const name=id+'-'+key+'.glb';
   assert.equal('public/'+bridge.crowdPath(id,i),dir+name);
   const entry=manifest.entries[name],ref=criterion(id,i);
   assert.equal(entry.label,label);
   assert.equal(entry.phase,i);
   assert.ok(entry.minPartArea>=.54,'organ collapsed: '+name);
   assert.equal(entry.reference,ref.url);
   assert.match(ref.url,/^https:\/\/.+#page=\d+$/);
   assert.ok(ref.note && ref.code && ref.section);
   const data=await readFile(dir+name);
   assert.equal(entry.bytes,data.length);
   const gltf=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
   assert.equal(gltf.parser.json.extensionsRequired?.includes('EXT_meshopt_compression')??false,name!=='wheat-full.glb');
   const mesh=gltf.scene.children[0],g=mesh.geometry;
   assert.equal(mesh.userData.id,id);assert.equal(mesh.userData.key,key);
   assert.ok(mesh.userData.parts.length);
   const {position,color}=g.attributes;
   assert.equal(color.itemSize,4);assert.equal(position.count,color.count);
   assert.ok(position.array.every(Number.isFinite) && color.normalized);
   assert.ok(g.index.array.every(index=>index<position.count));
   assert.equal(g.index.count,entry.triangles*3);assert.ok(entry.triangles>0);
   assert.ok(g.boundingBox.max.y>g.boundingBox.min.y);
   if(mesh.userData.lift!==undefined){
     assert.ok(mesh.userData.lift>0&&Math.abs(mesh.userData.lift+g.boundingBox.min.y)<.0001);
     assert.ok(g.boundingBox.max.y>0);
   }
   if(['peanut','carrot','potato','radish'].includes(id)&&key==='full')assert.ok(mesh.userData.lift>0);
   shapes.add(createHash('sha256').update(new Uint8Array(position.array.buffer,position.array.byteOffset,position.array.byteLength)).digest('hex'));
 }
 assert.equal(shapes.size,stages.length,'each stage needs distinct geometry');
});

