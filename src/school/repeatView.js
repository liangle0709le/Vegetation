import {esc,link} from './common.js';
import {designSource} from './repeats.js';
import './repeats.css';

export const designLink=()=>link(designSource,'SARE · 重复与随机分配');

// Both rows use the same endpoints. Labels and raw readings remain visible
// when dots coincide or a screen reader skips the decorative marks.
export function groupChart(r,unit){
 if(!r?.groups)return '';
 const {extent}=r;
 const position=n=>extent[1]===extent[0]?50:100*(n-extent[0])/(extent[1]-extent[0]);
 const dot=(n,kind,letter='')=>Number.isFinite(n)?`<i class="${kind}" style="left:${position(n)}%">${letter}</i>`:'';
 return `<div class="repeatChart">
  ${r.groups.map(g=>`<section>
   <div class="row wrap"><b>${esc(g.label)}</b><strong>${g.count===2?'平均 '+g.mean+' '+unit:'已测 '+g.count+'/2'}</strong></div>
   <div class="marks" aria-hidden="true">${g.items.map((v,j)=>dot(v.n,'dot'+j,v.letter)).join('')}${dot(g.mean,'mid')}</div>
   <div class="unitValues">${g.items.map(v=>`<span>${v.letter}　${Number.isFinite(v.n)?v.n+' '+unit:'未测'}</span>`).join('')}</div>
  </section>`).join('')}
  <small>圆点为读数　◆ 平均值${extent&&extent[0]!==extent[1]?'　共用刻度 '+extent[0]+' 至 '+extent[1]+' '+unit:''}</small>
 </div>`;
}
