// Independent source comparison for legacy variables. No data flows from
// the two simulation tables into the classroom.
import {chapter,source,compareFrost} from '../src/school/frostData.js';
export const frostHeader=['字段位置','原表对象','作物编号','原值 ℃','另一张表 ℃','旧版用途','表间对照','旧值判定','查证范围','依据或反例','来源'];
export const crops={
 rice:['Rice','Flowering','-0.5, -1'],
 maize:['Corn [maize]','Flowering','-1, -2'],
 cotton:['Cotton','Flowering','-1, -2'],
 soybean:['Soybeans','Flowering','-2, -3'],
 cucumber:['Cucumber','Germination','-0.5, -1'],
 tomato:['Tomato','Flowering','0, -1']
};
const sources={
 wheat:['Skinner 与 Garland-Campbell · 摘要','https://doi.org/10.4141/cjps08007','冬小麦研究比较了品系间长期受冻后的存活差异。LT50 描述预计半数植株死亡的温度，不能替代逐日扣分阈值。'],
 rapeseed:['冬油菜抗寒研究 · 摘要','https://doi.org/10.3390/ijms25116010','冬油菜抗冻性可在冷适应后随回暖而下降。单个常数未表示先前温度经历。'],
 eggplant:['犹他州立大学 · Eggplant in the Garden · 首段','https://extension.usu.edu/yardandgarden/research/eggplant-in-the-garden','推广资料区分轻霜致死与冷凉条件下生长不佳，没有给出整株致死的固定温度。'],
 strawberry:['FAO 第 4 章表 4.9 · Strawberry (2)',chapter+'#bm10.10','90% 受冻死亡的示例值随阶段改变。紧蕾 −5.6 ℃，盛花 −0.6 ℃，未熟果 −2.2 ℃。不能替代设施内整株阈值。']
};
function context(id){
 if(crops[id]){
  const [name,stage,range]=crops[id];
  return ['FAO 第 4 章表 4.5 · '+name+' · '+stage,chapter+'#bm10.6',
   '原表'+(stage==='Flowering'?'开花':'萌发')+'栏列出临界受害范围（原表顺序）“'+range+'” ℃。只供核对该阶段的受害资料，不能证明全季整株致死阈值。'];
 }
 if(['apple','pear','peach'].includes(id)){
  const {summary}=compareFrost(id,'t10');
  return ['FAO 第 4 章表 4.7 · 10% 栏',source,'控温 30 分钟，观察部位预计 10% 受冻死亡。'+summary+'不能推及全树或所有品种。'];
 }
 if(!sources[id])throw Error('Missing frost evidence '+id);
 return sources[id];
}
export function frostReview(table,id,name,value,other){
 const [ref,url,detail]=context(id);
 const use=table==='AGRO_PROFILES'?'trialEngine.ts · 与最低温比较，部分阶段另调低 2.5 ℃':'phenologyEngine.ts · 用模型温度与该值之差扣减健康分';
 const match=other==null?'没有对应行':other===value?'两表同值，不能互证':'两表不一致';
 const note=use+'。'+match+'。'+detail+(value>0?' 正温下的冷害与组织结冰导致的冻害须分开，见 FAO 第 4 章开头。':'')+' 原值和旧版扣分均未获验证。';
 const links=url+(value>0?' '+chapter+'#bm10':'');
 return {ref,url:links,note,row:[table+'['+id+'].frostLimit',name,id,value,other??'',use,match,'待核',ref,note,links]};
}
