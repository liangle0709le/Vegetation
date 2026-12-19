// Coordinates are illustrative. Each named surface is independently selectable.
const {PI,sin,cos,abs}=Math,turn=2*PI;
export function drawGallery(id,mode,{V,add,around,tube,leaf,grid,oval,texts,rand}){
 const ripe=mode==='ripe',bud=mode==='bud',flower=mode==='flower',fruit=mode==='fruit';
 const green=0x527f38,cream=0xffefc7,pink=0xffbbbc;
 Object.assign(texts,{
   花蕾:'尚未开放的花。',
   薯蔓:'沿地面伸展的茎。叶片连在茎节上，茎节附近还能长出根。',细根:'吸收水分和无机盐。部分根会长粗，成为块根。',
   块根:'储存了许多淀粉的根，和马铃薯的块茎不同。',蒴果:'里面包着种子的干果。亚麻的蒴果近圆球形。',
   总苞:'许多绿色小片聚在花序下方，保护还没有展开的小花。',舌状花:'在花序边上，花冠向外伸出，像一条彩色的舌头。',管状花:'在花序中间，花冠像一根小管。',托片:'夹在小花之间，尖端朝外，让花心看起来像松果。',
   小叶:'几片小叶连在同一根叶柄上，合成一片复叶。',小核果:'每一粒都是一个小果实，许多小核果聚在一起，组成一颗树莓。',
   种子:'里面有幼小的胚，条件适合时可以萌发。',花梗:'支撑花朵，连接花和枝条。',花萼:'长在花瓣外面，保护花蕾。'
 });
 // The central vein, side veins and blade share the same curved surface.
 function broad(p,a,length,width,lobed=false){
   const point=(u,v)=>{
     const e=v*2-1,side=abs(e);
     const x=length*(u-.21*side**2*(1-u)**3);
     const w=width*(1-u)**.69*(.57+.78*sin(PI*u))*(lobed?1-.36*sin(5*PI*u):1);
     const center=around(p,a,x,.24*sin(PI*u)-.41*u+.08*side);
     return around(center,a+PI/2,e*w,.36*e*w*cos(a));
   };
   grid('叶片',lobed?0x497e3f:0x62983e,48,24,point,(u,v)=>.84+.11*cos(8*u+5*v)+.09*sin(PI*v));
   for(const v of [.05,.26,.5,.74,.95]){
     const t=v===.5?.99:abs(v-.5)>.34?.29:.6;
     tube('叶脉',0xb4c77b,Array.from({length:12},(_,i)=>add(point(i*t/11,.5+(v-.5)*i/11),0,.009)),.019,.004,6);
   }
 }
 if(id==='sweetpotato'){
   const n={shoot:3,root:4,swell:5,harvest:7}[mode];
   const node=i=>V(i*.84-.65,.38+.17*sin(i*1.7),.24*cos(i*2));
   tube('薯蔓',0x708b3d,[V(0,-.29),V(-.22,.04),...Array.from({length:n},(_,i)=>node(i))],.083,.041);
   for(let i=0;i<n;i++){
     const p=node(i),a=i%2?1.1:-2.04,q=around(p,a,.65,.85+.29*cos(i*2));
     tube('叶柄',0x819e4a,[p,add(p,0,.45),q],.037,.027);
     broad(q,a,.99+.22*rand(),.61);
   }
   if(mode==='shoot')return;
   const size=mode==='harvest'?1:mode==='swell'?.49:0;
   for(let i=0;i<16;i++){
     const a=i*2.4,p=V(0,-.18),reach=.85+rand()*.98;
     const line=u=>around(p,a+.15*sin(u*7),u*reach,-u*(2.34+.58*sin(a*3)));
     const path=Array.from({length:15},(_,j)=>line(j/14));
     const thick=size&&i%4===0;
     tube('细根',0xe0b17d,path,.035,.006,6);
     if(thick)tube('块根',i%8?0xc55e3a:0xb44d3a,path,u=>.014+size*.39*sin(PI*u)**1.6*(1+.04*sin(27*u)),0,24);
     for(const t of [.72,.84,.95]){
       const start=line(t);
       tube('细根',0xf3c28e,[start,around(start,a+1,.12,-.16),around(start,a+.78,.21,-.41)],.011,.002,5);
     }
   }
   return;
 }
 if(id==='flax'){
   texts.茎='亚麻茎里的纤维细长而坚韧，可以用来纺线织布。';
   const top=mode==='leaf'?3.6:5.5;
   tube('茎',green,[V(),V(-.15,top*.45),V(0,top)],.071,.036);
   for(let i=1;i<26;i++){
     const p=V(-.15*sin(PI*i/26),top*i/26),a=i*2.4;
     leaf(p,around(p,a,.67,.61),.092,.09,'叶片',0x5c9151,0,.92,false);
   }
   if(mode==='leaf')return;
   for(let i=-2;i<=2;i++){
     const a=V(0,top-.37*abs(i)),p=V(i*.81,top+1.13-.47*abs(i),.56*sin(2*i));
     tube('花梗',green,[a,add(p,-i*.16,-.72),p],.034,.023);
     for(let j=0;j<5;j++)leaf(p,around(p,j*turn/5,.26,.115),.062,.016,'花萼',green,0,.88,false);
     if(bud)oval('花蕾',0x8cae56,add(p,0,.18),.131,.235,.13,y=>1-.34*y);
     if(flower){
       for(let j=0;j<5;j++){
         const a=j*turn/5;
         grid('花瓣',0x81aeff,24,14,(u,v)=>around(p,a+(v-.5)*1.51*sin(PI*u)**.36,.67*u,.24*u+.19*u*cos(a)-.33*u*sin(a)+.044*sin(PI*v)),
           (u,v)=>1.14-.29*u+.065*cos(36*v));
         const q=around(p,a,.114,.23);
         tube('雄蕊',cream,[p,q],.014);oval('雄蕊',0xf4c94a,q,.039,.061);
       }
     }
     if(mode==='capsule')oval('蒴果',0xd6a146,add(p,0,.225),.24,.26,.24,(y,a)=>(1-.18*y)*(1+.045*cos(5*a)),26);
   }
   return;
 }
 if(id==='raspberry'){
   tube('枝条',0x855134,[V(),V(-.43,1.78),V(.26,3.56),V(0,4.78)],.103,.043);
   for(let i=0;i<4;i++){
     const a=i%2?.06:3.21,p=V([-.23,-.43,-.13,.22][i],.94+i*.86),q=around(p,a,.78,.47);
     tube('叶柄',green,[p,q],.032);
     for(let j=-1;j<=1;j++)leaf(q,around(q,a+j*.94,j?1.09:1.52,.41-.25*j),.425,.21,'小叶',0x518436,12,1.07);
   }
   if(mode==='leaf')return;
   for(let j=-1;j<=1;j++){
     const p=V(1.26*j,4.25+.65*abs(j),.88);
     tube(flower?'花梗':'果柄',green,[V(0,4.78),V(j*.82,5.42,.49),p],.037,.023);
     for(let i=0;i<5;i++){
       const a=i*turn/5;
       leaf(p,around(p,a,.49,.09),.146,.07,'花萼',green,0,.76,false);
       if(flower)grid('花瓣',0xfff9ee,16,12,(u,v)=>add(p,.63*u*cos(a+(v-.5)*1.28*sin(PI*u)**.51),.63*u*sin(a+(v-.5)*1.28*sin(PI*u)**.51),.19*u));
     }
     if(flower){
       for(let i=0;i<38;i++){
         const q=around(p,i*2.4,.25*Math.sqrt(i/38));
         const end=V(q.x,p.y+q.z-p.z,p.z+(i<22?.25:.19));
         const key=i<22?'雌蕊':'雄蕊';
         tube(key,cream,[p,end],.019);oval(key,i<22?0xbacd56:0xe6ab2c,end,.037,.035,.035,undefined,8);
       }
     }else{
       const r=ripe?.53:.36;
       for(let i=0;i<6;i++){
         const n=[9,11,11,10,7,3][i];
         for(let k=0;k<n;k++){
           const q=around(p,turn*(k+.5*(i%2))/n,r*[.62,.79,.8,.69,.46,.18][i],-r*(.19+.38*i));
           oval('小核果',ripe?(rand()>.4?0xd32644:0xc52b3a):0x97b855,q,r*.253,r*.252,r*.25,undefined,10);
         }
       }
     }
   }
   return;
 }
 if(id==='okra'||id==='coneflower'){
   const okra=id==='okra',top=V(0,mode==='leaf'?3.67:5.28);
   tube('茎',green,[V(),V(.04,1.8),top],okra?.129:.095,.066);
   for(let i=1;i<=5;i++){
     const a=i*2.49,p=V(.025,top.y*i*.15),q=around(p,a,.78,.56);
     tube('叶柄',green,[p,q],.039);
     if(okra)broad(q,a,1.68,.82,true);
     else leaf(q,around(q,a,1.53,.48),.42,.29,'叶片',green,0,1.03);
   }
   if(mode==='leaf')return;
   if(okra){
     const p=add(top,.69,-.78,.44);
     tube(fruit?'果柄':'花梗',green,[add(top,0,-1.27),p],.095);
     leaf(top,add(top,-1.17,.61,.05),.42,.37);
     for(let i=0;i<7;i++)leaf(p,around(p,i*turn/7,.34,.5),.133,.02,'花萼',green,0,.93,false);
     if(bud)oval('花蕾',0xaaba51,add(p,0,.46),.31,.53,.31,y=>1-.46*y);
     if(flower){
       for(let i=0;i<5;i++){
         const a=turn*i/5;
         const petal=(u,v)=>around(p,a+(v-.5)*1.7*sin(PI*u)**.4+.3*u,1.43*u,1.08*u+.29*sin(PI*u)+.14*cos(PI*v)-.52*u*sin(a));
         grid('花瓣',0xffe693,24,16,petal,(u,v)=>.81+.24*u+.044*cos(24*v));
         grid('花瓣',0x772239,12,16,(u,v)=>add(petal(.4*u,v),0,.014));
       }
       tube('雄蕊柱',0xb85835,[p,add(p,0,1.26)],.12,.08);
       texts.雄蕊柱='许多雄蕊的花丝连成管，花药长在外面。';
       for(let i=0;i<33;i++)oval('雄蕊柱',0xf0b13a,around(p,2.4*i,.105,.56+i*.018),.057,.069);
       for(let i=0;i<5;i++)oval('雌蕊',0x9f2136,around(p,turn*i/5,.095,1.28),.066,.081);
     }
     if(fruit){
       texts.嫩果='还没完全成熟的果实。表面有纵棱，切面上能看到几个果室。';
       texts.果室='果实里容纳种子的空间。切面中浅色的隔壁把它们分开。';
       const q=add(p,0,2.45);
       grid('嫩果',0x7aaa38,32,60,(u,v)=>around(p,turn*v,(.37+.21*sin(PI*u))*(1+.114*cos(5*turn*v)),2.45*u),(u,v)=>.83+.14*cos(5*turn*v),true);
       grid('果室',0xe9eca0,8,60,(u,v)=>around(q,turn*v,.369*u*(1+.114*cos(5*turn*v))),undefined,true);
       for(let j=0;j<5;j++){
         const seed=around(q,turn*j/5,.207);
         oval('果室',0x8ca644,seed,.126,.028);
         oval('种子',cream,add(seed,0,.035),.089,.086);
       }
     }
   }else{
     const scale=bud?.56:flower?1:.81;
     for(let i=0;i<22;i++)leaf(add(top,0,-.21),around(top,turn*i/22,.85*scale,bud?.56:-.12),.115,.033,'总苞',green,0,.91,false);
     for(let i=0;i<19&&!bud;i++){
       const a=i*turn/19;
       grid('舌状花',i%2?0xe363a0:0xcc488d,28,12,(u,v)=>around(top,a+(v-.5)*.36*sin(PI*u)**.44,.53+u*(flower?1.43:.68),
         .14*sin(PI*u)+(flower?-.67:.64)*u+.077*cos(v*turn)+.063*sin(a*4)*u), (u,v)=>.79+.28*u+.06*cos(28*v));
     }
     grid('花托',0x814327,22,36,(u,v)=>around(top,turn*v,.736*scale*cos(PI*u/2),.73*scale*sin(PI*u/2)),undefined,true);
     oval('花托',0x63803e,add(top,0,-.064),.73*scale,.126,.73*scale);;
     texts.花托='花序中间隆起的部分，许多小花着生在这里。';
     for(let i=0;i<180&&!bud;i++){
       const a=i*2.4,y=i/181,r=Math.sqrt(1-y*y);
       const point=(s,t=0)=>around(top,a+t,r*scale*s,y*scale*s);
       tube('托片',0x8e3b1d,[point(.7),point(1.01)],.053,.003,5);
       tube('管状花',i%3?0xf78b1f:0xc64712,[point(.72,.09),point(.93,.09)],.024,.05,6);
     }
   }
   return;
 }
 Object.assign(texts,{
   根:'吸收水分和无机盐，也帮助植株固定在土里。',鳞茎:'地下储藏养分的器官，新芽从这里长出。',
   茎盘:'缩短的茎。上面连着鳞片，下面长着根。',肉质鳞片:'叶子基部肥厚多汁，储藏养分。',外皮:'成熟后变干的外层，保护内部的肉质鳞片。',
   花茎:'向上伸长，托起花朵。',花蕾:'还没有展开的花。',花冠:'花瓣连在一起，形成小铃铛的形状。',
   宿存花萼:'花冠脱落后，花萼留在果实顶端，像一颗小星星。',浆果:'由子房等部分发育而成，果肉里包着小种子。',
   瘦果:'有三条棱的干果，里面包着一粒种子。',瓜蔓:'沿地面伸展的茎，连接叶片、花和果实。',
   卷须:'碰到支撑物时能卷住它，帮助植株固定。',子房:'雌花下面膨大的部分，有机会发育成西瓜。',果实:'西瓜的果皮包着里面的果肉和种子。'
 });
 function blossom(p,r,key,col,count,lift=.04){
   for(let j=0;j<count;j++){
     const a=turn*j/count;
     grid(key,col,14,10,(u,v)=>around(p,a+(v-.5)*1.38*sin(PI*u)**.48,r*u,lift*u+.13*r*sin(PI*u)+r*.23*(v-.5)**2),(u,v)=>.76+.28*u+.1*cos(v*14));
   }
   oval(id==='watermelon'?'雌蕊':'雄蕊',0xf2ae28,add(p,0,r*.12),r*.21,r*.16);
 }
 if(id==='onion'||id==='tulip'){
   const onion=id==='onion',r=onion?(ripe?1.22:mode==='swell'?.83:.34):.56,h=onion?r*.82:.68;
   for(let i=0;i<24;i++){
     const a=i*2.4,p=around(V(),a,r*rand()*.31);
     tube('根',0xe7d1a3,[p,around(p,a,.1,-.21),around(p,a+.26,.24,-.41),around(p,a,.24+rand()*.53,-.48-rand()*.48)],.028,.004,6);
   }
   if(onion){
     oval('茎盘',0xb1894f,V(),r*.38,.109);
     // Open a wedge and close both cut edges of every scale.
     for(let i=0;i<7;i++){
       const outer=i===6,k=outer?'外皮':'肉质鳞片',c=outer?(ripe?0xcb782a:0xb8bc72):i%2?0xfff1bd:0xf4f3cf;
       const surface=(u,a,t)=>V(r*t*sin(PI*u)**.74*cos(a),h*(1-cos(PI*u))+.04,r*t*sin(PI*u)**.74*sin(a));
       grid(k,c,40,72,(u,v)=>surface(u,2.14+5.1*v,(i+1)/7),(u,v)=>.81+.18*u+.05*cos(v*135));
       for(const a of [2.14,7.24])grid(k,c,36,5,(u,v)=>surface(u,a,(i+v)/7),(u,v)=>.79+.23*sin(PI*v));
     }
     const neck=V(0,h*1.91);
     if(ripe)texts.叶片='成熟时叶片逐渐倒伏、变干。';
     for(let i=0;i<7;i++){
       const a=i*2.4,p=around(neck,a,.07),s=.6+rand()*.8;
       tube('叶片',ripe?0xb49b51:i%2?0x548768:0x76a560,[p,around(p,a,.09,.46),around(p,a,ripe?.6:.42,ripe?.62:1.55),around(p,a,ripe?1.77:s,ripe?-.21:2.35+rand()*1.48)],u=>.104*(1-u**4)+.004);
     }
   }else{
     oval('鳞茎',0xad6932,V(0,h),r,h,r,y=>1-.34*y);
     const p=V(0,h*1.66);
     for(let i=0;i<(mode==='shoot'?2:4);i++){
       const a=2.46*i,s=mode==='shoot'?.32:1;
       leaf(p,around(p,a,s*(1.8-.3*i),s*(2+i*.61)),s*.54,.6*s,'叶片',i%2?0x588657:0x709561,0,1.19);
     }
     if(!bud&&!flower)return;
     const top=V(0,bud?4.3:5);
     tube('花茎',green,[p,V(.055,3),top],.112,.079);
     for(let i=0;i<6;i++){
       const a=i*PI/3;
       grid('花被片',i%2?0xfff2de:0xffdee0,28,22,(u,v)=>{
         const b=sin(u*PI)**.42;
         return around(top,a+(v-.5)*b*1.71,(i%2?.02:.07)+.45*b+(bud?.01:.78)*u-.32*(v-.5)**2*b,1.62*u);
       },(u,v)=>.94+.06*cos(v*31));
       grid('花被片',0xe34464,24,10,(u,v)=>around(top,a+(v-.5)*.73*sin(u*PI)**.56,(i%2?.024:.074)+.45*sin(u*PI)**.42+(bud?.01:.78)*u,1.62*u));
       if(flower){
         const t=around(top,a,.31,.77);
         tube('雄蕊',cream,[top,t],.027);
         oval('雄蕊',0x573428,t,.055,.17);
       }
     }
     if(flower){tube('雌蕊',0xc7cb69,[top,add(top,0,.92)],.102,.05);oval('雌蕊',cream,add(top,0,.91),.127,.075)}
   }
   return;
 }
 if(id==='watermelon'){
   const joint=i=>V(i-3,.14,.31*sin(i*1.74));
   tube('瓜蔓',green,Array.from({length:8},(_,i)=>joint(i)),.075,.034);
   for(let i=1;i<=6;i++){
     const p=joint(i),a=i%2?-1.86:1.18;
     if(i!==4){
       const q=around(p,a,.55,.57);
       tube('叶柄',green,[p,q],.044);
       const blade=(u,v)=>{
         const mid=around(q,a,1.6*u,.15*u+.19*sin(PI*u));
         const width=.69*sin(PI*u)**.65*(.76-.32*cos(7*PI*u));
         return around(mid,a+PI/2,width*(v*2-1),.12*abs(v-.5));
       };
       grid('叶片',0x558940,52,16,blade,(u,v)=>.72+.22*u+.11*sin(v*PI));
       tube('叶脉',0xb2c568,[q,blade(.5,.5),blade(.99,.5)],.021,.004);
       for(const u of [.15,.43,.71])for(const v of [0,1])
         tube('叶脉',0x91b659,[blade(u-.11,.5),blade(u,v)],.009,.003);
     }
     if(i%2)tube('卷须',0x93a640,Array.from({length:65},(_,j)=>add(p,j*.014,.011*j+.126*sin(j*.33),.126*(1-cos(j*.33)))),.023,.01);
   }
   if(mode==='vine')return;
   const r=ripe?1.18:fruit?.51:.19,p=V(1.77,r+.1,1.79);
   tube('果柄',0x6f8939,[joint(4),V(.36,.45,.69),V(.19,.74*r+.18,1.35),flower?add(p,0,-r):add(p,-r*1.18,0)],.066);
   if(flower){
     oval('子房',green,p,r,r*1.36);
     blossom(add(p,0,r*1.29),.62,'花瓣',0xffc312,5,.22);

   }else{
     grid('果实',0x8fb445,72,192,(u,v)=>add(p,-1.19*r*cos(PI*u),r*sin(PI*u)*cos(turn*v),r*sin(PI*u)*sin(turn*v)),
       (u,v)=>.46+.49/(1+Math.exp(7*sin(turn*11*v+.52*cos(u*49)+.41*sin(105*u)+.23*cos(v*75))))+.055*sin(284*u+v*512),true);
   }
   return;
 }
 texts.花梗='连接花朵和枝条，支撑花朵并输送水分。';
 const blue=id==='blueberry',stem=blue?'枝条':'茎',color=blue?0x805639:0xb5634e;
 const at=t=>V(.29*sin(t*5),5*t,-.16*t);
 tube(stem,color,Array.from({length:11},(_,i)=>at(i/10)),blue?.134:.078,.033);
 for(let i=1;i<8;i++){
   const a=i*2.57,p=at(i/10),q=around(p,a,.45,.26);
   tube('叶柄',green,[p,q],.033);
   if(blue)leaf(q,around(q,a,1.56,.52),.45,.26,'叶片',0x518146,0,.99);
   else{
     const point=(u,v)=>around(q,a,1.67*u-.35*(2*v-1)**2*(1-u),.32*sin(PI*u)-.41*u-.22*abs(v-.5))
       .add(V(-sin(a),.42,cos(a)).multiplyScalar((2*v-1)*.87*(1-u)**.8*(.72+.43*sin(PI*u))));
     grid('叶片',green,24,18,point,(u,v)=>.87+.13*cos(10*v-8*u));
     for(const v of [.12,.5,.88])tube('叶脉',0xa1b76a,[q,point(.33,v),point(.74,v)],.014,.003);
   }
 }
 if(mode==='leaf')return;
 for(let j=0;j<3;j++){
   const start=at(.69+j*.13),tip=add(start,(j-1)*1.35,.85,.31);
   tube(stem,color,[start,tip],.034,.021);
   for(let i=0;i<(blue?6:14);i++){
     const a=i*2.4,p=around(tip,a,blue?.53:.38*rand(),blue?-.24*(i%3):rand()*.54);
     if(blue){
       tube(flower?'花梗':'果柄',green,[tip,add(p,0,.28,-.03)],.019);
       if(flower){
         oval('花冠',0xffebea,p,.185,.29,.185,y=>1-.19*y);
         oval('花冠',pink,add(p,0,-.268),.115,.041);
         oval('花萼',green,add(p,0,.26),.115,.063);
       }else{
         const r=ripe?.321:.23;
         oval('浆果',ripe?0x526295:0x9dba65,p,r,r*.91,r);
         const q=add(p,0,-.51*r,.83*r);
         oval('宿存花萼',0x303655,q,.23*r,.22*r,.06*r);
         for(let k=0;k<5;k++){
           const a=k*turn/5;
           grid('宿存花萼',ripe?0x333759:0x757f3c,6,4,(u,v)=>{
             const b=a+(v-.5)*(1-u)*1.48,t=r*(.16+u*.32);
             return add(q,t*cos(b),t*sin(b)*.86,t*sin(b)*.51+.08*r);
           });
         }
       }
     }else{
       tube('花梗',0xca8577,[tip,p],.014);
       if(bud)oval('花蕾',pink,p,.079,.112);
       else if(fruit&&i%3)grid('瘦果',0x815139,14,3,(u,v)=>around(p,v*turn,.131*sin(u*PI)**.78,u*.29),(u,v)=>.73+v*.4,true);
       else blossom(p,.148,'花被片',0xfff2ee,5);
     }
   }
 }
}
