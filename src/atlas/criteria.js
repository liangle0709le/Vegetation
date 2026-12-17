import {fruitScope} from './fruitChecks.js';
import {fieldCheck} from './fieldChecks.js';
import {schedules, stageSource} from './stages.js';

// Each entry points to a printed page and a principal growth stage, or to a
// specific code where the illustrated feature supports that level of detail.
// Classroom subdivisions may share a reference. No elapsed days are implied.
const refs={};
function map(ids,table){
 for(const id of ids.split(' ')) refs[id]=table;
}
map('wheat',{sprout:'18 0–1',tillers:'19 2',stem:'19 3',head:'20 5',flower:'21 6',fill:'21 7',full:'22 8'});
map('rice',{sprout:'23 0–1',tillers:'24 2',stem:'24 3',head:'25 5',flower:'26 6',fill:'26 7',full:'27 8'});
map('maize',{sprout:'28 0–1',stem:'29 3',head:'29 5',flower:'30 63–65',fill:'30 7',full:'31 8'});
map('sorghum',{sprout:'3 幼苗',stem:'3 茎秆伸长',head:'3 穗伸出',flower:'3 开花',fill:'3 籽粒充实',full:'3 生理成熟'});
map('soybean',{sprout:'58 10',leaf:'58 1',flower:'60 6',young:'61 7',full:'61 7',dry:'61 8'});
map('peanut',{sprout:'68 1',leaf:'69 2',flower:'70 6',peg:'70 66',young:'71 71',full:'71 79'});
map('rapeseed',{sprout:'32 10',rosette:'32 1',bud:'34 5',flower:'34 6',full:'35 7',dry:'35 8'});
map('cotton',{sprout:'63 10',leaf:'63 1',bud:'65 5',flower:'65 6',young:'66 7',full:'66 8'});
map('potato',{sprout:'51 0',leaf:'52 1',runner:'54 40前',young:'54 40',full:'54 4'});
map('sunflower',{sprout:'42 10',leaf:'42 1',bud:'43 5',opening:'44 61',full:'44 65',dry:'45 8'});
map('rose lily lotus hibiscus daffodil cosmos marigold zinnia daisy poppy',
 {sprout:'14 0–1',leaf:'14 1',bud:'16 5',opening:'16 6',full:'16 6'});
map('apple pear',{sprout:'73 0',bud:'74 5',flower:'75 6',young:'75 7',grow:'75 7',full:'76 8'});
map('peach cherry plum',{sprout:'77 0',bud:'78 5',flower:'79 6',young:'79 7',grow:'79 7',full:'80 8'});
map('citrus lemon',{leaf:'81 1',bud:'82 5',flower:'83 6',young:'83 7',grow:'83 7',full:'84 8'});
map('strawberry',{leaf:'89 1',bud:'90 5',flower:'91 6',young:'91 7',grow:'91 7',full:'92 8'});
map('grape',{sprout:'93 0',bud:'94 5',flower:'94 6',young:'95 7',grow:'95 7',full:'95 8'});
map('persimmon',{sprout:'14 0',bud:'16 5',flower:'16 6',young:'16 69',grow:'16 7',full:'17 8'});
map('cucumber pumpkin',{sprout:'125 10',leaf:'125 1',bud:'126 5',flower:'127 6',young:'16 69',full:'128 8'});
refs.cucumber={...refs.cucumber,full:'127 7'};
map('tomato eggplant pepper',{sprout:'129 10',leaf:'129 1',bud:'130 5',flower:'131 6',young:'16 69',full:'132 8'});
refs.eggplant={...refs.eggplant,full:'131 7'};
map('pea',{sprout:'133 0–1',leaf:'133 1',flower:'135 6',young:'135 7',full:'135 7'});
map('bean',{sprout:'137 0–1',leaf:'137 1',flower:'139 6',young:'139 7',full:'139 7'});
map('carrot radish',{sprout:'107 10',leaf:'107 1',young:'108 4',full:'108 49'});
map('lettuce',{sprout:'111 10',leaf:'111 1',rosette:'111 1',young:'112 41',full:'112 4'});

// BBCH 10 describes unfolded cotyledons. Diary emergence (09) is earlier.
export function criterion(id,index){
 const stage=schedules[id].stages[index];
 const [page,code]=refs[id][stage.key].split(' ');
 const general=Number(page)<18 && id!=='sorghum';
 const [url]=stageSource(id);
 const scope=id==='pumpkin'&&!general?'瓜类借用':id==='bean'?'矮生菜豆借用':fruitScope[id]?.[0]||'';
 const section=general?'通用分期':scope||schedules[id].section;
 const ref=id==='sorghum'?'KSU C687 · '+code:(general?'通用 ':scope?scope+' ':'')+'BBCH '+code;
 return {...stage,check:fieldCheck(id,stage.key),page,code,ref,general,section:id==='sorghum'?'粒用高粱':section,
   citation:ref+' · 第 '+page+' 页',url:url.split('#')[0]+'#page='+page};
}
