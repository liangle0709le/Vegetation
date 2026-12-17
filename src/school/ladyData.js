// Distinguish species descriptions from family-level observations.
// No durations or body lengths are inferred from the slider or mesh scale.
export const sources={
 seven:['康奈尔大学','Coccinella septempunctata','Appearance / Life Cycle','https://biocontrol.entomology.cornell.edu/predators/Coccinella.php'],
 adw:['Animal Diversity Web','Coccinella septempunctata','Physical Description / Development / Food Habits','https://animaldiversity.org/accounts/Coccinella_septempunctata/'],
 family:['康奈尔大学','Lady Beetles','Life Cycle','https://biocontrol.entomology.cornell.edu/predators/ladybeetles.php'],
 ohio:['俄亥俄州立大学','Lady Beetles','Identification / Diet','https://ohioline.osu.edu/factsheet/ENT-45'],
 wing:['北卡罗来纳州立大学','Order Coleoptera','Spot ID / Development','https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/']
};
const leaf='模型展示叶片的一小块。可以绕到侧面看昆虫和叶片的连接。';
const legs={'足1':'第一对足靠近头部。','足2':'第二对足也长在胸部。','足3':'第三对足在另外两对后面。'};
export const stages=[
 {id:'egg',label:'卵',target:'卵粒',q:'叶片上，哪些小颗粒两头较细？',hint:'转到侧面，看叶片上成簇竖起的部分。',
  focus:'卵呈纺锤形，常成小群出现在叶或茎上。',refs:['seven','ohio'],
  parts:{卵粒:'每一粒都是一枚卵。幼虫从卵里孵出。',叶片:leaf}},
 {id:'larva',label:'幼虫',target:'足3',q:'从头往后数，最后一对足在哪里？',hint:'身体前段有足。腹部的小突起要另算。',
  focus:'身体细长、分节明显，胸部有三对足。幼虫也能捕食蚜虫。',refs:['seven','adw','ohio'],
  parts:{头部:'朝前的一端，靠近第一对足。',胸部:'三对足都长在这里。',腹部:'身体后段逐渐变细。表面有小突起。',...legs}},
 {id:'pupa',label:'蛹',target:'附着处',q:'蛹靠哪里固定在叶片上？',hint:'转动模型，找腹部末端接触叶片的位置。',
  focus:'幼虫在化蛹前用腹部固定在叶片等表面。蛹里正在发生变化。',refs:['family','adw'],
  parts:{蛹体:'七星瓢虫的蛹可以是灰黑色，有时带橙色或白色斑纹。',附着处:'腹部末端靠近叶片。转到侧面看看它是怎样固定的。',叶片:leaf}},
 {id:'adult',label:'成虫',target:'中间斑',q:'两片鞘翅各有三块黑斑。还有一块在哪里？',hint:'看头部后方，沿着两片鞘翅相接的细线找。',
  focus:'典型成虫两侧各有三斑，靠前的一斑跨过翅缝。斑纹会有变化，不能只靠斑点数认种。',refs:['adw','seven','wing'],
  parts:{头部:'身体前端，可以看到眼和触角。',触角:'头上的一对感觉器官。',前胸背板:'头后方的背板，两侧可见浅色斑。',鞘翅:'一对硬化的前翅，保护下面的后翅。',翅缝:'两片鞘翅合拢时在背上形成一条接缝。',侧斑:'这个模型中，每片鞘翅上有三块独立的黑斑。',中间斑:'这块黑斑跨过两片鞘翅，只计一次。',腹部:'转到腹面，可以看到黑色的腹部。',...legs}}
];
export const names={'足1':'第一对足','足2':'第二对足','足3':'第三对足'};
export const lesson='七星瓢虫经历卵、幼虫、蛹、成虫四个阶段，属于完全变态。幼虫和成虫都能捕食蚜虫。也有取食植物的瓢虫，不能只凭外形判断它在吃什么。';
export function ladyRows(){
 const rows=[['观察阶段','任务','目标','观察要点','说明范围','出处','原文','章节','链接']];
 for(const s of stages)for(const ref of s.refs)rows.push([s.label,s.q,names[s.target]||s.target,s.focus,
  ['adw','seven'].includes(ref)?'七星瓢虫':ref==='wing'?'鞘翅目':'瓢虫类示例',...sources[ref]]);
 rows.push(['完整生活史','哪些阶段能捕食蚜虫？','幼虫和成虫',lesson,'瓢虫类示例',...sources.family]);
 return rows;
}
