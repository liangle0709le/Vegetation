// Lossless transport for the mature wheat specimen only. The original GLB is
// still the master used to generate the sandbox. No quantization or reordering.
import {readFile} from 'node:fs/promises';
import {gunzipSync,gzipSync} from 'node:zlib';
import {MeshoptEncoder} from 'meshoptimizer';

export async function packWheat(){
 const file=new URL('../public/atlas/wheat.glb.gz',import.meta.url);
 const bytes=gunzipSync(await readFile(file));
 const jsonLength=bytes.readUInt32LE(12);
 const gltf=JSON.parse(bytes.subarray(20,20+jsonLength));
 const bin=bytes.subarray(28+jsonLength);
 const ext='EXT_meshopt_compression';
 if(gltf.buffers.length!==1||gltf.extensionsUsed||gltf.bufferViews.length!==gltf.accessors.length)
   throw Error('Review wheat source layout before packing');
 await MeshoptEncoder.ready;
 const chunks=[];
 let offset=0;
 for(const [i,view] of gltf.bufferViews.entries()){
   const a=gltf.accessors[i],index=a.type==='SCALAR';
   const stride=view.byteLength/a.count,mode=index?'INDICES':'ATTRIBUTES';
   if(a.bufferView!==i||a.byteOffset||view.buffer!==0||view.byteStride||a.sparse||
      !(index?[2,4]:[4,12]).includes(stride))throw Error('Unexpected buffer '+i);
   const start=view.byteOffset||0;
   const source=bin.subarray(start,start+view.byteLength);
   const encoded=MeshoptEncoder.encodeGltfBuffer(source,a.count,stride,mode);
   view.extensions={[ext]:{buffer:0,byteOffset:offset,byteLength:encoded.length,byteStride:stride,count:a.count,mode}};
   view.buffer=1;
   const block=Buffer.alloc((encoded.length+3)&~3);
   block.set(encoded);chunks.push(block);offset+=block.length;
 }
 gltf.extensionsRequired=gltf.extensionsUsed=[ext];
 gltf.buffers=[{byteLength:offset},{byteLength:bin.length,extensions:{[ext]:{fallback:true}}}];
 const json=Buffer.from(JSON.stringify(gltf)),padded=Buffer.alloc((json.length+3)&~3,32);
 json.copy(padded);
 const head=Buffer.from(bytes.subarray(0,20)),chunk=Buffer.alloc(8);
 head.writeUInt32LE(28+padded.length+offset,8);head.writeUInt32LE(padded.length,12);
 chunk.writeUInt32LE(offset);chunk.write('BIN',4);
 return gzipSync(Buffer.concat([head,padded,chunk,...chunks]),{level:9});
}
