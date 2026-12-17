import {arableChecks} from './arableChecks.js';
import {flowerChecks} from './flowerChecks.js';
import {cerealCheck} from './cerealChecks.js';
import {fruitChecks,fruitScope} from './fruitChecks.js';
import {vegetables} from './vegetableChecks.js';
export function fieldCheck(id,key){
 const item=cerealCheck(id,key)??vegetables[id]?.[key]??fruitChecks[id]?.[key]??arableChecks[id]?.[key]??flowerChecks[id]?.[key];
 if(!item)return null;
 const scope=id==='pumpkin'&&key!=='young'?'借用西葫芦等瓜类的分期，笋瓜只作对照。':
   id==='bean'?'借用矮生菜豆的分期作对照。':fruitScope[id]?.[1]||'';
 return {codes:item[0],text:item[1]+scope};
}
export function checkLabel(stage){
 if(!stage.check)return '';
 if(stage.ref.startsWith('KSU '))return stage.ref;
 return (stage.general?'通用 BBCH ':'BBCH ')+stage.check.codes;
}
export function showFieldCheck(el,stage){
 const check=stage.check;
 el.hidden=!check;
 if(!check){el.open=false;el.replaceChildren();return}
 const title=document.createElement('summary');
 title.textContent='田里怎么看？';
 const note=document.createElement('p');
 note.textContent=check.text;
 const link=document.createElement('a');
 link.href=stage.url;link.target='_blank';link.rel='noopener noreferrer';
 link.textContent=checkLabel(stage)+' · 第 '+stage.page+' 页 ↗';
 el.replaceChildren(title,note,link);
}
