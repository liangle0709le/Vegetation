import {loadPlant} from './matureWheat.js';
import {modelDialog} from './modelDialog.js';
import {plantHunt,hasPair} from './plantHunt.js';
import {plantTasks} from './plantTasks.js';
let activity;
import {showFieldCheck} from './fieldChecks.js';
import {seedlingStage} from './seedlingRefs.js';
import {criterion} from './criteria.js';
import {schedules} from './stages.js';
import {crops} from './catalog.js';
import {mountQuiz} from './quizAtlas.js';
import {directory} from './library.js';
const byId = id => document.getElementById(id);
const stage = byId('stage'), canvas = byId('wheat'), popup = byId('tip');
const view = byId('view'), dock = byId('dock'), slot = byId('dockSlot');
const notice = byId('loading');
slot.append(dock);
const shapeRef=document.createElement('a');
shapeRef.id='shapeRef';
shapeRef.target='_blank';
shapeRef.rel='noopener noreferrer';
shapeRef.hidden=true;
const checkBox=document.createElement('details');
checkBox.id='cerealCheck';
byId('phaseSource').after(' ',shapeRef,checkBox);
// On small canvases put the explanation below the model and keep the target visible.
function placeTip(){
  const parent=stage.clientWidth>=435?stage:document.body.classList.contains('expanded')?view:dock;
  if(popup.parentNode===parent)return;
  if(parent===view)stage.after(popup);
  else parent.prepend(popup);
}
new ResizeObserver(placeTip).observe(stage);
placeTip();

const lightbox = byId('lightbox');
byId('photo').onclick = () => {
  lightbox.querySelector('img').src = document.querySelector('#photo img').src;
  lightbox.showModal();
};
lightbox.onclick = e => {if(!e.target.closest('a')) lightbox.close()};
const expand = byId('expand'), expandIcon = expand.innerHTML;
modelDialog(view,stage,expand,big=>{
  (big ? view : slot).append(dock);
  activity.place();placeTip();
  expand.innerHTML = big ? '收起 ×' : expandIcon;
});

// Keep photographs, directory, stage descriptions and citations usable even
// on a network where the WebGL modules cannot be downloaded.
function mount(){
  let version=0,renderer,ready,mature;
  const retry=byId('retryModel'),poster=byId('poster');
  const reading=byId('stageReading'),nextReading=byId('nextReading');
  const load=()=>ready??=import('./plantRenderer.js').then(m=>renderer=m.createRenderer(activity));
  const slider=byId('phase');
  const lastPhase=new Map();
  const from=new URLSearchParams(location.search).get('from');
  if(/^[012]-(?:[01]?\d|2[0-3])(?:-[0-3])?$/.test(from))byId('termsPage').hash=from;
  let crop,phase,steps,stops;
  function change(i){
    if(phase===i)return;
    phase=i;
    lastPhase.set(crop,i);
    show(crop);
  }
  slider.oninput=()=>change(Number(slider.value));
  activity=plantHunt(change,()=>renderer?.reset());
  let hideGuide;
  const inspect=directory((id,requestedStage)=>{
    const plan=schedules[id];
    // Two field links can differ only by hash. A directory click, on the
    // other hand, must restore the student's last stage for that species.
    const start=plan.stages.findIndex(s=>s.key===requestedStage);
    if(start>=0)lastPhase.set(id,start);
    crop=id;
    steps=plan.stages;
    const kind=new URLSearchParams(location.search).get('find');
    const guided=kind==='1';
    phase=lastPhase.get(id)??(kind==='pollen'&&hasPair(id)?steps.findIndex(s=>s.key==='flower'):guided?steps.findIndex(s=>s.key===plantTasks[id][0][0]):plan.initial);
    lastPhase.set(id,phase);
    slider.max=steps.length-1;
    slider.setAttribute('aria-label',crops[id].name+'生育期');
    stops=steps.map(({label},i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=label;
      b.onclick=()=>change(i);
      return b;
    });
    byId('stops').replaceChildren(...stops);
    show(id);
  });
  hideGuide=mountQuiz(()=>crop,inspect);
  async function show(id){
    hideGuide?.();
    const {label,note,key}=steps[phase];
    slider.value=phase;
    slider.setAttribute('aria-valuetext',label+'，'+note);
    slider.style.setProperty('--progress',phase/(steps.length-1)*100+'%');
    const seedling=seedlingStage(id,phase);
    byId('phaseInfo').textContent=seedling?note+'。'+seedling.look:label+' · '+note;
    shapeRef.hidden=!seedling;
    if(seedling){
      shapeRef.href=seedling.url;
      shapeRef.textContent='形态资料 ↗';
      shapeRef.title=seedling.credit;
    }else shapeRef.removeAttribute('href');
    canvas.setAttribute('aria-label',crops[id].name+' · '+label+'三维模型。方向键旋转，加减键缩放，Home 恢复全貌。按 Tab 可选择部位。');
    stops.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)));
    const ticket=++version;
    const wheat=id==='wheat'&&key==='full';
    renderer?.clear();
    stage.classList.toggle('wheat',wheat);
    stage.setAttribute('aria-busy','true');
    delete canvas.dataset.ready;
    delete canvas.dataset.crop;
    delete canvas.dataset.phase;
    canvas.hidden=true;
    poster.hidden=retry.hidden=true;
    // Show an adjacent milestone from the same cited schedule while 3D is unavailable.
    const forward=phase+1<steps.length;
    const target=phase+(forward?1:-1),adjacent=steps[target];
    reading.querySelector('small').textContent=forward?'下一阶段':'上一阶段';
    reading.querySelector('strong').textContent=adjacent.label;
    reading.querySelector('p').textContent=adjacent.note;
    nextReading.textContent='查看'+adjacent.label;
    nextReading.onclick=()=>change(target);
    reading.hidden=false;
    byId('plantFind').disabled=byId('pollenFind').disabled=true;
    document.querySelector('.tools').hidden=true;
    document.querySelector('.hint').hidden=true;
    notice.textContent='正在载入'+crops[id].name+'模型…';
    notice.hidden=false;
    const source=byId('phaseSource'),ref=criterion(id,phase);
    showFieldCheck(checkBox,ref);
    source.href=ref.url;source.title=ref.section+' · '+ref.citation;
    source.textContent=ref.citation+' ↗';
    activity.wait();
    try{
      // Start the specimen transport alongside Three. Only mature wheat needs
      // this file. Share one promise across rapid stage changes and drop failures.
      const [view,meshes]=await Promise.all([
        load(),
        wheat?(mature??=loadPlant().catch(error=>{mature=null;throw error})):null
      ]);
      if(ticket!==version)return;
      const result=view.drawPlant(id,phase,meshes);
      if(ticket!==version||!result)return;
      activity.bind(id,phase,result.parts);
      reading.hidden=notice.hidden=true;
      document.querySelector('.tools').hidden=false;
      document.querySelector('.hint').hidden=false;
      canvas.dataset.ready=result.backend;
      canvas.dataset.crop=id;
      canvas.dataset.phase=label;
      byId('plantFind').disabled=byId('pollenFind').disabled=false;
    }catch(error){
      if(ticket!==version)return;
      console.warn('Crop model unavailable',error);
      canvas.hidden=true;
      if(wheat){
        poster.onerror=()=>{
          if(ticket===version){poster.hidden=true;reading.hidden=false}
        };
        reading.hidden=true;
        poster.src=poster.dataset.src;poster.hidden=false;
      }
      notice.textContent='模型暂未载入。仍可查看照片和生育期。';
      retry.hidden=false;
      retry.onclick=()=>{
        if(renderer&&!/module|import|chunk/i.test(error.message)){
          show(id);return;
        }
        // Browsers cache rejected module imports. Reopen at the same stage.
        const next=new URL(location.href);
        next.searchParams.set('stage',key);
        next.hash=id;
        history.replaceState(null,'',next);
        location.reload();
      };
    }finally{
      if(ticket===version)stage.setAttribute('aria-busy','false');
    }
  }
}
mount();

document.getElementById('how').onclick=()=>import('../guide.js').then(m=>m.openGuide('atlas'));
