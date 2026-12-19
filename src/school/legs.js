import {by,mount,link,quiz,picks,bindChoices,formText} from './common.js';
import {draft,makeDraft,notebook,showNote,addEvidence} from './observation.js';
import {references} from './healthData.js';
import {legsSource,miteSource,groupInfo,whiteflyDevelopment} from '../atlas/animalGroups.js';
import {legView} from './legView.js';
import './health.css';

const samples=['aphid','mite','fly','larva'];
const titles=['无翅蚜虫','叶螨成体','粉虱','叶螨幼体'];
const pairNames=['第一对','第二对','第三对','第四对'];
const guides={
  '躯体':'留意身体两侧的足。','腹部':'在胸部后面。','头部':'找找触角和眼。','胸部':'三对足都连在这里。','口器区':'在身体前端，不是足。',
  '体侧斑':'有些叶螨的身体两侧可见斑块。','眼点':'注意头端附近的红色小点。','复眼':'位于头部两侧。','触角':'头上有一对，不要算成足。','腹管':'在腹部后方，是辨认许多蚜虫的线索。','翅':'放大看看几片翅是怎样叠在一起的。'
};
export function legs(initial){
 const d=draft('health')||makeDraft('health',{item:0,correct:[]});
 const observed=new Set();
 let i=Math.max(0,samples.indexOf(initial)),revealed=false;
 mount('home',`<div class="lead"><a href="#health">← 病虫害观察</a>　<a href="#ladybird">七星瓢虫 →</a>
  <h1>它有几对足？</h1><p>从身体两侧找出成对的足。别把触角和翅算进去。</p></div>
  <section class="paper scout legStudy">
   <div>
    <div class="scope"><canvas id="specimenLegs" tabindex="0" role="img" aria-label="小动物三维模型，用方向键旋转，Home 键复位，空格逐个查看部位"></canvas><span id="partLabel"></span></div>
    <div class="actions"><button id="topLegs">看背面</button><button id="bellyLegs">看腹面</button>
     <label class="lensZoom">放大<input id="legsZoom" type="range" min="1" max="2" value="1" step=".1" aria-label="放大小动物"></label></div>
    <p class="guide" id="whatPart" role="status"></p>
    <small>拖动旋转，悬停、点按或按空格查看部位。模型分别放大，不能比较实际大小。</small>
   </div>
   <div class="challenge">
    <div class="chips" id="animalTabs">${picks(['样本 A','样本 B','样本 C','样本 D'],i,'animal')}</div>
    <h2>左右配成一对</h2>
    <p>转到腹面，从身体的前端往后数。</p>
    <div id="legAnswers" class="chips">${picks(['两对','三对','四对'],-1,'answer')}</div>
    <p id="checkLegs" role="status"></p>
    <div id="counted" hidden>
      <div id="legPairs" class="chips"></div>
      <h2 id="legName"></h2><p id="legFact"></p>
      <div id="exploreParts" class="chips"></div>
      <div id="flyCompare" hidden>
       <div class="check" id="flyQuiz"></div>
       <p id="flyReading" hidden></p>
      </div>
      <div id="miteCompare" hidden>
       <div class="row"><strong id="pairScore"></strong><button id="switchStage"></button></div>
       <div id="pairQuiz" hidden>
        <p><strong>叶螨的腹面</strong> · 对照两侧的足</p>
        <div class="miteStages">
         <figure><canvas id="youngMite" role="img" aria-label="样本 D，叶螨刚孵出时有三对足"></canvas><figcaption>D · 初孵幼螨</figcaption></figure>
         <figure><canvas id="adultMite" role="img" aria-label="样本 B，叶螨成体有四对足"></canvas><figcaption>B · 成螨</figcaption></figure>
        </div>
        <div id="countAlong" class="chips" aria-label="对照足的位置"></div>
        <span id="compareTip" role="status"></span>
        <p>只数到三对足，就能断定它是昆虫吗？</p>
        <div class="chips">${picks(['能','不能'],-1,'infer')}</div>
        <p id="pairReason" role="status"></p>
       </div>
      </div>
      <div class="actions"><button id="legEvidence" class="primary">记下证据 ＋</button><a id="backToLeaf">回到叶背 →</a></div>
      <span id="legSaved" role="status"></span>
    </div>
    <details class="legSources"><summary>资料来源</summary><div id="legRefs"></div></details>
   </div>
  </section>
  <details class="paper" id="journal"><summary>写观察记录</summary>
   ${formText('我的猜想','guess',d.guess,'叶片上的小动物都是昆虫吗？',1)}
   ${notebook()}</details>`,'数一数足');
 const view=legView(by('specimenLegs'),(name)=>{
   const leg=name.startsWith('足'),all=name==='全部足';
   const label=all?'全部足':leg?pairNames[+name.slice(1)-1]+'足':name;
   by('partLabel').textContent=label||'样本 '+'ABCD'[i];
   by('whatPart').textContent=all?'所有足已高亮。试着逐对核对。':leg?'两侧同一位置的足会一起亮起。':name?label+' · '+guides[name]:'点一下模型，找找哪些是足。';
   document.querySelectorAll('[data-hilight]').forEach(b=>b.setAttribute('aria-pressed',String(name===b.dataset.hilight)));
 });
 const pairViews=[];
 function compareMites(){
  if(pairViews.length)return;
  for(const [canvas,id] of [['youngMite','larva'],['adultMite','mite']]){
   const v=legView(by(canvas),()=>{},undefined,true);
   pairViews.push(v);v.load(id);v.face(true);
  }
  const options=by('countAlong');
  function mark(index){
   const key=index===4?'全部足':'足'+(index+1);
   pairViews[0].highlight(index===3?'':key);
   pairViews[1].highlight(key);
   [...options.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)));
   by('compareTip').textContent=index===3?'从前往后数，只有成螨能数到第四对。':index===4?'两个模型分别放大，只比较足数。':'从前往后数，两边都能找到'+pairNames[index]+'足。';
  }
  [...pairNames,'全看'].forEach((text,index)=>{
   const b=document.createElement('button');b.textContent=text;b.onclick=()=>mark(index);options.append(b);
  });
  mark(4);
 }
 function resetZoom(back){by('legsZoom').value=1;view.face(back)}
 function draw(){
  const id=samples[i],larva=id==='larva',mite=larva||id==='mite',refId=mite?'mite':id;
  const count=id==='mite'?4:3;
  const note=larva?'它属于蛛形纲。':mite?'它属于蛛形纲。还可以观察体侧斑和眼点。':
    id==='aphid'?'它是昆虫。腹部后方的一对小管叫腹管，头上的一对细长结构是触角。':
    '它是昆虫。成虫的两对白翅常遮住了身体，翻到腹面才能看清足。';
  const conclusion=(larva?'以叶螨为例，刚孵出的幼螨':titles[i]+(mite?'':'成体'))+'有'+(count===4?'四':'三')+'对足。'+note;
  const comparison='以叶螨为例，刚孵出的幼螨有三对足，成螨有四对足。它们都属于蛛形纲。只凭三对足不能判定是昆虫。';
  let compared=false,readFly=false;
  by('flyCompare').hidden=id!=='fly';
  by('flyReading').hidden=true;
  if(id==='fly'){
   quiz(by('flyQuiz'),'只看粉虱成虫的白翅，能知道它经历过真正的蛹期吗？',
     ['能','不能'],1,'对。白翅是成虫的特征。查资料才能知道它是怎样长大的。','再想想。模型里能看到它小时候的样子吗？',
     {onAnswer:k=>{
       readFly=k===1;
       by('flyReading').hidden=!readFly;
       by('flyReading').textContent='查资料 · '+whiteflyDevelopment.description;
     }});
  }
  by('miteCompare').hidden=!mite;
  by('pairQuiz').hidden=true;
  by('pairReason').textContent='';
  const infer=by('pairQuiz').querySelectorAll('button');
  infer.forEach(b=>b.setAttribute('aria-pressed','false'));
  bindChoices(by('pairQuiz'),'infer',j=>{
    compared=j===1;
    infer.forEach((b,k)=>b.setAttribute('aria-pressed',String(j===k)));
    by('pairReason').textContent=compared?comparison:'再看样本 D。它有三对足，属于哪一纲？';
  });
  by('switchStage').textContent=larva?'对照样本 B':'对照样本 D';
  by('switchStage').onclick=()=>select(larva?1:3);
  by('animalTabs').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  revealed=false;by('counted').hidden=true;by('legSaved').textContent=by('checkLegs').textContent='';
  const answers=by('legAnswers');
  answers.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed','false');b.disabled=false});
  const button=(key,label)=>`<button data-hilight="${key}">${label}</button>`;
  by('legPairs').innerHTML=pairNames.slice(0,count).map((n,j)=>button('足'+(j+1),n)).join('')+button('全部足','全看');
  by('exploreParts').innerHTML=(larva?['躯体','口器区']:mite?['体侧斑','眼点']:['头部','胸部','腹部','触角',id==='aphid'?'腹管':'翅']).map(n=>button(n,n)).join('');
  document.querySelectorAll('[data-hilight]').forEach(b=>b.onclick=()=>{
    const part=b.dataset.hilight;
    resetZoom(part.startsWith('足')||['全部足','胸部','腹部'].includes(part));
    view.highlight(part);
    const canvas=by('specimenLegs');
    if(canvas.getBoundingClientRect().top<0)canvas.scrollIntoView({block:'nearest'});
  });
  by('legName').textContent=titles[i];by('legFact').textContent=conclusion;
  by('backToLeaf').href='#health-'+refId;
  const url=mite?groupInfo('Trombidiformes','Tetranychidae').url:legsSource;
  by('legRefs').innerHTML='<p>'+link(url,'北卡罗来纳州立大学 · '+(mite?'蛛形纲':'昆虫的足'))+'</p><p>'+link(mite?miteSource:references[refId][0],'加州大学 · '+references[refId][2])+'</p>';
  if(id==='fly')by('legRefs').innerHTML+='<p>'+link(whiteflyDevelopment.url,'北卡罗来纳州立大学 · 半翅目发育')+'</p>';
  view.load(id);view.highlight('');resetZoom(false);
  function checkCount(j){
   answers.querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',String(j===k)));
   revealed=j+2===count;
   by('checkLegs').textContent=revealed?'数对了！点下面的按钮，逐对核对。':'再看看腹面。只数一侧的足，有几条就有几对。';
   if(revealed){
    observed.add(id);
    if(mite){
     by('pairScore').textContent='B · '+(observed.has('mite')?'四对':'待数')+'　D · '+(observed.has('larva')?'三对':'待数');
     by('pairQuiz').hidden=!(observed.has('mite')&&observed.has('larva'));
     if(!by('pairQuiz').hidden)compareMites();
    }
    by('counted').hidden=false;
    answers.querySelectorAll('button').forEach(b=>b.disabled=true);
    resetZoom(true);view.highlight('全部足');
   }
  }
  bindChoices(answers,'answer',checkCount);
  if(observed.has(id))checkCount(count-2);
  by('legEvidence').onclick=()=>{
   if(!revealed)return;
   addEvidence(d,'模型观察 · '+(compared?comparison:conclusion)+(readFly?' 资料说明 · '+whiteflyDevelopment.description:'')+' 依据为北卡罗来纳州立大学 ENT 425 和加州大学 '+references[refId][2]+'。');
   by('legSaved').textContent=by('saved').textContent;by('journal').open=true;
  };
 }
 function select(j){
   i=j;draw();
   const canvas=by('specimenLegs');
   if(canvas.getBoundingClientRect().top<0)canvas.scrollIntoView({block:'nearest'});
 }
 bindChoices(by('animalTabs'),'animal',select);
 by('topLegs').onclick=()=>resetZoom(false);
 by('bellyLegs').onclick=()=>resetZoom(true);
 by('legsZoom').oninput=e=>view.magnify(+e.target.value);
 showNote(d);draw();
 return ()=>{view.dispose();pairViews.forEach(v=>v.dispose())};
}
