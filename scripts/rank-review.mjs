// Developer-only evidence. A match at a higher rank never supplies a species.
import {readFileSync} from 'node:fs';
import {groupInfo} from '../src/atlas/animalGroups.js';
const evidence=JSON.parse(readFileSync(new URL('./rank-evidence.json',import.meta.url),'utf8'));
const colURL=name=>'https://api.gbif.org/v2/species/match?scientificName='+encodeURIComponent(name)+'&checklistKey=7ddf754f-d193-4cc9-b351-99906754a03b';
const gbifURL=k=>'https://www.gbif.org/species/'+k;
const orderNames={鳞翅目:'Lepidoptera',脉翅目:'Neuroptera',膜翅目:'Hymenoptera',半翅目:'Hemiptera',鞘翅目:'Coleoptera'};
const familyNames={刺蛾科:'Limacodidae',褐蛉科:'Hemerobiidae',蚁蛉科:'Myrmeleontidae',蝶角蛉科:'Ascalaphidae',
 赤眼蜂科:'Trichogrammatidae',姬蜂科:'Ichneumonidae',姬蝽科:'Nabidae',步甲科:'Carabidae',
 跳蛛科:'Salticidae',肖蛸科:'Tetragnathidae',切叶蜂科:'Megachilidae',隧蜂科:'Halictidae',
 泥蜂科:'Sphecidae',土蜂科:'Scoliidae',锹甲科:'Lucanidae',叶蝉科:'Cicadellidae'};
const same=(a,b,keys)=>keys.every(k=>a[k]&&a[k]===b[k]);

export function rankReview(row,field,db=evidence){
 const {latin}=row;
 const group=db.groups[latin],pair=db.col[latin],spider=db.arachnids[latin];
 let taxon,state,note,ref,url;
 if(group){
  const {match:m,record:r}=group;
  const suffix=/^([A-Z][a-z]+) (spp?\.)$/.exec(latin);
  if(!suffix||suffix[1]!==r.canonicalName||m.matchType!=='EXACT'||m.usageKey!==r.key||
     m.status!=='ACCEPTED'||r.taxonomicStatus!=='ACCEPTED'||r.kingdom!=='Animalia'||
     !['GENUS','FAMILY'].includes(r.rank)||!same(m,r,['canonicalName','rank','kingdom','order','family']))return null;
  taxon=r;
  state=r.rank==='GENUS'?'仅核到属':'仅核到科';
  note=state+' '+r.canonicalName+'。'+(suffix[2]==='sp.'?'sp. 表示未确定的一个种。':'spp. 表示多个种。');
  ref='GBIF '+r.key;
  url=gbifURL(r.key)+' https://api.gbif.org/v1/species/match?name='+r.canonicalName+'&kingdom=Animalia&rank='+r.rank+'&strict=true';
 }else if(pair){
  const {match:m,accepted:a,record:r}=pair;
  if(m.canonicalName!==latin||m.key===r.key||m.status!=='SYNONYM'||r.status!=='ACCEPTED'||
    m.matchType!=='EXACT'||r.matchType!=='EXACT'||r.kingdom!=='Animalia'||r.rank!=='SPECIES'||
    r.species!==r.canonicalName||!same(a,r,['key','canonicalName','authorship','rank'])||
    !same(m,r,['authorship','rank','kingdom','order','family','species']))return null;
  taxon=r;state='COL 异名链已核';
  note='Catalogue of Life 将 '+latin+' 列为 '+r.canonicalName+' '+r.authorship+' 的异名。';
  ref='COL '+m.key+' → '+r.key;
  url=colURL(latin)+' '+colURL(r.canonicalName);
 }else if(latin==='Latoia consocia'&&db.authorityConflict?.[latin]){
  // Independent explicit synonym links agree on ranks but disagree on years.
  // Never relax the author check for other records or resolve a name by spelling alone.
  const {match:m,accepted:a,record:r,ena:e}=db.authorityConflict[latin];
  if(m.canonicalName!==latin||m.key!=='V6LY8'||m.authorship!=='Cai, 1983'||m.status!=='SYNONYM'||
    m.matchType!=='EXACT'||r.matchType!=='EXACT'||r.status!=='ACCEPTED'||r.rank!=='SPECIES'||
    r.key!=='6TQT3'||r.canonicalName!=='Parasa consocia'||r.authorship!=='Walker, 1865'||
    r.species!==r.canonicalName||r.kingdom!=='Animalia'||r.order!=='Lepidoptera'||r.family!=='Limacodidae'||
    !same(a,r,['key','canonicalName','authorship','rank'])||!same(m,r,['rank','kingdom','order','family','species'])||
    e?.taxId!=='1481755'||e.scientificName!==r.canonicalName||e.authority!=='Walker, 1863'||e.rank!=='species'||
    e.formalName!=='true'||!e.otherNames?.includes(latin+':synonym')||
    !e.lineage?.includes('Insecta; ')||!e.lineage.endsWith('Lepidoptera; Glossata; Ditrysia; Zygaenoidea; Limacodidae; Parasa; '))return null;
  taxon=r;state='待核';
  note='COL 和 ENA 均将 Latoia consocia 关联到 Parasa consocia。接受名作者年份分别为 Walker, 1865 和 Walker, 1863，保留差异。';
  ref='COL '+m.key+' → '+r.key+' / ENA '+e.taxId;
  url=colURL(latin)+' '+colURL(r.canonicalName)+' https://www.ebi.ac.uk/ena/taxonomy/rest/scientific-name/'+encodeURIComponent(r.canonicalName);
 }else if(spider&&field==='order'){
  const r=spider;
  if(r.canonicalName!==latin||r.kingdom!=='Animalia'||r.class!=='Arachnida'||r.rank!=='SPECIES')return null;
  taxon=r;ref='GBIF '+r.key;url=gbifURL(r.key);
  note='GBIF Backbone 记录 '+latin+'。';
  if(r.taxonomicStatus==='HETEROTYPIC_SYNONYM'){
   const accepted=Object.values(db.arachnids).find(entry=>entry.key===r.acceptedKey);
   if(accepted?.taxonomicStatus!=='ACCEPTED'||!same(r,accepted,['kingdom','class','order','family','rank']))return null;
   note+='按该库接受名 '+accepted.canonicalName+' 对照。';
   ref+=' → '+accepted.key;url+=' '+gbifURL(accepted.key);
  }else if(r.taxonomicStatus!=='ACCEPTED')return null;
 }else return null;
 const result=(s,msg='')=>({state:s,note:note+msg+'仅作分类复核，不能据此确认中文俗名、具体标本或生物学参数。',ref,url});
 if(field==='latin')return result(state);
 if(field==='order'&&taxon.class==='Arachnida'){
  if(row.order==='蜘蛛目'&&taxon.order==='Araneae')
    return result('修订后分类一致','旧值“蛛形纲”指 Arachnida，现按记录的目 Araneae 修订为蜘蛛目。');
  if(row.order==='蛛形纲'&&taxon.order==='Araneae')
    return result('纲目层级不符','蛛形纲 Arachnida 是纲。该库所列目为 Araneae。');
  if(row.order==='蜱螨目'&&['Trombidiformes','Mesostigmata'].includes(taxon.order))
    return result('旧目名需区分','该库列为蛛形纲 Arachnida 下的 '+taxon.order+'。旧表合称不能直接当作该库的目名。');
  return null;
 }
 if(field==='metamorphosis'){
  const g=groupInfo(taxon.order,taxon.family);
  if(!g)return null;
  ref+=' / ENT 425';url+=' '+g.url;
  return result(g.key==='arachnid'?'分类不适用':g.key===row.metamorphosis?'类群依据支持':'发育分类需复查',
    taxon.order+'。北卡罗来纳州立大学 ENT 425 · '+g.section+'。'+g.name+'。'+g.description);
 }
 if(!['family','order'].includes(field))return null;
 const mapped=(field==='order'?orderNames:familyNames)[row[field]];
 return mapped&&mapped===taxon[field]?result('分类对照一致','按项目译名表核对为 '+mapped+'。'):null;
}
