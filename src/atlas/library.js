import {taskRows,hasPair,pollenSource} from './plantHunt.js';
import {example,catalogueRows,photoRows,imageRecord} from './varieties.js';
import {csvFile} from '../download.js';
import { stageSource } from './stages.js';
import {groups,crops} from './catalog.js';

const el=s=>document.querySelector(s);
const topics=[...document.querySelectorAll('nav button')];
const list=el('#directory'), article=el('article'), observe=el('.observe'), refs=el('footer details');
const photo=el('#photo img'), caption=el('.field figcaption');
const wheat={article:article.innerHTML,observe:observe.innerHTML,refs:refs.innerHTML,photo:photo.dataset.src,alt:photo.alt,caption:caption.textContent};
let photos;
const records=new Map();
function link(url,label){
 const a=document.createElement('a');
 a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';
 return a;
}
function paragraph(...items){
 const p=document.createElement('p');p.append(...items);refs.appendChild(p);
}
function varietyEvidence(id,note,source){
 const v=example(id);
 const facts=article.querySelector('dl');
 const value=facts.querySelector('dd');
 const button=document.createElement('button');
 button.type='button';
 button.id='varietyToggle';
 button.textContent=v.name;
 button.setAttribute('aria-label',v.name+'，查看照片和模型依据');
 button.setAttribute('aria-controls','varietyInfo');
 button.setAttribute('aria-expanded','false');
 const panel=document.createElement('section');
 panel.id='varietyInfo';
 panel.hidden=true;
 const question=document.createElement('strong');
 question.textContent='照片里的是 '+v.name+' 吗？';
 const answer=document.createElement('p');
 answer.textContent=note;
 const model=document.createElement('p');
 model.textContent='三维模型用于观察器官和生长变化，不能用来鉴定品种。';
 panel.append(question,answer,model,link(source.src,'原图说明 ↗'),'　',link(v.url,v.label+'来源 ↗'));
 button.onclick=()=>{
   panel.hidden=!panel.hidden;
   button.setAttribute('aria-expanded',String(!panel.hidden));
 };
 value.replaceChildren(button);
 facts.after(panel);
}
function examplesPanel(id){
 const v=example(id);
 const card=document.createElement('div');
 card.className='exampleInfo';
 const title=document.createElement('strong');
 title.textContent=v.label+' · '+v.name;
 const line=document.createElement('p');
 line.textContent=v.detail;
 card.append(title,line,link(v.url,v.level+' ↗'));
 if(v.also)card.append('　',link(v.also,'交叉核对 ↗'));
 const download=document.createElement('button');
 download.type='button';download.id='varietyExport';
 download.textContent='下载 40 种作物依据';
 download.onclick=()=>csvFile('作物品种依据.csv',catalogueRows());
 const tasks=document.createElement('button');
 tasks.type='button';tasks.id='taskExport';
 tasks.textContent='下载观察题与答案';
 tasks.onclick=()=>csvFile('图鉴观察题.csv',taskRows());
 const credits=document.createElement('button');
 credits.type='button';credits.id='photoExport';credits.textContent='下载图片来源';
 credits.onclick=()=>csvFile('作物图片来源.csv',photoRows());
 card.append(download,credits,tasks);refs.append(card);
}
function present(id){
 const data=crops[id];
 document.title=data.name+' · 作物图鉴 | 二十四节气 · 数字农田';
 el('#wheat').setAttribute('aria-label',data.name+'三维模型。拖动旋转，滚轮缩放，悬停或点按查看部位。');
 observe.open=refs.open=false;
 if(id==='wheat'){
   article.innerHTML=wheat.article;observe.innerHTML=wheat.observe;refs.innerHTML=wheat.refs;
   photo.src=wheat.photo;photo.alt=wheat.alt;caption.textContent=wheat.caption;
   return;
 }
 const {name,taxon,latin,cultivar,type,organ,use,intro,shape,habit,question,source:s}=data;
 photos??=JSON.parse(el('#photos')?.textContent||'{}');
 photo.src=photos[id]||'./atlas/photos/'+id+'.webp';
 photo.alt=caption.textContent=data.caption;
 article.innerHTML=`<div class="kicker">${taxon}</div><h1>${name}</h1><div class="latin"><i>${latin}</i></div>
   <p class="intro">${intro}</p><dl>
   <div><dt>${example(id).label}</dt><dd>${cultivar.name}</dd></div><div><dt>类型</dt><dd>${type}</dd></div>
   <div><dt>${id==='lotus'?'利用部位':groups[1].includes(id)?'观赏部位':'收获部位'}</dt><dd>${organ}</dd></div><div><dt>主要用途</dt><dd>${use}</dd></div></dl>
   <h2>形态特征</h2><p>${shape}</p><h2>生长与利用</h2><p>${habit}</p>`;
 observe.innerHTML='<summary>想一想</summary><p>'+question+'</p>';
 refs.innerHTML='<summary>资料来源</summary>';
 if(id==='maize')paragraph('模型中剥开了部分苞叶和籽粒，便于观察穗轴。');
 const school=({rapeseed:'Native Plant Trust · Go Botany',rice:'联合国粮农组织 · 水稻生产方式',citrus:'普渡大学 · Mandarin Orange'})[id]||'北卡罗来纳州立大学 · '+latin;
 paragraph('生育期　',link(...stageSource(id)));
 if(id==='potato')paragraph('块茎与芽眼　',link('https://extension.oregonstate.edu/gardening/techniques/vegetative-plant-parts','俄勒冈州立大学 · Specialized belowground stems'));
 if(id==='poppy')paragraph('萼片在花开放时脱落。',link('https://www.nzflora.info/factsheet/taxon/Papaver.html','《新西兰植物志》· Papaver'));
 if(id==='peanut')paragraph('果针与荚果　',link('https://nationalpeanutboard.org/articles/how-peanuts-grow/','美国国家花生委员会 · 花生的生长过程'));
 if(id==='sunflower')paragraph('花盘发育　',link('https://www.ndsu.edu/agriculture/extension/publications/sunflower-production-guide','北达科他州立大学 · 向日葵生产指南'));
 if(id==='rapeseed')paragraph('开花与结荚　',link('https://www.canolacouncil.org/canola-encyclopedia/growth-stages/','加拿大油菜委员会 · 油菜生育期'));
 if(hasPair(id)){
   paragraph('雌花与雄花　',link(pollenSource(id),'马里兰大学推广部 · '+(id==='pumpkin'?'南瓜类':'黄瓜')));
   paragraph('模型选用同株有雌、雄花的例子。花心结构放大，花朵数量和位置仅作示意。');
 }
 paragraph('植物资料　',link(s.doc,school));
 if(s.study&&s.study!==cultivar.url)paragraph('延伸阅读　',link(s.study,s.paper));
 const university='https://extension.oregonstate.edu/gardening/techniques/';
 paragraph('部位功能　俄勒冈州立大学 · ',link(university+'vegetative-plant-parts','营养器官'),'　',link(university+'reproductive-plant-parts','繁殖器官'));
 paragraph('照片　',link(s.src,s.title),' · ',s.author||'未署名',' · ',link(s.link,s.license),'（缩放、转码，沿用原许可）');
 paragraph('滑轨选取典型观察节点，间距不代表天数。模型按观察需要调整比例，未按代表品种实测校准。照片仅作对照。');
}
export function directory(onChange){
 let active;
 const open=(id,requestedStage)=>{
   if(id===active)return;
   const group=groups.findIndex(g=>g.includes(id));
   if(group<0)return open('wheat');
   records.set(group,id);
   active=id;
   const {caption:label,note,source:s}=imageRecord(id);
   const modal=el('#lightbox');
   if(modal.open)modal.close();
   modal.querySelector('img').alt=label;
   modal.querySelector('p').replaceChildren(note,document.createElement('br'),link(s.src,s.author||'照片来源'),' · ',link(s.link,s.license));
   el('#photo').title=note;
   topics.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)));
   list.replaceChildren(...groups[group].map(key=>{
     const b=document.createElement('button');
     b.type='button';b.textContent=crops[key].name;b.dataset.crop=key;
     b.setAttribute('aria-pressed',String(key===id));
     b.onclick=()=>choose(key);
     return b;
   }));
   present(id);
   varietyEvidence(id,note,s);
   examplesPanel(id);
   const field=document.createElement('a');
   field.className='cta';field.href=document.querySelector('header a.brand').getAttribute('href')+'#plots-'+id;
   field.textContent='四田生育期 →';
   if(hasPair(id)){
     const guest=document.createElement('a');
     guest.className='cta';guest.href=document.querySelector('header a.brand').getAttribute('href')+'#visits';
     guest.textContent='访花与传粉 →';article.append(guest);
   }
   if(id==='maize'){
     const a=document.createElement('a');
     a.className='cta';a.href=document.querySelector('header a.brand').getAttribute('href')+'#density';
     a.textContent='玉米密度试验 →';article.append(a);
   }
   if(id==='lettuce'){
     const target=document.querySelector('header a.brand').getAttribute('href');
     const a=document.createElement('a');
     a.className='cta';a.href=target+'#roots';a.textContent='生菜栽培对照 →';article.append(a);
   }
   article.append(field);
   if(['wheat','maize','sunflower','rapeseed','apple','pear','cherry','grape'].includes(id)){
     const observed=document.createElement('a');
     observed.className='cta';observed.href=document.querySelector('header a.brand').getAttribute('href')+'#seasons-'+id;
     observed.textContent='四地物候 →';article.append(observed);
   }
   const caseId={tomato:'early',cucumber:'aphid',pumpkin:'mildew'}[id];
   if(caseId){
     const scout=document.createElement('a');
     scout.href=document.querySelector('header a.brand').getAttribute('href')+'#health-'+caseId;
     scout.textContent='观察病虫害 →';scout.className='cta';article.append(scout);
   }
   onChange(id,requestedStage);
 };
 function choose(id){
   if(id===active)return;
   const url=new URL(location.href);
   if(location.protocol!=='file:')url.searchParams.delete('stage');
   url.hash=id;
   history.pushState(null,'',url);
   open(id);
   list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 topics.forEach((b,i)=>{b.onclick=()=>choose(records.get(i)||groups[i][0])});
 const route=()=>{
   const id=location.hash.slice(1)||'wheat';
   const key=history.state?.atlasStage||new URLSearchParams(location.search).get('stage');
   if(active===id&&key)onChange(id,key);
   else open(id,key);
 };
 window.addEventListener('hashchange',route);
 route();
 return (id,key)=>{
   const url=new URL(location.href);
   if(location.protocol!=='file:')url.searchParams.set('stage',key);
   url.hash=id;
   history.pushState({atlasStage:key},'',url);
   if(active===id)onChange(id,key);
   else open(id,key);
 };
}
