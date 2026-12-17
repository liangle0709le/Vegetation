import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {specimen} from '../atlas/plants.js';
import {softwareView} from '../atlas/software.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const {sin,cos}=Math;
const material=()=>new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.82});

// Front half removed. Coordinates are illustration units. Equal crowns keep
// the cutaways independent of the measurements and the student's prediction.
export function rootModel(method,study,phase){
 const substrate=method===1,solid=method<2,film=method===2&&study===0;
 const air=method===3,bath=method===2&&!film;
 const groups=new Map(),tips={};
 let seed=591;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function part(key,g,color){
   const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
   g.setAttribute('color',new T.BufferAttribute(rgb,3));
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(g);
 }
 function box(key,color,w,h,d,x,y,z,turn=0){
   part(key,new T.BoxGeometry(w,h,d).rotateZ(turn).translate(x,y,z),color);
 }
 function oval(key,color,x,y,z,rx,ry=rx,rz=rx){
   part(key,new T.SphereGeometry(1,8,5).scale(rx,ry,rz).translate(x,y,z),color);
 }
 function line(key,color,points,a,b=a,n=10){
   const curve=new T.CatmullRomCurve3(points);
   const g=new T.TubeGeometry(curve,n,a,6,false);
   if(a!==b){
     const p=g.attributes.position;
     for(let i=0;i<=n;i++){
       const center=curve.getPointAt(i/n),r=1+(b/a-1)*i/n;
       for(let j=0;j<=6;j++){
         const k=i*7+j,q=v().fromBufferAttribute(p,k).sub(center).multiplyScalar(r).add(center);
         p.setXYZ(k,q.x,q.y,q.z);
       }
     }
   }
   part(key,g,color);
 }
 const vessel=solid?'栽培盆':air?'雾培室':'栽培槽';
 const rim=solid?(substrate?0x588477:0xba613f):0x5e8589;
 const wall=solid?(substrate?0x507466:0x9d5033):0x446572;
 const bottom=film?-1.77:-2.55;
 tips[vessel]=solid?'托住根周围的材料。':air?'根悬在室内，喷头朝向根。':'托住植株，容纳营养液。';
 box(vessel,wall,5.2,.18,2.25,0,bottom,-.79);
 for(const side of [-1,1]){
   box(vessel,rim,.18,-bottom,2.25,2.51*side,bottom/2,-.79);
   box(vessel,rim,.37,.16,2.36,2.51*side,.02,-.79);
 }
 box(vessel,air?0x33505c:0x598996,5,.08-bottom,.17,0,bottom/2,-1.81);
 if(solid){
   const medium=substrate?'基质':'土壤';
   tips[medium]=substrate?(study?'疏松材料托住根，根能接触其中的水分。':'这项试验用泥炭和珍珠岩，白色颗粒表示珍珠岩。'):'根从土壤中吸收水分和溶在水里的矿质养分。';
   box(medium,substrate?0x826042:0x734329,4.89,2.44,1.74,0,-1.25,-.86);
   for(let i=0;i<165;i++){
     const c=substrate&&i%3===0&&!study?0xfff4d3:[0x593a27,0xa2714e,0x956539,0x432d21][i%4];
     const x=random()*4.69-2.345,r=.032+random()*.074;
     if(i%4===0)oval(medium,c,x,-.055,-random()*1.62,r,r*.85,r);
     else oval(medium,c,x,-.14-random()*2.21,.01,r,r*.68,r*.75);
   }
   if(substrate&&!study){
     tips.滴灌管='把营养液滴到基质上，水分再来到根旁。';
     line('滴灌管',0x243c43,[v(-3.04,.6,.65),v(-2.16,.6,.65),v(-1.84,.48,.65),v(-1.84,.31,.65)],.085);
     oval('滴灌管',0x23acdf,-1.84,.1,.65,.081,.125,.081);
   }
 }else{
   const lid=0xd5e4de;
   for(const side of [-1,1])box(vessel,lid,2.14,.17,2.15,side*1.42,.05,-.66);
   tips.定植孔='把植株固定在开口处，让根向下伸。';
   part('定植孔',new T.CylinderGeometry(.46,.31,.38,18).translate(0,0,0),0x7e785e);
   part('定植孔',new T.TorusGeometry(.44,.075,7,26).rotateX(Math.PI/2).translate(0,.16,0),0xe9e8ce);
   if(air){
     tips.喷头='营养液由喷头变成小液滴，接触悬空的根。';
     tips.雾滴='小水滴中含有矿质养分。';
     for(const side of [-1,1]){
       box('喷头',0x91c5c6,.72,.21,.21,side*2.45,-1.22,.11);
       box('喷头',0xeaa443,.22,.36,.36,side*2.06,-1.22,.11);
       for(let i=0;i<56;i++){
         const d=random()*1.34;
         oval('雾滴',i%3===0?0xf1ffff:0x77d9ff,(1.9-d)*side,-1.22+(random()-.5)*(.16+d*1.29),random()*.6-.19,.019+random()*.031);
       }
     }
   }else{
     tips.营养液=film?'槽底只有浅浅一层营养液，沿槽流过根部。':'这项试验给营养液通气。根的一部分浸在液体中。';
     const depth=film?.33:1.93;
     box('营养液',0x238eaa,4.88,depth,1.78,0,bottom+.09+depth/2,-.86);
     box('营养液',0x62d5e3,4.88,.07,1.8,0,bottom+.09+depth,-.86);
     if(film){
       tips.流向='营养液从槽的高处流向低处。';
       box('流向',0xd9fefe,.88,.046,.025,1.68,-1.54,.28);
       for(const side of [-1,1])box('流向',0xd9fefe,.28,.049,.025,2.03,-1.54+side*.07,.28,side*-.56);
     }else{
       tips.气泡='给营养液通气，帮助根获得氧气。';
       for(let i=0;i<22;i++){
         const x=(i%2?1:-1)*(1.42+random()*.69);
         part('气泡',new T.TorusGeometry(.032+.055*random(),.015,5,12).translate(x,-2.32+random()*1.65,.13),0xb9f7ff);
       }
     }
   }
 }
 tips.根='主根和分枝都计入根总长。图里的根数和长度只作示意。';
 const early=phase===1;
 for(let i=0;i<11;i++){
   const u=i/5-1,side=i%2?-1:1,reach=(early?.64:1)*(film?1.54:1.32);
   const depth=film?1.42+.056*random():(early?1.53:2.28)-.63*u*u;
   const point=t=>v(u*(.11+reach*t**.78)+.055*sin(11*t+2*i)*t,
     .17-(depth+.17)*(film?Math.min(1,1.6*t):t),.15+.049*cos(i*2.4+t*6));
   line('根',i%2?0xf1d094:0xffebbd,Array.from({length:10},(_,j)=>point(j/9)),.066,.012,14);
   for(let j=0;j<4;j++){
     const p=point(.23+.155*j),dx=side*(.12+random()*.23),dy=film?-.13:-.24;
     line('根',0xf6d399,[p,v(p.x+dx*.6,p.y+dy*.47,p.z+.045),v(p.x+dx,p.y+dy,p.z+.04)],.024,.006,4);
   }
 }
 const meshes=[];
 for(const [name,pieces] of groups){
   const mesh=new T.Mesh(mergeGeometries(pieces),material());
   for(const g of pieces)g.dispose();
   mesh.name=name;meshes.push(mesh);
 }
 const plant=specimen('lettuce',phase,true),scale=early?.54:.73;
 for(const m of plant.meshes){
   m.scale.setScalar(scale);
   m.position.y=.13+1.4*scale;
   tips[m.name]=plant.parts[m.name].info;
   meshes.push(m);
 }
 return {meshes,tips};
}

export function createRootView(){
 const off=document.createElement('canvas'),gl=off.getContext('webgl2',{alpha:true,antialias:true});
 const renderer=gl?new T.WebGLRenderer({canvas:off,context:gl,alpha:true,antialias:true}):null;
 const scene=new T.Scene(),sun=new T.DirectionalLight(0xfff9e6,2.22);
 sun.position.set(-4,8,5);
 scene.add(sun,new T.HemisphereLight(0xfffef9,0xe0c6a9,1.84));
 const ray=new T.Raycaster(),cam=new T.OrthographicCamera(-4,4,3.24,-3.24,.1,90);
 const cache=new Map();
 let angle=.15,zoom=false,frame=0,boards=[],pointed=null,announce,dead=false;
 const setCamera=()=>{
   const target=zoom?v(0,-1.21,0):v(0,-.11,0);
   cam.zoom=zoom?1.32:1;
   cam.position.copy(target).add(v(20*sin(angle),zoom?2.9:6.1,20*cos(angle)));
   cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 };
 function render(){
   frame=0;
   if(dead)return;
   setCamera();
   for(const {canvas,model,i} of boards){
     const {meshes,key}=model;
     const mark=pointed?.i===i?pointed.name:'';
     const state=[key,zoom,angle,mark].join('|');
     if(canvas.dataset.view===state)continue;
     for(const mesh of meshes)mesh.material.emissive.setHex(mesh.name===mark?0x16726a:0);
     scene.add(...meshes);
     const r=renderer||model.soft;
     const w=gl?544:380,h=Math.round(w*.81);
     r.setSize(w,h,false);r.render(scene,cam);
     canvas.width=w;canvas.height=h;
     canvas.getContext('2d').drawImage(off,0,0,w,h);
     canvas.dataset.view=state;canvas.dataset.part=mark;
     canvas.dataset.model=key;canvas.hidden=false;
     scene.remove(...meshes);
   }
 }
 function redraw(){
   if(!frame)frame=requestAnimationFrame(render);
 }
 function clear(){
   if(pointed){pointed=null;redraw()}
 }
 function inspect(e,board){
   const {canvas,i,model}=board;
   const b=canvas.getBoundingClientRect();
   if(!b.width)return;
   ray.setFromCamera({x:(e.clientX-b.left)*2/b.width-1,y:1-(e.clientY-b.top)*2/b.height},cam);
   const hit=ray.intersectObjects(model.meshes,false)[0];
   const name=hit?.object.name;
   if(pointed?.i===i&&pointed?.name===name)return;
   pointed={i,name};
   announce(i,name?name+' · '+model.tips[name]:null);
   redraw();
 }
 function release(model){
   for(const mesh of model.meshes){mesh.geometry.dispose();mesh.material.dispose()}
 }
 return {
   attach(elements,study,phase,close,notify,choose){
     announce=notify;pointed=null;zoom=close;
     const next=elements.map((canvas,i)=>{
       const key='lettuce-'+phase+'-'+i+'-'+study;
       if(!cache.has(key)){
         const model=rootModel(i,study,phase);
         model.key=key;
         if(!gl)model.soft=softwareView(off,model.meshes);
         cache.set(key,model);
       }
       const board={i,canvas,model:cache.get(key)};
       let start=null,moved=false;
       canvas.onpointerdown=e=>{
         moved=false;start=[e.clientX,angle];canvas.setPointerCapture(e.pointerId);
       };
       canvas.onpointermove=e=>{
         if(!start){if(e.pointerType==='mouse')inspect(e,board);return}
         if(!moved&&Math.abs(start[0]-e.clientX)<4)return;
         moved=true;pointed=null;
         angle=T.MathUtils.clamp(start[1]+(e.clientX-start[0])*.009,-.82,.82);
         redraw();
       };
       canvas.onpointerup=e=>{start=null;if(!moved){inspect(e,board);choose(i)}};
       canvas.onpointercancel=()=>{start=null;clear()};
       canvas.onpointerleave=e=>{if(!start&&e.pointerType==='mouse')clear()};
       canvas.onclick=e=>{e.stopPropagation()};
       return board;
     });
     boards=next;
     for(const [key,m] of cache)if(!boards.some(b=>b.model===m)){release(m);cache.delete(key)}
     render();
   },
   reset(){angle=.15;pointed=null;redraw()},
   dispose(){
     dead=true;cancelAnimationFrame(frame);
     for(const m of cache.values())release(m);
     cache.clear();boards=[];renderer?.dispose();renderer?.forceContextLoss();
   }
 };
}
