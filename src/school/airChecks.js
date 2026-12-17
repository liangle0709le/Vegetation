// Raw thermometer entries are independent of the plan, plant model and crop measurements.
const periods={daily:Array.from({length:24},(_,h)=>h),four:[0,6,12,18],class:[8,12,16]};
export const airHours=key=>Object.hasOwn(periods,key)?periods[key]:null;
export const airTime=h=>String(h).padStart(2,'0')+':00';
export const airLabel=key=>key==='daily'?'全天 24 个整点':airHours(key).join('、')+' 时';
export function airStats(field,key){
 const hours=airHours(key);
 const raw=hours.map(h=>String(field.air?.[h]??'').trim());
 const invalid=raw.findIndex(v=>v&&!/^-?(?:\d{1,3}(?:\.\d{1,2})?|\.\d{1,2})$/.test(v));
 if(invalid!==-1)return {issue:airTime(hours[invalid])+' 请填气温数字，最多三位整数和两位小数。'};
 const values=raw.map(v=>v===''?null:Number(v));
 const count=values.filter(v=>v!=null).length;
 if(count<hours.length)return {values,count,mean:null,summary:count?'已测 '+count+'/'+hours.length+'，缺测不算平均':'未测'};
 const units=values.map(n=>Math.round(n*100));
 const sum=units.reduce((s,n)=>s+n,0);
 const mean=Math.sign(sum)*Math.round(Math.abs(sum)/units.length)/100;
 const spread=(Math.max(...units)-Math.min(...units))/100;
 return {values,count,mean,spread,summary:`平均 ${mean} ℃，极差 ${spread} ℃`};
}
// Compare only the displayed means at the planned hours, never unobserved
// hours or a pooled treatment average. A pair out of order is a counterexample.
export function airContrast(log,key,targets){
 if(!Array.isArray(targets)||targets.length!==log.fields.length||!targets.every(Number.isFinite))return null;
 const rows=log.fields.map((f,i)=>({label:'ABCD'[i],plan:targets[i],...airStats(f,key)}));
 if(rows.some(r=>r.issue))return null;
 const delta=rows.map(r=>r.mean==null?null:(Math.round(r.mean*100)-Math.round(r.plan*100))/100);
 const complete=rows.filter(r=>r.mean!=null).sort((a,b)=>a.plan-b.plan);
 const pairs=[];
 for(const [i,a] of complete.entries())for(const b of complete.slice(i+1)){
   if(a.plan<b.plan)pairs.push([a,b]);
 }
 if(!pairs.length)return {delta,text:''};
 const reverse=pairs.find(([a,b])=>a.mean>b.mean);
 const equal=pairs.find(([a,b])=>a.mean===b.mean);
 const [a,b]=reverse||equal||[complete[0],complete.at(-1)];
 const scope=complete.length===rows.length?'':'只比较测齐的 '+complete.length+' 块田。';
 const plan=b.label+' 田计划 '+b.plan+' ℃，高于 '+a.label+' 田的 '+a.plan+' ℃。';
 const result=reverse?'实测均温却更低（'+b.mean+' ℃ < '+a.mean+' ℃）。':
   equal?'两田显示的实测均温相同（'+a.mean+' ℃）。':
   '实测均温也更高（'+b.mean+' ℃ > '+a.mean+' ℃）。';
 return {delta,text:scope+plan+result+'只比较当天所测时刻，不能据此判断生长原因。'};
}
export function airReport(log,key,targets){
 const lines=log.fields.map((f,i)=>{
   const stats=airStats(f,key);
   return 'ABCD'[i]+' 田 · '+stats.summary+(stats.count?'（'+stats.values.map(v=>v??'缺测').join(' / ')+'）':'');
 });
 const comparison=airContrast(log,key,targets);
 if(comparison?.text)lines.push(comparison.text);
 return lines;
}
export function airFinding(log,key,targets){
 const full=new Set();
 const lines=log.fields.map((f,i)=>{
   const stats=airStats(f,key);
   if(stats.mean!=null)full.add(f.condition);
   return 'ABCD'[i]+' 田（计划'+f.condition+'）'+stats.summary;
 });
 const comparison=airContrast(log,key,targets);
 return full.size<2?null:'学生实测气温 · '+airLabel(key)+'。'+lines.join('。')+'。'+(comparison?.text||'只比较测温记录，植株变化另看生长读数。');
}
export function airForm(key){
 const hours=airHours(key);
 return `<details id="airCheck" class="airBox">
 <summary>实测气温 · ${airLabel(key)}</summary>
 <p>填当天各田的温度计读数（℃）。没测就留空，测齐才算平均值。上方田块标着计划值。</p>
 <div class="airScroll"><table><thead><tr><th>时刻</th>${[...'ABCD'].map(l=>'<th>'+l+' 田</th>').join('')}</tr></thead>
 <tbody>${hours.map(h=>`<tr><th>${airTime(h)}</th>${[...'ABCD'].map((l,i)=>`<td><input type="text" aria-label="${l}田 ${airTime(h)} 气温（℃）" maxlength="7" autocomplete="off" id="air-${i}-${h}" data-air="${i}" data-hour="${h}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <div id="airResult" aria-live="polite"></div>
 <p id="airContrast" role="status" hidden></p>
 <button id="takeAir">记下实测气温 ＋</button>
 <small id="airMessage" role="status"></small></details>`;
}
