import {crops,groups,stageSource,schedules} from './gallery.js';

const subjects=['大田作物','花卉','果树','蔬菜'];
const scope='品种或材料名有出处。照片和模型用于辨认形态，未据此确认品种或校准参数。';
// The locator describes the actual evidence read. A plant species page
// alone is insufficient unless it also lists the particular example.
const specifics={
 sweetpotato:['佛罗里达大学推广资料在品种一节列出 Beauregard。','大学推广资料'],
 okra:['佛罗里达大学推广资料列出 Clemson Spineless。','大学推广资料'],
 flax:['普渡大学亚麻资料列出蓝花品种 NorMan。','大学推广资料'],
 onion:['论文题名列出 Walla Walla Sweet Onion。','HortScience 论文题名'],
 buckwheat:['普渡大学荞麦资料的品种部分列出 Mancan。','大学推广资料'],
 wheat:['冬性与形态见《小麦新品种“中麦175”通过审定》摘要，品种名另见北京 2024—2025 年度冬小麦试验方案高产稳产组。','摘要及试验方案存档','https://openalex.org/W859752629','中麦175'],
 rice:['常规粳稻材料 Nanjing 9108。另篇分蘖研究的题名也列出该名称。','OpenAlex 摘要及论文题名','https://doi.org/10.3724/sp.j.1006.2020.02001','Nanjing 9108'],
 cotton:['望江县政府 2024 年 10 月 20 日测产报道末段列为当地主栽品种之一。','已保存的政府网页正文',null,'中棉所97'],
 eggplant:['浙南高山大棚引种试验的对照材料 Hangqie No.1。','OpenAlex 摘要',null,'Hangqie No.1'],
 sorghum:['论文题名中的 BTx623 是作图群体亲本之一。作为研究材料展示。','Crossref 论文题名',null,'BTx623'],
 peanut:['品种登记论文的题名列出 Georgia-06G。','Crossref 论文题名',null,'Georgia-06G'],
 lotus:['论文题名中的 China Antique。作为研究材料展示。','出版商论文题名',null,'China Antique'],
 lily:['论文题名列出麝香百合 Nellie White。','Acta Horticulturae 论文题名',null,'Nellie White'],
 hibiscus:['论文题名列出朱槿 Brilliant。','Crossref 论文题名',null,'Brilliant'],
 strawberry:['草莓品质比较研究的材料之一，原文作 Benihoppe。','Crossref 摘要',null,'Benihoppe'],
 apple:['研究题名中的 Fuji。','J-STAGE 论文题名',null,'Fuji'],
 pear:['采后品质研究的题名列出 Cuiguan。','Acta Horticulturae 论文题名',null,'Cuiguan'],
 citrus:['柑橘研究的摘要列出 Ponkan。','Crossref 摘要',null,'Ponkan'],
 cherry:['甜樱桃研究题名列出 Bing。','Crossref 论文题名',null,'Bing'],
};
const qindu=new Set(['maize','soybean','rapeseed','tomato','cucumber','peach']);

export function example(id){
 const {cultivar,source}=crops[id];
 const material=id==='sorghum'||id==='lotus';
 const label=material?'研究材料':'代表品种';
 const local=qindu.has(id);
 const term=id==='persimmon'?'Fuyu':cultivar.name;
 const defaults=local
  ?['见秦都区农业主导品种通知的附件 1。当地推荐不等于各地都适种。','2024 年政府名录']
  :['北卡罗来纳州立大学植物名录的 Cultivars / Varieties 栏列出 '+term+'。','大学品种名录'];
 if(!specifics[id]&&!local&&(!source?.doc.startsWith('https://plants.ces.ncsu.edu/')||cultivar.url!==source.doc))
   throw Error('Check cultivar evidence for '+id);
 const [detail,level,also,original=term]=specifics[id]||defaults;
 return {label,detail,level,also,original,url:cultivar.url,name:cultivar.name};
}

export function catalogueRows(){
 const header=['类别','作物','学名','示例类型','图鉴名称','来源中的名称','复核范围','文献定位','品种资料','交叉核对','植物资料','生育期依据','图鉴节点数','说明'];
 const rows=groups.flatMap((group,groupIndex)=>group.map(id=>{
  const c=crops[id],v=example(id);
  return [subjects[groupIndex],c.name,c.latin||'Triticum aestivum',v.label,v.name,v.original,v.level,v.detail,
   v.url,v.also||'',c.source?.doc||'https://www.fao.org/4/y4011e/y4011e06.htm',stageSource(id)[0],schedules[id].stages.length,scope];
 }));
 return [header,...rows];
}

const wheatImage={
 title:'正在成熟的小麦（K1443-2）',author:'Doug Wilson / USDA Agricultural Research Service',
 src:'https://www.ars.usda.gov/oc/images/photos/k1443-2/',license:'公有领域',
 link:'https://www.ars.usda.gov/oc/images/copyright/',original:'K1443-2'
};
export function imageRecord(id){
 const crop=crops[id],source=id==='wheat'?wheatImage:crop.source;
 const name=crop.cultivar.name;
 const caption=id==='wheat'?'成熟的小麦':crop.caption;
 let note='照片用于观察形态，不能据此确认品种。';
 if(id==='sunflower')note='照片为 Suncredible Yellow，正文以 '+name+' 为例。';
 if(id==='potato'||id==='pumpkin'){
  if(!source.title.includes(name))throw Error('Recheck photo title for '+id);
  note='原图标题也标注了 '+name+'。';
 }
 return {caption,note,source};
}
export function photoRows(){
 const head=['作物','图注','正文示例','照片与示例','来源标题或说明','署名','来源页','原图标识','许可或声明','许可链接','处理'];
 return [head,...groups.flat().map(id=>{
  const {caption,note,source:s}=imageRecord(id);
  if(!s.title||!s.src||!s.link||!s.license||!s.original)throw Error('Check photo credits for '+id);
  return [crops[id].name,caption,crops[id].cultivar.name,note,s.title,s.author||'未署名',s.src,s.original,s.license,s.link,id==='wheat'?'课堂配图':'缩放、转码，沿用原许可'];
 })];
}
