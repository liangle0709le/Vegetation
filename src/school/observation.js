import {by,esc,formText} from './common.js';

// Keep the science pages separate from the full edition's experiment drafts.
const prefix='digital-field.observations.v1.';
const memory=new Map();
export function draft(id){
 if(memory.has(id))return memory.get(id);
 try{return JSON.parse(localStorage.getItem(prefix+id))}catch{return null}
}
export const makeDraft=(id,config)=>({id,config,guess:'',finding:'',evidence:[]});
export function put(id,value){
 memory.set(id,value);
 try{localStorage.setItem(prefix+id,JSON.stringify(value));return true}
 catch{return false}
}
export const notebook=()=>'<section class="paper" id="note"></section>';
export function showNote(d,notice=''){
 by('note').innerHTML=`<h2>观察线索 · ${d.evidence.length}</h2>
 ${d.evidence.map((text,i)=>`<div class="evidence"><p>${esc(text)}</p><button data-remove="${i}">移除</button></div>`).join('')}
 ${formText('我的发现','finding',d.finding,'我在叶背看到了……')}
 <span role="status" id="saved">${notice}</span>`;
 for(const key of ['guess','finding'])by(key).oninput=e=>{
  d[key]=e.target.value;
  by('saved').textContent=put(d.id,d)?'已保存在这台设备':'本次打开期间有效';
 };
 by('note').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
  d.evidence.splice(Number(b.dataset.remove),1);put(d.id,d);showNote(d,'已移除');
 });
}
export function addEvidence(d,text){
 if(!d.evidence.includes(text))d.evidence.push(text);
 showNote(d,put(d.id,d)?'已记在这台设备':'本次打开期间有效');
}
