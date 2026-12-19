import {sprig} from './art.js';

export const by=id=>document.getElementById(id);
export const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const offline=document.documentElement.hasAttribute('data-offline');
export const book=name=>offline?name[0].toUpperCase()+name.slice(1)+'.html':'./'+name+'.html';
export const links={atlas:book('atlas'),terms:book('terms'),houses:book('facilities')};
export const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
export function header(tab){
 const current=location.hash.match(/^#(health|legs|ladybird)/)?'health':'home';
 const items=[['home','#home','首页'],['atlas',links.atlas,'作物图鉴'],['facilities',links.houses,'农业设施'],['health','#health','病虫害']];
 return `<header><a class="brand" href="#home">${sprig}数字农田</a><button id="how" aria-haspopup="dialog">新手教程</button><nav aria-label="学习导航">${items.map(([key,url,label])=>`<a href="${url}" ${current===key?'aria-current="page"':''}>${label}</a>`).join('')}</nav></header>`;
}
export {switcher} from './topics.js';
export function mount(tab,body,title){
 document.title=title+' · 数字农田';
 by('app').innerHTML=header(tab)+`<main class="${tab==='lab'?'experiment':tab==='roots'?'comparison':''}">${body}</main><footer>认识农业 · 数字农田 <a href="#home">回到首页 ↑</a></footer>`;
 by('how').onclick=()=>import('../guide.js').then(m=>m.openGuide());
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

