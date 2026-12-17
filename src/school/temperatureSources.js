// The literature describes specific observations, not the optimum for the atlas cultivar.
const usu='https://extension.usu.edu/yardandgarden/research/';
const garden=(crop,section)=>({ref:'犹他州立大学 · '+section,url:usu+crop+'-in-the-garden'});
export const contexts={
 lettuce:{...garden('lettuce','Plants'),phase:'sprout',
   note:'生菜种子发芽时要留意播种处的温度。只知道温室气温，能确定土里有多暖吗？'},
 tomato:{...garden('tomatoes','Frequently Asked Questions'),phase:'flower',
   note:'番茄开花时，夜里太冷或白天太热，都可能影响坐果。只记平均值，会漏掉哪些时段？'},
 eggplant:{...garden('eggplant','Frequently Asked Questions'),phase:'full',
   note:'茄子果皮变硬可能与昼夜温度、水分或采收时间有关。还需要记录什么才能分辨？'},
 maize:{ref:'普渡大学 · The Emergence Process in Corn',url:'https://www.agry.purdue.edu/ext/corn/news/timeless/Emergence.html',phase:'sprout',
   note:'玉米出苗时，土温长时间偏低或一天内起伏过大都可能造成冷害。气温表不能代替土温计。'},
 pepper:{...garden('peppers','Plants'),phase:'leaf',
   note:'甜椒种子发芽和幼苗生长时，资料给出的温度条件不同。比较之前，先确认四田是否处在同一阶段。'},
 strawberry:{...garden('strawberries','Day-neutrals'),phase:'bud',
   note:'日中性草莓形成花芽也受温度影响。先核对品种，不能把这个例子套在所有草莓上。'}
};
export function legacyTemperature(id,field){
 const source=contexts[id];
 if(!source)return null;
 const scopes={
   maize:{baseTemp:'原文的约 10 ℃ 指出苗期间长期低土温可能造成的冷害，不能验证发育基温。',
     optTemp:'原文讨论出苗期间的低土温和土温日变化，未提供全生育期最适气温。',
     frostLimit:'出苗时的土壤低温伤害不能当作霜冻气温界限。'},
   tomato:{optTemp:'坐果受昼夜温度影响。文中示例没有给出设施品种全生育期最适气温。',
     maxTemp:'问答中的白天高于 95 °F（35 ℃）涉及落花和坐果，不能当作整株生长上限。'},
   eggplant:{optTemp:'果皮变硬与高温、低温、缺水或过熟等有关，不能推出最适气温。',
     maxTemp:'问答中的白天高于 95 °F（35 ℃）是果皮变硬的一种可能条件，不能当作整株生长上限。'},
   strawberry:{optTemp:'日中性品种在特定温度下的花芽形成不能代表所有设施草莓的最适气温。',
     maxTemp:'犹他州日中性品种夏季持续结果的限制未验证旧表温室品种的生长上限。'}
 };
 const note=scopes[id]?.[field];
 return note?{note,url:source.url,ref:source.ref}:null;
}
