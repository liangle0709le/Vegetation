import * as T from 'three';
import {count,stepCm} from './soilLayers.js';

// All four cutaways use the same vertical scale. The pale ruler extends
// from the soil surface to the example's effective rooting depth.
// No root architecture, moisture gradient or actual horizon is inferred.
const h=.56,width=8.6,depth=4.2;
export function soilSection(){
 const cache=new Map(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 function part(key,w,height,d,rgb,grain=false){
   if(!cache.has(key)){
     const geo=new T.BoxGeometry(w,height,d,grain?57:1,grain?4:1,grain?28:1);
     const n=geo.attributes.position.count,colors=new Float32Array(n*3),tone=new T.Color(rgb);
     let seed=17;
     for(let i=0;i<n;i++){
       seed=seed*16807%2147483647;
       const noise=seed/2147483647;
       const shade=grain?(noise<.05?.48:noise>.97?1.55:.84+.32*noise):1;
       colors.set([tone.r*shade,tone.g*shade,tone.b*shade],i*3);
     }
     geo.setAttribute('color',new T.BufferAttribute(colors,3));
     cache.set(key,geo);
   }
   const mesh=new T.Mesh(cache.get(key),material);mesh.name=key;return mesh;
 }
 function parts(limit,selected){
   const objects=[];
   for(let i=0;i<count;i++){
     const inside=i*stepCm<limit;
     const layer=part(inside?'zone':'lower',width,h-.012,depth,inside?0xae7044:0x66463a,true);
     layer.position.y=-(i+.5)*h;
     if(i%2)layer.rotation.y=Math.PI;
     objects.push(layer);
     if(i===selected){
       // A hollow frame leaves the top surface visible on the first step.
       for(const edge of [0,1])for(const sign of [-1,1]){
         const y=-(i+edge)*h;
         const long=part('marker',width+.16,.074,.08,0xffcc42);
         long.position.set(0,y,sign*(depth+.08)/2);
         const side=part('end',.08,.074,depth,0xffcc42);
         side.position.set(sign*(width+.08)/2,y,0);
         objects.push(long,side);
       }
     }
   }
   // Front, back and side faces each have a segmented scale.
   for(let side=0;side<4;side++){
     const yaw=side*Math.PI/2,odd=side%2;
     for(let i=0;i*stepCm<limit;i++){
       const ruler=part('ruler',.18,h-.055,.055,0xfff3c9);
       ruler.position.set(-(odd?depth:width)*.39,-(i+.5)*h,(odd?width:depth)*.5+.032);
       ruler.position.applyAxisAngle(new T.Vector3(0,1,0),yaw);
       ruler.rotation.y=yaw;objects.push(ruler);
     }
   }
   return objects;
 }
 return {parts,dispose(){for(const g of cache.values())g.dispose();cache.clear();material.dispose()}};
}
