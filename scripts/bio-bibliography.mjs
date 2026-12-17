// Metadata only. A matching title never certifies an old parameter.
import {readFileSync} from 'node:fs';
const pinned=JSON.parse(readFileSync(new URL('./bio-bibliography.json',import.meta.url),'utf8'));
const checked=new Map([
 [7,['题名相符','安徽省小麦赤霉病气象风险评估与区划','https://zwbh.ijournals.cn/zwbh/article/abstract/20220522']],
 [15,['题名相符','稻瘟病发生发展气象条件等级业务预报技术研究']],
 [16,['访问返回 404','']],
 [17,['旧题名为概括','梨黑星病']],
 [18,['旧题名为概括','苹果轮纹病']],
 [19,['档案章节','苹果病虫害与防治']],
 [20,['题名相符','温度对褐飞虱发育、存活和产卵影响的关系模型']],
 [21,['证书校验未通过','']],
 [22,['连接失败','']],
 [23,['访问超时','']],
 [27,['数据库首页','']]
]);
const targets=new Map([
 [7,'wheat-scab'],[34,'wheat-stripe-rust'],[15,'rice-blast'],[16,'rice-sheath-blight'],[17,'pear-scab'],
 [18,'apple-ring-rot'],[19,'apple-anthracnose'],[20,'brown-planthopper'],
 [21,'cotton-bollworm'],[22,'oriental-migratory-locust'],[23,'citrus-longhorn']
]);
export function bibliography(refs){
 const index=new Map();
 for(const [id,key,title,url] of pinned){
  const rows=refs.filter(r=>r.id===id||r.key===key);
  const r=rows[0];
  if(rows.length!==1||r.id!==id||r.key!==key||r.title!==title||(r.url??'')!==url)
    throw Error('Recheck historical citation '+id);
  const [access,page,checkedURL]=checked.get(id)??['缺少原文定位',''];
  index.set(id,{id,title,url,access,page,checkedURL:checkedURL??(page?url:'')});
 }
 return index;
}
export const citationHeader=['旧表','记录键','旧标签（未核）','旧编号','旧题名（未核）','旧链接','2026-12-16 访问核对','所见题名','题名核对页','适用范围检查','尚缺证据'];
export function citationTrace(index,type,record){
 if(!record.citeKeys?.length||new Set(record.citeKeys).size!==record.citeKeys.length)
   throw Error('Missing or duplicate citation for '+record.key);
 return record.citeKeys.map(id=>{
  const item=index.get(id);
  if(!item)throw Error('Unreviewed citation '+id);
  let scope='缺单条原文';
  if(targets.has(id))scope=targets.get(id)===record.key?'旧题名主题相关':'旧题名未直接覆盖本条';
  if(id===29)scope=type==='病害'?'旧题名未直接覆盖本条':'类群资料';
  if(id===33)scope='涉及多个对象';
  const gap=scope==='旧题名未直接覆盖本条'?'不得跨对象套用，需本对象的独立出处。':
    id===27?'缺条目名称、版本和固定链接。':
    id===28?'缺适用的标准编号、年份及条款。':
    !item.url?'缺原文版本与页码。':
    !item.page?'未核实网页内容，需另查原始出版记录。':'仅核标题，缺字段对应的页码或原文位置。';
  const note='['+id+'] '+item.access+'，'+scope+'。'+gap;
  return {note,row:[type,record.key,record.name,id,item.title,item.url,item.access,item.page,item.checkedURL,scope,gap]};
 });
}
