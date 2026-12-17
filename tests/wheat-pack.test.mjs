import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'meshoptimizer';
import {packWheat} from '../scripts/wheat-pack.mjs';

const parse=async (data,decoder)=>{
 const bytes=gunzipSync(data);
 const gltf=await new GLTFLoader().setMeshoptDecoder(decoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 return gltf.scene.children;
};
test('wheat transport retains all nine selectable organs, exact triangles, positions and vertex colours',async()=>{
 const source=await readFile('public/atlas/wheat.glb.gz'),packed=await packWheat();
 console.log(source.length,'to',packed.length,'bytes');
 assert(packed.length<source.length*.52);
 const original=await parse(source,MeshoptDecoder);
 assert.equal(original.length,9);
 const text=await readFile('node_modules/meshoptimizer/meshopt_decoder_reference.js','utf8');
 const fallback=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
 for(const decoder of [MeshoptDecoder,fallback.MeshoptDecoder]){
   const result=await parse(packed,decoder);
   assert.deepEqual(result.map(m=>m.name),original.map(m=>m.name));
   for(const [i,{geometry:g}] of original.entries()){
     const actual=result[i].geometry;
     assert.deepEqual(actual.index.array,g.index.array);
     for(const key of ['position','color']){
       assert.equal(actual.attributes[key].normalized,g.attributes[key].normalized);
       assert.deepEqual(actual.attributes[key].array,g.attributes[key].array);
     }
   }
 }
});
