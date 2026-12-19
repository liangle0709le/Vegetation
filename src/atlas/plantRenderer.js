import {specimen,framePart} from './plants.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import {softwareView} from './software.js';
const byId = id => document.getElementById(id);
const stage = byId('stage'), canvas = byId('wheat'), popup = byId('tip');
// Each target is a physical point on the plant. The camera orbits that point.
let overview,parts;
const wheatView = { at: [-.55,-2.9,0], span: 27.9, width: 12, direction: [.1,.06,1] };
const wheatParts = {
  ear: { name: '麦穗', info: '由许多小穗组成，是开花和结出麦粒的部位。', at:[1.55,4.65,0], span:12.6 },
  awn: { name: '麦芒', info: '麦穗上的细长尖刺。绿色麦芒能进行光合作用，为麦粒提供养分。', at:[2.4148,6.878,-.0709], span:7.6, width:5.7 },
  stem: { name: '茎秆', info: '小麦的茎由节和节间组成，支撑叶片和麦穗，输送水分和养分。', at:[-.35,-1.8,0], span:4.8 },
  node: { name: '茎节', info: '茎秆上略鼓起的一圈，连接上下节间，叶子从这里长出。', at:[-1.04,-8.02,.04], span:1.96, direction:[-.32,.03,1] },
  blade: { name: '叶片', info: '狭长的叶片展开后能接收阳光，通过光合作用制造糖。叶脉负责运输水分和养分。', at:[-3.0121,-7.3588,.0337], span:8.4, width:6.8, direction:[-.1,.32,1] },
  flag: { name: '旗叶', info: '麦穗下方最后长出的一片叶。灌浆时，它制造的糖是麦粒积累淀粉的重要来源。', at:[2.0779,-2.0408,.0762], span:7.3, width:6.2, direction:[-.19,.27,1] },
  sheath: { name: '叶鞘', info: '叶的下部，包住茎秆，保护正在伸长的部分，也帮助支撑植株。', at:[-.77,-5.7,.07], span:6.6 },
  auricle: { name: '叶耳', info: '叶片基部两侧的小突起，抱住茎秆，帮助固定叶片。', at:[-.585,-3.38,.14], span:1.34, direction:[-.30,.2,1] },
  ligule: { name: '叶舌', info: '叶鞘内侧的薄膜，帮助阻挡水滴和杂物进入叶鞘。', at:[-.4187,-3.3793,.283], span:1.16, direction:[.79,.94,1] },
};

export function createRenderer(activity){
 const answer=id=>activity.answer(id);
const buttons = new Map();

function buildButtons(){
buttons.clear();
byId('parts').replaceChildren();
for(const [id,part] of Object.entries(parts)){
  const b = document.createElement('button');
  b.textContent = part.name;
  b.setAttribute('aria-pressed','false');
  b.onclick = () => {
    if(answer(id)===false)return;
    go(id);
    if(document.body.classList.contains('expanded'))b.scrollIntoView({block:'nearest',inline:'nearest'});
  };
  buttons.set(id,b);
  byId('parts').append(b);
}
}
let shown = null;
function describe(id, x, y) {
  if (shown !== id) {
    shown = id;
    for (const [key,b] of buttons) b.setAttribute('aria-pressed',String(id===key));
    popup.hidden = !id||activity.explained(id);
    if (!id) return;
    popup.querySelector('b').textContent = parts[id].name;
    popup.querySelector('p').textContent = parts[id].info;
  }
  if (!id||popup.hidden||popup.parentNode!==stage) return;
  const w=stage.clientWidth, h=stage.clientHeight;
  const tw=popup.offsetWidth, th=popup.offsetHeight;
  const px=x ?? w/2, py=y ?? h/2;
  const left = px + 18 + tw < w-8 ? px+18 : px-tw-18>8 ? px-tw-18 : px-tw/2;
  const top = py <= h/2+1 ? Math.min(h-th-8, py+50) : Math.max(8,py-th-50);
  popup.style.left = Math.max(8,Math.min(w-tw-59,left))+'px';
  popup.style.top = Math.max(8,Math.min(h-th-8,top))+'px';
}

  const meshes=[];
  const gpu=canvas.getContext('webgl2',{alpha:true,antialias:true});
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.05,140);
  const controls = new OrbitControls(camera,canvas);
  controls.zoomToCursor=true;
  controls.minZoom=.6;
  controls.maxZoom=113;
  controls.rotateSpeed=.65;
  controls.zoomSpeed=1.65;
  const gl=gpu;
  let renderer;
  if(gl){
    renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)));
    scene.add(new THREE.HemisphereLight(0xfff9ed,0xdbd9c0,1.23));
    const sun=new THREE.DirectionalLight(0xfff6e0,2.02);
    const rim=new THREE.DirectionalLight(0xfff0d4,2.15);
    sun.position.set(-4,6,4); rim.position.set(2,2,-5);
    scene.add(sun,rim);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
  }
  let current=null, activeView=null, frame=0;
  function draw(){
    if(frame) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(meshes.length)renderer.render(scene,camera);
    });
  }
  function select(id,x,y){
    if(id!==current){
      current=id;
      for(const mesh of meshes) {
        const active=mesh.name===id;
        mesh.material.emissive.setHex(active ? 0x57d793 : 0);
        mesh.material.emissiveIntensity = active ? .4 : 0;
        mesh.material.color.setHex(active ? 0x7bd59e : 0xffffff);
      }
      draw();
    }
    describe(id,x,y);
  }
  function resize(){
    const w=stage.clientWidth, h=stage.clientHeight;
    if(!w || !h || !meshes.length) return;
    camera.top=14;camera.bottom=-14;
    camera.right=14*w/h;camera.left=-camera.right;
    if(activeView) camera.zoom=28/Math.max(activeView.span,(activeView.width||0)*h/w);
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    if(current) describe(current);
    draw();
  }
  function go(id){
    const pose=parts[id]||overview;
    if(!pose.at) Object.assign(pose,framePart(meshes,id));
    controls.target.fromArray(pose.at);
    camera.position.fromArray(pose.direction||overview.direction).normalize().multiplyScalar(52).add(controls.target);
    controls.update();
    activeView=pose;
    resize();
    select(id);
  }
  const ray=new THREE.Raycaster(),coord=new THREE.Vector2();
  function pick(clientX,clientY){
    if(!meshes.length)return;
    const r=canvas.getBoundingClientRect();
    const x=clientX-r.left,y=clientY-r.top;
    if(x<0 || x>r.width || y<0 || y>r.height) return select(null);
    camera.updateMatrixWorld();
    // The actual nearest triangle wins, including after rotation and close zoom.
    const hit=(dx,dy)=>{
      coord.set((x+dx)*2/r.width-1,1-(y+dy)*2/r.height);
      ray.setFromCamera(coord,camera);
      return ray.intersectObjects(meshes,false)[0]?.object.name;
    };
    let id=hit(0,0);
    // Thin awns and the narrow culm can be smaller than a pixel at full view.
    if(!id && camera.zoom<4){
      for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2]]){
        id=hit(dx,dy);if(id)break;
      }
    }
    select(id||null,x,y);
    return id;
  }
  let drag=null,hoverFrame=0;
  function dismiss(){
    cancelAnimationFrame(hoverFrame);
    select(null);
  }
  canvas.addEventListener('pointerdown',e=>{
    dismiss();
    drag=e.isPrimary ? {x:e.clientX,y:e.clientY,moved:false} : null;
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
    if(e.buttons || e.pointerType==='touch')return;
    cancelAnimationFrame(hoverFrame);
    hoverFrame=requestAnimationFrame(()=>pick(e.clientX,e.clientY));
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag && !drag.moved){
      const key=pick(e.clientX,e.clientY);
      answer(key);
      if(key&&activity.explained(key))popup.hidden=true;
    }
    drag=null;
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;dismiss()});
  canvas.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')dismiss()});
  controls.addEventListener('change',()=>{activeView=null;dismiss();draw()});
  function zoom(factor){
    activeView=null;
    camera.zoom=THREE.MathUtils.clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom);
    camera.updateProjectionMatrix();
    controls.update();draw();
  }
  byId('plus').onclick=()=>zoom(1.5);
  byId('minus').onclick=()=>zoom(1/1.5);
  byId('home').onclick=()=>go(null);
  canvas.onkeydown=e=>{
    if(e.key==='Home') go(null);
    else if(e.key==='+'||e.key==='=')zoom(1.5);
    else if(e.key==='-')zoom(1/1.5);
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      const orbit=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')orbit.theta+=e.key==='ArrowLeft'?-.2:.2;
      else orbit.phi=THREE.MathUtils.clamp(orbit.phi+(e.key==='ArrowUp'?-.2:.2),.01,Math.PI-.01);
      camera.position.setFromSpherical(orbit).add(controls.target);
      controls.update();
    }else return;
    e.preventDefault();
  };
  new ResizeObserver(resize).observe(stage);
  function release(objects){
    for(const mesh of objects){
      scene.remove(mesh);
      if(!wheatParts[mesh.name]){mesh.geometry.dispose();mesh.material.dispose()}
    }
  }

  function clear(){
    dismiss();
    release(meshes.splice(0));
    activeView=null;
    buttons.clear();
    byId('parts').replaceChildren();
  }
  function drawPlant(id,phase,wheat){
    const model=wheat?{parts:wheatParts,overview:wheatView}:specimen(id,phase);
    const objects=wheat??model.meshes;
    parts=model.parts;overview=model.overview;
    // Look down into the cut okra and across the sweet potato's spreading leaves.
    if(id==='okra')overview.direction=[.17,.98,1];
    if(id==='sweetpotato')overview.direction=[.24,.66,1];
    if(id==='flax'&&parts.花瓣)overview.direction=[.14,.71,1];
    buildButtons();
    meshes.push(...objects);scene.add(...objects);
    if(!gl)renderer=softwareView(canvas,meshes);
    canvas.hidden=false;
    go(null);
    return {parts,backend:gl?'webgl':'cpu'};
  }
  return {clear,drawPlant,reset:()=>{if(meshes.length)go(null)}};
}
