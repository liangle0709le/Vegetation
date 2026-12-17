// Build one shared, compact specimen per stage. Preserve each organ's vertex
// colours and topology separately before the greenhouse repeats the specimen.
import {MeshoptSimplifier} from 'meshoptimizer';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {specimen} from '../src/atlas/plants.js';
import {schedules} from '../src/atlas/stages.js';

export async function greenhousePlants(id){
 const crop=id==='solar'?'lettuce':id==='glass'?'tomato':null;
 if(!crop)return undefined;
 await MeshoptSimplifier.ready;
 const stages=schedules[crop].stages;
 return (crop==='lettuce'?['rosette']:['young','full']).map(stage=>{
   const n=stages.findIndex(s=>s.key===stage);
   if(n<0)throw Error('Missing atlas stage '+stage);
   const xyz=[],rgb=[],idx=[],organs=[];
   const {meshes}=specimen(crop,n,true);
   for(const {name,geometry,material} of meshes){
     const {position:pos,color}=geometry.attributes;
     const original=new Uint32Array(geometry.index.array);
     const limit=3*({外叶:920,心叶:280,叶脉:230,复叶:1050,果实:400,花萼:210,茎:120,果柄:72}[name]??180);
     let faces=original;
     for(const err of [.015,.04,.085]){
       const [reduced]=MeshoptSimplifier.simplify(original,pos.array,3,limit,err);
       if(reduced.length>=36&&reduced.length<faces.length)faces=reduced;
       if(faces.length<=limit)break;
     }
     const remap=new Map();
     for(const i of faces){
       if(!remap.has(i)){
         remap.set(i,xyz.length/3);
         for(let j=0;j<3;j++){
           xyz.push(Math.round(1000*pos.array[i*3+j])/1000);
           rgb.push(Math.round(255*Math.min(1,Math.max(0,color.array[i*3+j]))));
         }
       }
       idx.push(remap.get(i));
     }
     organs.push([name,faces.length/3]);
     geometry.dispose();material.dispose();
   }
   return {crop,stage,organs,xyz,rgb,idx};
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const id of ['solar','glass']){
   const file='public/facilities/'+id+'.json.gz';
   const data=JSON.parse(gunzipSync(await readFile(file)));
   data.plants=await greenhousePlants(id);
   const bytes=gzipSync(JSON.stringify(data),{level:9});
   console.log(id,bytes.length,data.plants.map(p=>[p.stage,p.idx.length/3]));
   await writeFile(file,bytes);
 }
}
