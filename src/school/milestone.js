import {samePlant,identity,tagSuffix} from './plantTag.js';
// A student's check is independent of the model position and of measurements.
export const observationMethod='https://www.usanpn.org/nn/faq';
export const sightings=[['','未观察'],['no','未见'],['yes','见到'],['unsure','拿不准']];
export const sightLabel=field=>sightings.find(([key])=>key===field.seen)?.[1]||'未观察';
export const checked=fields=>fields.some(f=>['yes','no','unsure'].includes(f.seen));
export const caution='两次观察之间可能漏过变化。首次见到的日期可能晚于实际发生日。';

// Only dates with a definite check in every plot support a same-day four-way comparison.
export function watchGuide(rows){
 const complete=rows.filter(r=>r.fields.every(f=>f.seen==='yes'||f.seen==='no')).length;
 if(complete===rows.length)return caution;
 const gap=rows.find(r=>r.fields.some(f=>f.seen!=='yes'&&f.seen!=='no'));
 const missing=gap.fields.flatMap((f,i)=>f.seen==='yes'||f.seen==='no'?[]:['ABCD'[i]+' 田'+sightLabel(f)]);
 return `${gap.day} ${missing.join('、')}。四田都有明确记录的共 ${complete} 天。${caution}`;
}

export function watchSummary(rows){
 const fields=rows.at(-1).fields.map((f,i)=>{
   // Never attribute an earlier plant's first sighting to the current one.
   const start=rows.findLastIndex(row=>!samePlant(row.fields[i],f))+1;
   const samples=rows.slice(start).map(row=>({day:row.day,value:row.fields[i].seen}));
   const first=samples.find(s=>s.value==='yes');
   const prior=samples.filter(s=>s.value==='no'&&(!first||s.day<first.day)).at(-1);
   const unsure=samples.filter(s=>s.value==='unsure').length;
   const seen=first?'首次见到 '+first.day:prior?'尚未见到':unsure?'只有不确定记录':'未观察';
   return {letter:'ABCD'[i],condition:f.condition,first:first?.day,prior:prior?.day,seen,unsure,
     last:sightLabel(f),detail:(start?'换株后，':'')+seen+tagSuffix(f)+(prior?(first?'，此前未见 ':'，最近未见 ')+prior.day:'')};
 });
 const comparable=new Set(fields.filter(f=>f.first||f.prior).map(f=>f.condition)).size>=2;
 return {fields,comparable};
}
export function watchText(rows,watch,name){
 const {fields}=watchSummary(rows);
 return `自填观察 · ${name} · ${watch.label}（${watch.note}）。截至 ${rows.at(-1).day}，`+
   fields.map(f=>f.letter+' 田（'+f.condition+'）'+f.detail).join('。')+'。'+watchGuide(rows);
}

// Keep earlier evidence valid when later dates or unrelated heights are added.
// Inserting/removing an earlier check can change which observation came first.
export function watchSource(rows,key){
 const revision=JSON.stringify(rows.map(r=>[r.day,...r.fields.map(f=>[f.id,f.condition,f.seen||'',...identity(f)])]));
 return {kind:'watch',end:rows.at(-1).day,key,revision};
}
