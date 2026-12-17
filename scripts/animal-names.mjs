import {whiteflyDevelopment} from '../src/atlas/animalGroups.js';
// This is a review of scientific strings, not a validation of vernacular names
// or of any biological parameters. Keep the snapshot out of classroom bundles.
import {groupInfo} from '../src/atlas/animalGroups.js';
import {readFileSync} from 'node:fs';
const matches=JSON.parse(readFileSync(new URL('./gbif-names.json',import.meta.url),'utf8'));
const orders={
 鞘翅目:'Coleoptera',脉翅目:'Neuroptera',双翅目:'Diptera',膜翅目:'Hymenoptera',螳螂目:'Mantodea',
 半翅目:'Hemiptera',蜻蜓目:'Odonata',革翅目:'Dermaptera',竹节虫目:'Phasmida',蜚蠊目:'Blattodea',
 缨翅目:'Thysanoptera',直翅目:'Orthoptera',鳞翅目:'Lepidoptera'
};
const families={
 瓢虫科:'Coccinellidae',草蛉科:'Chrysopidae',食蚜蝇科:'Syrphidae',茧蜂科:'Braconidae',蚜小蜂科:'Aphelinidae',
 螳科:'Mantidae',猎蝽科:'Reduviidae',花蝽科:'Anthocoridae',步甲科:'Carabidae',隐翅虫科:'Staphylinidae',
 狼蛛科:'Lycosidae',园蛛科:'Araneidae',蜜蜂科:'Apidae',蜻科:'Libellulidae',蜓科:'Aeshnidae',蟌科:'Coenagrionidae',
 扇蟌科:'Platycnemididae',萤科:'Lampyridae',蚁科:'Formicidae',胡蜂科:'Vespidae',白蚁科:'Termitidae',
 叶螨科:'Tetranychidae',跗线螨科:'Tarsonemidae',植绥螨科:'Phytoseiidae',瘿螨科:'Eriophyidae',
 实蝇科:'Tephritidae',果蝇科:'Drosophilidae',潜蝇科:'Agromyzidae',瘿蚊科:'Cecidomyiidae',蚊科:'Culicidae',
 飞虱科:'Delphacidae',叶蝉科:'Cicadellidae',蚜科:'Aphididae',蝽科:'Pentatomidae',盲蝽科:'Miridae',
 网蝽科:'Tingidae',缘蝽科:'Coreidae',粉虱科:'Aleyrodidae',木虱科:'Psyllidae',蝉科:'Cicadidae',
 盾蚧科:'Diaspididae',粉蚧科:'Pseudococcidae',蓟马科:'Thripidae',蝗科:'Acrididae',蝼蛄科:'Gryllotalpidae',
 蟋蟀科:'Gryllidae',螽斯科:'Tettigoniidae',蚱科:'Tetrigidae',驼螽科:'Rhaphidophoridae',
 夜蛾科:'Noctuidae',螟蛾科:'Pyralidae',草螟科:'Crambidae',菜蛾科:'Plutellidae',粉蝶科:'Pieridae',
 卷蛾科:'Tortricidae',果蛀蛾科:'Carposinidae',麦蛾科:'Gelechiidae',尺蛾科:'Geometridae',
 刺蛾科:'Limacodidae',蓑蛾科:'Psychidae',弄蝶科:'Hesperiidae',天蛾科:'Sphingidae',透翅蛾科:'Sesiidae',
 木蠹蛾科:'Cossidae',凤蝶科:'Papilionidae',蛱蝶科:'Nymphalidae',灰蝶科:'Lycaenidae',
 天牛科:'Cerambycidae',象甲科:'Curculionidae',锹甲科:'Lucanidae',叶甲科:'Chrysomelidae',
 芫菁科:'Meloidae',叩甲科:'Elateridae',吉丁虫科:'Buprestidae',广肩小蜂科:'Eurytomidae',叶蜂科:'Tenthredinidae'
};

// Exact accepted-name checks run before this narrower family-level review.
// Do not model the sexes as identical or use an insect-specific timing value.
function specialDevelopment(hit,metamorphosis){
 if(hit.order!=='Hemiptera')return null;
 const {family,canonicalName:latin,usageKey}=hit;
 const flies=family==='Aleyrodidae';
 if(!flies&&!['Diaspididae','Pseudococcidae','Margarodidae'].includes(family))return null;
 const mealy=family==='Pseudococcidae';
 const refs=['GBIF '+usageKey,'北卡罗来纳州立大学 ENT 425 · Development'];
 const urls=['https://www.gbif.org/species/'+usageKey,whiteflyDevelopment.url];
 let note=latin+' · '+family+'。';
 if(flies){
  refs.push('UC IPM · Whiteflies · Identification and Life Cycle');
  urls.push(whiteflyDevelopment.guide);
  note+=whiteflyDevelopment.description;
 }else{
  refs.push('Chen 等（2021）摘要');
  urls.push('https://doi.org/10.1111/1755-0998.13376');
  note+='蚧虫在类群层面归为不完全变态。雌雄发育可能有差异，不能把白蜡虫个例当作该种的发育序列。';
  if(mealy){
   refs.push('Muramatsu 等（2020）摘要');
   urls.push('https://doi.org/10.1371/journal.pone.0231451');
   note+='粉蚧类雄虫可经过类似蛹的阶段，雌虫成体无翅。';
  }
  if(latin==='Icerya purchasi')note+='科名依 GBIF Backbone，其他体系的差异见 Family-paths.csv。';
 }
 return {state:metamorphosis==='incomplete'?'类群依据支持':'发育分类需复查',
   note:note+'仅核类群分类，不验证种级参数。',ref:refs.join(' / '),url:urls.join(' ')};
}
export function checkAnimal({latin,order,family,metamorphosis},field){
 const hit=matches[latin];
 const url=hit?.usageKey?'https://www.gbif.org/species/'+hit.usageKey:'';
 const ref=url?'GBIF '+hit.usageKey:'';
 const result=(state,note)=>({state,note,ref,url});
 if(!hit)return result('待核','无单一完整种名或无核对记录。不能由属、科或多个候选推定物种。');
 if(hit.matchType!=='EXACT'||hit.canonicalName!==latin||hit.kingdom!=='Animalia'||
   !['SPECIES','SUBSPECIES'].includes(hit.rank)||!url)
    return result('待核','未精确匹配到该种或亚种。上级分类或近似命中不能作物种依据。');
 if(hit.status!=='ACCEPTED')return result('待核','GBIF 标为 '+hit.status+'，需核对接受名及原始文献。');
 if(field==='latin')return result('学名精确命中',hit.scientificName+'。仅核到分类库接受名，未证明中文名称对应或物种鉴定。');
 if(field==='metamorphosis'){
   const reviewed=specialDevelopment(hit,metamorphosis);
   if(reviewed)return reviewed;
   const lesson=groupInfo(hit.order||'',hit.family);
   if(!lesson)return result('待核','当前分类未覆盖或需单独核实该类群的发育过程。');
   const state=lesson.key==='arachnid'?'分类不适用':lesson.key===metamorphosis?'类群依据支持':'发育分类需复查';
   const note=latin+' · GBIF '+hit.usageKey+'，'+hit.order+'。北卡罗来纳州立大学 ENT 425 · '+lesson.section+'。'+
      lesson.name+'。'+lesson.description+' 只核类群，不核种级生理指标。';
   return {state,note,ref:'GBIF '+hit.usageKey+' / ENT 425',url:lesson.url};
 }
 const mapped=(field==='order'?orders:families)[field==='order'?order:family];
 const found=hit[field];
 const note=latin+' · GBIF '+(field==='order'?'目':'科')+'为 '+(found||'未列')+'。';
 if(!mapped||!found)return result('待核',note+'需复查分类体系及中文名称。');
 return result(mapped===found?'分类对照一致':'分类需复查',note+'旧字段按项目对照表译为 '+mapped+'。仅核拉丁分类层级。');
}

const comparisons=JSON.parse(readFileSync(new URL('./family-crosscheck.json',import.meta.url),'utf8'));
export const familyHeader=['旧称','拉丁学名','旧表科名','旧表对应','GBIF Backbone','Catalogue of Life','COL 接受状态','欧洲核酸档案库 ENA','复核结果','GBIF','COL 记录','COL 数据集','ENA 分类'];
export function familyReview({name,latin,family},db=comparisons){
 const cross=db[latin],gbif=matches[latin],previous=families[family];
 if(!cross?.family?.trim()||!gbif?.family||!previous||
    !['ACCEPTED','PROVISIONALLY_ACCEPTED'].includes(cross.status))return null;
 const caveat=cross.status==='PROVISIONALLY_ACCEPTED'?'COL 为暂接受名。':'';
 const conclusion=!cross.enaFamily?'ENA 本次未精确命中。保留待查。':
   cross.enaFamily===cross.family?
    (cross.family===previous?'COL 和 ENA 支持旧表。'+(gbif.family!==previous?'GBIF Backbone 不同。':'GBIF Backbone 也一致。'):'COL 和 ENA 均与旧表不同。建议核对原分类版本。'):
    'COL 和 ENA 的科级划分不同。保留各自口径。';
 const note='COL '+cross.family+'。'+(cross.enaFamily?'ENA '+cross.enaFamily+'。':'')+caveat+conclusion;
 return {note,row:[name,latin,family,previous,gbif.family,cross.family,cross.status,cross.enaFamily||'无精确记录',
   caveat+conclusion,'https://www.gbif.org/species/'+gbif.usageKey,
   'https://api.gbif.org/v2/species/match?scientificName='+encodeURIComponent(latin)+'&checklistKey=7ddf754f-d193-4cc9-b351-99906754a03b',
   'https://doi.org/10.48580/dgyy9','https://www.ebi.ac.uk/ena/taxonomy/rest/scientific-name/'+encodeURIComponent(latin)]};
}

// This second pass only traces records with both GET /v1/species/{key}
// responses in gbif-synonyms.json. The older strict name test stays separate.
const traces=JSON.parse(readFileSync(new URL('./gbif-synonyms.json',import.meta.url),'utf8'));
export const traceHeader=['旧中文标签（未核）','旧名','GBIF 名称状态','原等级','接受名','接受等级','目','科','旧名记录','接受名记录'];
const recordURL=key=>'https://www.gbif.org/species/'+key;
export function traceName(latin){
 const hit=matches[latin];
 if(!hit||hit.status!=='SYNONYM'||hit.matchType!=='EXACT'||hit.canonicalName!==latin)return null;
 const old=traces[hit.usageKey],current=traces[hit.acceptedUsageKey];
 const valid=r=>r?.kingdom==='Animalia'&&['SPECIES','SUBSPECIES'].includes(r.rank);
 if(!valid(old)||!valid(current)||old.canonicalName!==latin||old.key!==hit.usageKey||
    old.acceptedKey!==current.key||current.key!==hit.acceptedUsageKey||
    !['SYNONYM','HOMOTYPIC_SYNONYM','HETEROTYPIC_SYNONYM'].includes(old.taxonomicStatus)||
    current.taxonomicStatus!=='ACCEPTED'||old.family!==current.family||old.order!==current.order)return null;
 return {old,current};
}
export function traceReview(record,field){
 const {latin}=record;
 const strict=checkAnimal(record,field);
 if(strict.state!=='待核')return strict;
 const pair=traceName(latin);
 if(!pair)return strict;
 const {old,current}=pair;
 let ref='GBIF '+old.key+' → '+current.key;
 let url=recordURL(old.key)+' '+recordURL(current.key);
 const note='GBIF Backbone 将 '+latin+' 列为 '+current.canonicalName+' 的异名。'+
   (old.rank!==current.rank?'等级由 '+old.rank+' 变为 '+current.rank+'。':'')+
   '只核对分类库，不确认中文名称、观察对象或原参数。';
 const result=(state,msg='')=>({state,note:note+msg,ref,url});
 if(field==='latin')return result('异名链已核');
 if(field==='metamorphosis'){
   const lesson=groupInfo(current.order,current.family);
   if(!lesson)return strict;
   ref+=' / ENT 425';url+=' '+lesson.url;
   return result(lesson.key==='arachnid'?'分类不适用':lesson.key===record.metamorphosis?'类群依据支持':'发育分类需复查',
      lesson.name+'。'+lesson.description);
 }
 if(!['family','order'].includes(field))return strict;
 const mapped=(field==='order'?orders:families)[record[field]];
 if(!mapped||mapped!==current[field])return {...strict,note:note+'两份记录的对应层级均为 '+current[field]+'，旧中文分类仍需核对。',ref,url};
 return result('分类对照一致','两份记录均列为 '+mapped+'。');
}
export function synonymRow(record){
 const pair=traceName(record.latin);
 if(!pair)return null;
 const {old,current}=pair;
 return [record.name,old.canonicalName,old.taxonomicStatus,old.rank,current.canonicalName,current.rank,
   current.order,current.family,recordURL(old.key),recordURL(current.key)];
}
