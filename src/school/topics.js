export const groups=[
 ['四田与农时',[
  ['plots', '四田生育期', '作物长到哪一步了？'],
  ['wheat', '冬小麦播期', '早播就一定能积累更多热量吗？'],
  ['seasons', '四地物候', '同一天播的麦子，会同一天抽穗吗？'],
  ['year', '换茬时间', '收完这一茬，过几天再种？'],
 ]],
 ['环境与栽培',[
  ['roots', '栽培方式', '根长的生菜，茎叶也更重吗？'],
  ['lettuce', '温室生菜', '叶子铺得更宽，生菜就更重吗？'],
  ['soil', '土壤存水', '根能从土里取多少水？'],
  ['water', '农田蒸散', '稻田蒸散一定更多吗？'],
  ['climate', '温室温差', '温室里一定比室外暖吗？'],
  ['seed','土温与出苗','土越暖，出苗就越早吗？'],
  ['frost','果树与晚霜','花开了，就更怕冻吗？'],
  ['thermal', '平均气温', '平均值相同，温度起伏也一样吗？'],
 ]],
 ['生长与收获',[
  ['history', '玉米株高', '同一种玉米，每年都长得一样高吗？'],
  ['density', '玉米密度', '种得越密，每穴收得越多吗？'],
  ['harvest', '麦穗与收成', '穗多的田一定收得多吗？'],
  ['canopy', '叶面积与收成', '叶面积大，收成就高吗？'],
 ]],
 ['开花与昆虫',[
  ['bloom', '油菜初花', '白天长，开花就一定早吗？'],
  ['visits', '访花与传粉', '来得多，传粉贡献就大吗？'],
  ['green', '绿色防控', '看到小虫就要赶走吗？'],
 ]],
];
export const catalog=(browse=false)=>`<div class="topics${browse?' browse':''}">${groups.map(([group,rows])=>`
 <section><h3>${group}</h3>${rows.map(([key,label,q])=>`<a href="#${key}"><b>${label}</b><span>${q}</span><span aria-hidden="true">→</span></a>`).join('')}</section>`).join('')}</div>`;

export function switcher(key){
 const [,label]=groups.flatMap(([,rows])=>rows).find(([id])=>key===id);
 return `<div class="topic" role="group" aria-label="专题">
 <a href="#topics">‹ 全部专题</a><a href="#${key}" aria-current="page">${label}</a>
 <select id="jumpTopic" aria-label="切换专题"><option value="">换专题</option>${groups.map(([group,rows])=>`<optgroup label="${group}">${rows.map(([id,name])=>`<option value="${id}" ${id===key?'disabled':''}>${name}</option>`).join('')}</optgroup>`).join('')}</select></div>`;
}
