// A reviewed interaction is not a general score or a recommendation.
import {readFileSync} from 'node:fs';
const papers=JSON.parse(readFileSync(new URL('./visitor-papers.json',import.meta.url),'utf8'));
const ref=(id,where)=>{
 const p=papers[id];
 return [p.author+' 等（'+p.year+'）· '+where,'https://doi.org/'+p.doi];
};
const cornell=(name,title)=>['康奈尔大学 · '+title,'https://biocontrol.entomology.cornell.edu/parasitoids/'+name+'.php'];
const evidence={
 'ladybug-propylea':['Propylea japonica','aphids','玉米和棉田有捕食蚜虫的记录。未核定专食性。',[ref('0044379','Introduction')]],
 'ladybug-stethorus':['Stethorus punctillum','spider-mites','研究记录了捕食叶螨的行为，不支持把它写成只能吃这一种食物。',[ref('0020018','图 2')]],
 'lacewing-chrysopa':['Chrysopa pallens','aphids-small-insects','文献背景列出蚜虫、蓟马等猎物。仅说明捕食关系，不采用数量描述。',[ref('0067151','Background')]],
 'hoverfly-black-banded':['Episyrphus balteatus','aphids','幼虫能捕食蚜虫。另一研究记录了访花活动，不能把幼虫食谱套给成虫。',[ref('0072997','Introduction'),ref('0310572','表 1、Discussion')]],
 'hoverfly-drone':['Eristalis tenax','flowers','花上的成蝇取食花粉、花蜜。另一研究记录访花，不能从访问次数推算传粉贡献。',[ref('0194167','摘要及 Introduction'),ref('0310572','表 1、Discussion')],'访花记录'],
 'parasitoid-trichogramma':['Trichogramma spp.','moth-eggs','旧记录只到属。以 T. ostriniae 寄生亚洲玉米螟的卵为例。成蜂体长原文为小于 0.5 毫米，不能证明等于 0.5 毫米。',[cornell('trichogramma','Trichogramma ostriniae · 导言、Appearance')],'属内例证'],
 'parasitoid-encarsia':['Encarsia formosa','whiteflies','温室作物上与粉虱为寄生关系。这里的 hosts 指寄主，不能套用捕食者的食物解释。',[cornell('encarsia','Encarsia formosa · 导言')]],
 'mantis-chinese':['Tenodera sinensis','insects','研究记录了成螳螂捕食采食蜜蜂。能捕食昆虫不等于总能帮助作物，旧有益标签不能直接采用。',[ref('0087459','图 1、Results')],'需区分情境'],
 'flower-bug':['Orius sauteri','thrips-mites','一篇实验用叶螨作猎物，另一篇讨论了蓟马防控背景。两条记录不是同一项试验。',[ref('0061129','Materials and Methods'),ref('0245165','Discussion · 引文 44')]],
 'ground-beetle-pterostichus':['Harpalus sp.','seeds-small-insects','只查到同属 H. affinis 的取食种子记录，不能确认旧表物种或其捕食小昆虫的说法。',[ref('0187167','摘要、Introduction')],'待核','待核'],
 'honeybee-chinese':['Apis cerana','flowers-crops','云南的兰科植物访花和传粉记录。未核定亚种或旧表所泛指的农作物。',[ref('0053695','Observation on visiting behavior of pollinators')],'生态作用示例','待核'],
 'carpenter-bee':['Xylocopa appendiculata','flowers','日本岐阜记录到访花，研究者依据网罩对照讨论其传粉贡献。仅适用于 Clerodendrum trichotomum 研究情境。',[ref('0033803','表 1、表 3、图 3、Discussion')]],
 'predatory-mite':['Phytoseiulus persimilis','spider-mites','捕食二斑叶螨的记录。捕食螨不属于昆虫。',[ref('0042889','摘要及 Introduction')]]
};
export function foodReview(r,field,position){
 const entry=evidence[r.key];
 if(!entry||entry[0]!==r.latin||!['type','hosts'].includes(field))return null;
 const [,host,example,sources,role='生态作用示例',relation='食物或寄主示例']=entry;
 if(r.hosts?.length!==1||r.hosts[0]!==host||r.type!=='beneficial')return null;
 const state=field==='type'?role:role==='属内例证'?role:relation;
 const note=example+(field==='type'?' 不能把情境作用当作固定的益害标签。':' 仅核对列举的关系，未核实全部食谱、寄主或生活阶段。');
 const ref=sources.map(x=>x[0]).join(' / '),url=sources.map(x=>x[1]).join(' ');
 return {state,ref,url,note,row:[position,r.name,r.latin,field,String(r[field]),state,note,ref,url]};
}
