import {cases,references} from './healthData.js';

export const fields=['control','fly','rot','early'];
export const sites=[
 {face:'all',name:'全株',question:'选择一个部位，四块田一起放大。'},
 {face:'front',name:'叶面',id:'early',question:'哪一田有一圈圈褐色环纹？',
  claims:['这块田每株番茄都有斑','这片叶上有一圈圈褐色纹路','昨天的雨造成了褐斑'],answer:1,
  limit:'看到了环纹。只看这片叶，不知道整块田有多少株出现褐斑，也不知道成因。'},
 {face:'back',name:'叶背',id:'fly',question:'哪一田有带白翅的小虫？',
  claims:['叶背能看到一只只带白翅的小虫','明天小虫会更多','这块田今年会减产'],answer:0,
  limit:'白翅和虫体可以直接看见。要判断数量变化，还得在同一位置多次观察。'},
 {face:'fruit',name:'果底',id:'rot',question:'哪一田的果底有凹陷的褐斑？',
  claims:['这块田的土里缺钙','这株番茄昨天没浇水','果柄对面的褐斑向里凹'],answer:2,
  limit:'能看见的是褐斑和凹陷。单看果实，无法知道土壤含钙量或浇水情况。'}
];
export function patrolRecord(site){
 const item=cases.find(s=>s.id===site.id);
 const field='ABCD'[fields.indexOf(item.id)];
 const source=item.refs.map(k=>references[k][2]).join('、');
 return `模型观察 · 番茄${site.name} · ${field} 田与 A 田对照。${site.claims[site.answer]}。可能的解释 · ${item.name}。${site.limit} 依据 · ${source}。`;
}
