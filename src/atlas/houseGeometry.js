import * as T from 'three';
import {houses} from './houses.js';

const Y=new T.Vector3(0,1,0),v=(...a)=>new T.Vector3(...a);
// Combine the legacy model's repeated shapes by teaching component and glazing.
// Keep one indexed surface per opacity class for picking and software display.
export function buildHouse(id,{shapes,parts,plants,rows}){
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
 if(id==='raised-bed'){
   solid('ground',box,0x936044,0,-.17,0,10.5,.34,5.86);
   solid('fill',box,0x64412d,0,.586,0,8.1,1.172,3.89);
   for(const side of [-1,1]){
     for(let i=0;i<3;i++){
       const c=[0xb06d39,0xd19153,0xc17c43][i],y=.232+i*.46;
       solid('boards',box,c,0,y,side*2.04,8.36,.438,.18);
       solid('boards',box,c,side*4.14,y,0,.18,.438,3.94);
     }
     for(const end of [-1,1]){
       solid('corners',box,0x88532f,4.21*end,.785,2.05*side,.32,1.57,.32);
       for(let j=0;j<3;j++)rod('corners',0x5c5449,v(4.21*end,.235+j*.46,2.2*side),v(4.21*end,.235+j*.46,2.24*side),.057);
     }
   }
   for(let i=-2;i<=2;i++)for(const z of [-.88,.88])plant(0,i*1.57,1.416,z,i*.77+z,.181);
 }
 if(id==='tomato-cage'){
   solid('soil',box,0x8c5a39,0,.16,0,8,.32,6.4);
   plant(0,0,3.17,0,0,.65);
   for(let i=0;i<4;i++){
     const a=Math.PI*(i+.18)/2;
     rod('uprights',0x2c6059,v(1.18*Math.cos(a),.12,1.18*Math.sin(a)),v(2.11*Math.cos(a),6.42,2.11*Math.sin(a)),.065);
   }
   for(const height of [1.6,3.31,4.98,6.31]){
     const ring=new T.TorusGeometry(1.18+.148*(height-.12),.063,8,64);
     solid('rings',ring,0x368583,0,height,0,1,1,1,new T.Quaternion().setFromAxisAngle(v(1,0,0),Math.PI/2));
     ring.dispose();
   }
 }
 if(id==='wick-pot'){
   const shell=(key,c,top,bottom,h,y,alpha=1)=>{
     const g=new T.CylinderGeometry(top,bottom,h,64,1,true);
     solid(key,g,c,0,y,0,1,1,1,undefined,alpha);
     g.dispose();
   };
   const disk=(key,c,r,h,y,alpha=1)=>{
     const g=new T.CylinderGeometry(r,r,h,64);
     solid(key,g,c,0,y,0,1,1,1,undefined,alpha);
     g.dispose();
   };
   shell('reservoir',0x51aac8,2.25,2.05,2.24,1.12,.24);
   disk('reservoir',0x29799a,2.05,.105,.052,.74);
   disk('water',0x258fc9,2.05,1.16,.69,.54);
   shell('inner',0xc96535,2.52,1.87,2.02,3.11);
   shell('inner',0xe88a49,2.63,2.63,.27,4.06);
   disk('inner',0xc96535,1.87,.09,2.1);
   disk('mix',0x68432b,1.87,1.73,3.01);
   disk('mix',0x7a5338,2.38,.17,3.83);
   for(const s of [-1,1]){
     const path=[v(.93*s,.35,-.14),v(.71*s,1.15,-.14),v(.73*s,2.25,-.14),v(.34*s,3.09,-.14)];
     const cord=new T.TubeGeometry(new T.CatmullRomCurve3(path),28,.122,10);
     solid('wick',cord,0xffc235,0,0,0,1,1,1);cord.dispose();
   }
   plant(0,0,4.76,0,.3,.62);
 }
 if(rows){
   for(const z of rows){
     solid('soil',box,0x926044,0,.14,z,10,.28,1.31);
     if(id==='drip')rod('lines',0x283737,v(-5.18,.37,z+.45),v(4.88,.37,z+.45),.069);
     for(let i=-4;i<=4;i++){
       plant(0,i,.42,z,i*2.4,.1);
       if(id==='drip')solid('emitter',cylinder,0xf68128,i,.41,z+.45,.156,.2,.156);
     }
   }
   if(id==='drip')rod('main',0x237ba3,v(-5.18,.37,-2.76),v(-5.18,.37,2.48),.153);
   if(id==='shade-net'){
     for(const z of [-2.6,2.6]){
       for(const x of [-5,0,5]){
         rod('posts',0x36655e,v(x,0,z),v(x,3.35,z),.107);
         if(z<0)rod('rails',0xa88252,v(x,3.35,z),v(x,3.35,-z),.084);
       }
       rod('rails',0xa88252,v(-5,3.35,z),v(5,3.35,z),.1);
     }
     for(let i=-25;i<=25;i++)solid('net',box,0x265648,i*.2,3.45,0,.08,.034,5.29);
     for(let i=-13;i<=13;i++)solid('net',box,0x397861,0,3.48,i*.2,10,.034,.069);
   }
   if(id==='low-tunnel'){
     const arc=(x,i)=>v(x,1.83*Math.sin(i*Math.PI/24),1.83*Math.cos(i*Math.PI/24));
     for(let i=0;i<24;i++){
       for(let x=-5;x<=5;x+=2)rod('hoops',0x416e77,arc(x,i),arc(x,i+1),.06);
       const angle=(i+.5)*Math.PI/24;
       solid('film',box,0x85c8eb,0,1.896*Math.sin(angle),1.896*Math.cos(angle),10.34,.249,.009,
         new T.Quaternion().setFromAxisAngle(v(1,0,0),-angle),.25);
     }
     for(const z of [-1.89,1.89])solid('edge',box,0xa36c38,0,.098,z,10.4,.196,.22);
   }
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

