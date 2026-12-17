// Compares one historic category to a named public taxon. This is not
// evidence for any disease label, host, biology, or simulation parameter.
import {checkName} from './plant-names.mjs';
import names from './gbif-plant-names.json' with {type:'json'};
import groups from './gbif-plant-groups.json' with {type:'json'};

export const groupHeader=['旧字段位置','旧类型','原学名栏','原名条目','接受名','接受条目','级别','界','界编号','门','门编号','审核状态','范围说明','分类来源','核对日','原名链接','接受名链接','原始数据'];
const taxonURL=k=>k?'https://www.gbif.org/species/'+k:'';
const category={
 '5:Fungi':{'95:Ascomycota':'fungus','34:Basidiomycota':'fungus'},
 '3:Bacteria':{'111:Proteobacteria':'bacterium','10813635:Actinobacteriota':'bacterium'},
 '1:Animalia':{'5967481:Nematoda':'nematode'},
 '4:Chromista':{'32:Oomycota':'oomycete','38:Cercozoa':'cercozoa'}
};
export function groupReview(index,{latin,type},db=groups){
 const {taxon,accepted}=checkName(latin);
 const t=accepted&&db.taxa[accepted.key];
 const valid=t&&db.date===names.date&&db.dataset===names.dataset&&
   t.taxonomicStatus==='ACCEPTED'&&!t.acceptedKey&&
   ['key','rank','datasetKey','canonicalName'].every(k=>t[k]===accepted[k]);
 const expected=valid&&category[t.kingdomKey+':'+t.kingdom]?.[t.phylumKey+':'+t.phylum];
 let state='待核',note='没有完整、唯一且可回查的分类链。未从缩写、并列名称或中文病名猜测类型。';
 const source='GBIF Backbone Taxonomy · '+db.date;
 const raw=valid?'https://api.gbif.org/v1/species/'+t.key:'';
 if(expected===type&&expected){
   state=t.rank==='GENUS'?'属级类群一致':'接受名类群一致';
   note=(t.rank==='GENUS'?'只核到属，不推定种。':'')+
     (taxon.key!==accepted.key?'依据异名指向的接受名。':'')+
     'GBIF 接受条目列为 '+t.kingdom+' / '+t.phylum+'，与旧类型 '+type+' 一致。';
 }else if(expected==='cercozoa'&&type==='oomycete'){
   state='类群冲突待复核';
   note='GBIF 接受条目列在 Cercozoa（38），与旧类型对应的 Oomycota（32）不同。保留原值，需复核旧分类，不供课堂使用。';
 }else if(valid){
   note='已查到接受条目，但没有足够依据支持当前类型映射。';
 }
 note+=' 仅核对学名和旧类型之间的关系，不确认中文病名、致病关系或模型参数。';
 const row=['DISEASES['+index+'].type',type,latin,taxon?.key||'',
   ...['canonicalName','key','rank','kingdom','kingdomKey','phylum','phylumKey'].map(k=>valid?t[k]:''),
   state,note,valid?db.dataset:'',db.date,taxonURL(taxon?.key),valid?taxonURL(t.key):'',raw];
 return {state,note,url:row[16],ref:valid?source:'核查范围见 Plant-group-review.csv',row};
}
