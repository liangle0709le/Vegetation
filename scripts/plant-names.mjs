// Public nomenclature only. Do not infer the identity or cause of a disease
// from a taxon record. None of these development data goes to the classroom.
import snapshot from './gbif-plant-names.json' with {type:'json'};
const backbone='d7dddbf4-2cf0-4f39-9b2a-bb099caae36c';
const aliases=['SYNONYM','HOMOTYPIC_SYNONYM','HETEROTYPIC_SYNONYM'];
export const plantHeader=['记录位置','旧标签（未核）','原学名栏','核查范围','名称匹配','匹配条目','接受名','接受条目','原条目状态','结论边界','核查日','分类来源','原条目链接','接受条目链接','检索链接'];
export function checkName(name,db=snapshot){
 const genus=/^([A-Z][a-z]+) spp\.$/.exec(name);
 if(!genus&&!/^[A-Z][a-z]+ [a-z]+(?:-[a-z]+)*$/.test(name))return {scope:'待人工拆解'};
 const rank=genus?'GENUS':'SPECIES',query=genus?genus[1]:name;
 const match=db.matches[query];
 const queryURL='https://api.gbif.org/v1/species/match?name='+encodeURIComponent(query);
 const result={query,queryURL,scope:genus?'仅查属名':'单一学名',match:match?.matchType??'未查询'};
 if(!match||match.matchType!=='EXACT'||match.canonicalName!==query||match.rank!==rank)return result;
 const taxon=db.taxa[match.usageKey];
 if(!taxon||taxon.key!==match.usageKey||taxon.datasetKey!==backbone||taxon.canonicalName!==query||taxon.rank!==rank)return result;
 result.taxon=taxon;
 const alias=match.status==='SYNONYM'&&aliases.includes(taxon.taxonomicStatus);
 if(!alias&&(taxon.taxonomicStatus!=='ACCEPTED'||match.status!=='ACCEPTED'))return result;
 if(taxon.acceptedKey!==match.acceptedUsageKey||alias!==Boolean(taxon.acceptedKey))return result;
 const accepted=alias?db.taxa[taxon.acceptedKey]:taxon;
 if(!accepted||accepted.key!==(alias?taxon.acceptedKey:taxon.key)||accepted.datasetKey!==backbone||
   !accepted.canonicalName||accepted.rank!==rank||accepted.taxonomicStatus!=='ACCEPTED'||accepted.acceptedKey)return result;
 return {...result,accepted,alias};
}
const url=t=>t?'https://www.gbif.org/species/'+t.key:'';
export function plantNameReview(index,record,db=snapshot){
 const raw=record.latin,parts=raw.split('/').map(n=>checkName(n.trim(),db));
 const single=parts.length===1&&parts[0].accepted?.rank==='SPECIES'?parts[0]:null;
 const state=!single?'待核':single.alias?'GBIF 学名异名链已核':'学名精确命中';
 const unique=fn=>[...new Set(parts.map(fn).filter(Boolean))].join(' | ');
 const list=fn=>parts.map(p=>fn(p)??'—').join(' | ');
 const note=(single?(single.alias?'原名按 GBIF 异名指向 '+single.accepted.canonicalName+'。':'原学名与 GBIF 接受名精确一致。'):
  parts.length>1?'含并列或缩写写法。仅查完整写出的名称片段，不补写省略成分。整条待复核。':
  parts[0].accepted?.rank==='GENUS'?'只核到属，不能定种。':
  parts[0].query?'匹配类型、分类地位或名称链不足以确认。':'含缩写、种下名称或其他特殊写法，需另核。')+
  '仅查学名，不证明旧中文标签、病因归属或任何模拟参数。';
 const source=parts.some(p=>p.query)?'GBIF Backbone Taxonomy · '+db.date:'需专项核对';
 const names=list(p=>p.accepted?.canonicalName);
 const row=['DISEASES['+index+'].latin',record.name,raw,
   list(p=>p.scope),list(p=>p.match),list(p=>p.taxon?.key),names,list(p=>p.accepted?.key),
   list(p=>p.taxon?.taxonomicStatus),note,db.date,parts.some(p=>p.query)?db.dataset:'',
   unique(p=>url(p.taxon)),unique(p=>url(p.accepted)),unique(p=>p.queryURL)];
 return {state,note,ref:source,url:unique(p=>url(p.taxon)||p.queryURL),row};
}
