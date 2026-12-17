// Classroom examples of flowering responses. No cultivar parameters or simulation inputs.
const osu=['俄勒冈州立大学 · Light / Duration','https://extension.oregonstate.edu/gardening/techniques/environmental-factors-affecting-plant-growth'];
const paper=(label,doi)=>[label+' · 摘要','https://doi.org/'+doi];
const cereals=paper('Brambilla 等，2017','10.3389/fpls.2017.00665');
const adaptation=paper('Lin 等，2021','10.1007/s42994-021-00039-0');
export const eggplantSources=[
 ['Sutarno 等 · PROSEA · Ecology','https://plantuse.plantnet.org/en/Solanum_melongena_(PROSEA)#Ecology'],
 ['Daunay 等 · PROTA · Ecology','https://plantuse.plantnet.org/en/Solanum_melongena_(PROTA)#Ecology']
];
const examples={
 eggplant:['neutral','茄子通常对日长不敏感。这不等于光照对生长没有影响。一项试验中，用弱光延长白天，茄苗长得更旺，花芽形成却没有继续提前。花芽形成和开花要分开记录。',...eggplantSources,paper('Saito，1975','10.2525/ecb1963.13.141')],
 rapeseed:['long','在一项温室试验中，夏性甘蓝型油菜在白天较长时平均更早开花。不能把这组结果直接套在冬性油菜上。',paper('Nelson 等，2014','10.1371/journal.pone.0102611')],
 wheat:['long','小麦通常在白天变长时更容易开花。冬小麦还要考虑是否经历了足够的低温。',cereals,adaptation],
 rice:['short','许多水稻在白天变短时更容易开花。有些品种对日长变化没那么敏感。',cereals,adaptation],
 maize:[null,'有些热带玉米在短日照下更容易开花，也有玉米对日长不敏感。要先看品种。',cereals,adaptation,osu],
 sorghum:['short','一些热带高粱在白天较短时更容易开花。',cereals],
 soybean:['short','大豆通常在白天变短时更容易开花，不同品种的反应有强有弱。',paper('Xu 等，2021','10.1111/pce.14120'),adaptation],
 cotton:['neutral','有些栽培陆地棉开花时，对白天长短不敏感。',paper('McGarry 和 Ayre，2012','10.1371/journal.pone.0036746')],
 tomato:['neutral','常见栽培番茄开花不要求特定的日照时长。',osu,paper('Cao 等，2015','10.3389/fpls.2015.01213')],
 cucumber:[null,'有些黄瓜开花对日长不敏感，西双版纳黄瓜却会受日长影响。',osu,paper('Tian 等，2021','10.3390/genes12071064')],
 strawberry:['short','季节性开花的草莓需要较短的白天才开始形成花芽。另一些草莓在温度适宜时可以持续开花。',paper('Rijal 等，2025','10.1002/tpg2.70108'),osu],
};
for(const [id,name] of Object.entries({radish:'萝卜',lettuce:'生菜',potato:'马铃薯'})){
 examples[id]=['long',name+'是长日照植物的例子，较长的白天有利于开花。',osu];
}
export function floweringExample(id){
 if(!Object.hasOwn(examples,id))return null;
 const [response,note,...sources]=examples[id];
 return {response,note,sources};
}
// Evidence about a particular plant part or treatment cannot establish a universal flowering type.
const roots=paper('Heide 和 Prestrud，2005','10.1093/treephys/25.1.109');
const limitations={
 apple:['苹果砧木',roots],pear:['梨砧木',roots],
 peach:['研究者比较了桃树在长日和短日下何时进入休眠。要知道花哪天开，还得另做观察。',paper('Li 等，2016','10.13287/j.1001-9332.201606.002')],
};
export function daylightLimit(id){
 if(!Object.hasOwn(limitations,id))return null;
 const [subject,source]=limitations[id];
 const note=source===roots?'研究者观察了'+subject+'（嫁接时提供根的部分）。在这项试验中，低温让它们停止生长、进入休眠。仅凭休眠记录，无法判断白天长短会怎样影响开花。':subject;
 return {note,sources:[source]};
}
export function daylightHint(id){
 return floweringExample(id)??daylightLimit(id)??{note:'有些植物在白天变长时更容易开花，有些则需要较长的连续黑夜。这里没有给这种作物指定类型。',sources:[osu]};
}
