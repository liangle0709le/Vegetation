import {sprig} from './art.js';

export const by=id=>document.getElementById(id);
export const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const offline=document.documentElement.hasAttribute('data-offline');
export const book=name=>offline?name[0].toUpperCase()+name.slice(1)+'.html':'./'+name+'.html';
export const links={atlas:book('atlas'),terms:book('terms'),houses:book('facilities')};
export const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
export function header(tab){
 return `<header><a class="brand" href="#home">${sprig}数字农田</a><button id="how" aria-haspopup="dialog">新手教程</button><nav aria-label="学习导航">${[['home','认识农业'],['topics','专题对照'],['lab','自主实验室'],['notes','观察本']].map(([key,label])=>`<a href="#${key}" ${(tab==='roots'?'topics':tab)===key?'aria-current="page"':''}>${label}</a>`).join('')}</nav></header>`;
}
export {switcher} from './topics.js';
export function mount(tab,body,title){
 document.title=title+' · 数字农田';
 by('app').innerHTML=header(tab)+`<main class="${tab==='lab'?'experiment':tab==='roots'?'comparison':''}">${body}</main><footer>二十四节气 · 数字农田 <a href="#home">回到首页 ↑</a></footer>`;
 by('how').onclick=()=>import('../guide.js').then(m=>m.openGuide());
 const jump=by('jumpTopic');
 const lead=document.querySelector('main > .lead h1, main > .plotHead');
 const key=jump?.querySelector('option:disabled')?.value;
 const hint={
  history:'拖动滑块选同一周，再点“比株高”。',plots:'先选作物，再拖动生育期滑轨。',wheat:'先选一个日期，看看哪块田已经播种。',seasons:'选一种作物，比一比四个地方的日期。',year:'拖动时间条，找到收麦的那一天。',roots:'看一看，两株生菜的根分别长在哪里？',lettuce:'先拖到同一天，再比两株菜的宽度。',soil:'先选两块田，再点“下一层”。',water:'先选两种作物，看看哪种散失的水更多。',climate:'选同一天，比一比中午和晚上的温度。',seed:'选同一种作物，猜哪块田先出苗。',frost:'先看花蕾，再看刚开的花。',thermal:'先找两天的最高温和最低温。',density:'先数一数，每个种植位置有几株玉米？',harvest:'比一比每平方米的株数和穗数。',canopy:'选两组，比一比哪组叶子的总面积大。',bloom:'拖动时间条，找出最早开花的一株。',visits:'选一年，找出哪类昆虫来得最多。'
 }[key];
 if(lead&&hint&&tab==='roots')lead.insertAdjacentHTML('afterend',`<div class="firstMove"><b>先试试</b>${hint}</div>`);
 if(jump)jump.onchange=()=>{if(jump.value)location.hash=jump.value};
}
export const picks=(labels,current,grp='choice')=>labels.map((label,i)=>`<button data-${grp}="${i}" aria-pressed="${current===i}">${esc(label)}</button>`).join('');
export function bindChoices(root,grp,fn){
 root.querySelectorAll('[data-'+grp+']').forEach(b=>b.onclick=()=>fn(Number(b.getAttribute('data-'+grp))));
}
export function variables(change,same,measure){
 return `<div class="factors">${[['改变',change],['保持相同',same],['观察',measure]].map(([k,v])=>`<div><strong>${k}</strong><span>${v}</span></div>`).join('')}</div>`;
}
export const options=(items,current)=>items.map(([id,text])=>`<option value="${esc(id)}" ${id===current?'selected':''}>${esc(text)}</option>`).join('');
export function quiz(root,q,opts,answer,yes,no,{initial,onAnswer}={}){
 root.innerHTML=`<div class="question">${q}</div><div class="chips">${picks(opts,-1)}</div><p class="answer" role="status"></p>`;
 function mark(i){
   root.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   const right=i===answer;
   root.querySelector('.answer').textContent=right?yes:no;
 }
 if(Number.isInteger(initial)&&initial>=0&&initial<opts.length)mark(initial);
 bindChoices(root,'choice',i=>{mark(i);onAnswer?.(i)});
}
export {csvFile,download} from '../download.js';
export const formText=(label,id,value='',placeholder='',rows=2)=>`<label class="write">${label}<textarea rows="${rows}" id="${id}" placeholder="${esc(placeholder)}" maxlength="1200">${esc(value)}</textarea></label>`;

