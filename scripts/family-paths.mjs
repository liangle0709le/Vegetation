// Classification for the supplied Latin string only. Never infer the old vernacular name.
import {readFileSync} from 'node:fs';
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
const paths=read('./family-paths.json'),backbone=read('./gbif-names.json');
export const pathHeader=['旧称（未核）','原学名','旧科名（停用）','COL 匹配','COL 接受名','COL 科','ENA 科','两库相同的亚科','GBIF Backbone 科（精确匹配）','修订科名','审核状态','说明','COL','ENA','GBIF'];
export function familyPath({name,latin,family},db=paths){
 const pair=db[latin];
 if(!pair)return null;
 const {col,ena}=pair,u=col.usage,a=u.status==='SYNONYM'?col.accepted:u;
 const level=rank=>{const list=col.path.filter(x=>x.rank===rank);return list.length===1?list[0]:null};
 const exact=col.match==='EXACT'&&u.canonicalName===latin&&u.rank==='SPECIES'&&u.key&&
  ['ACCEPTED','SYNONYM'].includes(u.status)&&a.rank==='SPECIES'&&a.key&&
  u.code==='ZOOLOGICAL'&&a.code===u.code&&level('KINGDOM')?.name==='Animalia'&&level('PHYLUM')?.name==='Arthropoda'&&
  level('SPECIES')?.key===a.key&&level('SPECIES')?.name===a.canonicalName;
 const cf=exact?level('FAMILY')?.name:'',sub=level('SUBFAMILY')?.name;
 const e=ena.length===1?ena[0]:null;
 const lineage=e?.lineage?.split(';').map(x=>x.trim()).filter(Boolean)??[];
 const fs=lineage.filter(x=>x.endsWith('idae'));
 const ef=e?.rank==='species'&&e.formalName==='true'&&e.scientificName===latin&&/^\d+$/.test(e.taxId)&&
  lineage.includes('Metazoa')&&lineage.indexOf('Arthropoda')>lineage.indexOf('Metazoa')&&fs.length===1&&
  lineage.indexOf(fs[0])>lineage.indexOf('Arthropoda')&&lineage.indexOf(latin.split(' ')[0])>lineage.indexOf(fs[0])?fs[0]:'';
 const revised=cf&&cf===ef?cf:'';
 const shared=revised&&sub&&lineage.indexOf(sub)>lineage.indexOf(ef)?sub:'';
 const g=backbone[latin];
 const gf=g?.matchType==='EXACT'&&g.canonicalName===latin&&g.rank==='SPECIES'&&g.kingdom==='Animalia'?g.family:'';
 const q=encodeURIComponent(latin);
 const links=['https://api.gbif.org/v2/species/match?scientificName='+q+'&checklistKey=7ddf754f-d193-4cc9-b351-99906754a03b',
   'https://www.ebi.ac.uk/ena/taxonomy/rest/scientific-name/'+q,gf?'https://www.gbif.org/species/'+g.usageKey:''];
 const state=revised?'科名修订有据':'待核';
 const note=(exact&&a!==u?'COL 将原名列为 '+a.canonicalName+' 的异名。':'')+
  (revised?'按原学名查得 COL 和 ENA 的科均为 '+cf+'。'+(shared?'两库均列亚科 '+shared+'。':'')+
   (gf&&gf!==cf?'GBIF Backbone 列为 '+gf+'，分类体系有差异。':''):'两库缺少一致的种级匹配及科级依据。')+
  '仅供拉丁科名复核，不证实旧中文名称或实物身份。';
 return {state,note,url:links.filter(Boolean).join(' '),ref:'COL '+(exact?u.key:'未匹配')+' / ENA '+(ef?e.taxId:'未匹配'),
  row:[name,latin,family,col.match,exact?a.canonicalName:'',cf||'',ef,shared,gf||'',revised,state,note,...links]};
}
