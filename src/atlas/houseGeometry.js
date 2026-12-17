import * as T from 'three';
import {houses} from './houses.js';

const Y=new T.Vector3(0,1,0),v=(...a)=>new T.Vector3(...a);
// Combine the legacy model's repeated shapes by teaching component and glazing.
// Keep one indexed surface per opacity class for picking and software display.
export function buildHouse(id,{shapes,parts,plants}){
 const layers=new Map(),point=v(),matrix=new T.Matrix4();
 const make=(key,color,alpha,vertices,faces,transform,colors)=>{
   const stamp=key+'_'+alpha;
   if(!layers.has(stamp))layers.set(stamp,{key,alpha,xyz:[],rgb:[],idx:[]});
   const {xyz,rgb,idx}=layers.get(stamp),start=xyz.length/3,c=new T.Color(color);
   for(let i=0;i<vertices.length;i+=3){
     point.fromArray(vertices,i).applyMatrix4(transform);
     xyz.push(point.x,point.y,point.z);if(colors)rgb.push(colors[i]/255,colors[i+1]/255,colors[i+2]/255);
     else rgb.push(c.r,c.g,c.b);
   }
   if(faces)for(const i of faces)idx.push(start+i);
   else for(let i=0;i<vertices.length/3;i++)idx.push(start+i);
 };
 for(const [key,list] of Object.entries(parts)){
   list.forEach(([shape,col,opacity,instances],j)=>{
     let color=col,alpha=opacity;
     if(color===0xffffff)color=key==='blanket'?0x296546:key==='walls'?0xa58963:key==='cooling'?0x6b999b:0xe2ddd0;
     if(['film','glazing','roofFilm','pcSheet','outerShell','inflatableFilm'].includes(key)&&opacity<1){
       color=0x6ebadb;alpha=.24;
     }
     if(key==='roofVents'&&opacity<1){color=0x4badd4;alpha=.63}
     if(key==='shading'&&opacity<1){color=0x557968;alpha=.47}
     if(key==='walls'&&j===0)color=0xa2815c;
     if(id==='solar'&&key==='walls'&&j>2&&j<9)color=0xc0a482;
     if(key==='pvArray')color=0x184779;
     for(const m of instances)make(id==='solar'&&key==='walls'&&j<3?'soil':key,color,alpha,...shapes[shape],matrix.fromArray(m));
   });
 }
 const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,6);
 function solid(k,g,c,x,y,z,w,h,d,rot=new T.Quaternion(),alpha=1){
   make(k,c,alpha,g.attributes.position.array,g.index.array,matrix.compose(v(x,y,z),rot,v(w,h,d)));
 }
 function rod(k,c,a,b,r){
   const mid=a.clone().lerp(b,.5),dir=b.clone().sub(a);
   solid(k,cylinder,c,mid.x,mid.y,mid.z,r,dir.length(),r,new T.Quaternion().setFromUnitVectors(Y,dir.normalize()));
 }
 // Same field geometries as the atlas. Keep the roots on the bed and fit
 // the standard atlas tomato shoot to the support wire.
 function plant(index,x,y,z,rotation,size){
   const {crop,xyz,idx,rgb}=plants[index];
   const transform=matrix.compose(v(x,y,z),new T.Quaternion().setFromAxisAngle(Y,rotation),v(size,size,size));
   make(crop,0xffffff,1,xyz,idx,transform,rgb);
 }
 if(id==='solar'){
   for(const z of [-1.92,-.72,1.26,2.45]){
     for(const side of [-1,1]){
       solid('soil',box,0x765138,side*14.65,.16,z,26.4,.21,.97);
       for(let i=0;i<27;i++)plant(0,side*(2+i*.97),.265+1.4*.098,z,i*2.4,.098);
     }
   }
 }
 if(id==='glass'){
   for(const x of [-13,-10,-6,-3,3,6,10,13]){
     for(const side of [-1,1]){
       solid('rack',box,0x7c5339,x,.17,side*8.1,1.16,.28,12.2);
       for(const z of [2.15,14.05])rod('rack',0x756044,v(x,.2,z*side),v(x,2.66,z*side),.043);
       rod('rack',0x78644b,v(x,2.65,2.15*side),v(x,2.65,14.05*side),.032);
       for(let j=0;j<6;j++){
         const z=(3.1+j*2)*side,angle=(x>0?-1:1)*Math.PI/2;
         plant(j%2,x,.31+4.4*.198,z,angle,.198);
         rod('rack',0xbba879,v(x-.35*Math.sin(angle)*.198,1.71,z),v(x,2.65,z),.012);
       }
     }
   }
 }
 if(id==='geodesic-dome'){
   // The old export kept only airflow arrows in the vent layer.
   const rim=(i,y,r)=>v(r*Math.cos(i*Math.PI/4),y,r*Math.sin(i*Math.PI/4));
   for(let i=0;i<8;i++){
     rod('crownVent',0x477377,rim(i,11.14,1.55),rim(i,12.06,1.55),.068);
     rod('crownVent',0x376e70,rim(i,12.06,1.55),rim(i+1,12.06,1.55),.078);
   }
   const hood=new T.ConeGeometry(2.04,.65,8);
   solid('crownVent',hood,0x538a96,0,12.35,0,1,1,1);
   hood.dispose();
 }
 for(const g of [box,cylinder])g.dispose();
 const keys=Object.keys(houses[id][5]);
 return Array.from(layers.values(),({key,alpha,xyz,rgb,idx})=>{
   if(!keys.includes(key))throw Error('Unknown component '+key);
   const geo=new T.BufferGeometry();
   geo.setIndex(idx);
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72,opacity:alpha,
     transparent:alpha<1,depthWrite:alpha===1,emissiveIntensity:0,forceSinglePass:true}));
   m.name=key;
   return m;
 });
}

