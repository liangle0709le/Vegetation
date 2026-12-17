import {labels} from '../atlas/directory.js';
import {criterion} from '../atlas/criteria.js';
import {example,seedIds,soilTemps,source,credit,reading} from './seedData.js';
import {observationMethod,sightings} from './milestone.js';

export const letters=[...'ABCD'];
export const states=sightings.map(([k,v])=>[k,k==='yes'?'已见出苗':k==='no'?'还没见到':v]);
const symbol=seen=>states.find(([key])=>seen===key)?.[1]??'未观察';
export function sign(id){
 const ref=criterion(id,0);
 const feature=id==='maize'?'包住幼芽的胚芽鞘穿出土面':id==='pea'?'幼芽穿出土面':'子叶破土而出';
 return {feature,url:ref.url,cite:'BBCH 09 · 第 '+ref.page+' 页'};
}
export function newDiary(seed){
 const c=seed?.config;
 const use=seedIds.includes(c?.id)&&Array.isArray(c.temps)&&c.temps.length===4&&c.temps.every(t=>soilTemps.includes(t));
 const {id,temps}=use?c:example();
 return {id,temps:[...temps],sown:'',same:'',logs:[],day:'',pair:[0,1]};
}
export function dateOK(day){
 return /^\d{4}-\d\d-\d\d$/.test(day)&&day.slice(0,4)!=='0000'&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
}
export const age=(sown,day)=>(Date.parse(day)-Date.parse(sown))/86400000;
export const dayAt=(sown,n)=>new Date(Date.parse(sown)+n*86400000).toISOString().slice(0,10);
export function visit(c,day){
 if(!dateOK(c.sown))return '先填播种日期。';
 if(!dateOK(day)||day<c.sown)return '观察日期不能早于播种日期。';
 if(!c.logs.some(r=>r.day===day)){
   c.logs.push({day,fields:letters.map(()=>({seen:'',temp:''}))});
   c.logs.sort((a,b)=>a.day<b.day?-1:1);
 }
 c.day=day;
 return '';
}
const validTemp=value=>!value.trim()||/^-?(?:\d{1,3}(?:\.\d{1,2})?|\.\d{1,2})$/.test(value.trim())&&Number(value)>=-273.15;
export function issue(c){
 const seen=[];
 for(const r of c.logs){
   if(!dateOK(r.day)||r.day<c.sown)return '检查播种日期和观察日期。';
   for(const [i,f] of r.fields.entries()){
     const name=r.day+' '+letters[i]+' 田';
     if(!validTemp(f.temp))return name+' 的土温请填有效数字，最多两位小数。没测就留空。';
     if(f.seen==='no'&&seen[i])return name+' 此前已见出苗。请核对两次记录。没有再看就选“未观察”。';
     if(f.seen==='yes')seen[i]=true;
   }
 }
 return '';
}
export function timeline(c){
 const rows=c.logs.filter(r=>r.day<=c.day);
 const now=rows.at(-1)?.day===c.day?rows.at(-1):null;
 const fields=letters.map((letter,i)=>{
   const first=rows.find(r=>r.fields[i].seen==='yes');
   const prior=rows.filter(r=>r.fields[i].seen==='no'&&(!first||r.day<first.day)).at(-1);
   const when=d=>'第 '+age(c.sown,d)+' 天';
   const summary=first?(prior?when(prior.day)+' 未见，':'')+when(first.day)+' 首次见到':
    prior?when(prior.day)+' 仍未见':rows.some(r=>r.fields[i].seen==='unsure')?'只有不确定记录':'未观察';
   const ref=reading(c.id,c.temps[i]);
   const check=now?.fields[i];
   const status=symbol(check?.seen);
   const temp=check?.temp.trim()||'';
   const present=check?.seen==='yes';
   const missing=!present&&check?.seen!=='no';
   return {letter,summary,first:first?.day,prior:prior?.day,ref,
     id:c.id,label:status+(temp&&validTemp(temp)?' · '+temp+' ℃':''),missing,index:present?0:-1};
 });
 const [a,b]=c.pair.map(i=>fields[i]);
 const complete=[a,b].every(f=>f.first||f.prior);
 // Visits record dates, not times of day. Require strictly separated
 // observations before inferring order. Never treat a skipped day as a no.
 const earlier=(x,y)=>x.first&&y.prior&&x.first<y.prior;
 const early=earlier(a,b)?[a,b]:earlier(b,a)?[b,a]:null;
 const conclusion=!complete?'两块田都要有明确的观察记录。':early?
   early[0].letter+' 田已经见到幼苗，之后 '+early[1].letter+' 田还有未见记录。现有记录支持 '+early[0].letter+' 田更早出苗。':
   '现有记录无法确定出苗先后。首次见到的日期可能晚于实际出苗日。';
 return {fields,conclusion,complete,now};
}
export function sproutEvidence(c){
 const {fields,conclusion,now}=timeline(c);
 const text=c.pair.map(i=>{
   const f=fields[i],temp=now?.fields[i].temp.trim();
   return f.letter+' 田 · '+f.summary+'，当天土温'+(temp?temp+' ℃':'未测')+'。资料对照 '+f.ref.temp+' ℃ · '+f.ref.status+'。';
 }).join('');
 return labels[c.id]+' · '+c.sown+' 播种，播种日为第 0 天。自填观察截至 '+c.day+'。'+text+conclusion+
   '资料来自 '+credit+'，仅供对读。';
}
export function diaryReport(c){
 const {feature,url,cite}=sign(c.id);
 const rows=c.logs.map(r=>[r.day,age(c.sown,r.day),...r.fields.map(f=>symbol(f.seen)+(f.temp.trim()?' · '+f.temp.trim()+' ℃':' · 未测'))]);
 const note=labels[c.id]+' · '+c.sown+' 播种 · '+feature+'。保持相同的条件 · '+(c.same.trim()||'未填写');
 const refs=c.temps.map(t=>t+' ℃ · '+reading(c.id,t).status);
 const head=['观察日期','播后天数','田块','出苗观察','实测土温 ℃','作物','播种日期','保持相同','资料土温 ℃','资料出苗记录','判据','分期出处','分期原文','资料出处','资料原文','观察方法参考'];
 const csv=[head,...c.logs.flatMap(r=>r.fields.map((f,i)=>[r.day,age(c.sown,r.day),letters[i],symbol(f.seen),
   f.temp.trim()?Number(f.temp):'',labels[c.id],c.sown,c.same,c.temps[i],reading(c.id,c.temps[i]).status,feature,cite,url,credit,source,observationMethod]))];
 return {kind:'sprouts',note,refs,rows,csv,cite,url};
}
