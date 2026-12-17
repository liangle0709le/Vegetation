// Source code establishes what an enum does. It cannot establish anatomy.
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const read=path=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
const archive='components/bio/BioEncyclopedia.tsx';
const iconFile=ts.createSourceFile(archive,read(archive),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const declaration=iconFile.statements.filter(ts.isVariableStatement)
 .flatMap(s=>[...s.declarationList.declarations]).find(v=>v.name.getText()==='ARCH_ICON');
const icons=new Map(declaration.initializer.properties.map(p=>[p.name.getText(),p.initializer.text]));
if(!read(archive).includes('ARCH_ICON[sp.archetype]'))throw Error('Inspect revised display mapping');
const types='engine/bio/insectsPests.ts';
const allowed=new Set([...read(types).match(/export type Archetype = ([^;]+);/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]));
export const displayHeader=['旧记录位置','旧中文标签（未核）','显示键','旧版图标','新版同键举例','核验范围','代码位置'];
export function displayReview(record,position,visitor){
 const key=record.archetype;
 if(!allowed.has(key)||!icons.has(key))return null;
 const state='旧版图标键';
 const ref='ARCH_ICON[sp.archetype]';
 const code='src/'+types+' · Archetype / src/'+archive+' · ARCH_ICON';
 const note='旧界面按 '+key+' 选择图标，未确认物种、体长、形态或生态角色。';
 const text=visitor?'新版独立配置 '+visitor.archetype+'，仅作'+(visitor.rank==='family'?'科':'种')+'级分类示例。':'新版无同记录键。';
 return {state,ref,note:note+code,url:'',row:[position,record.name,key,icons.get(key),text,note,code]};
}

// Body length and feeding roles are reviewed independently of icon selection.
// These comparisons do not validate generic model size or any production parameters.
const cornell='https://biocontrol.entomology.cornell.edu/predators/';
const adw='https://animaldiversity.org/accounts/';
const sources={
 'ladybug-seven':['Coccinella septempunctata','aphids-on-crops',7,'康奈尔大学 · Coccinella septempunctata',cornell+'Coccinella.php',
  'Appearance · 成虫约 7–8 mm。','Habitat (Crops) / Pests Attacked · 多种作物上的蚜虫是其猎物之一。'],
 'ladybug-harmonia':['Harmonia axyridis','aphids',7,'康奈尔大学 · Harmonia axyridis',cornell+'Harmonia.php',
  'Appearance · 资料写成虫约 6 mm，不能证明旧值 7 mm。','Pests Attacked · 可捕食蚜虫、蚧类和木虱。'],
 'ladybug-cryptolaemus':['Cryptolaemus montrouzieri','mealybugs',4,'康奈尔大学 · Cryptolaemus montrouzieri',cornell+'Cryptolaemus.php',
  'Appearance · 成虫约 3–4 mm。','Pests Attacked · 可捕食部分粉蚧，也取食一些软蚧。'],
 'honeybee-italian':['Apis mellifera','flowers-crops',13,'Animal Diversity Web · Apis mellifera',adw+'Apis_mellifera/',
  'Physical Description · 工蜂成体约 10–15 mm。只核到种，不能确认意大利蜂亚种。','Food Habits / Ecosystem Roles · 采集花粉和花蜜，能帮助植物传粉。仅为物种层面的角色示例。']
};
export const traitHeader=['旧记录位置','旧中文标签（未核）','拉丁名','字段','取值','状态','适用范围','资料','原文'];
export function traitReview(r,field,position){
 const source=sources[r.key];
 if(!source||r.latin!==source[0])return null;
 const [,host,size,ref,url,length,food]=source;
 let state,note;
 if(field==='sizeMm'&&r.sizeMm===size){
  state=r.key==='ladybug-harmonia'?'体长需复查':'成体长度示例';
  note=length+' 文献范围不能证明所有个体同长。';
 }else if(field==='hosts'&&r.hosts.length===1&&r.hosts[0]===host){
  state='食物来源示例';
  note=food+' 旧 hosts 在这里表示食物来源，不代表专一寄主。';
 }else if(field==='type'&&r.type==='beneficial'){
  state='生态作用示例';
  note=food+' 只在相应情境说明其作用，不概括所有影响。';
 }else return null;
 if(r.key==='honeybee-italian'){
   state='待核';
   note+=' 该证据只涉及西方蜜蜂种级资料，不能确认意大利蜂亚种的旧字段。';
 }
 return {state,note,ref,url,row:[position,r.name,r.latin,field,String(r[field]),state,note,ref,url]};
}
