// Export a review queue for the legacy engine separately from student materials.
// Record-level citations are search leads only. Do not infer field-level evidence.
import {cardinalHeader,auditTemperature,cmaRice,cma,kp} from './cardinal-review.mjs';
import {frostHeader,frostReview} from './frost-review.mjs';
import {groupHeader,groupReview} from './plant-group-review.mjs';
import {plantHeader,plantNameReview} from './plant-names.mjs';
import {reviewPeak,wheatChecks,wheatScope} from './canopy-review.mjs';
import {reviewWater} from './water-review.mjs';
import {reviewStages,header as stageHeader} from './stage-review.mjs';
import {orchardReview} from './orchard-review.mjs';
import {foodReview} from './food-review.mjs';
import {auditYield,header as yieldHeader} from './yield-review.mjs';
import {cultivation} from '../src/atlas/fieldWater.js';
import {review,gapRows,notesHeader,header as terrainHeader} from './house-review.mjs';
import {floweringExample,daylightLimit} from '../src/school/daylight.js';
import {legacyTemperature} from '../src/school/temperatureSources.js';
import {thermalRows,compareThermal,release} from './thermal-review.mjs';
import {traceReview,traceHeader,synonymRow,familyHeader,familyReview} from './animal-names.mjs';
import {enaReview} from './ena-review.mjs';
import {rankReview} from './rank-review.mjs';
import {displayHeader,traitHeader,displayReview,traitReview} from './display-review.mjs';
import {validateSources} from './source-lock.mjs';
import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const destination=process.argv[2];
if(!destination)throw Error('Specify a directory for the review CSV files');
const modules=['agronomyData','phenologyEngine','disasters','experiments','bio/diseases','bio/insectsEco','bio/insectsPests','fao56'];
const result=await build({stdin:{contents:modules.map(n=>"export * from './src/engine/"+n+".ts';").join('\n')+"\nexport {visitors} from './src/scene/visitors.ts';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const data=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const refs=data.ALL_REFERENCES;
const lookup=key=>refs.find(r=>r.id===key||r.key===key);
import {bibliography,citationHeader,citationTrace} from './bio-bibliography.mjs';
const catalog=bibliography(refs),citationRows=[citationHeader];
const summaries=JSON.parse(await readFile(new URL('./crop-notes.json',import.meta.url),'utf8'));
const summaryRows=[['作物','历史原句（停用）','停用理由及未证实内容','修订后','审核状态','来源与位置','定位短语（各片段独立）','链接']];
const fields=[['旧数据表','对象','字段','当前取值或记录位置','审核状态','来源编号或线索','证据和适用条件','已核对来源链接']];
validateSources(refs,kp,cma);
const temperatureChecks=[cardinalHeader];
const plantGroups=[groupHeader],plantNames=[plantHeader],frostChecks=[frostHeader];
const displays=[displayHeader],traits=[traitHeader];
const rankRows=[['旧中文标签（未核）','原学名',...fields[0].slice(2)]];
const groups={
 AGRO_PROFILES:'作物参数',CROP_METADATA:'沙盘作物',TERRAIN_AGRO:'设施参数',TERRAIN_METADATA:'沙盘设施',
 SOLAR_TERMS:'节气预设',DISASTERS:'灾害预设',EXPERIMENT_TEMPLATES:'实验设置',
 INSECT_ECO:'生态动物',INSECT_PESTS:'害虫',DISEASES:'病害'
};
const stageChecks=new Map(Object.entries(data.AGRO_PROFILES).map(([id,profile])=>[id,reviewStages(id,profile,data.STAGE_HEAT[id])]));
const stageAudit=[stageHeader,...Array.from(stageChecks.values(),s=>s.row)];
const yields=[yieldHeader];
const terrain=[terrainHeader],terrainNotes=[notesHeader];
const daylight=[['作物','旧表分型','审核状态','文献示例与限制','来源位置','链接','字段']];
import {pathHeader,familyPath} from './family-paths.mjs';
const families=[familyHeader],familyPaths=[pathHeader];
const synonyms=[traceHeader];
import {kcHeader,reviewKc,checkKcCoverage} from './kc-review.mjs';
checkKcCoverage(data.AGRO_PROFILES,data.fao56);
const kc=[kcHeader];
for(const [table,type] of Object.entries(groups)){
 const records=data[table];
 if(!records)throw Error('Missing '+table);
 for(const [k,record] of Object.entries(records)){
  const name=record.name||record.label||record.title||k;
  const biology=['INSECT_ECO','INSECT_PESTS','DISEASES'].includes(table);
  const links=biology?citationTrace(catalog,type,record):[];
  const firstCitation=citationRows.length+1;
  for(const item of links)citationRows.push(item.row);
  const candidates=(record.citeKeys??[]).filter(key=>key!=='fao56');
  const clue=candidates.map(key=>lookup(key)?.id??'缺失 '+key).join(' / ');
  for(const [field,value] of Object.entries(record)){
   if(['id','index','key','color','icon','label','title','name','crop','citeKeys'].includes(field)||value===undefined)continue;
   let state='待核',note='记录级文献不能证明此字段。需查原文、页码和适用范围。',ref=clue,url='';
   const position=table+'['+k+'].'+field;
   const animalTaxon=['INSECT_ECO','INSECT_PESTS'].includes(table)&&['latin','order','family','metamorphosis'].includes(field);
   const cell=biology&&!animalTaxon||typeof value==='object'&&field!=='kc'&&field!=='vernalization'?position:typeof value==='object'?JSON.stringify(value):String(value);
   if(candidates.some(key=>!lookup(key)))state='待修引文';
   if(['INSECT_ECO','INSECT_PESTS'].includes(table)){
    const check=field==='archetype'?displayReview(record,position,data.visitors[record.key]):traitReview(record,field,position)??foodReview(record,field,position)??orchardReview(record,field,position);
    if(check){
      ({state,note,ref,url}=check);
      (field==='archetype'?displays:traits).push(check.row);
    }
   }
   if(table==='DISEASES'&&field==='type'){
     const checked=groupReview(k,record);
     ({state,ref,note,url}=checked);
     if(clue)ref+=' / 旧线索 '+clue;
     plantGroups.push(checked.row);
   }
   if(table==='DISEASES'&&field==='latin'){
     const checked=plantNameReview(k,record);
     ({state,ref,note,url}=checked);
     plantNames.push(checked.row);
   }
   if(table==='DISEASES'&&field==='pathogen'&&value===record.latin){
     note='旧构造函数 D 从同一输入填入 pathogen 和 latin。名称核查见 Plant-names.csv 第 '+(+k+2)+' 行。两栏同源，不能相互佐证，病因归属仍待核。';
   }
   if(animalTaxon){
    ({state,note,ref,url}=traceReview(record,field));
    const scoped=state==='待核'&&(rankReview(record,field)??enaReview(record,field));
    if(scoped){
     ({state,note,ref,url}=scoped);
     rankRows.push([name,record.latin,field,cell,state,ref,note,url]);
    }
    if(field==='family'&&state==='待核'){
      const path=familyPath({...record,name});
      if(path){
       familyPaths.push(path.row);
       if(path.state!=='待核')({state,note,ref,url}=path);
       else {note+=path.note;url=[url,path.url].filter(Boolean).join(' ')}
      }
    }
    if(field==='latin'){
     const trace=synonymRow({...record,name});
     if(trace)synonyms.push(trace);
    }
    if(field==='family'&&state==='分类需复查'){
      const review=familyReview({...record,name});
      if(review){note+=review.note;families.push(review.row)}
    }
   }
   if(['EXPERIMENT_TEMPLATES','SOLAR_TERMS','DISASTERS'].includes(table)){
    state='演示预设';note='仅作旧版情境记录。不能当作当地气象观测、农事历或试验结果。';
   }
   if(table==='AGRO_PROFILES'&&field==='kc'){
    const check=reviewKc(k,name,value,data.fao56[k],data.fao56URL);
    ({ref,url,state,note}=check);
    kc.push(check.row);
   }
   if(['AGRO_PROFILES','CROP_METADATA'].includes(table)){
    if(table==='CROP_METADATA'&&field==='summary'){
      const s=summaries[k];
      state=value===s.fact?'修订后有据':'待核';
      note=(value===s.fact?'仅支持修订后的简介。':'文本已改变，请重查原文。')+s.reason+' 历史原句见 Crop-notes.csv。';
      ref=s.source;url=s.url;
      summaryRows.push([s.name,s.previous,s.reason,value,state,ref,s.evidence.join(' / '),url]);
    }
    if(field==='preferPaddy'){
     const site=cultivation(k);
     state=site.paddy===value?'栽培情境示例':'需复查';
     ref=site.ref;url=site.url;
     note=site.description+' 仅支持常见栽培环境示例。不能证明品种偏好、耐涝阈值或旧模拟中的产量变化。';
    }
    if(field==='baseYield'||field==='yieldBaseComponents'){
     const checked=auditYield(k,data.AGRO_PROFILES[k],data.CROP_METADATA[k]);
     note=checked.note; url=checked.url;
     ref='旧表交叉复算 · Yield-review.csv'+(checked.scope?' / 国家统计局 2025 年表 1，仅供对照':'')+(k==='wheat'?' / Li 等（2016）表 2，仅供对照':'');
     if(field==='yieldBaseComponents')yields.push(checked.row);
    }
    if(table==='AGRO_PROFILES'&&field==='maxLai'){
     ({ref,url,note}=reviewPeak(k,value));
    }
    if(field==='waterNeedPct'){
     ({ref,url,note}=reviewWater(k,value));
    }
    if(table==='AGRO_PROFILES'&&field==='photoperiodType'){
     const example=floweringExample(k);
     if(example){
      const {response,sources}=example;
      state=response===null?'光周期需分品种':response===value?'光周期限定示例':'需复查';
      note=example.note+' 仅涉及开花反应，未验证旧表品种、日长阈值或生长模型。';
      ref=sources.map(([title])=>title).join(' / ');
      url=sources.map(([,link])=>link).join(' ');
     }
     const limit=daylightLimit(k);
     if(!example&&limit){
      [ref,url]=limit.sources[0];
      note=limit.note+' 该试验不足以确认旧表的开花光周期类型。';
     }
     daylight.push([name,value,state,note,ref,url,position]);
    }
    if(k==='rice'&&['baseTemp','optTemp','maxTemp'].includes(field)){
     const limits=cmaRice[['baseTemp','optTemp','maxTemp'].indexOf(field)];
     ref=2;url=lookup(ref).url;
     state=value>=limits[0]&&value<=limits[1]?'范围内示例':'与来源不符';
     note='中国气象局科普正文给出的水稻范围为 '+limits.join('–')+' ℃。未据此校准具体品种。';
    }
    if(k==='wheat'&&field==='baseTemp'){
     ref=14;url=lookup(ref).url;state=value===3.1?'限定示例':'与来源不符';
     note='表 5，AGS2020 播种到抽穗为 3.1 ℃，不可外推为中麦175实测值。';
    }
    if(k==='wheat'&&field==='vernalization'){
     ref=5;url=lookup(ref).url;state=value.tempMin===0&&value.tempMax===5&&value.daysRequired===45?'限定示例':'需复查';
     note='乔巧等（2024），DOI 10.7668/hbnxb.20195114，表 1 冬性小麦行。0–5 ℃、40–50 天。45 天为中点示例，未验证按日均气温累计或指定品种的完成条件。';
    }
    if(table==='AGRO_PROFILES'&&['stageGddFraction','gddTotal'].includes(field)){
      const checked=stageChecks.get(k);
      note=checked.note;
      ref=checked.ref+' / 原记录线索 '+clue;
      url=checked.url;
    }
    const context=legacyTemperature(k,field);
    if(context){
     ref=context.ref;url=context.url;note=context.note;
    }
    if(field==='frostLimit'){
      const other=(table==='AGRO_PROFILES'?data.CROP_METADATA:data.AGRO_PROFILES)[k]?.frostLimit;
      const check=frostReview(table,k,name,value,other);
      ({note,ref,url}=check);frostChecks.push(check.row);
    }
    const comparison=compareThermal(k,field,value);
    if(comparison){
     note+=comparison;
     url=url?url+' '+release:release;
    }
    if(['baseTemp','optTemp','maxTemp'].includes(field)){
      const other=(table==='AGRO_PROFILES'?data.CROP_METADATA:data.AGRO_PROFILES)[k]?.[field];
      const check=auditTemperature(table,k,name,field,value,other,{state,ref,note,url});
      ({state,ref,note,url}=check);
      temperatureChecks.push(check.row);
    }
   }
   if(table==='TERRAIN_AGRO'||table==='TERRAIN_METADATA'){
    const result=review(table,k,field,value);
    if(result.row)terrainNotes.push(result.row);
    if(result.state)state=result.state;
    note=result.use+'。'+result.note;
    ref=result.ref||clue;url=result.url;
    terrain.push([position,name,cell,state,result.use,result.note,result.ref,url]);
   }
   if(k==='wheat'&&['AGRO_PROFILES','CROP_METADATA'].includes(table)&&['baseYield','maxLai'].includes(field)){
     const result=wheatScope(field);
     note+=' '+result.note;
     ref+=' / '+result.ref;
     if(!url.includes(result.url))url=(url+' '+result.url).trim();
   }
   if(biology&&state==='待核'){
    const end=citationRows.length;
    note+=' 旧引文见 Bio-citations.csv 第 '+firstCitation+(end===firstCitation?'':'–'+end)+' 行。'+links.map(x=>x.note).join(' ');
   }
   fields.push([type,name,field,cell,state,ref,note,url]);
  }
 }
}
for(const key of Object.keys(data.STAGE_HEAT)){
 const checked=stageChecks.get(key);
 fields.push(['旧阶段积温',data.CROP_METADATA[key].label,'STAGE_HEAT','STAGE_HEAT.'+key,
   '待核',checked.ref,checked.note,checked.url]);
}
await mkdir(destination,{recursive:true});
for(const [name,rows] of [['Bio-citations',citationRows],['Crop-notes',summaryRows],['Temperature-review',temperatureChecks],['Frost-review',frostChecks],['Plant-names',plantNames],['Plant-group-review',plantGroups],['Stage-review',stageAudit],['Legacy-fields',fields],['Yield-review',yields],['Display-review',displays],['Trait-review',traits],['Rank-review',rankRows],['Terrain-notes',terrainNotes],['Terrain-review',terrain],['House-gaps',gapRows()],['Wheat-scope',wheatChecks(data.AGRO_PROFILES.wheat,data.CROP_METADATA.wheat)],['Daylength-review',daylight],['FAO56-Kc',kc],['Family-review',families],['Family-paths',familyPaths],['Synonyms',synonyms],['AquaCrop-comparison',thermalRows(data)]]){
 const csv=rows.map(row=>row.map(value=>{
   let s=String(value);
   if(/^[=+@\t\r]/.test(s)||(/^-/.test(s)&&!Number.isFinite(Number(s))))s="'"+s;
   return '"'+s.replaceAll('"','""')+'"';
 }).join(',')).join('\r\n');
 await writeFile(join(destination,name+'.csv'),'\ufeff'+csv+'\r\n');
 console.log(name,rows.length-1);
}
console.log(fields.slice(1).reduce((m,r)=>{m[r[4]]=(m[r[4]]||0)+1;return m},{}));
