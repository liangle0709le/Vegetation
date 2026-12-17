import {criterion} from '../src/atlas/criteria.js';
import {schedules} from '../src/atlas/stages.js';
import {labels} from '../src/atlas/directory.js';

// Section, first printed page and next section, from the PDF bookmarks.
// These references describe visible stages. They cannot validate heat sums.
const chapters={
 wheat:['1.3.1',18,23],rice:['1.3.2',23,28],maize:['1.3.3',28,32],
 rapeseed:['1.3.4',32,37],soybean:['1.3.9',58,63],cotton:['1.3.10',63,68],
 apple:['1.3.12',73,77],pear:['1.3.12',73,77],peach:['1.3.13',77,81],
 strawberry:['1.3.16',89,93],cucumber:['1.3.24',125,129],
 eggplant:['1.3.25',129,133],tomato:['1.3.25',129,133]
};
export const header=['作物','原作物键','旧总有效积温（未核）','旧阶段比例（未核）','旧试验进入各期的混合指标界点','旧沙盘累计热量界点（未核）','图鉴阶段及 BBCH 页码','原书章节','原书分期原则','原书作物专章','核查结论','原数据位置'];

function checkSeries(a,n,last){
 if(a.length!==n||a.at(-1)!==last||!a.every((x,i)=>Number.isFinite(x)&&x>=0&&(!i||x>a[i-1])))
   throw Error('Invalid stage threshold sequence');
}

export function reviewStages(id,{gddTotal,stageGddFraction:f},heat){
 const [chapter,start,end]=chapters[id];
 if(!(Number.isFinite(gddTotal)&&gddTotal>0))throw Error('Invalid total for '+id);
 checkSeries(f,5,1);
 if(heat){
   checkSeries(heat,6,heat[5]);
   if(heat[0]!==0)throw Error('Invalid first threshold');
 }
 const where='AGRO_PROFILES['+id+']';
 const sequence=schedules[id].stages.map((_,i)=>criterion(id,i));
 for(const {page,general,code} of sequence){
   const ok=general?(page==='16'&&code==='69'):Number(page)>=start&&Number(page)<end;
   if(!ok)throw Error('Unexpected BBCH chapter for '+id+' p.'+page);
 }
 const source=sequence[0].url.split('#')[0]+'#page=';
 const url=source+'11',ref='Meier 主编（2018）第 1.1 节、第 '+chapter+' 节，仅核分期口径';
 const entry=[0,...f.slice(1).map((v,i)=>Number(((v+f[i])/2).toFixed(6)))];
 const note='旧试验按积温进度和生理进度加权，再与相邻比例中点比较'+(id==='wheat'?'，另有春化限制':'')+'。'+
   (heat?'旧沙盘高于最适温后下调每日热量，两套算法不能直接换算。':'无对应的旧沙盘热量表。')+
   'BBCH 第 11 页按外部形态划分阶段，不提供该作物的这些热量或比例阈值。原数值待核，不用于课堂自动分期。';
 const row=[labels[id],id,gddTotal,f.join(' / '),entry.join(' / '),heat?.join(' / ')||'无',
   sequence.map(s=>s.label+'（'+s.ref+'，第 '+s.page+' 页）').join('、'),'第 '+chapter+' 节',url,source+start,note,
   where+'.gddTotal、'+where+'.stageGddFraction'+(heat?'、STAGE_HEAT.'+id:'')];
 return {ref,url,note,row};
}
