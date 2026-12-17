// Scope is the taxonomic group, not a measured life history for a given species.
// The suborder labels below locate NC State's teaching pages, not a replacement
// backbone taxonomy. Some scale insects and whiteflies need a separate account.
const base='https://genent.cals.ncsu.edu/';
export const legsSource=base+'bug-bytes/legs/';
export const miteSource='https://ipm.ucanr.edu/PMG/PESTNOTES/pn7405.html';
const arachnids=['Araneae','Trombidiformes','Mesostigmata'];
const complete=['Coleoptera','Neuroptera','Diptera','Hymenoptera','Lepidoptera'];
const incomplete=['Odonata','Dermaptera','Orthoptera','Phasmida','Phasmatodea','Mantodea','Blattodea','Thysanoptera'];
const hoppers=['Cicadellidae','Delphacidae','Cicadidae','Fulgoridae','Ricaniidae','Aphididae','Liviidae','Psyllidae'];
const trueBugs=['Pentatomidae','Reduviidae','Anthocoridae','Miridae','Tingidae','Coreidae','Nabidae'];
export function groupInfo(order,family){
 if(arachnids.includes(order))return {key:'arachnid',name:'蛛形纲',url:base+'bug-bytes/arthropods/',
   section:'Arachnida',description:'蜘蛛和螨都属于蛛形纲。不能套用昆虫的变态分类。'};
 let page=order.toLowerCase();
 if(order==='Hemiptera'){
   if(hoppers.includes(family))page='hemiptera-suborder-homoptera';
   else if(trueBugs.includes(family))page='hemiptera-suborder-heteroptera';
   else return null;
 }else if(!complete.includes(order)&&!incomplete.includes(order))return null;
 if(order==='Phasmida')page='phasmatodea';
 if(order==='Blattodea'&&family==='Termitidae')page='isoptera';
 const url=base+'insect-identification/order-'+page+'/';
 const section='Development';
 return complete.includes(order)
  ?{key:'complete',name:'完全变态',url,section,description:'幼虫和成虫之间有蛹期。典型顺序是卵、幼虫、蛹、成虫。'}
  :{key:'incomplete',name:'不完全变态',url,section,description:order==='Thysanoptera'?
   '蓟马的发育比较特殊，后期可出现静止阶段，教材将它归入不完全变态。':
   '若虫长大后成为成虫，通常没有单独的蛹期。'};
}

// Keep this exception separate from the general account of Hemiptera.
export const whiteflyDevelopment={
 name:'不完全变态',
 description:'粉虱的最后一个若虫阶段有时被叫作“蛹”。成虫从这个阶段出来。粉虱属于不完全变态。',
 url:base+'insect-identification/order-hemiptera-suborder-homoptera/',
 section:'Development、Aleyrodidae',
 guide:'https://ipm.ucanr.edu/home-and-landscape/whiteflies/'
};
