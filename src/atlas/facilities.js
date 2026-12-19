import {modelDialog} from './modelDialog.js';
import {findParts} from './find.js';
let answer=()=>{};
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {houses} from './houses.js';
import {citations,houseRows,evidenceTasks} from './houseSources.js';
import {csvFile} from '../download.js';
import {buildHouse} from './houseGeometry.js';
import {softwareView} from './software.js';

const el=s=>document.querySelector(s),stage=el('#stage'),canvas=el('canvas'),tip=el('#tip');
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,700);
const controls=new OrbitControls(camera,canvas);
controls.minZoom=.5;controls.maxZoom=35;controls.zoomToCursor=true;
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
const ray=new T.Raycaster(),sun=new T.DirectionalLight(0xfff7df,1.82);
sun.position.set(-5,9,5);
scene.add(sun,new T.HemisphereLight(0xf9ffff,0xece3d4,1.87));
const section=new T.Plane(new T.Vector3(0,0,-1),0);
let renderer,meshes=[],active='',mode=0,view=0,pinned='',hover='',parts={},ticket=0,frame=0,span=50;
if(gl){
 renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
 renderer.localClippingEnabled=true;
 renderer.setPixelRatio(Math.min(devicePixelRatio+0.5,2));
}
function draw(){
 if(!frame)frame=requestAnimationFrame(()=>{
   frame=0;
   if(renderer&&meshes.length)renderer.render(scene,camera);
 });
}
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;
 if(!w||!h||!renderer)return;
 const half=span*.5;
 camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;
 camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw();
}
function button(parent,label,fn){
 const b=document.createElement('button');
 b.type='button';b.textContent=label;b.onclick=fn;
 el(parent).append(b);return b;
}
function mark(parent,i){
 [...el(parent).children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
function highlight(key){
 for(const m of meshes){
   const lit=m.name===key;
   m.material.emissive.setHex(0x16bb78);
   m.material.emissiveIntensity=lit&&!pinned?.53:0;
   m.material.opacity=lit&&!pinned?Math.max(m.userData.alpha,.57):m.userData.alpha;
 }
 draw();
}
function show(key='',x=20,y=20){
 if(hover!==key){
   hover=key;
   highlight(key||pinned);
   for(const row of el('#guide').children)row.classList.toggle('lit',row.dataset.key===key);
   tip.hidden=!key;
   if(key){
     el('#tip b').textContent=parts[key][0];
     el('#tip p').textContent=parts[key][1];
   }
 }
 if(key){
   const w=stage.clientWidth,h=stage.clientHeight,a=tip.offsetWidth,b=tip.offsetHeight;
   tip.style.left=Math.max(7,Math.min(w-a-8,x+a+22<w?x+15:x-a-13))+'px';
   tip.style.top=Math.max(7,Math.min(h-b-8,y<h*.5?y+25:y-b-22))+'px';
 }
}
function fit(keepView=false){
 if(!meshes.length)return;
 const offset=keepView?camera.position.clone().sub(controls.target):null;
 const zoomBefore=camera.zoom;
 const keys=Object.keys(parts);
 const visible=meshes.filter(m=>m.visible);
 const center=new T.Box3(),corners=[];
 for(const m of visible){
   const box=m.geometry.boundingBox.clone().translate(m.position);
   if(mode===1)box.max.z=Math.min(box.max.z,0);
   if(box.isEmpty())continue;
   center.union(box);
   for(let i=0;i<8;i++)corners.push(new T.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z));
 }
 if(center.isEmpty())return;
 const dir=view===1?[0,.032,1]:view===2?[0,1,.001]:
    active==='wick-pot'?[.15,mode===1?.08:.38,1]:active==='tomato-cage'?[.4,.43,1]:active==='solar'?[.94,.81,1]:active==='plastic-arch'?[1,.66,.56]:[.82,.83,1];
 const target=center.getCenter(new T.Vector3());
 controls.target.copy(target);
 camera.position.fromArray(dir).normalize().multiplyScalar(190).add(target);
 camera.zoom=1;controls.update();camera.updateMatrixWorld();
 const bounds=new T.Box3().setFromPoints(corners.map(p=>p.applyMatrix4(camera.matrixWorldInverse)));
 const size=bounds.getSize(new T.Vector3());
 span=Math.max(1.7,size.y,size.x*stage.clientHeight/stage.clientWidth)*1.16;
 if((active==='solar'||active==='glass')&&(pinned==='lettuce'||pinned==='tomato')&&view===0){
   const solar=pinned==='lettuce';
   span=Math.max(solar?4.4:6.2,6*stage.clientHeight/stage.clientWidth);
   controls.target.set(solar?6:3,solar?.36:1.36,solar?.32:6);
   camera.position.fromArray(dir).normalize().multiplyScalar(190).add(controls.target);
   controls.update();
 }
 if(offset){
   camera.position.copy(controls.target).add(offset);
   camera.zoom=zoomBefore;
   controls.update();
 }
 resize();
 if(pinned&&!el('#hunt')&&!document.body.classList.contains('expanded')&&stage.clientWidth>=435)
   show(pinned,stage.clientWidth*.1,stage.clientHeight*.09);
 mark('#parts',keys.indexOf(pinned));
}
const solved=new Set();
function evidencePanel(id){
 const q=evidenceTasks[id],panel=el('#checkHouse'),response=el('#houseResponse');
 const part=el('#seeHousePart'),options=el('#houseOptions');
 const name=parts[q.key][0];
 part.textContent='看'+name;
 part.onclick=()=>{
   if(pinned===q.key)reset();
   else select(q.key);
   stage.scrollIntoView({block:'center'});
 };
 const [label,url]=citations(id,q.key)[0];
 const link=response.querySelector('a');
 link.href=url;link.textContent=label+' ↗';
 options.replaceChildren();
 response.hidden=true;panel.hidden=false;
 function choose(choice){
   const right=choice===q.measure;
   if(right)solved.add(id);
   for(const b of options.children){
     b.setAttribute('aria-pressed',String(b.textContent===choice));
     b.disabled=right;
   }
   response.hidden=false;
   response.querySelector('b').textContent=right?'答对了 · '+solved.size+' / '+Object.keys(evidenceTasks).length:'再试一次';
   response.querySelector('p').textContent=right?q.fact+q.check:'这一项可以从模型的形状或位置看出来。哪一项要查真实记录？';
   link.hidden=!right;
 }
 for(const choice of q.first?[q.measure,q.visible]:[q.visible,q.measure])
   button('#houseOptions',choice,()=>choose(choice));
 if(solved.has(id))choose(q.measure);
}
function sourceFor(key){
 const task=evidenceTasks[active];
 el('#seeHousePart').textContent=key===task.key?'看全貌':'看'+houses[active][5][task.key][0];
 const ref=el('#partRef');
 ref.replaceChildren();ref.hidden=!key;
 if(!key)return;
 const title=document.createElement('b');
 title.textContent=parts[key][0];
 const info=document.createElement('span');
 info.className='partInfo';info.textContent=parts[key][1];
 ref.append(title,info);
 for(const [label,url] of citations(active,key)){
   const target=document.createElement(url?'a':'span');
   target.textContent=label+(url?' ↗':'');
   if(url){
     target.href=url.replace(/^atlas.html/,el('header a[href*="tlas"]').getAttribute('href'));
     target.target='_blank';target.rel='noopener noreferrer';
   }
   ref.append(target);
 }
}
function sync(){
 if(!meshes.length)return;
 const order=Object.keys(parts);
 show();
 for(const m of meshes){
   const i=order.indexOf(m.name);
   m.visible=!pinned||pinned===m.name;
   m.position.y=mode===2?(order.length-1-i)*(active==='solar'?2.65:3.06):0;
   m.material.clippingPlanes=mode===1?[section]:null;
   m.material.needsUpdate=true;
   m.updateMatrixWorld();
 }
 mark('#modes',mode);mark('#views',view);
 for(const row of el('#guide').children){
   const open=row.dataset.key===pinned;
   row.firstChild.setAttribute('aria-expanded',String(open));row.lastChild.hidden=!open;
 }
 sourceFor(pinned);highlight(pinned);fit();
}
function select(key){
 if(answer(key)===false){
   if(pinned)reset();
   show(key,stage.clientWidth*.1,stage.clientHeight*.09);
   return;
 }
 pinned=pinned===key?'':key;
 mode=0;view=0;
 sync();
}
function reset(){
 pinned='';mode=view=0;sync();
}
function hit(e){
 if(!meshes.length)return;
 const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
 if(!gl){
   const key=renderer.visibleAt(x/box.width,y/box.height)?.name;
   show(key||'',x,y);
   return key;
 }
 camera.updateMatrixWorld();
 ray.setFromCamera({x:2*x/box.width-1,y:1-2*y/box.height},camera);
 const hits=ray.intersectObjects(meshes.filter(m=>m.visible),false).filter(h=>mode!==1||h.point.z<=0);
 const front=hits[0],solid=hits.find(h=>h.object.userData.alpha>.67);
 // Leaves can be identified through translucent panels; opaque framing still occludes them.
 const key=solid&&['tomato','lettuce'].includes(solid.object.name)?solid.object.name:front?.object.name;
 show(key||'',x,y);
 return key;
}
let start,hoverFrame;
function clear(){cancelAnimationFrame(hoverFrame);show()}
controls.addEventListener('change',()=>{clear();draw()});
canvas.onpointerdown=e=>{clear();start=e.isPrimary?[e.clientX,e.clientY]:null};
canvas.onpointermove=e=>{
 if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)start=null;
 if(!e.buttons&&e.pointerType!=='touch'){
   cancelAnimationFrame(hoverFrame);hoverFrame=requestAnimationFrame(()=>hit(e));
 }
};
canvas.onpointerup=e=>{if(start)answer(hit(e));start=null};
canvas.onpointercancel=()=>{start=null;clear()};
canvas.onpointerleave=e=>{if(e.pointerType!=='touch')clear()};
function zoom(r){
 camera.zoom=T.MathUtils.clamp(camera.zoom*r,controls.minZoom,controls.maxZoom);
 camera.updateProjectionMatrix();clear();draw();
}
el('#home').onclick=reset;
el('#plus').onclick=()=>zoom(1.45);el('#minus').onclick=()=>zoom(1/1.45);
modelDialog(el('#room'),stage,el('#expand'),big=>{
 el('#expand').textContent=big?'×':'⛶';
 clear();
 if(big)stage.after(el('#partRef'));
 else el('#dock').append(el('#partRef'));
 fit(true);
});
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented)return;
 if(e.key==='Escape'){reset();return}
 if(e.target!==canvas||!meshes.length)return;
 if(e.key==='Home')reset();
 else if(e.key==='+'||e.key==='=')zoom(1.45);
 else if(e.key==='-')zoom(1/1.45);
 else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   const orbit=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')orbit.theta+=e.key==='ArrowLeft'?-.2:.2;
   else orbit.phi=T.MathUtils.clamp(orbit.phi+(e.key==='ArrowUp'?-.2:.2),.01,Math.PI-.01);
   camera.position.setFromSpherical(orbit).add(controls.target);
   controls.update();
 }else return;
 e.preventDefault();
});
['整体','剖切','拆解'].forEach((label,i)=>button('#modes',label,()=>{mode=i;pinned='';sync()}));
['斜视','正视','俯视'].forEach((label,i)=>button('#views',label,()=>{view=i;sync()}));
const packed=JSON.parse(el('#packed')?.textContent||'{}');
async function getModel(id){
 let bytes;
 if(packed[id])bytes=Uint8Array.from(atob(packed[id]),c=>c.charCodeAt(0));
 else{
   const res=await fetch('./facilities/'+id+'.json.gz');
   if(!res.ok)throw Error('Model unavailable');
   bytes=new Uint8Array(await res.arrayBuffer());
 }
 if(bytes[0]===31&&bytes[1]===139)return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
 return JSON.parse(new TextDecoder().decode(bytes));
}
function reference(label,link){
 const a=document.createElement('a');a.textContent=label;
 a.href=link.startsWith('https:')?link:'https://doi.org/'+link;
 el('#refs').append(a,'　');
}
async function open(id){
 const current=++ticket;
 cancelAnimationFrame(frame);frame=0;start=null;
 answer=()=>{};el('#hunt')?.remove();
 el('#checkHouse').hidden=true;
 clear();active=id;mode=view=0;pinned='';sourceFor('');el('#startFind').disabled=true;
 const [title,subtitle,intro,question,ref,items]=houses[id];
 parts=items;
 const cropLink=el('.houseActions a'),lettuce=Boolean(items.lettuce&&!items.tomato);
 cropLink.hash=lettuce?'lettuce':'tomato';
 cropLink.textContent=lettuce?'看生菜怎样长大 →':'看番茄怎样长大 →';
 mark('#types',Object.keys(houses).indexOf(id));
 document.title=title+' · 农业设施';el('h1').textContent=title;
 el('.kicker').textContent=subtitle;el('.intro').textContent=intro;
 el('.observe p').textContent=question;
 el('.observe').open=false;el('footer details').open=false;
 el('#refs').replaceChildren();
 if(ref)reference(...ref);
 if(id==='geodesic-dome'){
   reference('气雾培原理','10.1104/pp.57.3.344');reference('水池蓄热','10.2480/agrmet.38.361');
 }
 if(id==='photovoltaic')reference('温室补光','10.1016/j.rser.2015.04.117');
 el('#parts').replaceChildren();el('#guide').replaceChildren();
 for(const m of meshes){scene.remove(m);m.geometry.dispose();m.material.dispose()}
 meshes=[];if(!gl)renderer=undefined;
 canvas.hidden=true;delete canvas.dataset.ready;
 el('#loading').textContent='正在载入设施…';el('#loading').hidden=false;
 try{
   const data=await getModel(id);
   if(current!==ticket)return;
   meshes=buildHouse(id,data);
   for(const m of meshes){m.userData.alpha=m.material.opacity;scene.add(m)}
   if(!gl)renderer=softwareView(canvas,meshes,true);
   for(const [key,[name,info]] of Object.entries(parts)){
     const row=document.createElement('div'),b=document.createElement('button'),p=document.createElement('p');
     row.dataset.key=key;b.textContent=name;p.textContent=info;p.hidden=true;
     b.onclick=()=>select(key);row.append(b,p);el('#guide').append(row);
     const chip=button('#parts',name,()=>{
       select(key);
       if(document.body.classList.contains('expanded'))chip.scrollIntoView({block:'nearest'});
     });chip.dataset.key=key;
   }
   canvas.hidden=false;el('#loading').hidden=true;
   reset();answer=findParts(id,parts,reset);evidencePanel(id);canvas.dataset.ready=id;
   el('#startFind').disabled=false;
   const query=new URLSearchParams(location.search),focus=query.get('part');
   if(query.get('find')!=='1'&&Object.hasOwn(parts,focus))select(focus);
 }catch(e){if(current===ticket){el('#loading').textContent='模型载入失败，请重新打开页面。';console.error(e)}}
}
el('#houseCsv').onclick=()=>csvFile('设施部件.csv',houseRows());
el('#startFind').onclick=()=>{
 const url=new URL(location.href);
 url.searchParams.set('find','1');history.replaceState(null,'',url);
 reset();answer=findParts(active,parts,reset);
 el('#hunt')?.scrollIntoView({block:'nearest'});
};
for(const [id,[name]] of Object.entries(houses))button('#types',name,()=>{if(active!==id)location.hash=id+(document.body.classList.contains('embedded')?'-embed':'')});
function route(){
 const hash=location.hash.slice(1);
 document.body.classList.toggle('embedded',hash.endsWith('-embed'));
 const key=hash.replace(/-embed$/,'');
 open(Object.hasOwn(houses,key)?key:'solar');
}
new ResizeObserver(()=>{if(meshes.length)fit(true)}).observe(stage);
window.addEventListener('hashchange',route);route();

document.getElementById('how').onclick=()=>import('../guide.js').then(m=>m.openGuide('facilities'));
