// Coordinates are illustrative. Each named surface is independently selectable.
const {PI,sin,cos,abs}=Math,turn=2*PI;
export function drawGallery(id,mode,{V,add,around,tube,leaf,grid,oval,texts,rand}){
 const ripe=mode==='ripe',bud=mode==='bud',flower=mode==='flower',fruit=mode==='fruit';
 const green=0x527f38,cream=0xffefc7,pink=0xffbbbc;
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
