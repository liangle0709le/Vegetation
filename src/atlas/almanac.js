// Term dates in local civil time. Order starts in February and ends in January of the next year.
// Hong Kong Observatory T2010c.txt to T2013c.txt and T2026c.txt to T2027c.txt. Final entry is the next Lichun boundary.
export const names='立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split(' ');
const days={
  2010:[4,19,6,21,5,20,5,21,6,21,7,23,7,23,8,23,8,23,7,22,7,22,6,20,4],
  2011:[4,19,6,21,5,20,6,21,6,22,7,23,8,23,8,23,8,24,8,23,7,22,6,21,4],
  2012:[4,19,5,20,4,20,5,20,5,21,7,22,7,23,7,22,8,23,7,22,7,21,5,20,4],
  2026:[4,18,5,20,5,20,5,21,5,21,7,23,7,23,7,23,8,23,7,22,7,22,5,20,4]
};
// Only recorded harvest and planting events, including the surrounding wheat crops.
// Umair et al. (2017), Table 3, doi:10.3389/fpls.2017.01667
// Zhu et al. (2014), Materials and Methods, doi:10.1371/journal.pone.0088900
export const fields=[
  {site:'河北栾城',year:2011,summer:'maize',dates:[1011,613,615,1002,1007,609]},
  {site:'河北栾城',year:2012,summer:'maize',dates:[1007,609,611,1001,1010,611]},
  {site:'江苏扬中',year:2010,summer:'rice',dates:[1103,603,615,1112,1124,608]}
];
export const crops={wheat:'小麦',maize:'夏玉米',rice:'水稻'};
// The second Yangzhong season ends at rice harvest. Its next wheat
// planting date is unknown, so it participates only in the comparison.
export const rotations=[...fields,{site:'江苏扬中',year:2011,summer:'rice',dates:[1124,608,615,1129]}];
export const citations={
 maize:['Umair 等（2017）表 3','https://doi.org/10.3389/fpls.2017.01667'],
 rice:['Zhu 等（2014）试验方法','https://doi.org/10.1371/journal.pone.0088900']
};
export const annualTable=y=>'https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T'+y+'c.txt';
export const day=(y,m,d)=>Date.UTC(y,m-1,d)/86400000;
export function date(n,year=false){
  const d=new Date(n*86400000);
  return (year?d.getUTCFullYear()+'年':'')+(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日';
}
export const boundaries=year=>days[year].map((d,i)=>day(year,2+Math.floor(i/2),d));
export const reference=boundaries(2026);
// Compare month/day labels only. Leap years change day-of-year after February.
export function compareTerm(year,i){
  const start=boundaries(year)[i],other=reference[i];
  const from=new Date(start*86400000),to=new Date(other*86400000);
  return {start,other,year:from.getUTCFullYear(),otherYear:to.getUTCFullYear(),
    difference:to.getUTCDate()-from.getUTCDate()};
}
export function season({year,summer,dates}){
  const bounds=boundaries(year);
  const [previous,...events]=dates.map((v,i)=>day(year+(i===0?-1:i===5?1:0),Math.floor(v/100),v%100));
  const verbs=['收小麦',summer==='rice'?'插秧':'播玉米',summer==='rice'?'收水稻':'收玉米','播小麦'];
  const steps=verbs.slice(0,events.length).map((label,j)=>({
    label,order:j,crop:j===0||j===3?'wheat':summer,planting:j%2===1,when:events[j],term:bounds.findIndex(n=>n>events[j])-1
  }));
  return {previous,events,steps,bounds,summer};
}
export function period(calendar,i,order){
  const {steps,bounds,events,summer,previous}=calendar;
  const start=bounds[i],end=bounds[i+1]-1;
  const here=steps.filter(s=>s.term===i);
  const chosen=here.find(s=>s.order===order)??here[0];
  const count=events.filter(t=>t<start).length;
  const next=events[count];
  const gap=count%2===1;
  const crop=count===0||count===4?'wheat':summer;
  const plant=count===0?previous:events[count-1];
  const grain=crops[crop],rice=summer==='rice';
  const title=here.length?here.map(s=>s.label).join('，'):gap?'两茬之间':grain+'在田';
  let text;
  if(here.length===2){
    text=date(next)+'收完'+grain+'，'+date(events[count+1])+'播下'+(count===0?crops[summer]:'小麦')+'。同一块地换种另一种作物，两次农事只隔了'+(events[count+1]-next)+'天。';
  }else if(here.length){
    if(count===0)text=date(next)+'收完小麦，等到'+date(events[1])+'，再把育好的秧苗移到这块田里。';
    if(count===1)text='小麦已在'+date(plant)+'收完。'+date(next)+'，农户把秧苗移进大田。两次农事相隔'+(next-plant)+'天。';
    if(count===2)text=date(next)+'收完'+grain+'。下一茬是小麦，播种日是'+date(events[3])+'，两次农事相隔'+(events[3]-next)+'天。';
    if(count===3)text=date(plant)+'收完'+crops[summer]+'，'+date(next)+'播下小麦。这一茬要跨过冬天，到第二年才收。';
  }else if(gap){
    text=date(plant)+'收完了上一茬，下一茬要到'+date(next)+'才种。';
  }else{
    text=grain+'从'+date(plant,true)+(rice&&count===2?'插秧':'播种')+'到这个节气，已经过了'+(start-plant)+'天。这茬'+grain+'在'+date(next,true)+'收获。';
  }
  const shown=chosen?.crop??crop;
  return {start,end,here,count,crop:shown,grain:crops[shown],title,text,gap,chosen};
}

// Morphology prompts use BBCH stages as observation examples, never observed stage dates.
export const prompts={
 wheat:[
  ['sprout','看出苗','小麦先从土里露出细长的幼叶。'],
  ['tillers','找分蘖','一粒麦种长成的麦苗，也能从靠近地面的地方长出几个侧枝。'],
  ['stem','找茎节','拔节时，相邻两个茎节之间的部分伸长，麦秆就长高了。'],
  ['head','找麦穗','抽穗时，原本藏在最上面一片叶的叶鞘里的麦穗会露出来。'],
  ['flower','看开花','小麦的花很小。放大麦穗，找找从小穗里伸出来的花药。'],
  ['fill','看灌浆','开花以后，麦粒里逐渐积累淀粉，籽粒慢慢变得饱满。'],
  ['full','看成熟','成熟的麦穗转为金黄色，收下的麦粒可以磨成面粉。']
 ],
 maize:[
  ['sprout','看出苗','玉米苗钻出土面后，叶片会陆续展开。'],
  ['stem','看拔节','叶片的下部包住茎秆，茎节之间的部分伸长，植株逐渐长高。'],
  ['head','找雄穗','玉米顶端像小树枝一样分叉的部分是雄穗，能产生花粉。'],
  ['flower','找花丝','玉米须从雌穗顶端伸出来。花粉落到花丝上，才有机会结出籽粒。'],
  ['fill','看灌浆','玉米籽粒在苞叶里面逐渐饱满，沿着穗轴排成一行行。'],
  ['full','看成熟','玉米籽粒长在穗轴上。收获后，穗轴和籽粒可以分开。']
 ],
 rice:[
  ['sprout','看幼苗','水稻先在秧田育苗，再把秧苗移进大田。图鉴从出苗开始展示。'],
  ['tillers','找分蘖','稻苗靠近地面的部分会长出新的侧枝，一株变成一丛。'],
  ['stem','看拔节','稻秆上的茎节越来越容易分辨，两节之间的距离也在变大。'],
  ['head','找稻穗','稻穗从最上面的叶鞘里伸出来，穗轴上分出许多小枝。'],
  ['flower','看开花','水稻开花时，小穗张开，能看到伸出来的花药。'],
  ['fill','看灌浆','稻粒渐渐变重，穗头也跟着往下弯。'],
  ['full','看成熟','成熟的稻穗金黄下垂，稻谷脱去外壳后得到糙米。']
 ]
};
export function observation({crop,count,chosen},i){
  const list=prompts[crop];
  if(chosen)return chosen.planting?list[0]:list.at(-1);
  if(count%2===1)return list[0];
  if(crop==='wheat')return list[i<8?[1,1,2,2,3,4,5,5][i]:i<19?0:1];
  return list[crop==='rice'?[1,1,2,2,3,4,5,5,6][i-9]:[0,1,2,3,4,4,5][i-9]];
}

