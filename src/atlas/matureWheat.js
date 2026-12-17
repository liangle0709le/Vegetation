// file:// cannot fetch a local GLB. A packaged classroom uses one plain script
// for both pages, while single-page exports keep a self-contained data tag.
const shared=new Map();
function localData(small){
 const name=small?'wheat-marker.js':'wheat-data.js';
 const key=small?'digitalFarmWheatMarker':'digitalFarmWheat';
 if(!shared.has(name))shared.set(name,new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='./atlas/'+name;
   const timer=setTimeout(()=>script.onerror(),30000);
   script.onload=()=>{
     clearTimeout(timer);
     const value=globalThis[key];
     delete globalThis[key];script.remove();
     if(value)resolve(value);
     else reject(Error('Missing wheat data'));
   };
   script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Missing atlas/'+name))};
   document.head.append(script);
 }).catch(error=>{shared.delete(name);throw error}));
 return shared.get(name);
}
function decode(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
 const chars=atob(text),bytes=new Uint8Array(chars.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=chars.charCodeAt(i);
 return bytes;
}
async function bytes(small,signal){
 const packed=small?document.getElementById('markerPacked'):document.getElementById('packed')||document.getElementById('farmPacked');
 if(packed)return decode(packed.textContent);
 if(document.documentElement.hasAttribute('data-shared-wheat'))return decode(await localData(small));
 const compact=typeof __FIELD_WHEAT_GZIP__!=='undefined'&&__FIELD_WHEAT_GZIP__;
 const marker=compact?'./atlas/wheat-field.glb.gz':'./atlas/crowds/wheat-full.glb';
 const response=await fetch(small?marker:'./atlas/wheat.glb.gz',{signal});
 if(!response.ok)throw Error('Wheat HTTP '+response.status);
 return new Uint8Array(await response.arrayBuffer());
}
async function decoder(){
 let {MeshoptDecoder}=await import('meshoptimizer/meshopt_decoder.module.js');
 try{
   if(!MeshoptDecoder.supported)throw Error('No WebAssembly');
   await MeshoptDecoder.ready;
 }catch{
   ({MeshoptDecoder}=await import('meshoptimizer/meshopt_decoder_reference.js'));
 }
 return MeshoptDecoder;
}
export async function loadPlant(small=false){
 const controller=new AbortController();
 let timer;
 // Bound the whole transport, including dynamically imported decoders. A
 // late import must not overwrite a newly selected crop or a successful retry.
 const inputs=Promise.all([
   bytes(small,controller.signal), import('three/examples/jsm/loaders/GLTFLoader.js'),
   small?null:decoder(), import('three')
 ]);
 const deadline=new Promise((_,reject)=>{
   timer=setTimeout(()=>{controller.abort();reject(Error('Wheat load timeout'))},30000);
 });
 const [data,{GLTFLoader},meshopt,{MeshStandardMaterial,DoubleSide}]=await Promise.race([inputs,deadline]).finally(()=>clearTimeout(timer));
 const binary=data[0]===31&&data[1]===139?
  await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():data.buffer;
 const loader=new GLTFLoader();
 if(meshopt)loader.setMeshoptDecoder(meshopt);
 const model=await loader.parseAsync(binary,'');
 const meshes=[...model.scene.children];
 for(const m of meshes){
   m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();
   m.material.dispose();
   m.material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.76});
 }
 return meshes;
}
