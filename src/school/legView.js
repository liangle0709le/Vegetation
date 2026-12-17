import * as T from 'three';
import {softwareView} from '../atlas/software.js';
import {bodyParts} from '../atlas/animalModels.js';

export function legView(canvas,inspect,geometry=bodyParts,still=false){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-2,2,2,-2,.01,50);
 const gl=!still&&canvas.getContext('webgl2',{alpha:true,antialias:true});
 const gpu=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):null;
 const sun=new T.DirectionalLight(0xfff5d9,1.85);
 const ray=new T.Raycaster(),mouse=new T.Vector2(),center=new T.Vector3(0,.07,.34);
 const axis=new T.Vector3(0,1,0);
 scene.add(sun,new T.HemisphereLight(0xffffff,0xffedd5,2.05));
 let meshes=[],angle=0,pitch=0,zoom=1,frame=0,drag,renderer,selected='',hover='';
 function draw(){
  frame=0;
  if(!meshes.length||!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const aspect=w/h,half=1.78*Math.max(1,1/aspect)/zoom;
  cam.top=half;cam.bottom=-half;cam.left=-half*aspect;cam.right=half*aspect;
  cam.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(9).add(center);
  cam.up.copy(axis);cam.lookAt(center);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  sun.position.copy(cam.position).add(new T.Vector3(-4,3,0));
  for(const m of meshes){
    const hit=name=>name==='全部足'?m.name.startsWith('足'):m.name===name;
    m.material.emissive.setHex(hit(hover||selected)?0x04769b:0);
  }
  const scale=Math.min(2,window.devicePixelRatio||1,1140/Math.max(w,h));
  const width=Math.round(w*scale),height=Math.round(h*scale);
  if(renderer.width!==width||renderer.height!==height){
    renderer.setSize(width,height,false);renderer.width=width;renderer.height=height;
  }
  renderer.render(scene,cam);
  canvas.dataset.selected=selected;canvas.dataset.angle=angle.toFixed(2);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 const ob=new ResizeObserver(schedule);ob.observe(canvas);
 function pick(e){
   const r=canvas.getBoundingClientRect();
   mouse.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
   ray.setFromCamera(mouse,cam);
   return ray.intersectObjects(meshes,false)[0]?.object.name||'';
 }
 const highlight=(name,submit=true)=>{selected=name;hover='';inspect(name,submit);schedule()};
 if(!still){
 canvas.onpointerdown=e=>{
   if(drag||!e.isPrimary)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,pitch,moved:false};
   canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
   if(drag){
    if(e.pointerId!==drag.id)return;
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
    if(Math.hypot(dx,dy)<4&&!drag.moved)return;
    angle=drag.angle+dx*.012;pitch=T.MathUtils.clamp(drag.pitch-dy*.01,-1.4,1.4);drag.moved=true;if(hover){hover='';inspect(selected,false)}schedule();
   }else if(e.pointerType!=='touch'){
    const found=pick(e);
    if(found===hover)return;
    hover=found;canvas.style.cursor=found?'pointer':'grab';inspect(found||selected,false);schedule();
   }
 };
 canvas.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   if(!drag.moved)highlight(pick(e));
   drag=null;
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
 canvas.onpointerleave=e=>{if(!e.isPrimary)return;hover='';inspect(selected,false);schedule()};
 canvas.onkeydown=e=>{
   if(e.key===' '||e.key==='Enter'){
     e.preventDefault();
     if(e.key==='Enter'&&selected){highlight(selected);return}
     const choices=[...new Set(meshes.map(m=>m.name))];
     if(!choices.length)return;
     const current=choices.indexOf(selected);
     const index=current<0?0:(current+(e.shiftKey?-1:1)+choices.length)%choices.length;
     const key=choices[index];
     angle=key.startsWith('足')||key==='胸部'||(key==='腹部'&&canvas.dataset.animal==='adult')?Math.PI:key==='附着处'?1.075:0;
     pitch=0;highlight(key,false);return;
   }
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home'].includes(e.key))return;
   e.preventDefault();
   if(e.key==='Home'){pitch=angle=0}
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')angle+=e.key==='ArrowLeft'?.2:-.2;
   else pitch=T.MathUtils.clamp(pitch+(e.key==='ArrowUp'?.18:-.18),-1.4,1.4);
   schedule();
 };
 }
 function release(){
  scene.remove(...meshes);
  for(const m of meshes){m.material.dispose();m.geometry.dispose()}
  meshes=[];
 }
 return {
  load(type){
   release();angle=pitch=0;zoom=1;selected=hover='';drag=null;
   meshes=geometry(type).map(g=>{
    const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:g.name==='鞘翅'?.32:.66}));
    m.name=g.name;return m;
   });
   scene.add(...meshes);renderer=gpu||softwareView(canvas,meshes);
   canvas.dataset.animal=type;draw();
  },
  highlight,
  face(back){angle=back?Math.PI:0;pitch=0;zoom=1;hover='';inspect(selected,false);schedule()},
  side(){angle=1.075;pitch=.22;zoom=1;hover='';inspect(selected,false);schedule()},
  magnify(n){zoom=n;schedule()},
  dispose(){ob.disconnect();cancelAnimationFrame(frame);release();gpu?.dispose();gpu?.forceContextLoss()}
 };
}
