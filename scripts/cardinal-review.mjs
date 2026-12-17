// This reviewer has no classroom importers. A temperature range by crop
// cannot validate a specific cultivar, response curve or heat damage rule.
import {source,maizeSource,reading} from '../src/school/seedData.js';
export const kp='https://cloud.kepuchina.cn/newSearch/imgText?id=6972333006281261056';
export const cma='https://www.cma.gov.cn/kppd/kppdqxyr/kppdnyqx/201708/t20170809_445906.html';
export const al='https://www.aces.edu/blog/topics/lawn-garden/soil-temperature-conditions-for-vegetable-seed-germination/';
export const cardinal={
 rice:['水稻',[10,12],[30,32],[36,38]],
 wheat:['小麦',[3,4.5],[20,22],[30,32]],
 maize:['玉米',[8,10],[30,32],[40,44]],
 rapeseed:['油菜',[4,5],[20,25],[30,32]]
};
export const cmaRice=[[10,12],[30,32],[35,38]];
// OSU table one and Alabama table one have different column orders.
// Keep only named single-temperature fields, never the optimum range column.
export const germinationF={maize:[50,95,105],tomato:[50,85,95],eggplant:[60,85,95],cucumber:[60,95,105]};
const keys=['baseTemp','optTemp','maxTemp'];
const titles=['最低','最适','最高'];
const uses={
 AGRO_PROFILES:['试验逐日积温起点及相对热效应下限','试验相对热效应及进度，沙盘温差评分','试验日均温截顶、相对热效应及另加偏移的热害判据'],
 CROP_METADATA:['沙盘热量起点','沙盘热量转折点','沙盘热量下降至零的温度及高温扣分线']
};
export const cardinalHeader=['字段位置','原对象','作物编号','原值 ℃','另一表 ℃','两表对照','旧版用途','科普中国行名','三基点列','科普中国范围 ℃','数值对照','发芽土温对照 °F','审核状态','来源编号或线索','证据和适用条件','来源'];
import {eggplantSources} from '../src/school/daylight.js';
export function auditTemperature(table,id,name,field,value,other,prior){
 const i=keys.indexOf(field);
 if(i===-1||!Object.hasOwn(uses,table)||!Number.isFinite(value))throw Error('Unexpected temperature field');
 const use=uses[table][i],same=other==null?'仅一表':other===value?'同值，不能互证':'两表不一致';
 const row=cardinal[id],range=row?.[i+1],soil=germinationF[id]?.[i];
 let state=prior.state,ref=prior.ref,note=prior.note,url=prior.url,comparison='无该作物行';
 if(range){
   const [low,high]=range;
   const ok=value>=low&&value<=high;
   comparison=ok?'范围内':'超出范围';
   const extra='科普中国《农作物生长的三基点温度》'+row[0]+'行，'+titles[i]+'温度 '+low+'–'+high+' ℃，原值'+(ok?'落在范围内':'不在此范围内')+'。';
   const keep=state!=='待核'||Boolean(url);
   if(state==='待核'&&ok)state='范围内示例';
   note=extra+(keep?note:'')+' 只核对一般范围，不能校准指定品种、全季进度或热害评分。';
   if(id==='rice'&&field==='maxTemp')note+=' 两份科普资料的下端分别为 36 和 35 ℃，保留两者。';
   ref='1 · 三基点温度范围表'+(keep?' / '+ref:'');
   url=[kp,url].filter(Boolean).join(' ');
 }
 if(soil!=null){
   const crop=reading(id,20).crop;
   const line=crop+' · 发芽土温'+titles[i]+'值 '+soil+' °F（约 '+((soil-32)*5/9).toFixed(1)+' ℃）。两份推广表这一列相同，不能用来验证全生育期的温度参数。';
   note=(url?note+' ':'')+line;
   ref=[ref,'OSU 首表及 Alabama 表 1 · '+crop].filter(Boolean).join(' / ');
   url=[url,source,al].filter(Boolean).join(' ');
 }
 if(id==='eggplant'){
   const [label,link]=eggplantSources[i===1?0:1];
   note+=' '+[
     'PROTA 记载气温降到 10～12 ℃ 以下生长停止。生长停止范围不能直接确定积温起算点。',
     'PROSEA 分白天 25～35 ℃、夜间 20～27 ℃ 两个适温范围。不能据此推导单一的全季日均最适温。',
     'PROTA 称超过 40 ℃ 生长和坐果受抑。受抑不等于停止生长，也不能据此确定高温截止点。'
   ][i];
   ref=[ref,label].filter(Boolean).join(' / ');
   url=[url,link].filter(Boolean).join(' ');
 }
 if(id==='maize'){
   note+=' 德州市农科院《玉米气候指标》'+[
     '1.1 的 8～10 ℃ 指发芽最低温度。',
     '2.1 的拔节至孕穗为 24～26 ℃，3.1 的抽穗至开花为月平均 25～28 ℃。两者都不能当作全季最适温。',
     '3.2 说明开花期高温伴随低湿、缺水时的不利影响，没有给出整季生长上限。'
   ][i];
   ref+=' / 8 · 玉米气候指标';url+=' '+maizeSource;
 }
 if(id==='cotton'&&i===0)note+=' 科普中国原表只有水稻、小麦、玉米、油菜，不能把扩展估计作为棉花原表值。';
 note=use+'。'+(same==='两表不一致'?'另一表为 '+other+' ℃，两表不一致。':'')+note;
 return {state,ref,url,note,row:[table+'['+id+'].'+field,name,id,value,other??'',same,use,row?.[0]??'',titles[i],range?.join('–')??'',comparison,soil??'',state,ref,note,url]};
}
