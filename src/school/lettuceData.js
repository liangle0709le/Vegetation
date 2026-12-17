import raw from './lettuceSamples.json' with {type:'json'};

export const paper='https://doi.org/10.4121/21960932.v1';
export const licence='https://creativecommons.org/licenses/by/4.0/';
export const attribution='Petropoulou 等（2023）· 4TU.ResearchData · 第三届自主温室挑战赛 · 第二次试验';
export const dates=[...new Set(raw.map(r=>r[1]))].sort();
export const rooms=[...new Set(raw.map(r=>r[2]))].sort();
export const startRooms=[303,304,306,307];
export const metrics=[
 {title:'冠幅',unit:'厘米',explain:'从上面看，叶子铺开的宽度。'},
 {title:'鲜重',unit:'克',explain:'采下后称可食用的地上部分，不含根。'},
 {title:'高度',unit:'厘米',explain:'从第一片叶子连着茎的地方量到最高点。'}
];
export const short=i=>dates[i].slice(5).replace('-','/');
export const format=n=>n==null?'缺测':n.toFixed(2);
export function swap(places,index,room){
 const next=places.slice(),other=next.indexOf(room);
 if(other!==-1)next[other]=next[index];
 next[index]=room;return next;
}
export function group(room,week){
 const samples=raw.filter(r=>r[2]===room&&r[1]===dates[week]);
 // Preserve decimal rounding at half cents. A missing measurement is never zero.
 const means=metrics.map((_,i)=>{
   const values=samples.map(row=>row[4+i]).filter(Number.isFinite);
   if(!values.length)return null;
   return Math.round(values.reduce((s,v)=>s+Math.round(v*100),0)/values.length)/100;
 });
 return {room,week,samples,means};
}
export function evidence(places,week,pair){
 const [a,b]=pair.map(i=>group(places[i],week));
 if(!a.samples.length||!b.samples.length||a.room===b.room)return '';
 const describe=(g,i)=>'ABCD'[i]+' 田（'+g.room+' 室）平均冠幅 '+format(g.means[0])+' 厘米，平均鲜重 '+format(g.means[1])+' 克'+
  (g.means[2]==null?'，高度缺测':'，平均高度 '+format(g.means[2])+' 厘米')+'，样本 Image'+g.samples[0][0]+'–'+g.samples.at(-1)[0]+'。';
 return dates[week]+' · 荷兰水培生菜 Lugano，每室抽取 6 株。'+describe(a,pair[0])+describe(b,pair[1])+
  '各室气候和株距管理可能不同。'+attribution+' '+paper+' ，按室和日期计算均值。CC BY 4.0 '+licence;
}
export function lettuceRows(){
 return [['原始编号','品种','采样日','温室分区','样本','冠幅 cm','地上部鲜重 g','高度 cm','RGB 标识','来源','数据集','许可','处理说明'],
 ...raw.map(([id,date,room,tag,w,m,h])=>['Image'+id,'Lugano',date,room,tag,w,m,h??'',date+'_'+room+'_'+tag+'_rgb.png',attribution,paper,licence,'节选有分区编号的记录。高度缺测留空。'])];
}

// A comparison always belongs to a single destructive sampling event.
// Never match plants by tag across dates or infer a missing reading.
export function weighPair(room,week,ids,prediction){
 if(ids.length!==2||ids[0]===ids[1]||![0,1,2].includes(prediction))return null;
 const samples=group(room,week).samples;
 const pair=ids.map(id=>samples.find(r=>r[0]===id));
 if(pair.some(r=>!r||![r[4],r[5]].every(Number.isFinite)))return null;
 const [a,b]=pair,width=a[4]-b[4],weight=a[5]-b[5];
 const heavier=weight>0?0:weight<0?1:2;
 const guess=prediction===2?'一样重':pair[prediction][3]+' 更重';
 const delta=Math.abs(Math.round(a[5]*100)-Math.round(b[5]*100))/100;
 const result=heavier===2?'两株一样重。':pair[heavier][3]+' 比 '+pair[1-heavier][3]+' 重 '+format(delta)+' 克。';
 const inference=!width?(weight?'冠幅相同，鲜重却不同。':'这两株的冠幅和鲜重都相同。'):
   !weight?'这两株冠幅不同，鲜重相同。':width*weight<0?'较宽的一株反而更轻。':'较宽的一株也更重，换一对还会这样吗？';
 const describe=r=>r[3]+'（Image'+r[0]+'）冠幅 '+format(r[4])+' 厘米，鲜重 '+format(r[5])+' 克。';
 const note=dates[week]+' · '+room+' 室 · 水培生菜 Lugano。称重前我猜'+guess+'。'+pair.map(describe).join('')+
   result+inference+'只比较同日同室的两株。'+attribution+' '+paper+' ，摘录与计算。CC BY 4.0 '+licence;
 return {pair,result,inference,note,correct:prediction===heavier};
}
