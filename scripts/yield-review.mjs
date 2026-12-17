// Separate arithmetic consistency from agronomic validation. Never copy these
// legacy inputs into the classroom, even when the multiplication balances.
import {fields,source,paper} from '../src/school/harvestData.js';
import {grains,grainUrl,grainSource} from '../src/school/grainStats.js';
const structure={
 rice:'万穗/亩 × 粒/穗 × 千粒重（克）。需核实粒数是否仅计实粒及含水率。',
 wheat:'万穗/亩 × 粒/穗 × 千粒重（克）。另核 Jimai20 试验，非旧参数出处。',
 maize:'万穗/亩 × 粒/穗 × 千粒重（克）。需核实有效穗及籽粒水分基准。',
 rapeseed:'万角果/亩 × 粒/角果 × 千粒重（克）。使用角果计数，不标作麦穗。',
 soybean:'旧表未注明计数对象，不以穗代荚。需另核荚数和每荚粒数。',
 cotton:'旧表标作籽棉。缺棉铃数与单铃籽棉重的口径，不能按谷物解释。',
 tomato:'旧注释为万株/亩、果/株、单果重 160 克。重量栏实际存 160000，需区分千果与千粒。',
 strawberry:'旧注释为万株/亩、果/株、单果重 20 克。重量栏实际存 20000，不能写成千粒重。',
 cucumber:'旧注释为万株/亩、瓜/株、单瓜重 200 克。重量栏实际存 200000，不能写成千粒重。',
};
const untyped='鲜果未交代计数对象、收获次数和单果重。仅作旧代码乘法复算，不按谷物解释。';
export const header=['作物','旧作物表 kg/亩','旧沙盘 kg/亩','沙盘减作物表','数量字段','每单位粒数字段','重量字段','三数乘积除以100','末步取整','原先逐项取整后估算','原先减末步取整','口径和缺证','文献边界','参考链接'];
export function auditYield(id,profile,plot){
 const {paniclesPerMu:a,grainsPerPanicle:b,thousandGrainWeight:c}=profile.yieldBaseComponents;
 if(![a,b,c,profile.baseYield].every(x=>Number.isFinite(x)&&x>0))throw Error('Check old profile '+id);
 const raw=a*b*c/100,end=Math.round(raw);
 const old=Math.round((Math.round(a*100)/100)*(Math.round(b*10)/10)*(Math.round(c*10)/10)/100);
 const diff=plot?plot.baseYield-profile.baseYield:null;
 const structureNote=structure[id]||untyped;
 const g=grains.find(row=>row.id===id);
 const scope=g?grainSource+'，'+g.name+'全国单产 '+g.values[2].toFixed(1)+' 公斤/公顷。未限定旧品种、季别及管理条件，不可验证旧基准。':
   id==='soybean'?grainSource+'仅列豆类合计，不能当作大豆单产。':'';
 const ref=scope+(id==='wheat'?source+'。四组实收 '+fields.map(f=>f.values[4]).join('、')+' 克/平方米。只对照量纲，未验证旧表数值。':'旧资料 35、36 未定位到同一试验材料、数据行和页码。');
 const note=(diff===null?'沙盘无同键作物。':diff?'两表基准相差 '+Math.abs(diff)+' kg/亩。':'两表基准相同，非独立证据。')+
   '按旧式三项相乘除以 100，系数都取 1，末步取整得 '+end+'。'+(old!==end?'原先逐项取整得 '+old+'。':'')+structureNote+ref;
 const url=[scope?grainUrl:'',id==='wheat'?paper:''].filter(Boolean).join(' ');
 return {note,url,scope,row:[profile.label,profile.baseYield,plot?.baseYield??'',diff??'',a,b,c,+raw.toFixed(6),end,old,old-end,structureNote,ref,url]};
}
