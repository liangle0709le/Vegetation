import {esc} from './common.js';
import {colors} from './data.js';
import {signed} from './changes.js';
import './changes.css';
export function changeTable({rows,unit},mean=false){
 return `<table class="gainTable"><thead><tr><th>田块</th><th>起点</th><th>终点</th><th>变化量</th></tr></thead>
 <tbody>${rows.map(r=>`<tr><th scope="row" style="color:${colors[r.i]}">${'ABCD'[r.i]}${r.year?' · '+r.year:''}</th>
 <td>${r.from?'<small>'+esc(r.from)+'</small>':''}${r.before}</td><td>${r.to?'<small>'+esc(r.to)+'</small>':''}${r.after}</td>
 <td><strong>${signed(r.gain)}</strong></td></tr>`).join('')}</tbody></table>
 <small>${mean?'平均株高，':''}单位为${unit}。变化量 = 终点 − 起点。</small>`;
}
