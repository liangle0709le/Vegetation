import * as T from 'three';
import {specimen} from '../atlas/plants.js';
import {emergence,apsimRef as doc,emergenceTarget} from './data.js';
import {criterion} from '../atlas/criteria.js';
import {softwareView} from '../atlas/software.js';
import {loadPlant} from '../atlas/matureWheat.js';
import {link} from './common.js';

const letters='ABCD';
import {fieldGrid} from './fieldGrid.js';
export {fieldGrid};
const cutaway=(id,index)=>['peanut','potato','carrot','radish'].includes(id)
 ||(id==='lily'&&index===0)||(id==='daffodil'&&index<=1);
const grains=new Set(['wheat','maize','rice','sorghum']);
const trees=new Set(['apple','pear','plum','cherry','peach','citrus','lemon','persimmon','grape']);
const matureKey='wheat:6';
function release(parts){
 for(const m of parts){m.geometry.dispose();m.material.dispose()}
}

export function createBeds(root,example=null,{wheatMarker=false,onSamples,profile,single=false,unit=single?'组':'田',detailOnFocus=false}={}){
 const beds=[...root.querySelectorAll('.beds button')];
 const off=document.createElement('canvas'),gl=off.getContext('webgl2',{antialias:true,alpha:true});
 const renderer=gl?new T.WebGLRenderer({canvas:off,context:gl,alpha:true,antialias:true}):null;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,4.15,-4.15,.1,100);
 const sun=new T.DirectionalLight(0xfff2ce,2);sun.position.set(4,9,5);
 scene.add(sun,new T.HemisphereLight(0xffffff,0xf1dabb,1.85));
 const models=new Map(),anchors=new WeakMap();
 function block(w,h,d,color,y,z){
   const g=new T.BoxGeometry(w,h,d),c=new T.Color(color);
   const rgb=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
   g.setAttribute('color',new T.BufferAttribute(rgb,3));
   const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true}));
   m.position.set(0,y,z);return m;
 }
 const base=block(9,.62,6,0x855030,-.46,0);
 const soil=[base,...Array.from({length:5},(_,i)=>block(8.95,.28,1.08,i%2?0xa46e41:0xb57c4d,-.12,i*1.2-2.4))];
 const pool=[base,block(8.95,.28,5.95,0x417f89,-.12,0)];
 const raft=[block(9,.5,6,0x347582,-.35,0),block(9,.17,5.96,0xc7dad1,-.06,0)];
 const section=[block(9,3.28,2,0x633d2c,-1.7,-2.3),block(9,.17,2,0xae7649,-.07,-2.3)];
 let angle=.32,focus=-1,values=[],dead=false,last=[],frame=0;
 const pending=new Set(),failed=new Set(),fullKey=matureKey+':detail';
 function cache(key,parts,detail){
   const box=new T.Box3();
   for(const m of parts)box.expandByObject(m);
   models.set(key,{parts,detail,extent:box.getSize(new T.Vector3()),y:box.min.y});
   if(models.size>8){
     const oldest=models.keys().next().value;
     release(models.get(oldest).parts);models.delete(oldest);
   }
 }
 // Use the atlas-derived field mesh in the grid. When the student opens
 // one mature wheat bed, keep it visible while the original model arrives.
 async function mature(key){
   if(pending.has(key)||failed.has(key))return;
   pending.add(key);
   try{
     const meshes=await loadPlant(key===matureKey&&(wheatMarker||detailOnFocus));
     if(dead){release(meshes);return}
     cache(key,meshes);
   }catch{failed.add(key)}
   finally{
     pending.delete(key);
     if(!dead){last=[];paint()}
   }
 }
 function wheatStatus(){
   const el=root.querySelector('#farmError');
   if(!el)return;
   const show=values.some((v,i)=>(focus<0||focus===i)&&v.id==='wheat'&&v.index===6);
   const fine=detailOnFocus&&(focus>=0||failed.has(matureKey)||(!models.has(matureKey)&&models.has(fullKey)));
   const target=fine?fullKey:matureKey;
   const ready=models.has(target);
   const blocked=failed.has(target);
   const text=!show||ready?'':fine&&models.has(matureKey)?
     (blocked?'精细模型暂不可用，保留田间模型。':'正在加载精细模型…'):
     (blocked?'成熟模型暂时无法加载。':'正在加载成熟模型…');
   if(el.dataset.wheatStatus===text)return;
   el.dataset.wheatStatus=text;el.textContent=text;
   if(text&&blocked){
     const retry=document.createElement('button');retry.textContent='重试';
     retry.onclick=()=>{failed.clear();last=[];paint()};
     el.append(retry);
   }
 }
 // Two markers on each trial bench. The flower model records an event,
 // so there is no guessed pre-flowering or post-flowering morphology.
 const markers=[];
 // A sowing symbol records an operation without guessing emergence dates.
 let dot;
 function markSowing(objects){
   if(!dot){
     const g=new T.SphereGeometry(.185,12,8),rgb=new Float32Array(g.attributes.position.count*3);
     const gold=new T.Color(0xffcf51);
     for(let i=0;i<rgb.length;i+=3)gold.toArray(rgb,i);
     g.setAttribute('color',new T.BufferAttribute(rgb,3));
     dot=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true}));
   }
   for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
     const mark=dot.clone();mark.position.set(i*1.64,.175,j*1.65);objects.push(mark);
   }
 }
 function render(canvas,id,index,big,caseId,face,hill,cm,variant,widths,paddy,bloomCount,stand,limit,layer,ceiling,gauge,crown){
   const baseKey=id+':'+index+(caseId?':'+caseId:'')+(variant?':'+variant:''),cut=variant?.startsWith('cutting-')&&stand==null||variant!=='canopy'&&!variant?.startsWith('seed-')&&cutaway(id,index),grain=grains.has(id),tree=trees.has(id);
   const zoomWheat=detailOnFocus&&baseKey===matureKey&&(big||failed.has(matureKey));
   if(zoomWheat&&!models.has(fullKey))mature(fullKey);
   // A slow field download must never erase a specimen already visible in close-up.
   const reuseFull=baseKey===matureKey&&models.has(fullKey)&&(zoomWheat||!models.has(matureKey));
   const key=reuseFull?fullKey:baseKey;
   const w=big?900:480,h=Math.round(w*.69);
   const points=[];
   const objects=[...(limit?profile.parts(limit,layer):widths?raft:cut?section:id==='lotus'||(id==='rice'&&paddy)?pool:soil)];
   if(variant==='sowing')markSowing(objects);
   if(bloomCount!=null){
     if(!markers.length)for(const side of [-1,1]){
       const pad=block(3.4,.18,3.4,0xd7bb85,.11,0);
       pad.position.x=side*2.1;markers.push(pad);
     }
     objects.push(...markers);
   }
   if(!models.has(key)&&index>=0){
     if(key===matureKey)mature(key);
     else if(caseId&&example){
       const detail=example(caseId);
       cache(key,detail.meshes,detail);
     }else cache(key,specimen(id,index,true,null,variant).meshes);
   }
   const detail=face&&face!=='all'&&models.get(key)?.detail;
   cam.zoom=1;
   if(detail){
     objects.length=0;
     const fruit=face==='fruit';
     const part=fruit?detail.meshes.find(m=>m.name==='果实'):detail.part;
     const target=part.geometry.boundingBox.getCenter(new T.Vector3());
     const span=part.geometry.boundingBox.getSize(new T.Vector3());
     const normal=fruit?new T.Vector3(0,-1,.12).normalize():detail.normal.clone();
     if(face==='back')normal.negate();
     normal.applyAxisAngle(new T.Vector3(0,1,0),angle-.32);
     cam.zoom=6.25/Math.max(span.x,span.y,span.z);
     cam.position.copy(target).addScaledVector(normal,20);cam.lookAt(target);
     objects.push(part);
     if(!fruit)objects.push(...detail.extra);
   }else if(models.has(key)){
     const model=models.get(key);
     models.delete(key);models.set(key,model);
     const {parts,extent,y}=model;
     const closeView=/^(fruit|vine|shoot|plumbud|plumset)-/.test(variant);
     const one=closeView||single||face==='cotyledons'||face==='thickness';
     const columns=ceiling&&['lettuce','strawberry','pea','cucumber','carrot','potato','radish'].includes(id)?2:one?1:limit?3:stand?8:hill?(hill===2?2:hill/2):cut?2:grain?5:tree?2:3;
     const rows=ceiling&&['lettuce','strawberry','pea','cucumber','carrot','potato','radish'].includes(id)?1:one?1:limit?2:stand?5:hill?(hill===2?1:2):cut?1:grain?3:2;
     // Illustration spacing only. Keep underground organs in front of the soil profile.
     const size=limit?2.65:index===0?(cut?2.4:tree?3:1.55):index===1?(cut||tree?3.9:2.8):cut?5.45:4.05;
     // Same world height per centimetre in every historical plot.
     // Each student's group tracks one plant. Fit each shape independently.
     const standardScale=variant?.startsWith('cutting-')&&cut?1:closeView?(variant.startsWith('vine-')?1:variant.startsWith('fruit-')?.54:.74):crown!=null?.12*cm/extent.y:stand!=null?Math.min(2.5/extent.y,1.25/Math.max(extent.x,extent.z)):one?Math.min((cut?5.4:5.0)/extent.y,5.6/Math.max(extent.x,extent.z)):cm!=null?(4.05*cm/(ceiling??(id==='zinnia'?30:200)))/extent.y:Math.min(size/extent.y,(cut?4.2:tree?3.9:grain?2.2:2.9)/Math.max(extent.x,extent.z));
     for(let j=0;j<rows;j++)for(let k=0;k<columns;k++){
       if(bloomCount!=null&&k>=bloomCount)continue;
       // A permutation of the 40 positions spreads the symbols across equal areas.
       if(stand!=null&&((j*columns+k)*17+5)%40>=stand)continue;
       // Three L and three R samples, with a shared horizontal scale.
       // The raft and sample positions are schematic, not planting distances.
       const scale=bloomCount!=null?Math.min(4.9/extent.y,3.6/Math.max(extent.x,extent.z)):widths?widths[j*columns+k]*.072/Math.max(extent.x,extent.z):standardScale;
       const turn=widths?0:cut?angle-.32:grain?k*1.76+j*2.6:.32*Math.sin(k*5+j*4);
       const x=(k-(columns-1)/2)*(ceiling&&columns===2?4.1:limit?2.65:stand?1.06:bloomCount!=null?4.2:hill?1.38:cut?4.3:tree?4:grain?1.65:2.9);
       const z=hill?(j-(rows-1)/2)*1.35:cut?.64:(j-(rows-1)/2)*(limit?1.88:stand?1.05:grain?1.88:2.75);
       const level=bloomCount!=null ? .21-y*scale : cut?(id==='potato'&&index===0?-1.42:id==='daffodil'&&index===1?5.6*scale:0):.03-y*scale;
       if(widths&&big&&onSamples)points.push(new T.Vector3(x,.03+extent.y*scale*.5,z));
       for(const m of parts){
         const clone=m.clone();
         if(crown!=null){
           const horizontal=.12*crown/Math.max(extent.x,extent.z);
           clone.scale.set(horizontal,scale,horizontal);
         }else clone.scale.multiplyScalar(scale);
         if(caseId){
           const axis=new T.Vector3(0,1,0);
           clone.position.multiplyScalar(scale).applyAxisAngle(axis,turn);
           clone.rotateOnWorldAxis(axis,turn);
         }else clone.rotation.y+=turn;
         clone.position.add(new T.Vector3(x,level,z));objects.push(clone);
       }
     }
   }
   const rulers=[];
   if(gauge!=null){
     const height=(cut?3.15:4.15)*gauge;
     for(const [h,color,z] of [[cut?3.15:4.15,0xf5efcc,-2.75],[height,0x34bd82,-2.63]]){
       if(!h)continue;
       const ruler=block(.50,h,.12,color,h/2,z);
       ruler.position.x=4.38;rulers.push(ruler);
     }
     objects.push(...rulers);
   }
   scene.add(...objects);
   cam.updateProjectionMatrix();
   if(face==='blossom'&&tree&&single){
     // Frame the visible floral organs, keeping the same atlas geometry.
     const bounds=new T.Box3();
     for(const mesh of objects)if(['花蕾','花瓣','花萼','花药','雄蕊','雌蕊'].includes(mesh.name))bounds.expandByObject(mesh);
     if(bounds.isEmpty())throw Error('No blossom parts in '+key);
     const target=bounds.getCenter(new T.Vector3()),span=bounds.getSize(new T.Vector3());
     cam.position.set(20*Math.sin(angle-.32),1.8,20*Math.cos(angle-.32)).add(target);
     cam.lookAt(target);cam.zoom=Math.min(9.3/span.x,5.7/span.y,5.7/span.z);cam.updateProjectionMatrix();
   }
   else if(limit){
     cam.position.set(20*Math.sin(angle),3.5,20*Math.cos(angle));
     cam.lookAt(0,-.36,0);cam.zoom=.9;cam.updateProjectionMatrix();
   }
   else if(!detail&&cut){cam.position.set(0,4,20);cam.lookAt(0,0,0)}
   else if(widths&&big&&onSamples){
     cam.position.set(20*Math.sin(angle),21,20*Math.cos(angle));cam.lookAt(0,.42,0);
     cam.zoom=.9;cam.updateProjectionMatrix();cam.updateMatrixWorld();
     anchors.set(canvas,points.map(v=>{
       v.project(cam);return [(v.x+1)/2,(1-v.y)/2];
     }));
   }
   else if(face==='cotyledons'||face==='thickness'){
     const elevation=face==='thickness'?5:24;
     cam.position.set(20*Math.sin(angle),elevation,20*Math.cos(angle));cam.lookAt(0,1.58,0);
   }
   else if(!detail){cam.position.set(20*Math.sin(angle),12,20*Math.cos(angle));cam.lookAt(0,bloomCount!=null?2.15:1.58,0)}
   const r=renderer||softwareView(off,objects);
   r.setSize(w,h,false);r.render(scene,cam);
   canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(off,0,0,w,h);
   scene.remove(...objects);
   if(hill)canvas.dataset.stand=hill;
   release(rulers);
   canvas.dataset.model=key===matureKey&&!models.has(key)?'loading':baseKey;
   if(baseKey===matureKey&&models.has(key))canvas.dataset.precision=key===fullKey||(!wheatMarker&&!detailOnFocus)?'full':'field';
   else delete canvas.dataset.precision;
 }
 function paint(){
   if(dead)return;
   const drawn=new Map();
   beds.forEach((b,i)=>{
     b.hidden=focus>=0&&i!==focus;
     if(b.hidden||!values[i])return;
     const {id,index,label,caseId,face,hill,cm,variant,widths,paddy,bloomCount,stand,limit,layer,ceiling,gauge,crown}=values[i];
     const key=[id,index,angle,focus,caseId,face,hill,cm,variant,widths,paddy,bloomCount,stand,limit,layer,ceiling,gauge,crown].join('/');
     b.querySelector('span').textContent=letters[i]+' '+unit+' · '+label+(variant?.startsWith('cutting-')?(stand==null?' · 根系':''):variant?.startsWith('plum')?'':variant?.startsWith('shoot-')?(id==='plum'?' · 枝条':' · 新梢'):variant==='canopy'||variant?.startsWith('seed-')||single&&(index<0||face==='blossom')?'':cutaway(id,index)?' · 剖面':trees.has(id)?' · 果枝':'');
     const canvas=b.querySelector('canvas');
     if(bloomCount!=null)canvas.dataset.bloom=bloomCount;
     if(limit){canvas.dataset.limit=limit;canvas.dataset.layer=layer}
     else{delete canvas.dataset.limit;delete canvas.dataset.layer}
     if(crown!=null)canvas.dataset.crown=crown;else delete canvas.dataset.crown;
     if(stand!=null)canvas.dataset.symbols=stand;else delete canvas.dataset.symbols;
     if(widths)canvas.dataset.widths=widths.join(',');
     else delete canvas.dataset.widths;
     if(cm!=null)canvas.dataset.cm=cm;
     else delete canvas.dataset.cm;
     const same=drawn.get(key);
     if(last[i]!==key){
       if(same){
         canvas.width=same.width;canvas.height=same.height;
         canvas.getContext('2d').drawImage(same,0,0);
         canvas.dataset.model=same.dataset.model;
         if(same.dataset.precision)canvas.dataset.precision=same.dataset.precision;
         else delete canvas.dataset.precision;
       }else render(canvas,id,index,focus===i,caseId,face,hill,cm,variant,widths,paddy,bloomCount,stand,limit,layer,ceiling,gauge,crown);
       last[i]=key;
     }
     drawn.set(key,canvas);
   });
   wheatStatus();
   if(onSamples)onSamples(focus,focus<0?[]:anchors.get(beds[focus].querySelector('canvas'))||[]);
 }
 beds.forEach((b,i)=>{
   let start,dragged;
   b.onpointerdown=e=>{start=[e.clientX,angle];dragged=false;b.setPointerCapture(e.pointerId)};
   b.onpointermove=e=>{if(start&&Math.abs(e.clientX-start[0])>5){
     dragged=true;angle=start[1]+(e.clientX-start[0])*.012;
     if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()});
   }};
   b.onpointerup=b.onpointercancel=()=>start=null;
   b.onclick=e=>{if(!dragged||!e.detail){focus=focus===i?-1:i;paint()}};
 });
 root.querySelector('#allFarm').onclick=()=>{focus=-1;angle=.32;paint()};
 return {focus(i){focus=i;paint()},update(v,resetFocus=false){if(resetFocus)focus=-1;values=v;paint()},dispose(){
   dead=true;cancelAnimationFrame(frame);
   for(const {parts} of models.values())release(parts);
   if(dot)release([dot]);profile?.dispose();
   release([...soil,pool[1],...section,...raft,...markers]);models.clear();renderer?.dispose();renderer?.forceContextLoss();
 }};
}

export function farm(root,pause=()=>{}){
 
 root.innerHTML=`<div id="farmTime"><input type="range" aria-label="田块时间"><b></b></div>${fieldGrid}
 <div class="actions"><button id="syncFarm">跟随播期</button><button id="demoFarm">看七个阶段</button><button id="allFarm">四田全景</button><a href="#plots-wheat">分田对照 →</a></div>
 <div id="demoStage"><input type="range" min="0" max="6" value="0" aria-label="形态演示阶段"><b></b></div>
 <p class="muted" id="farmNote"></p><small id="farmError"></small>`;
 const view=createBeds(root),el=s=>root.querySelector(s);
 const range=el('#demoStage input'),time=el('#farmTime input');
 let demo=false,values=[],dead=false;
 function mirror(){
   const seek=document.getElementById('seek');
   el('#farmTime').hidden=document.getElementById('results').hidden||demo;
   time.max=seek.max;time.value=seek.value;el('#farmTime b').textContent=document.getElementById('current').textContent;
 }
 function paint(){
   mirror();
   el('#demoStage').hidden=!demo;
   el('#demoFarm').setAttribute('aria-pressed',demo);
   el('#syncFarm').setAttribute('aria-pressed',!demo);
   const stage=criterion('wheat',+range.value);
   el('#demoStage b').textContent=stage.label;
   const waiting=document.getElementById('results').hidden;
   const note=el('#farmNote');
   const key=demo?'stage'+range.value:waiting?'waiting':'timeline';
   if(note.dataset.state!==key){
    note.dataset.state=key;
    note.innerHTML=demo?stage.note+' · '+link(stage.url,stage.citation)+'　形态演示与气温日期分开。':
    waiting?'先做预测，再查看各田出苗推演。':`出苗推演 · 麦苗只表示已达到估算的出苗条件，之后的阶段请看形态演示。
    <details><summary>怎样估算出苗？</summary>参照 ${link(doc+'#page=6','APSIM-Wheat 第 6 页，式 7')} 的例子，假设水分充足、播种当天萌发、播深 40 毫米。出苗需要 40 ＋ 1.5 × 40 ＝ ${emergenceTarget} ℃·天。
    按 ${link(doc+'#page=5','第 5 页，式 4')} 另算热量，用南京日均气温近似冠部日均温。下方曲线的基温为 3.1 ℃，不能直接套用这个数值。这里只演示公式，不能代替田间观察。${link(criterion('wheat',0).url,'出苗形态')}</details>`;
   }
   view.update(values.map(v=>{
     const reached=v&&emergence(v.at-v.count+1,v.at);
     return {id:'wheat',index:demo?+range.value:reached?0:-1,label:demo?stage.label:waiting?'待预测':!v?'未播':reached?'已达出苗条件 · 推演':'已播 · 待出苗'};
   }));
 }
 el('#syncFarm').onclick=()=>{demo=false;paint()};
 el('#demoFarm').onclick=()=>{pause();demo=true;paint()};
 range.oninput=paint;
 time.oninput=()=>{const seek=document.getElementById('seek');seek.value=time.value;seek.dispatchEvent(new Event('input'))};
 return {update(v){values=v;paint();queueMicrotask(()=>{if(!dead)mirror()})},dispose(){dead=true;view.dispose()}};
}
