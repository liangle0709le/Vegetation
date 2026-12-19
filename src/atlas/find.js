// Opt-in prompts reuse the model's part descriptions. Moving the pointer only explores.
// Answers are recorded on a deliberate tap, click or keyboard activation.
const lessons={
  'raised-bed':[
    ['boards','高出的土靠什么拦住？','看四周的长木板。'],
    ['corners','什么把相邻的木板连起来？','看箱子的四个角。'],
    ['ground','哪一层是原来的地面？','看最下方的一大片土。']],
  'tomato-cage':[
    ['uprights','哪些杆子插在土里？','沿竖着的杆子往下看。'],
    ['rings','哪些部件能托住伸出来的枝条？','找一圈圈的横杆。'],
    ['tomato','谁的枝条需要支撑？','找到红色的果实。']],
  'wick-pot':[
    ['reservoir','哪里存放着水？','找下方透明的盆。'],
    ['wick','水沿着什么往上走？','切到剖切，找黄色的绳子。'],
    ['mix','绳子把水送到哪里？','看叶子下面的棕色部分。']],
  'low-tunnel':[
    ['hoops','什么把棚膜撑成弧形？','看一排弯杆。'],
    ['film','什么盖在菜苗上方挡风？','找透光的那一层。'],
    ['edge','哪里压住了膜边？','沿地面找两根长条。']],
  'shade-net':[
    ['net','哪一层挡住部分阳光？','从上往下看网孔。'],
    ['rails','什么横着托住网？','找网下的横杆。'],
    ['posts','什么把横梁撑到高处？','从地面往上找。']],
  drip:[
    ['main','从哪根管子分出几行细管？','找较粗的蓝色管子。'],
    ['lines','水沿什么到达每一行菜？','沿着菜行找黑色细管。'],
    ['emitter','水从哪里滴到根旁？','找菜旁的橙色小点。']],
  'plastic-arch':[
    ['frame','哪一组弯杆把棚膜撑了起来？','顺着拱形屋面找支撑杆。'],
    ['ventilation','卷起哪里，可以让空气从大棚两侧进出？','看看大棚两侧靠近地面的长条开口。'],
    ['irrigation','水沿什么部件送到一行行作物旁？','在种植畦上找细长的水管。']
  ],
  'multispan-film':[
    ['frame','相邻两跨的雨水汇到哪里？','看两个拱顶之间的低处。'],
    ['inflatableFilm','哪里用两层薄膜夹住空气？','找覆盖屋面的透光材料。'],
    ['cooling','哪一组设备用风机带动空气穿过湿帘？','看看温室两端。']
  ],
  'pc-sheet':[
    ['pcSheet','哪一层覆盖物里有中空的小格？','找屋顶和墙面上的透光板。'],
    ['boomIrrigation','什么设备沿导轨移动，给下方的植物喷水？','棚内有一根横跨栽培区的喷杆。'],
    ['roofVent','屋顶哪部分打开后可以换气？','看坡面上可活动的窗扇。']
  ],
  sawtooth:[
    ['roofFilm','从侧面看，哪里的轮廓像锯齿？','看看高低不同的坡面。'],
    ['sawtoothVents','热空气可以从高处的什么部件排出？','找相邻屋面高低落差处的窗。'],
    ['fogCooling','哪一组小部件能喷出细小水滴？','沿着温室里的细管找喷头。']
  ],
  photovoltaic:[
    ['pvArray','屋顶上哪一部分能发电？','观察屋面上深色的板。'],
    ['glazing','光照还能从屋面哪里直接进入？','找发电板之间能透光的部分。'],
    ['ledGrow','日照不足时，什么设备能给植物补光？','在栽培区上方找灯。']
  ],
  'geodesic-dome':[
    ['spaceFrame','许多三角形连在一起，组成了什么？','沿着弧面找一根根相连的杆件。'],
    ['crownVent','穹顶最高的地方有什么可以换气？','在中心上方找小帽子一样的开口。'],
    ['thermalPool','温室里哪里用水储存热量？','切到俯视，看看正中央。']
  ],
  solar:[
    ['film','前屋面上，什么能让阳光照进来，又把棚内外隔开？','看弧形骨架上铺着的透明材料。'],
    ['walls','白天吸热、夜间缓慢放热的部分在哪里？','转到背面，找一面厚实的墙。'],
    ['lettuce','哪种叶菜长在温室的种植畦上？','切换到剖切模式，或点一下成行的绿色叶片。']
  ],
  glass:[
    ['roofVents','哪部分打开后，可以让屋顶附近的热空气排出？','从斜上方观察屋顶，找能打开的窗扇。'],
    ['rack','哪一组立柱和吊绳帮助茎蔓向上长？','切到拆解模式，找棚内沿种植行排列的支架。'],
    ['tomato','哪种作物在架子下能看到红果和青果？','放大栽培架之间的植株，找果实。']
  ]
};
export function findParts(id,parts,reset){
 const old=document.getElementById('hunt');
 old?.remove();
 const url=new URL(location.href);
 const qs=lessons[id];
 if(url.searchParams.get('find')!=='1'||!qs)return ()=>{};
 const box=document.createElement('section');
 box.id='hunt';
 box.setAttribute('aria-label','模型找一找');
 box.innerHTML='<div class="prompt"><strong></strong><button id="stopFind">退出</button></div><p role="status"></p><div class="findActions"><button id="clue">提示</button> <button id="retryView" hidden>看全貌</button><button id="goNext" hidden>下一题 →</button><a id="visit" hidden></a></div>';
 const get=s=>box.querySelector(s);
 const canvas=document.querySelector('canvas');
 const slot=document.querySelector('#room')||document.querySelector('.visuals');
 slot.prepend(box);
 let n=0,correct=false;
 const all=get('#retryView');
 all.onclick=()=>{reset();all.hidden=true};
 const info=get('p'),clue=get('#clue'),forward=get('#goNext'),visit=get('#visit');
 function end(){
   url.searchParams.delete('find');
   history.replaceState(null,'',url);
   box.remove();canvas.focus({preventScroll:true});
 }
 get('#stopFind').onclick=end;
 function ask(){
   correct=false;all.hidden=true;
   const [,question,hint]=qs[n];
   get('strong').textContent=(n+1)+' / '+qs.length+'　'+question;
   info.textContent='点模型或下方的部件名称作答。';
   forward.hidden=true;clue.hidden=false;
   clue.onclick=()=>{info.textContent=hint};
 }
 forward.onclick=()=>{n++;reset();ask()};
 ask();
 return key=>{
   if(correct||!box.isConnected||!parts[qs[n][0]])return;
   const label=parts[key];
   if(!label){info.textContent='没有点到部件。放大一点再试。';return}
   const [name,fact]=Array.isArray(label)?label:[label.name,label.info];
   if(key!==qs[n][0]){all.hidden=false;info.textContent='这里是'+name+'。'+qs[n][2];return false}
   correct=true;clue.hidden=true;all.hidden=true;
   info.textContent='找到了！'+name+'。'+fact;
   if(n<qs.length-1){forward.hidden=false;return}
   visit.hidden=false;
   const home=document.querySelector('a.brand').getAttribute('href');

   if(!['solar','glass'].includes(id)){
     visit.href=home+'#health';visit.textContent='观察病虫害 →';return;
   }
   visit.href=id==='solar'?'?find=1#glass'+(location.hash.endsWith('-embed')?'-embed':''):home+'#health';
   visit.textContent=id==='solar'?'接着找 · 玻璃温室 →':'观察病虫害 →';
 };
}
