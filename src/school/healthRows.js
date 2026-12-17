import {labels as cropNames} from '../atlas/directory.js';
import {groupInfo,legsSource,miteSource,whiteflyDevelopment} from '../atlas/animalGroups.js';
import {cases,references,decisions} from './healthData.js';

export function healthRows(){
 return [
   ['观察对象','作物','观察位置','线索','说明','出处','原文','章节','链接'],
   ['小菜蛾幼虫','甘蓝类蔬菜','叶片','窗状痕迹','上表面仍保留，呈透明状。较大幼虫也可能留下小孔。',...references.windowLeaf.slice(1),references.windowLeaf[0]],
   ['菜粉蝶幼虫','甘蓝类蔬菜','叶片','不规则孔洞','叶片可能出现不规则的大孔。仅凭孔洞不能认种。',...references.openLeaf.slice(1),references.openLeaf[0]],
   ...cases.flatMap(s=>s.refs.map(k=>[s.name,cropNames[s.crop],s.part,s.sign,s.look,...references[k].slice(1),references[k][0]])),
   ...[...decisions,{q:'绿色防控',why:'先观察和辨认，再判断是否需要干预。',ref:'ipm'}].map(s=>[s.q,'','','',s.why,...references[s.ref].slice(1),references[s.ref][0]]),
   ['昆虫成体','','胸部','通常三对足','多数昆虫有三对步足，分别连在胸部的三个体节上。','北卡罗来纳州立大学','ENT 425','Legs',legsSource],
   ['粉虱','','发育','不完全变态','只看成虫的翅不能确定它经历过哪些阶段。','北卡罗来纳州立大学','ENT 425',whiteflyDevelopment.section,whiteflyDevelopment.url],
   ['粉虱','','若虫与成虫','名称与阶段',whiteflyDevelopment.description,...references.fly.slice(1),whiteflyDevelopment.guide],
   ['叶螨','','分类','蛛形纲','叶螨和蜘蛛都属于蛛形纲。','北卡罗来纳州立大学','ENT 425','Arachnida',groupInfo('Trombidiformes','Tetranychidae').url],
   ['叶螨','','初孵幼螨与成螨','三对足与四对足','刚孵出的叶螨幼体有三对足，成螨有四对足。只凭足数不能判定是昆虫。',...references.mite.slice(1),miteSource]
 ];
}
