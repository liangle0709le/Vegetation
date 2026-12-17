import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {specimen} from '../atlas/plants.js';
import {schedules} from '../atlas/stages.js';
import {softwareView} from '../atlas/software.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const {sin,cos,PI}=Math;
import {bodyParts} from '../atlas/animalModels.js';
export {bodyParts};
function animal(type){
 const pieces=bodyParts(type);
 const merged=mergeGeometries(pieces);
 pieces.forEach(p=>p.dispose());merged.computeVertexNormals();
 return merged;
}
const clusters=[[.36,.32,.089],[.61,.69,.104],[.73,.27,.061],[.22,.58,.039],[.51,.19,.042]];
const tints=new Map();
function tint(array,i,color,mix=1){
 if(!tints.has(color))tints.set(color,new T.Color(color).toArray());
 const c=tints.get(color);
 for(let j=0;j<3;j++)array[i+j]+=(c[j]-array[i+j])*mix;
}
// Follow the leaf coordinate grid. The same midrib and branches are visible
// in both views. Only the marked leaf has angular areas between the veins.
// Positions, number and colour are illustrative, not a severity scale.
function angularPatch(u,w,noise,colors,i,control){
 const distance=Math.abs(w-.5);
 const along=u-distance*.34;
 const band=Math.floor(along/.12),offset=along-band*.12;
 const across=distance+.16*offset;
 const main=Math.max(0,1-distance/.02);
 const branch=along>.1&&along<.735?Math.max(0,1-Math.min(offset,.12-offset)/.014):0;
 const cross=along>.1&&along<.78?Math.max(0,1-Math.abs(across-.24)/.021):0;
 const vein=Math.max(main*.78,branch*.45,cross*.27);
 if(vein)tint(colors,i,main?0xa8c963:0x94b85c,vein);
 if(control||distance<.03||distance>.43)return;
 const inner=across<.24;
 const patch=w<.5?band===2&&!inner||band===3&&inner||band===5&&inner:
   band===1&&inner||band===4&&!inner||band===5&&!inner;
 if(patch){
   const margin=Math.min(offset,.12-offset,Math.abs(across-.24),distance-.03,.43-distance);
   const amount=Math.min(1,Math.max(0,(margin-.003)/.014));
   tint(colors,i,0xe8d24a,amount*(.78+.17*noise));
   const ochre=Math.max(0,Math.min(1,(margin-.023)*32));
   tint(colors,i,0xb67d36,ochre*(.18+.74*noise));
 }
}
function decorate(type,{p,c},rows,cols,surface,control){
 // Measure rings on the leaf itself. Texture coordinates stretch near leaf lobes.
 const length=surface(.99,.5).distanceTo(surface(.01,.5));
 const dots=clusters.map(([u,w,r])=>[surface(u,w),length*r]);
 const point=v();
 for(let row=0;row<=rows;row++)for(let col=0;col<=(type==='rot'?cols-1:cols);col++){
   const i=3*(row*(type==='rot'?cols:cols+1)+col);
   const u=row/rows,w=col/cols;
   const hash=sin(row*12.9898+col*78.233)*43758.5453;
   const noise=hash-Math.floor(hash);
   if(type==='downy'){
     angularPatch(u,w,noise,c,i,control);
   }else if(type==='rot'){
     const d=u*(1+.053*sin(w*PI*14)+.06*cos(w*PI*8));
     if(d<.177){
       p[i+1]+=.31*Math.max(0,1-(d/.177)**2);
       tint(c,i,d>.155?0x9b5029:noise>.43?0x4e281c:0x36211b);
     }
   }else if(type==='mite'){
     if(noise>.94)tint(c,i,0xffeb99);
   }else if(type==='early'||type==='mildew'){
     point.fromArray(p,i);
     const d=Math.min(...dots.map(([q,r])=>point.distanceTo(q)/r))*(1+.017*sin(w*75+31*u));
     if(type==='early'&&d<1.25){
       if(d>1)tint(c,i,0xefd14c,Math.min(1,(1.25-d)*4));
       else tint(c,i,sin(21*d+noise*.26)>.03?0x562b1b:0x995536);
     }
     if(type==='mildew'&&d+.32*noise<1.36)tint(c,i,0xfffef4,.54+.46*noise);
   }
 }
}

// The specimen provides its exact curved surfaces, including the fruit's blossom end.
// The unmarked control and the marked model share the same organ, scale and camera.
export function healthSpecimen(item,control=false,field=false){
 const fruit=item.id==='rot',back=item.part==='叶背';
 const phase=schedules[item.crop].stages.findIndex(s=>s.key===(field||fruit?'full':'leaf'));
 let count=0,surface;
 const sample=specimen(item.crop,phase,field,{
   fruit,surfaceVeins:item.id==='downy'||item.compareVeins,
   selectLeaf(key){
     if((fruit&&!field)||!['叶片','复叶'].includes(key))return false;
     return count++===(item.crop==='tomato'?4:0);
   },
   mark(chunk,at,rows,cols){
     const skin=rows===52;
     if(!skin||!field)surface=at;
     // Both leaves in the angular-spot comparison need the same vein grid.
     if(item.compareVeins&&item.id==='mite'&&!skin)decorate('downy',chunk,rows,cols,at,true);
     if((!control||item.id==='downy')&&skin===fruit)decorate(item.id,chunk,rows,cols,at,control);
   }
 });
 const part=sample.meshes.find(m=>m.name===(fruit&&!field?'果实':'观察叶'));
 const focus=part.geometry.boundingBox.getCenter(v());
 const bounds=part.geometry.boundingBox.getSize(v());
 const span=Math.max(bounds.x,bounds.y,bounds.z);
 const outward=(a,b)=>{
   const x=surface(a+.01,b).sub(surface(a-.01,b));
   const y=surface(a,b+.01).sub(surface(a,b-.01));
   const n=x.cross(y).normalize();
   return n.z<0?n.negate():n;
 };
 const normal=fruit&&!field?v(0,-1,.12).normalize():outward(.5,.5);
 const detail=fruit?focus:item.compareVeins?surface(82/128,52/64):back?surface(.59,.69):item.id==='downy'?surface(82/128,52/64):surface(.61,.69);
 const extra=[];
 if(back&&!control){
   const geometry=animal(item.id);
   const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8});
   for(const [i,[u,w]] of [[.27,.28],[.37,.67],[.49,.25],[.59,.69],[.71,.31],[.75,.67]].entries()){
     const m=new T.Mesh(geometry,material);
     const n=outward(u,w).negate();
     m.quaternion.setFromUnitVectors(v(0,0,1),n);m.rotateZ(.8+i*2.09);
     m.scale.setScalar(span*(item.id==='mite'?.043:.054));
     m.position.copy(surface(u,w)).addScaledVector(n,span*.006);
     m.name='叶背小动物';extra.push(m);
   }
 }
 const meshes=[...sample.meshes,...extra];
 return {meshes,part,extra,focus,detail,normal,span,back,fruit,phase,dispose(){
   new Set(meshes.map(m=>m.geometry)).forEach(g=>g.dispose());
   new Set(meshes.map(m=>m.material)).forEach(m=>m.dispose());
 }};
}

export function healthViewer(canvas,build=healthSpecimen){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,200);
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
 const gpu=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):null;
 const sun=new T.DirectionalLight(0xfff8ee,1.65);
 scene.add(new T.HemisphereLight(0xffffff,0xffeadb,2.1),sun);
 // Render the reference with exactly the same projection, light and pose.
 // A second GPU context is unnecessary. Only allocate comparison geometry on demand.
 let paired,other,software;
 function clearPair(){
   if(!paired)return;
   paired.dispose();
   other.onkeydown=other.onpointerdown=other.onpointermove=other.onpointerup=other.onpointercancel=other.onlostpointercapture=null;
   paired=other=software=null;drag=null;
 }
 let model,renderer,frame=0,angle=0,vertical=0,zoom=1,side='front',drag;
 function render(){
   frame=0;
   if(!model)return;
   const {meshes,part,extra,focus,normal,span,fruit}=model;
   const full=side==='all';
   const box=new T.Box3();
   for(const m of meshes){
     m.visible=full||m===part||extra.includes(m);
     if(full)box.expandByObject(m);
   }
   const target=full?box.getCenter(v()):focus.clone().lerp(model.detail,Math.min(1,(zoom-1)/1.8));
   const dim=full?box.getSize(v()):part.geometry.boundingBox.getSize(v());
   const aspect=canvas.clientWidth/Math.max(canvas.clientHeight,1);
   const spanY=full?Math.max(dim.x/aspect,dim.y,dim.z)*1.18:Math.max(span,span/aspect)*1.26;
   const size=spanY/zoom;
   cam.left=-size*aspect/2;cam.right=-cam.left;cam.top=size/2;cam.bottom=-cam.top;
   cam.updateProjectionMatrix();
   const view=full?v(.05,.06,1).normalize():fruit&&side==='front'?v(0,.12,1).normalize():normal.clone();
   if(!fruit&&side==='back')view.negate();
   const orbit=new T.Spherical().setFromVector3(view);
   orbit.theta+=angle;orbit.phi+=vertical;orbit.makeSafe();
   view.setFromSpherical(orbit);
   cam.position.copy(target).addScaledVector(view,28);cam.lookAt(target);
   sun.position.copy(view).multiplyScalar(5).add(v(1,2.3,.7));
   const scale=gpu?Math.min(2,devicePixelRatio):1;
   const width=Math.round(canvas.clientWidth*scale),height=Math.round(canvas.clientHeight*scale);
   if(!width||!height)return;
   if(!gpu||canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
   if(paired){
     for(const m of paired.meshes)m.visible=full||m===paired.part||paired.extra.includes(m);
     if(gpu){
       scene.remove(...model.meshes);scene.add(...paired.meshes);
       gpu.render(scene,cam);
       if(other.width!==width||other.height!==height){other.width=width;other.height=height}
       const ctx=other.getContext('2d');ctx.clearRect(0,0,width,height);ctx.drawImage(canvas,0,0);
       scene.remove(...paired.meshes);scene.add(...model.meshes);
     }else{
       software.setSize(width,height,false);software.render(scene,cam);
     }
     other.dataset.view=side;
   }
   renderer.render(scene,cam);
   canvas.dataset.view=side;
 }
 function queue(){if(!frame)frame=requestAnimationFrame(render)}
 const ro=new ResizeObserver(queue);ro.observe(canvas);
 canvas.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||drag)return;
   const step=Math.PI/18;
   switch(e.key){
     case 'ArrowLeft':angle+=step;break;
     case 'ArrowRight':angle-=step;break;
     case 'ArrowUp':vertical+=step;break;
     case 'ArrowDown':vertical-=step;break;
     default:return;
   }
   e.preventDefault();queue();
 };
 canvas.onpointerdown=e=>{if(drag||!e.isPrimary)return;drag=[e.clientX,e.clientY,angle,vertical,e.pointerId];e.currentTarget.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
   if(!drag||drag[4]!==e.pointerId)return;
   angle=drag[2]+(drag[0]-e.clientX)*.012;
   vertical=drag[3]+(drag[1]-e.clientY)*.01;queue();
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(drag?.[4]===e.pointerId)drag=null;
 };
 return {
   pair(item,output,normal=true){
     clearPair();
     if(output){
       paired=build(item,normal);other=output;
       other.dataset.sample=item.id;other.dataset.control=String(normal);
       if(!gpu)software=softwareView(other,paired.meshes);
       for(const event of ['onkeydown','onpointerdown','onpointermove','onpointerup','onpointercancel','onlostpointercapture'])other[event]=canvas[event];
     }
     queue();
   },
   load(item,control){
     clearPair();
     if(model){scene.remove(...model.meshes);model.dispose()}
     model=build(item,control);scene.add(...model.meshes);
     renderer=gpu||softwareView(canvas,model.meshes);
     canvas.dataset.sample=item.id;canvas.dataset.control=String(control);
     queue();
   },
   face(value){side=value;angle=vertical=0;zoom=1;queue()},
   magnify(value){zoom=value;queue()},
   dispose(){ro.disconnect();cancelAnimationFrame(frame);clearPair();model?.dispose();gpu?.dispose();gpu?.forceContextLoss();model=null}
 };
}
