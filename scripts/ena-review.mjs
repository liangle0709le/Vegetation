// Classification only. A matching archive label is not an accepted-name decision.
import {readFileSync} from 'node:fs';
import {groupInfo} from '../src/atlas/animalGroups.js';
const evidence=JSON.parse(readFileSync(new URL('./ena-classification.json',import.meta.url)));
const root='https://www.ebi.ac.uk/ena/taxonomy/rest/';
const queries={
 'Bombus terrestris/lucorum':['Bombus terrestris','Bombus lucorum'],
 'Paederus? Philonthus':['Paederus','Philonthus']
};
const orders={鞘翅目:'Coleoptera',膜翅目:'Hymenoptera',鳞翅目:'Lepidoptera'};
const families={隐翅虫科:'Staphylinidae',蜜蜂科:'Apidae',蓑蛾科:'Psychidae',弄蝶科:'Hesperiidae',
 叶甲科:'Chrysomelidae',叩甲科:'Elateridae',叶蜂科:'Tenthredinidae'};
function lookup(name,db){
 const hit=db[name],r=hit?.record;
 const rank=name.includes(' ')?'species':'genus';
 if(!r||r.scientificName!==name||r.rank!==rank||!/^\d+$/.test(r.taxId)||
    rank==='species'&&r.formalName!=='true'||
    !['scientificName','taxId','rank','lineage','formalName'].every(k=>r[k]&&r[k]===hit.lookup?.[k]))return null;
 const lineage=r.lineage.split(';').map(s=>s.trim()).filter(Boolean);
 const levels=['Metazoa','Arthropoda','Insecta'];
 const order=lineage.filter(s=>Object.values(orders).includes(s)),family=lineage.filter(s=>s.endsWith('idae'));
 if(order.length!==1||family.length!==1)return null;
 levels.push(order[0],family[0]);
 if(rank==='species')levels.push(name.split(' ')[0]);
 if(!levels.every((x,i)=>lineage.includes(x)&&(!i||lineage.indexOf(x)>lineage.indexOf(levels[i-1]))))return null;
 let url=root+'scientific-name/'+encodeURIComponent(name)+' '+root+'tax-id/'+r.taxId;
 let note=name+'（ENA '+r.taxId+'）';
 if(hit.variant){
  const v=hit.variant;
  if(!v.canonicalName||v.status!=='ACCEPTED'||v.rank!=='SPECIES'||!v.key)return null;
  note+='。COL 按 VARIANT 匹配到 '+v.canonicalName+'（'+v.key+'），保留拼写差异';
  url+=' https://api.gbif.org/v2/species/match?scientificName='+encodeURIComponent(name)+'&checklistKey=7ddf754f-d193-4cc9-b351-99906754a03b';
 }
 return {name,id:r.taxId,order:order[0],family:family[0],url,note};
}
export function enaReview(row,field,db=evidence){
 const {latin}=row;
 if(!latin||!Object.hasOwn(queries,latin)&&!Object.hasOwn(db,latin))return null;
 const names=Object.hasOwn(queries,latin)?queries[latin]:[latin];
 const hits=names.map(n=>lookup(n,db)),a=hits[0];
 if(!a||hits.some(h=>!h||h.order!==a.order||h.family!==a.family)||new Set(hits.map(h=>h.id)).size!==hits.length)return null;
 const multi=hits.length>1;
 let ref='ENA '+hits.map(h=>h.id).join(' / '),url=hits.map(h=>h.url).join(' ');
 let note=hits.map(h=>h.note).join('、')+'。'+(multi?'旧字段含多个候选，只列共同分类，未确定对象。':'只核到档案库同拼写记录，不判定接受名。');
 const result=(state,detail)=>({state,ref,url,note:note+detail+'不能据此确认中文俗名、标本身份或生物学参数。'});
 if(field==='latin')return result(!multi&&latin.includes(' ')?'ENA 同名记录':'待核','');
 if(field==='order'||field==='family'){
  const mapped=(field==='order'?orders:families)[row[field]];
  return result(mapped===a[field]?(multi?'候选共同分类':'ENA 分类一致'):'待核',
    'ENA 分类路径列出 '+a[field]+'。'+(mapped===a[field]?'':'旧科目名未核定。'));
 }
 if(field==='metamorphosis'){
  const group=groupInfo(a.order,a.family);
  if(!group||group.key!==row[field])return null;
  ref+=' / ENT 425';url+=' '+group.url;
  return result('类群依据支持','北卡罗来纳州立大学 ENT 425 · '+a.order+' · '+group.section+'，'+group.name+'。');
 }
 return null;
}
