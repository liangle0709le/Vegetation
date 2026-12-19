import { schedules } from './stages.js';
import {additions} from './galleryData.js';
import {drawGallery} from './galleryModels.js';
import * as T from 'three';

// Teaching specimens, in local drawing units. Each tissue has separate indexed
// geometry for picking. No crop dimensions or yields are derived from the drawings.
const {sin,cos,PI,sqrt,abs,pow}=Math, tau=2*PI;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const add=(a,x,y,z=0)=>a.clone().add(V(x,y,z));
const mix=(a,b,t)=>a.clone().lerp(b,t);
const around=(p,a,r,y=0)=>add(p,r*cos(a),y,r*sin(a));
const green=0x689738, dark=0x47772d, lime=0x98b943, gold=0xe7b94c, bark=0x835534;
const base={
  茎:'支撑叶片、花和果实，运输水分和养分。',茎秆:'有节的茎，支撑叶片和花序，运输水分和养分。',
  叶片:'绿色叶片吸收光能，通过光合作用制造糖。',复叶:'由多片小叶组成，展开后能接收阳光，制造糖。',
  叶脉:'叶中的运输通道，也像骨架一样支撑叶片。',叶柄:'连接叶片和茎，支撑叶片并运输水分和养分。',
  枝条:'木质的枝条支撑叶片和果实，内部有运输水分和糖的通道。',
  果柄:'连接果实和枝条，把水分和养分输送给发育中的果实。',
  花萼:'由萼片组成，在花开放前包裹和保护花蕾。',花瓣:'花冠的一部分，鲜艳的颜色能吸引传粉昆虫。',
  雄蕊:'由花丝和花药组成。花药能产生花粉。',雌蕊:'柱头接收花粉，基部的子房里有胚珠。',
  花被片:'围在花蕊外面，保护花蕊，也能吸引传粉者。',花梗:'托住花朵，连接花和茎，运输水分和养分。',
  舌状花:'花序外圈的小花。伸出的部分像花瓣，能吸引昆虫。',管状花:'花序中央的小花，花冠呈管状，许多能结成果实。',
  总苞片:'花序背面的一圈小叶状结构，包住并保护发育中的花序。',
  主根:'向下生长，固定植株，吸收水分和矿物质。',侧根:'从主根分出，扩大吸收水分和矿物质的范围。',
  卷须:'细长的结构，能缠住支撑物，帮助植株向上生长。',茎蔓:'柔长的茎，连接叶片和果实，运输水分和养分。',
  果实:'由花的子房等结构发育形成，包裹并保护种子。',荚果:'豆科植物的果实，果皮围成豆荚，保护内部的种子。',
  籽粒:'谷类的果实，果皮与种皮紧密结合，胚乳中贮藏养分。',
  枝梗:'从穗轴上分出的细枝，支撑小穗并输送养分。',穗轴:'花序中央的主轴，连接分枝，支撑整穗。',
  叶鞘:'叶的下部，包住茎秆，帮助支撑和保护嫩茎。'
};
export function specimen(id,phase,field=false,inspection=null,variant=''){
 const plan=additions[id]?.plan??schedules[id];
 const mode=plan.stages[phase??plan.initial].key;
 const young=mode==='young',dry=mode==='dry',opening=mode==='opening';
 const bud=mode==='bud',flower=mode==='flower',leavesOnly=mode==='leaf';
 const chunks=new Map(),texts={...base};
 let seed=317;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function grid(key,color,n,m,point,shade=()=>1,closed=false){
   if(!chunks.has(key)) chunks.set(key,{p:[],i:[],c:[]});
   const {p,i,c}=chunks.get(key),off=p.length/3,col=new T.Color(color);
   const stride=closed?m:m+1;
   for(let a=0;a<=n;a++)for(let b=0;b<stride;b++){
     const u=a/n,v=b/m,q=point(u,v),s=shade(u,v);
     p.push(q.x,q.y,q.z);c.push(s*col.r,s*col.g,s*col.b);
     if(a<n && b<m){
       const j=off+a*stride+b,k=off+a*stride+(b+1)%stride;
       i.push(j,k,j+stride,k,k+stride,j+stride);
     }
   }
 }
 function tube(k,col,path,r,end=r*.75,sides=10){
   const line=new T.CatmullRomCurve3(path),n=typeof r==='function'?Math.max(36,path.length*2):path.length>2?Math.max(path.length*2,12):2;
   const frames=line.computeFrenetFrames(n,false);
   const centers=Array.from({length:n+1},(_,i)=>line.getPointAt(i/n));
   grid(k,col,n,sides,(u,v)=>{
     const i=Math.round(n*u),t=typeof r==='function'?r(u):r+(end-r)*u;
     return centers[i].clone().addScaledVector(frames.normals[i],t*cos(tau*v)).addScaledVector(frames.binormals[i],t*sin(tau*v));
   },(u,v)=>(.83+.17*u)*(.91+.09*cos(tau*v*5)),true);
 }
 function oval(k,col,p,w,h,d=w,profile=()=>1,detail=16,rot=0){
   const small=detail<=10;
   grid(k,col,detail,Math.round(detail*1.5),(u,v)=>{
     const y=-cos(PI*u),a=tau*v,t=sin(PI*u)*profile(y,a);
     const x=w*t*cos(a),b=h*y;
     return add(p,x*cos(rot)-b*sin(rot),b*cos(rot)+x*sin(rot),d*t*sin(a));
   },(u,v)=>.65+.45*u+(small?0:.045*cos(8*tau*v)*sin(u*PI)),true);
 }
 function leaf(p,end,width,arch=.4,k='叶片',col=green,lobes=0,roll=.6,vein=true){
   const axis=end.clone().sub(p).normalize();
   const side=V(-axis.y,axis.x,0).normalize().multiplyScalar(cos(roll)).add(V(0,0,sin(roll)));
   function at(u,v){
     const e=2*v-1, w=width*pow(Math.max(0,sin(PI*u)),.78);
     const wave=1+(lobes?.19*sin(tau*u*lobes):.027*sin(24*PI*u));
     return mix(p,end,u).addScaledVector(side,e*w*wave)
       .add(V(0,arch*sin(u*PI),w*(.23*abs(e)+.12*sin(u*7)*e)));
   }
   if(inspection?.selectLeaf(k)){
     k='观察叶';
     texts[k]=texts.叶片;
     grid(k,col,128,64,at,(u,v)=>.71+.3*u+.12*cos(v*PI)+.045*sin(u*47-abs(v-.5)*6));
     inspection.mark(chunks.get(k),at,128,64);
     // A vein map painted on this same surface replaces the raised tubes.
     if(inspection.surfaceVeins)return;
   }else grid(k,col,32,10,at,(u,v)=>.71+.3*u+.12*cos(v*PI)+.045*sin(u*47-abs(v-.5)*6));
   if(vein){
     const line=(a,b)=>Array.from({length:7},(_,i)=>add(at(a+(b-a)*i/6,.5),0,0,.012));
     tube(k,0xabc265,line(0,.965),.03,.004,6);
     if(['wheat','maize','rice','sorghum','daffodil','lily'].includes(id)){
       for(const v of [.23,.77])tube(k,0x9fba59,Array.from({length:14},(_,i)=>add(at(i/14,v),0,0,.007)),.008,.002,4);
     }else if(width>.5)for(let i=1;i<=5;i++)for(const s of [-1,1]){
       const u=.12*i;
       tube(k,0x98b953,[add(at(u,.5),0,0,.014),add(at(u+.077,.7*s*.5+.5),0,0,.01),at(u+.16,.5+s*.46)],.011,.002,5);
     }
   }
 }
 function curl(p,side=1,k='卷须'){
   const pts=[p];
   for(let i=0;i<=55;i++){
     const u=i/55,a=u*PI*5;
     pts.push(add(p,side*(.18+1.64*u+.21*sin(a)),.28*(1-cos(a))+1.2*u,.24*sin(a)));
   }
   tube(k,lime,pts,.047,.012,7);
 }
 function compound(p,s=1,count=3,size=1,k='复叶',style=0){
   const q=add(p,s*size*1.18,.86*size,.06);
   tube(k,green,[p,q],.06*size,.03*size);
   for(let j=0;j<Math.floor(count/2);j++)for(const sign of [-1,1]){
      const a=mix(p,q,.42+.5*(j+1)/Math.floor(count/2));
      leaf(a,add(a,(.7+sign*.75)*s*size,(.45-sign*1.1)*size,.3*sign),size*(style===2?.16:.48),size*.21,k,green,style===1?4:0,.26*sign);
   }
   if(count%2) leaf(q,add(q,1.7*s*size,1*size,.2),size*(style===2?.16:.55),.27,k,green,style===1?4:0,.35);
   return q;
 }
 function sepals(p,r=1,n=5,k='花萼',down=.45){
   for(let i=0;i<n;i++)leaf(p,around(p,i*tau/n+.3,r,-down*r),r*.23,0,k,dark,0,.32,false);
 }
 // Early structures are drawn independently so that a hidden flower or
 // fruit cannot be picked before it has actually developed.
 Object.assign(texts,{
   须根:'细根从茎基部伸出，吸收土壤中的水分和矿物质。',子叶:'种子里原有的叶片。幼苗早期可从中获得养分，绿色子叶也能进行光合作用。',
   嫩芽:'由生长点和幼嫩组织组成，能继续长出新的茎和叶。',
   鳞茎:'地下的短茎和肥厚鳞叶贮藏养分，供新芽生长。',
   根状茎:'在泥中横向生长的茎，贮藏养分，节上可以长出新芽和叶。',
   花蕾:'还没有开放的花，花的各部分正在里面发育。',
   花序:'聚集在同一条轴上的许多小花，各自能开花。',
   花药:'雄蕊中产生并释放花粉的部分。',小穗:'禾本科花序的基本单位，里面有小花。受精后小花的子房发育成籽粒。',
   分蘖:'从主茎基部伸出的侧枝，有自己的叶片，其中一些后来也能抽穗。',
   子房:'雌花基部膨大的部分，里面有胚珠，能发育成果实。',
   种薯:'用来繁殖的马铃薯块茎，为萌发的新芽提供养分。',
   芽眼:'块茎上的节，每个芽眼里有一组芽，能萌发长成新植株。',
   瘦果:'由花盘上的小花结果形成。硬壳是果皮，里面包着一粒种子。'
 });
 // Cotyledon profiles in drawing units. References and observation prompts:
 // seedlingRefs.js. None of these proportions are field measurements.
 const profile=mode==='sprout'&&({
   soybean:{h:2.03,r:.137,len:1.18,w:.50,rise:.46,curve:.87,skew:-.1,green:0xaac345,stem:0x8eac50},
   rapeseed:{h:1.47,r:.074,len:1.24,w:.82,rise:.18,curve:1.01,skew:.38,green:0x5e9c4c,stem:0x91ad50,stalk:.77,lift:.40},
   cotton:{h:1.62,r:.097,len:1.61,w:1.02,rise:-.21,curve:.81,skew:-.15,green:0x56955c,stem:0x955846,stalk:.32,lift:.43},
   sunflower:{h:1.87,r:.096,len:1.71,w:.49,rise:.33,curve:.67,skew:.05,green:0x659942,stem:0x879c55,stalk:.25,lift:.15},
   cucumber:{h:1.94,r:.113,len:2.04,w:.76,rise:.33,curve:.78,skew:.03,green:0x72aa3f,stem:0xa3be55},
   eggplant:{h:1.73,r:.078,len:1.95,w:.40,rise:.56,curve:1.18,skew:.14,green:0x62943c,stem:0x92ab50},
   lettuce:{h:1.12,r:.071,len:1.48,w:.50,rise:.52,curve:1.04,skew:.74,green:0x90bd41,stem:0xb1d061},
   tomato:{h:2.07,r:.082,len:2.03,w:.314,rise:.26,curve:1.34,skew:-.14,green:0x5f913f,stem:0x937257}
 })[id];
 function dicotSprout(){
   const {h,r,len,w,rise,curve,skew,green,stem}=profile;
   const top=V(.025,h,.012);
   texts.茎='子叶下方这一段叫下胚轴，托着两片子叶。';
   texts.嫩芽='两片子叶之间的小芽会长出真叶。它不是第三片子叶。';
   tube('茎',stem,[V(),V(.07,h*.42,-.025),V(.02,h*.83),top],r,r*.79,field?8:14);
   // Sweep a closed cross-section down each blade. Share each tip vertex
   // so even a very thin leaf has a real edge and no collapsed triangles.
   function blade(key,color,n,m,point){
     if(!chunks.has(key))chunks.set(key,{p:[],i:[],c:[]});
     const {p,i,c}=chunks.get(key),col=new T.Color(color);
     const start=p.length/3,end=start+1+(n-1)*m;
     for(let j=0;j<=n;j++){
       const t=(1-cos(PI*j/n))/2,s=sin(PI*j/n);
       for(let k=0;k<(j===0||j===n?1:m);k++){
         const a=tau*k/m,b=cos(a),d=sin(a);
         const q=point(t,s,b,d);
         const ribs=key==='子叶'&&(cotton||rape)?.125*s*(
           Math.exp(-80*(abs(b)-.45-.28*t)**2)+Math.exp(-90*(abs(b)-.77-.18*t)**2)):0;
         const light=.78+.23*t+.065*d+.24*pow(1-abs(b),10)*s+.08*b*b+ribs;
         p.push(q.x,q.y,q.z);c.push(col.r*light,col.g*light,col.b*light);
         if(!j||j===n)continue;
         const row=start+1+(j-1)*m,x=row+k,y=row+(k+1)%m;
         if(j===1)i.push(start,y,x);
         if(j===n-1)i.push(x,y,end);
         else i.push(x,y,x+m,y,y+m,x+m);
       }
     }
   }
   const {stalk=0,lift=0}=profile;
   const soy=id==='soybean',rape=id==='rapeseed',cotton=id==='cotton';
   if(soy)texts.子叶='这对肥厚的子叶储存养分，供幼苗早期生长。转到侧面看一看。';
   if(rape)texts.子叶='子叶的外端有一个缺口。绿色子叶能利用光制造糖。';
   for(const side of [-1,1]){
     const base=add(top,side*stalk,lift,.17*side*stalk);
     if(stalk){
       tube('叶柄',stem,[top,add(top,side*stalk*.42,lift*.64,.05*side*stalk),base,
         add(base,side*.055,.009,.009*side)],r*.64,r*.42,field?7:12);
     }
     blade('子叶',green,field?(rape?24:17):36,field?(rape?24:16):32,(t,s,b,d)=>{
       const breadth=w*pow(s,curve)*(1+skew*(2*t-1));
       const v=side*b*breadth;
       // Offset the tip of the rape blade inward. Cotton instead has a
       // broad, recessed attachment on the stalk side. Keep the rim closed.
       let x=len*t;
       if(rape)x-=.43*t*Math.exp(-18*v*v);
       if(cotton)x-=.38*(1-t)*(1-Math.exp(-13*v*v));
       const u=side*x*(1+.028*side);
       const cup=breadth*(.17*b*b+.10*b*sin(5*t+side));
       const thick=soy?.278*s:r*s*(.48+.24*pow(1-abs(b),6));
       const arch=soy?.08:cotton?.14:.19;
       const surface=rise*t+arch*sin(PI*t)+(soy?.28:1)*cup+d*thick+.065*t*side;
       return add(base,u+.17*v,surface,.17*u-v+.06*s);
     });
   }
   // A folded shoot between the two expanded leaves.
   blade('嫩芽',0xafd948,field?10:19,field?12:20,(t,s,b,d)=>{
     const width=r*1.85*s*(1.12-.52*t);
     return add(top,-width*b+.085*t*t,Math.max(.39,5*r,lift+.28)*t-.026,
       width*(.56*abs(b)+.35*d)+.085*t-.055*sin(PI*t));
   });
 }
 function early(){
   if(profile)return dicotSprout();
   const p=V(), top=V(0,2.04), grain=['rice','maize','sorghum'].includes(id);
   const bulb=id==='lily'||id==='daffodil';
   if(grain){
     tube('叶鞘',lime,[p,V(.03,1.18)],.13,.09);
     for(let i=0;i<3;i++){
       const s=i===1?-1:1;
       leaf(V(0,.46+.33*i),V(s*(1.72-i*.59),1.28+i*1.48,.18*i),id==='maize'?.35:.19,.85-i*.27,'叶片',i===2?lime:green,0,s*.55);
     }
     return;
   }
   if(bulb){
     for(let i=0;i<8;i++){
       const a=i*tau/8;
       oval('鳞茎',id==='lily'?0xf7e0ab:0xb88141,around(p,a,.41),.37,.85,.33,(y)=>1-.43*y,14,.34*cos(a));
       tube('须根',0xd5ae77,[around(p,a,.23,-.67),around(p,a,.46,-1.12),around(p,a,.85,-1.55-rand())],.037,.009);
     }
     for(let i=-1;i<=1;i++)leaf(V(0,.5),V(i*.7,3.35-.7*abs(i),.12*i),.23,0,'嫩芽',i?green:lime,0,.28);
     return;
   }
   if(id==='lotus'){
     for(let i=0;i<2;i++)oval('根状茎',0xd3b884,V(i*1.79-.86,-.47),.43,1.04,.4,undefined,16,PI/2);
     tube('叶柄',green,[p,V(-.11,1),top],.09,.064);
     for(const s of [-1,1])tube('叶片',lime,[top,V(.21*s,2.71),V(.26*s,3.69)],.148,.061);
     return;
   }
   if(id==='potato'){
     oval('种薯',0xc49854,p,1.46,1,1.04,undefined,24);
     for(const s of [-1,1]){
       const q=V(.65*s,.84,.16);
       oval('芽眼',bark,q,.15,.107,.14);
       tube('嫩芽',0xba9b72,[q,add(q,.11*s,.5),add(q,.01,.88)],.122,.054);
       for(const f of [-1,1])leaf(add(q,0,.67),add(q,.27*f,1.15,.07),.116,.02,'嫩芽',lime,0,.32,false);
     }
     return;
   }
   if(['rose','hibiscus','apple','pear','peach','cherry','plum','persimmon','grape'].includes(id)){
     const at=t=>V(4.8*t-2.4,2*t-.9,.08*sin(PI*t));
     tube('枝条',bark,[at(0),at(.5),at(1)],.216,.104);
     if(field)tube('枝条',bark,[V(-1.75,-4.15),V(-2.13,-2.6),at(0),at(.1)],.29,.18);
     for(let i=0;i<5;i++){
       const q=at(.12+i*.21),s=i%2?-1:1;
       oval('嫩芽',0x8d643b,add(q,.04,.2*s),.157,.26,.15,y=>1-.28*y,12,-.34);
       for(let j=-1;j<=1;j++)leaf(add(q,.05,.27*s),add(q,.2+.46*j,s*(1.41-.34*abs(j)),.24*j),.16,.07,'嫩芽',j?green:lime,0,.24);
     }
     return;
   }
   if(id==='peanut'||id==='pea'||id==='poppy'||id==='daisy'){
     tube('茎',green,[p,top],.118,.066);
     for(const s of [-1,1]){
       const a=V(0,1.6+s*.38);
       if(id==='pea'||id==='peanut')compound(a,s,id==='pea'?2:4,.72);
       else leaf(a,add(a,s*1.68,.61),.39,.28,'叶片',green,id==='poppy'?4:2);
     }
     return;
   }
   const root=id==='radish'||id==='carrot';
   if(root)tube('主根',0xedc487,[p,V(.11,-1),V(-.15,-2.46)],.125,.01);
   tube('茎',green,[p,V(.126,1.04),top],.116,.071);
   const narrow=['carrot','pepper','cosmos','marigold'].includes(id);
   for(const s of [-1,1]){
     const end=V(s*2.1,2.63,.17*s);
     leaf(top,end,narrow?.25:.67,.17,'子叶',0x8bbc40,0,s*.45);
   }
   leaf(top,V(.28,2.94,.03),.17,.04,'嫩芽',lime,0,.32);
 }
 function flowerAt(q,color,r=1,bud=false,n=5){
   if(bud){
     const down=id==='cotton'?1:-1;
     const bulb=({peach:0xf58299,apple:0xed819c,eggplant:0xd792dd,lemon:0xecd4e9,pear:0xf3f4d9,cherry:0xfdeae1,plum:0xffffe8,strawberry:0xfff6d8})[id]||color;
     const profile=t=>.44*r*pow(Math.max(0,sin(t*PI)),.72)*(1.13-.36*t);
     for(let i=0;i<n;i++){
       grid('花蕾',bulb,18,9,(u,v)=>around(q,(i+v+.25*u)*tau/n,profile(u)*(1-.07*cos(tau*v)),(u-.5)*r*1.27*down),
         (u,v)=>.58+.36*u+.14*sin(PI*v));
       grid('花萼',dark,14,6,(u,v)=>{
         const t=.61*u;
         return around(q,(i+.5+(v-.5)*(1-u*u))*tau/n,profile(t)*1.09+.046*r*u,(t-.5)*r*1.27*down);
       },(u,v)=>.72+.23*sin(PI*v));
     }
     return;
   }
   for(let i=0;i<n;i++){
     const a=i*tau/n+.5;
     leaf(add(q,0,0,-.034),add(q,r*.77*cos(a),r*.77*sin(a),-.25*r),r*.14,0,'花萼',dark,0,.12,false);
   }
   // Orchard observations can distinguish petal fall from an open flower.
   // Keep the calyx and pistil. A branch does not encode an orchard percentage.
   for(let j=0;j<n&&variant!=='spent';j++){
     const a=j*tau/n+PI*.5;
     grid('花瓣',color,16,10,(u,v)=>{
       const pointed=['tomato','eggplant','pepper'].includes(id);
       const w=(2*v-1)*sin(PI*u)**(pointed?.98:.59)*(pointed?.29+.11*u:.18+.42*u),l=u*.99;
       return add(q,r*(cos(a)*l-sin(a)*w),r*(sin(a)*l+cos(a)*w),r*(.18*u+.135*(v-.5)**2));
     },u=>.62+.49*u);
   }
   for(let j=0;j<12&&variant!=='spent';j++){
     const a=j*tau/12,b=add(q,r*.215*cos(a),r*.215*sin(a),.29*r);
     tube('雄蕊',0xffdf82,[q,b],.023*r,.014*r,5);
     oval('雄蕊',0xe4a520,b,.047*r,.076*r,.043*r,undefined,7,a);
   }
   tube('雌蕊',lime,[q,add(q,0,0,.37*r)],.084*r,.053*r);
   oval('雌蕊',lime,add(q,0,0,.37*r),r*.09,r*.09);
 }
 function butterfly(q,color){
   // Broad standard, two wings and a narrow keel.
   for(const s of [-1,1]){
     oval('花瓣',color,add(q,s*.22,.36),.36,.48,.115,undefined,16,-s*.52);
     oval('花瓣',color,add(q,s*.26,-.02,.19),.19,.42,.13,undefined,12,-s*1.18);
   }
   oval('花瓣',0xfbeccc,add(q,0,-.21,.24),.14,.31,.147);
   texts.花瓣='蝶形花冠上方有宽大的旗瓣，两侧是翼瓣，中央的龙骨瓣围住花蕊。';
 }
 function rosette(){
   tube('茎',green,[V(0,-.62),V()],.18,.1);
   for(let i=0;i<11;i++){
     const a=i*2.4;
     leaf(V(),around(V(),a,3.72-.24*i,.09*i),.72-.038*i,.41,'叶片',i>7?lime:green,4,.46);
   }
 }


 function cereal(){
   const corn=id==='maize',rice=id==='rice',ripe=mode==='full',head=mode==='head',stalk=V(0,2.4,0);
   if(mode==='tillers'){
     for(let i=-2;i<=2;i++){
       const p=V(i*.094,-3),q=V(i*.82,.66-.48*abs(i),.42*sin(i*2));
       tube(i?'分蘖':'茎秆',green,[p,q],.125,.067);
       for(let j=0;j<3;j++){
         const a=mix(p,q,.54+j*.23);
         leaf(a,add(a,(j===1?-1:1)*(1.76-j*.55)+.56*i,1.1+j*1.13,.42*j),.206,.86,'叶片',j===2?lime:green,0,.45);
       }
     }
     return;
   }
   tube('茎秆',rice&&ripe?0xceb658:green,[V(0,-6),stalk],corn?.24:.145,.1);
   for(let i=0;i<4;i++){
     const p=V(0,-4.4+i*1.53),s=i%2?-1:1;
     const girth=(corn?.24:.145)*(1-(1.6+i*1.53)/8.4)+.1*(1.6+i*1.53)/8.4;
     tube('叶鞘',rice&&ripe?0xb3a448:0x88a844,[add(p,0,-1.31),p],t=>girth+.026+.033*t+.016*cos(tau*t),0,14);
     leaf(p,add(p,s*(4.3-i*.28),-.5+i*.34,-.48),corn?.55:.3,1.9,'叶片',rice&&ripe?0x99a449:green,0,.8*s);
   }
   if(mode==='stem'){
     for(const s of [-1,1])leaf(V(0,1.41),V(1.76*s,4.72,.21*s),corn?.49:.28,.63,'叶片',lime);
     return;
   }
   if(corn){
     texts.雄穗='顶端的雄花序，开花时释放花粉，花粉随风传播。';
     texts.苞叶='包在果穗外面的叶状结构，保护发育中的籽粒。';
     texts.花丝='玉米须是雌花伸长的花柱和柱头，接收花粉，为花粉管提供通道。';
     if(!head){
     const cob=V(.39,-1.8,.72),tip=add(cob,flower?.71:1.14,flower?2.33:3.42,.1);
     if(flower){
       tube('苞叶',lime,[cob,tip],u=>.08+.42*pow(sin(PI*u),.6),0,18);
       for(let j=0;j<5;j++)leaf(cob,around(tip,j*tau/5,.65,-.3),.35,.14,'苞叶',green,0,.4,false);
       tube('果柄',green,[V(0,-2.6),cob],.17,.22);
     }else{
     tube('果柄',green,[V(0,-2.6),cob],.2,.35);
     oval('苞叶',0x92a740,add(cob,-.057,-.15),.55,.44,.56);
     texts.穗轴='果穗中间的轴，俗称玉米芯。籽粒成行排列在轴的周围。';
     tube('穗轴',0xe4b85c,[add(cob,-.06,-.17),tip],.39,.28);
     for(let j=0;j<18;j++)for(let i=0;i<14;i++){
       if(j>=14 && i>=2 && i<=5)continue; // reveal a patch of the cob
       const t=j/18,a=i*tau/14,pt=around(mix(cob,tip,t),a,.4-.1*t,-.11*cos(a));
       oval('籽粒',!ripe?0xf7e99e:j%4?0xf9b92c:0xffce4a,pt,ripe?.113:.086,ripe?.126:.096,ripe?.113:.086,undefined,7,-.31);
     }
     for(let i=0;i<8;i++){
       const a=i*tau/8,front=sin(a)>.29;
       grid('苞叶',i%2?0xb2c550:0x8da13c,22,12,(u,v)=>{
         const angle=a+(v-.5)*1.24*(1-u**4);
         const t=u*(front?.51:.95),r=.55-.07*t+(front?.85:.45)*u**3;
         const q=mix(cob,tip,t);
         return around(q,angle,r,-.31*r*cos(angle)-.13-(front?.85:0)*u*u);
       },(u,v)=>.69+.28*u+.08*sin(v*23));
     }
     }
     for(let i=0;i<28;i++){
       const a=rand()*tau;
       tube('花丝',flower?0xebef9c:i%2?0xcb8132:0xfee29a,[around(tip,a,.18,-.1),around(tip,a,.29,.42),around(tip,a,.51,.6),around(tip,a,.78,rand()*.6-.03)],.021,.006,5);
     }
     }
     for(let i=0;i<9;i++){
       const a=i*2.4,len=i?1.1+rand()*.8:0,h=i?1.9+rand():3.75;
       const q=around(stalk,a,len,h);
       tube('雄穗',0xb7a43f,[stalk,q],.047,.02);
       for(let j=0;j<23;j++)oval('雄穗',head?lime:gold,around(mix(stalk,q,.18+.82*j/23),j*2.4,.06),.045,.14,.04,undefined,6,-cos(a)*.5+sin(j)*.29);
     }
   }else{
     const immature=head||flower;
     const tip=rice&&!immature?(ripe?V(2.3,4.28):V(1.56,5.81)):V(.16,6.35);
     const axis=new T.QuadraticBezierCurve3(stalk,rice&&!immature?V(.26,7.2):V(-.18,4.3),tip);
     tube('穗轴',gold,axis.getPoints(12),.09,.028);
     for(let i=0;i<20;i++){
       const t=.09+.89*i/20,p=axis.getPoint(t),a=2.4*i;
       const q=around(p,a,(rice?1.4:1.05)*(1-.66*t),rice&&!immature?-.82:.7);
       const branch=new T.CatmullRomCurve3([p,add(mix(p,q,.52),rice?.35:0,.28),q]);
       tube('枝梗',0xc29c4b,branch.points,.036,.013,6);
       for(let j=0;j<(rice?9:19);j++){
         const b=branch.getPoint(.2+.8*j/(rice?9:19));
         const g=around(b,j*2.4,.17,rice?-.24:.14);
         tube('枝梗',gold,[b,g],.018,.009,5);
         if(immature){
           oval('小穗',i%2?lime:0x85a03b,g,.073,rice?.177:.104,.063,undefined,7,.23*cos(j));
           if(flower&&j%2===0){
             const end=add(g,.134,-.18,.16);
             tube('花药',0xffed96,[g,end],.012,.006,4);
             oval('花药',0xffc518,end,.049,.101,.053,undefined,6);
           }
         }else oval('籽粒',!ripe?0xbcca61:rice?(i%2?0xd6a344:0xedc56a):(j%2?0xa33f1a:0xc9652a),g,
           !rice&&!ripe?.075:.104,rice?.226:ripe?.126:.103,!rice&&!ripe?.067:.093,undefined,8,rice?.34+.4*cos(j):0);
       }
     }
     if(rice)texts.籽粒='稻谷外面包着稻壳，里面的米粒含有贮存淀粉的胚乳。';
   }
 }


 // Two flowers on a monoecious vine. The ovary sits behind the female
 // corolla, not on the slender male stalk. Shapes are enlarged for picking.
 function pairedFlowers(xy){
   const squash=id==='pumpkin';
   Object.assign(texts,{
    花药:'雄花中央的花药产生花粉。雄花下方只有细花梗。',
    花丝:'雄蕊的一部分，支撑花药。',
    柱头:'雌花中央的柱头接收花粉。花粉落到柱头上就是传粉。',
    花柱:'连接柱头和子房，花粉管可以沿花柱向下生长。',
    子房:'雌花基部像小瓜的部分，里面有胚珠。它有可能发育成果实。',
    花瓣:'花瓣基部连在一起。雄花和雌花都有花瓣，辨认时要看花心和花的基部。'
   });
   for(const female of [false,true]){
     const origin=xy(female?.62:.38);
     const q=V(female?1.32:-1.37,female?-1.36:-.45,1.43);
     const mid=add(mix(origin,q,female?(squash?.565:.36):.58),female?.11:-.16,.04,-.14);
     const r=(squash?1.24:1.06)*(female?1:.94);
     tube('花梗',green,[origin,add(mix(origin,mid,.42),.04,.08,.07),mid],.072,.058);
     if(female){
       const axis=q.clone().sub(mid).normalize();
       const side=V(1,0,0).cross(axis).normalize(),other=axis.clone().cross(side);
       grid('子房',squash?0x85a43c:0x578e32,34,48,(u,v)=>{
         const a=tau*v;
         const w=.06+(squash?.81:.215)*pow(sin(PI*u),squash?.58:.48)*(1+.06*cos(a*(squash?10:5)));
         return mix(mid,q,u).addScaledVector(side,w*cos(a)).addScaledVector(other,w*sin(a));
       },(u,v)=>.87+.12*cos(tau*v*(squash?10:5))+.1*u,true);
     }else tube('花梗',green,[mid,add(mix(mid,q,.58),-.09,-.05,.07),q],.059,.086);
     const up=V(0,.91,.415).normalize(),front=V(0,-up.z,up.y);
     const point=(a,radius,z)=>add(q,radius*cos(a),0).addScaledVector(up,radius*sin(a)).addScaledVector(front,z);
     const color=squash?0xffaf23:0xffd226;
     const bias=female?.33:-.15;
     // A continuous flared tube with five pleated lobes and a darker throat.
     const surface=(u,a)=>{
       const wave=cos(5*(a-bias));
       const lobe=pow((1+wave)*.5,.67),fold=cos(10*(a-bias));
       const radius=r*(.085+.24*u+.72*u*u)*(1-(1-lobe)*u*u*(squash?.27:.48));
       const z=r*((squash?.82:.51)*sin(.67*PI*u)+.09*u*u*wave+.028*fold*u);
       return point(a,radius,z);
     };
     grid('花瓣',color,24,90,surfaceUV,(u,v)=>.55+.48*u+.078*cos(5*(tau*v-bias))-.032*cos(15*(tau*v-bias)),true);
     function surfaceUV(u,v){return surface(u,tau*v)}
     for(let j=0;j<5;j++){
       const a=bias+j*tau/5;
       const line=Array.from({length:9},(_,i)=>surface(.16+.098*i,a).addScaledVector(front,.005));
       tube('花瓣',squash?0xffcf4a:0xffe369,line,.014,.004,5);
       const sep=a+PI/5;
       tube('花萼',dark,[point(sep,.03,-.08),point(sep,.2,.04),point(sep,.45*r,.1)],t=>.09*(1-t)+.014,0,6);
     }
     const depth=r*(squash?.78:.53);
     oval('花萼',green,point(0,0,.015),.16,.15,.14);
     if(female){
       tube('花柱',0xb3ba42,[q,point(0,0,depth)],.095,.115);
       for(let j=0;j<3;j++){
         const a=j*tau/3+.23;
         for(const s of [-1,1]){
           const p=point(a+s*.32,.131*r,depth+.012);
           oval('柱头',0xffb132,p,.092*r,.146*r,.095,undefined,12,a-PI/2);
         }
       }
     }else{
       for(let j=0;j<3;j++){
         const a=j*tau/3+.6,tip=point(a,.1*r,depth);
         tube('花丝',0xf8dd75,[point(a,.056,.06),point(a,.14,depth*.5),tip],.043,.052,8);
         for(const s of [-1,1]){
           const p=point(a+s*.41,.117*r,depth);
           oval('花药',0xe78a12,p,.06*r,.105*r,.146*r,undefined,12,a-.9);
         }
       }
     }
   }
 }
 function fruit(){
   const berry=id==='strawberry',grape=id==='grape',vine=['cucumber','pumpkin', 'grape'].includes(id);
   const veg=['eggplant','pepper','tomato'].includes(id),wood=!berry&&!vine&&!veg;
   const k=wood?'枝条':vine?'茎蔓':'茎',col=wood?bark:green;
   const xy=t=>V(-3+6*t,1.55+2*t+.18*sin(PI*t),-.35);
   tube(k,col,Array.from({length:7},(_,i)=>xy(i/6)),wood?.23:.143,wood?.12:.07,16);
   if(field){
     // The atlas frames one fruiting shoot. Continue its cut end down to the bed.
     const radius=wood?.29:.16;
     tube(k,col,[V(-2,-4.4,-.54),V(-2.58,-1,-.43),xy(0),xy(.12)],radius,radius*.7);
   }
   if(vine) curl(xy(.78));
   const leaves=berry||id==='tomato',narrow=id==='peach';
   const descriptions={
     apple:'苹果是梨果。果肉包着果心，种子藏在果心里。',pear:'梨的果心包着种子，果肉中的石细胞让口感略带颗粒感。',
     cherry:'樱桃是核果，果肉内有一枚保护种子的硬核。',plum:'李子是核果，内果皮形成硬核，保护种子。',
     peach:'桃是核果，外层是果皮，多汁的桃肉包裹着坚硬的果核。',
     citrus:'果皮包住一个个囊瓣，囊瓣中有许多储存果汁的小汁胞。',lemon:'果皮包住多个囊瓣，里面的汁胞含有酸味明显的果汁。',
     persimmon:'柿子是浆果。果肉包裹种子，成熟时的颜色也能吸引取食果实的动物。',
     grape:'一粒葡萄是一枚浆果。果皮包住多汁的果肉，有些品种的果肉里还有种子。',
     tomato:'番茄是浆果。果皮包住果肉，里面分成多个容纳种子的腔室。',
     eggplant:'茄子是浆果，柔软的果肉包着许多种子。',pepper:'果肉围成中空的果腔，种子长在果腔内的胎座上。',
     cucumber:'黄瓜属于瓠果。我们常吃的是种子还没有完全成熟的嫩果。',pumpkin:'膨大的瓠果，坚实的外皮保护着里面的果肉和种子。'
   };
   if(descriptions[id])texts.果实=descriptions[id];
   for(const [i,s] of [[.13,-1],[.38,-1],[.62,1],[.93,1]]){
     const p=xy(i),a=add(p,.36*s,i===.13?-.5:.32,-.03);
     if(berry&&i!==.13&&i!==.93)continue;
     if((bud||flower)&&['peach','cherry','plum'].includes(id)){
       if(i===.38||i===.93)leaf(p,add(p,1.13*s,.84),.24,.21,'叶片',lime);
       continue;
     }
     if(leaves){compound(p,s,berry?3:5,.82,'复叶',berry?0:1);continue}
     const down=i===.13||i===.93;
     tube('叶柄',green,[p,a],.061,.043);
     leaf(a,add(a,(down?1.25:2.26)*s,down?-2.9:1.55,i===.13?.7:-.2),narrow?.47:vine?1.28:.86,.31,'叶片',i===.38?green:dark,vine?4:0,s*.35);
   }
   if(leavesOnly)return;
   if(bud||flower){
     const color=({tomato:0xffd21a,peach:0xfa94b7,eggplant:0xb980e6,cucumber:0xffd117,pumpkin:0xffab16,persimmon:0xffefbd})[id]||0xfff7e9;
     if(grape){
       tube('花序',green,[xy(.5),V(0,-2)],.08,.04);
       for(let j=0;j<34;j++){
         const a=mix(xy(.5),V(0,-2),j/35);
         const q=around(a,j*2.4,1.44-j*.031,-.43);
         tube('花序',lime,[a,q],.035,.012,6);
         oval(bud?'花蕾':'花序',lime,q,.139,.194);
         if(flower&&variant!=='spent'&&(variant!=='opening'||j%6===0))for(let m=0;m<5;m++){
           const b=around(q,m*tau/5,.21,.23);
           tube('雄蕊',0xffefb3,[q,b],.013,.009,5);
           oval('雄蕊',gold,b,.052,.064,.047,undefined,6);
         }
       }
       return;
     }
     if(vine&&flower){pairedFlowers(xy);return}
     const bunch=['pear','cherry','apple','tomato','plum'].includes(id);
     for(let i=bunch?-1:0;i<=(bunch?1:0);i++){
       const a=xy(.5),q=V(i*1.69,vine?-1.42:.29+.62*abs(i),1.03);
       if(vine){
         const mid=mix(a,q,.27);
         tube('花梗',green,[a,mid],.076,.072);
         tube('花梗',green,[mid,q],.081,.047);
       }else tube('花梗',green,[a,add(mix(a,q,.56),.14,.1),q],.067,.041);
       if(id==='persimmon'&&flower){
         sepals(q,.93,4,'花萼',.27);
         tube('花瓣',color,[q,add(q,0,-.89,.65)],u=>.28+.45*sin(u*PI*.89),0,24);
       }else{
         const closed=bud||(flower&&variant==='opening'&&i!==0);
         flowerAt(q,closed?(id==='apple'?0xf4a7b1:0xc3ce78):color,bunch?.92:1.53,closed);
       }
     }
     return;
   }
   const scale=young?.34:mode==='grow'?.72:1;
   if(grape){
     texts.穗轴='果穗的主轴和分枝，把许多果梗连接成一串。';
     texts.果梗='每根细小的梗连接一粒葡萄，为这粒果实输送养分。';
     const tip=V(0,2.1-5.1*sqrt(scale));
     tube('穗轴',0x9a833b,[xy(.5),tip],.12,.05);
     for(let j=0;j<7;j++){
       const n=9-j,r=.22*(n-2);
       for(let i=0;i<n;i++){
         const a=i*tau/n+j*2.34,p=mix(xy(.5),tip,.16+j*.133),q=around(p,a,r*sqrt(scale),-.55-rand()*.34);
         tube('果梗',0xa9904a,[p,q],.04,.029);
         oval('果实',variant==='ripening'&&(i+j)%4===0?0xd6da7e:scale<1?lime:i%2?0x51255e:0x382851,q,.548*scale,.61*scale,.548*scale);
       }
     }
     return;
   }
   const cherry=id==='cherry';
   const [width,height,ripeColor]=({
     apple:[2.04,1.84,0xde3221],pear:[1.91,1.89,0xcdb647],peach:[2,2.04,0xffaa42],
     citrus:[2.12,1.81,0xf8890b],cherry:[1,1.03,0xaf1022],plum:[1.72,1.94,0x942846],
     lemon:[1.51,2.28,0xffd72b],persimmon:[2.1,1.64,0xef6711],strawberry:[1.61,2.05,0xe31e16],
     tomato:[2.06,1.64,0xe32310],eggplant:[.96,2.85,0x632171],pepper:[1.66,2.07,0xe52812],
     cucumber:[.7,3.05,0x478626],pumpkin:[2.91,2.02,0xe45612]
   })[id];
   const dimensions=variant?.startsWith('fruit-')?variant.split('-').slice(1).map(Number):null;
   const factor=id==='peach'?.034:id==='persimmon'?.026:.029;
   const w=dimensions?dimensions[0]*factor:width*scale;
   const h=dimensions?(dimensions[1]??dimensions[0]*height/width)*factor:height*scale;
   const tint=scale===1?ripeColor:berry&&!young?0xe5dfaa:young?0x82b035:0xadbf52;
   const center=V(0,(cherry?-1.65:id==='pumpkin'?-1.24:1.47-h),.29);
   const bands={tomato:7,pepper:4,pumpkin:12,apple:5,cucumber:10};
   const lobes=bands[id]||1;
   function skin(u,v){
     const a=v*tau,y=-cos(PI*u),t=sin(PI*u);
     let r=t,b=y;
     if(['apple','tomato','pepper','pumpkin','cherry'].includes(id)){
       r=pow(t,id==='pepper'?.43:.76);
       b=y*(1-(y>0?.23:.115)*pow(y,16));
     }
     if(id==='pepper'||berry)r*=1+.29*y;
     if(id==='apple'||cherry)r*=1+.12*y;
     if(id==='lemon')b*=1+.12*pow(y,18);
     if(id==='cucumber'||id==='eggplant')r=pow(t,.6)*(id==='eggplant'?1-.26*y:1);
     if(bands[id])r*=1+({pepper:.109,pumpkin:.05,tomato:.036}[id]||.017)*cos(a*lobes);
     if(id==='peach'||id==='plum')r*=1-.079*pow((1+sin(a+.24))/2,96);
     return V(w*r*cos(a),h*b,w*r*sin(a));
   }
   for(const s of cherry?[-1,1]:[0]){
     const c=add(center,1.09*s,.26*s,s*.25);
     const top=skin(1,0).add(c),mid=mix(xy(.52),top,.49);
     tube('果柄',wood?0x899039:dark,[xy(.52),add(mid,.26,.06,.16),add(top,0,-.05)],cherry?.056:.106,.089);
     const fruitKey=berry?'花托':'果实';
     grid(fruitKey,tint,52,96,(u,v)=>skin(u,v).add(c),(u,v)=>.57+.39*u+.11*pow(sin(PI*v*lobes),2)+.07*rand(),true);
     if(inspection?.fruit)inspection.mark(chunks.get(fruitKey),(u,v)=>skin(u,v).add(c),52,96);
     if(!young&&(id==='peach'||id==='plum')){
       texts.缝合线='果实表面的浅沟，标出了形成果实的心皮边缘合拢的位置。';
       tube('缝合线',id==='peach'?0xb55522:0x6b1934,Array.from({length:31},(_,i)=>skin(i/30,.25-.24/tau).add(c)),.022,.019,7);
     }
     if(id==='apple')sepals(add(c,0,-.891*h),.34*sqrt(scale),5,'花萼',.38);
     if(id==='persimmon'||veg||berry||id==='lemon'||id==='citrus'){
       const size=dimensions&&id==='persimmon'?w*.73:sqrt(scale)*(({persimmon:1.57,tomato:1.51,pepper:.9,eggplant:.88,strawberry:1.19})[id]||.35);
       const key=id==='persimmon'?'柿蒂':'花萼';
       texts.柿蒂='花谢后保留下来的花萼。开花以前，萼片包在花蕾外面。';
       for(let i=0,n=id==='persimmon'?4:berry?9:6;i<n;i++){
         const a=i*tau/n+.57;
         leaf(top,around(top,a,size,id==='eggplant'?-.91:berry?-.18:id==='persimmon'?-.36:-.15),size*(n===4?.41:.22),.24,key,dark,0,.48,false);
       }
     }
     const detail=({strawberry:'瘦果',pear:'果点',lemon:'油胞',citrus:'油胞',cucumber:'果瘤'})[id];
     Object.assign(texts,{花托:'花的各部分着生的位置。草莓的花托逐渐膨大，成熟时通常变红。',瘦果:'表面的小果实，每枚里面通常有一粒种子。',果点:'果皮上的小点，多由皮孔形成，参与气体交换。',油胞:'果皮中贮存芳香油的小腔，柑橘的香味主要来自这里。',果瘤:'果皮局部隆起形成的小突起，常是瓜刺着生的位置。'});
     if(detail&&(berry||scale===1))for(let j=1;j<15;j++){
       const u=j/15,n=Math.round(sin(PI*u)*(berry?18:id==='cucumber'?11:31));
       for(let i=0;i<n;i++){
         const q=skin(u+(rand()-.5)*.035,(i+.5*(j%2)+rand()*.66)/n).add(c);
         const r=berry?.05*scale:id==='cucumber'?.047:.022;
         oval(detail,berry?0xffbc47:id==='cucumber'?0x8ab34f:id==='pear'?bark:0xc77c14,q,r,r*(berry?1.5:1),r,undefined,6);
       }
     }
   }
 }
 function pods(){
   const pea=id==='pea',soy=id==='soybean';
   const root=t=>V(.38*sin(t*6),t*10-5);
   if(soy)texts.荚果='大豆开花后结的果实，外面有细毛，里面是大豆种子。';
   if(pea)texts.卷须='由复叶末端的小叶变化而来，能缠绕支架，帮助豌豆攀爬。';
   if(!pea&&!soy)texts.茎蔓='菜豆的茎能绕着支架生长，把叶片送到光线充足的地方。';
   tube(soy?'茎':'茎蔓',dry?bark:green,Array.from({length:11},(_,i)=>root(i/10)),.14,.066);
   if(!dry)for(let i=0;i<4;i++){
     const s=i%2?-1:1;
     const q=compound(root(.12+i*.245),s,pea?4:3,1.13);
     if(pea&&i===3)curl(q,s);
   }
   if(leavesOnly)return;
   for(let j=0;j<3;j++){
     const p=root(j===2?.73:.55),s=j===2?1:-1;
     const a=add(p,s*(.68+j*.72),-.27,.58);
     if(flower){
       const q=add(a,s*.29,-.46,.62);
       tube('花梗',green,[p,q],.059,.042);
       butterfly(q,soy?0xa55bd5:pea?0xfff6ef:0xf5b9dd);
       continue;
     }
     tube('果柄',dry?bark:green,[p,a],.065,.045);
     if(young){
       tube('荚果',lime,[a,add(a,s*.31,-.78,.2),add(a,s*.37,-1.57,.19)],u=>.015+.149*sin(u*PI)**.38,0,12);
       continue;
     }
     const b=add(a,s*.66,soy?-2.37:pea?-3.62:-4.89,.35);
     const path=Array.from({length:15},(_,i)=>add(mix(a,b,i/14),.33*s*sin(i*PI/14),0,.35*sin(i*PI/14)));
     tube('荚果',dry?0xbe8640:j%2?lime:0x8eaa38,path,t=>.012+(.26+(soy?.095:.036)*sin(t*tau*(soy?3:7)-1.4))*pow(sin(PI*t),.43),0,16);
     if(soy) for(let i=0;i<135;i++){
       const t=rand(),v=rand()*tau,r=.012+(.26+.095*sin(t*tau*3-1.4))*pow(sin(PI*t),.43);
       const q=add(mix(a,b,t),.33*s*sin(t*PI),0,.35*sin(t*PI));
       tube('茸毛',0xe3d9a8,[around(q,v,r*.87),around(q,v,r+.074,-.046)],.009,.003,4);
     }
   }
   texts.茸毛='覆盖荚果表面的细毛，能为表面提供一定的物理保护。';
 }


 function roots(){
   const pea=id==='peanut',potato=id==='potato',radish=id==='radish';
   const p=V(0,.33),tip=V(0,-5.5);
   if(pea)texts.荚果='在土里发育的果实。花生壳保护着内部的种子，也就是花生仁。';
   if(pea||potato){
     tube('茎',green,[p,V(.13,5)],.155,.073);
     if(potato&&leavesOnly&&variant!=='canopy')oval('种薯',0xc59a5c,add(p,0,-.48,-.18),.83,.68,.75);
     for(let i=0;i<4;i++)compound(V(i*.03,1+i),i%2?1:-1,pea?4:7,1.07,'复叶',potato?1:0);
     if(potato&&variant==='canopy')return;
     if(pea)for(const s of [-1,1]){
       const q=V(1.68*s,2.3,-.45);
       tube('侧枝',green,[p,q],.084,.041);
       texts.侧枝='从主茎分出的枝条，能长出叶片和花。';
       compound(q,s,4,.57);
     }
     if(pea) tube('主根',0xba8047,[p,tip],.121,.009);
     texts.须根='从地下茎附近生出，吸收土壤里的水分和矿物质。';
     for(let i=0;i<4;i++){
       const s=i%2?-1:1;
       const a=add(p,s*(1.06+.63*i),-1.66-i*.14,i%2?.2:-.2);
       if(leavesOnly)continue;
       if(pea){
         const top=V(.03,1.2+(i%2)*.99);
         if(flower){
           const q=add(top,s*(.92+.51*i),-.18,.92);
           tube('花梗',green,[top,q],.041,.028);
           butterfly(q,0xffba0a);
           continue;
         }
         tube('果针',0xa37636,[top,add(top,s*.86,.03),a],.069,.055);
         texts.果针='受精后向下伸长，把顶端的子房送入土中。';
         if(mode==='peg')continue;
         if(young){
           oval('荚果',0xeacc88,add(a,.14*s,-.31),.23,.48,.218,undefined,12,s*.4);
           continue;
         }
         const b=add(a,s*.59,-1.69);
         tube('荚果',0xdba765,[a,b],u=>.03+(.49-.108*cos(u*4*PI))*pow(sin(PI*u),.45),0,18);
         for(let j=0;j<9;j++){
           const points=Array.from({length:25},(_,l)=>{
             const u=l/24,r=.03+(.49-.108*cos(u*4*PI))*pow(sin(PI*u),.45),ang=tau*j/9+.05*sin(42*u);
             return add(mix(a,b,u),r*.944*cos(ang),r*.33*s*cos(ang),r*sin(ang));
           });
           tube('荚果',0xad7338,points,.018,.017,4);
         }
       }else{
         // Keep the lateral stems distinct from the fine, descending roots.
         // These offsets are illustrative, not planting dimensions.
         const outer=i>1;
         const b=add(p,s*(outer?3.36:1.46),outer?-.89:-2.19,outer?-.34:1.17);
         const mid=add(mix(p,b,.52),outer?0:-s*.22,outer?-.08:-.13,.16);
         const bend=add(b,outer?-s*.78:-s*.64,outer?-.03:.19,-.06);
         tube('匍匐茎',0xe5c995,[p,mid,bend,b],u=>.091-.02*u+.009*u**10);
         if(mode==='runner')oval('匍匐茎',0xe5c995,b,.082,.082,.082,undefined,8);
         texts.匍匐茎='在地下向侧面伸长的茎，末端可以膨大，长成块茎。';
         texts.块茎='膨大的地下茎，用来贮藏淀粉，也能萌芽长成新植株。';
         if(mode==='runner')continue;
         if(young){
           oval('块茎',0xe0c888,b,.39,.32,.31);
           continue;
         }
         oval('块茎',0xd2a053,b,1.02,.75,.79,(y,a)=>1+.06*sin(3*a+4*y),26);
         for(let j=0;j<8;j++)oval('芽眼',bark,add(b,cos(j*2.4)*.97,.28*sin(j*4),sin(j*2.4)*.75),.079,.05,.073,undefined,8);
       }
     }
   }else{
     texts.肉质根='膨大的部位贮藏养分，能为以后的抽薹、开花提供能量。';
     const path=[p,V(.03,-.52),V(.05,-2.2),V(-.09,-4.2),tip];
     if(leavesOnly)tube('主根',0xddbe83,path,.155,.016);
     else if(radish){
       oval('肉质根',0xe02b4b,young?V(0,-.57):V(0,-1.32),young?.81:1.86,young?1:1.83,young?.81:1.86,undefined,36);
       tube('主根',0xffdfb6,[V(0,young?-1.32:-2.9),V(.21,-4.1),tip],.13,.012);
     }else{
       tube('肉质根',0xf47c19,path,t=>.03+(young?.49:1.15)*pow(1-t,.7)*Math.min(1,sqrt(t*12))*(1+.028*sin(t*137)),0,36);
       oval('肉质根',0xf47c19,V(.02,-.21),young?.47:1.11,.54,young?.47:1.11);
     }
     for(let i=leavesOnly?-1:-3;i<=(leavesOnly?1:3);i++){
       const a=V(.69*i,2.5-.28*abs(i),.28*sin(i*2)),b=add(a,.52*i,2.86-.46*abs(i));
       tube('叶柄',green,[p,a],.098,.062);
       if(radish)leaf(a,b,.67,.21,'叶片',i%2?green:dark,4,.5);
       else{
         tube('复叶',green,[a,b],.074,.009);
         for(let j=0;j<10;j++)for(const s of [-1,1]){
           const u=j/10,q=mix(a,b,u);
           leaf(q,add(q,.12*i+s*.64*(1-u*.6),.61,-s*.1),.112,.05,'复叶',j%2?dark:green,4,.3,false);
         }
       }
     }
   }
   for(let i=0;i<(radish?9:19);i++){
     const s=i%2?-1:1,a=V(0,radish?-2.98-i*.212:potato?.28-i*.022:-.31-i*.221,0);
     const q=add(a,(radish?.39:potato?1.91:pea?1.23:1.13)*(1-i*.035)*s*(.82+.48*rand()),-.37-rand()*.45,(rand()-.5)*1.06);
     tube(potato?'须根':'侧根',0xd3ae6f,[a,add(mix(a,q,.58),0,.17),q,add(q,s*(.16+.27*rand()),potato?-1.64-rand():-.17-rand()*.53,.18)],.026,.003,5);
   }
 }
 function lettuce(){
   texts.心叶='植株中心新长出的叶片，受到外层叶片的保护。';
   texts.外叶='外层展开较早的叶片，接收阳光并制造糖。';
   // A short crown with the youngest folded leaves nested inside the rosette.
   tube('茎',0x9fa95d,[V(0,-1.4),V(0,-.95)],.24,.32);
   oval('茎',0xa9b956,V(0,-.984),.33,.126);
   const inner=leavesOnly?2:mode==='rosette'?4:5;
   for(let j=0;j<inner;j++){
     const a=2.4*j+.6,reach=(leavesOnly?.81:1.28)-j*.14;
     const origin=V(0,-.98,0),tip=around(origin,a,reach*.47,reach*1.26);
     const k='心叶';
     grid(k,0xa9c84b,16,16,(u,t)=>{
       const s=(t-.5)*2,fold=.23*s*s*sin(u*PI);
       const radius=reach*(.22+.15*u)*sin(u*PI)+reach*.45*u;
       return around(mix(origin,tip,u),a+s*1.1,radius+.09*sin(PI*u),fold+.05*sin(t*18)*u);
     },(u,t)=>.61+.54*u+.12*cos(14*t));
   }
   const count=leavesOnly?5:mode==='rosette'?11:young?19:26;
   for(let i=0;i<count;i++){
     const t=i/26,a=2.4*i,r=4.5-3.7*t;
     const blade=(u,v)=>{
       const b=a+(v-.5)*1.47*(.44+.82*sin(PI*u*.79)),s=u*(r+2.34*t*sin(PI*u));
       const edge=.55*(1-cos((v-.5)*PI))*u*u;
       return around(V(),b,s+.052*sin(11*PI*v)*u-edge,-1+u*(1.35+2.35*t)+.14*sin(8*PI*v)*u*u-edge-.42*u**5+.27*sin(i)*u);
     };
     grid(i<14?'外叶':'心叶',i<14?0x79ad3d:0xbecd56,18,32,blade,(u,v)=>.57+.53*u+.16*cos(12*v)+.17*sin(33*v+u*3));
     tube('叶脉',0xd9df90,Array.from({length:10},(_,j)=>add(blade(j/10,.5),0,.044)),.106,.014,6);
   }
 }
 function fieldFlower(){
   const oil=id==='rapeseed';
   tube('茎',dry?bark:green,[V(0,-5),V(.12,1),V(0,oil?5:3)],.15,.069);
   if(!dry)for(let i=0;i<4;i++){
     const p=V(.08,-4+i*1.36),s=i%2?-1:1,q=add(p,s*.61,.48,-.12);
     tube('叶柄',green,[p,q],.057,.049);
     leaf(q,add(q,s*2.92,.71,-.1),oil?.75:1.21,.31,'叶片',i%2?green:dark,oil?4:3,.34);
   }
   if(leavesOnly)return;
   if(oil){
     texts.长角果='细长的果实，保护其中的种子。绿色果皮也能进行光合作用。';
     texts.花蕾='尚未开放的花，萼片保护着里面发育的花瓣和花蕊。';
     for(let i=0;i<25;i++){
       const a=2.4*i,p=V(.1, .04+.208*i),q=around(p,a,1.32-.041*i,.83);
       tube('花梗',green,[p,q],.043,.023,7);
       if(dry||(mode==='full'&&i<9)){
         const tip=around(q,a,1.05,1.78);
         tube('长角果',dry?0xbb9039:lime,[q,mix(q,tip,.81),tip],u=>.008+.111*pow(sin(PI*u),.44),0,10);
       }else if(!bud&&i<19){
         for(let j=0;j<4;j++){
           const b=j*PI/2+.41*i;
           leaf(q,add(q,.61*cos(b),.61*sin(b),.1),.239,.01,'花瓣',0xffcc09,0,.16,false);
         }
         oval('雄蕊',0xea8c12,add(q,0,0,.086),.123,.123);
       }else oval('花蕾',lime,q,.167,.273);
     }
   }else{
     texts.棉铃壳='棉铃的果皮。成熟时裂开，露出里面的棉纤维。';
     texts.棉纤维='从种子表皮细胞伸长形成的细丝，可纺成纱。';
     texts.苞片='花朵外面的叶状结构，围护幼嫩的花蕾和棉铃。';
     for(let j=-1;j<=1;j++){
       const p=V(2*j,3-abs(j)*2.8,.23);
       tube(bud||flower?'花梗':'果柄',bark,[V(.08,p.y-1.55),p],.103,.073);
       sepals(p,1.31,3,'苞片',bud?-.59:.31);
       if(bud||flower){
         if(flower)tube('花梗',green,[p,add(p,0,0,1.12)],.098,.107);
         flowerAt(add(p,0,bud?.44:0,flower?1.12:0),bud?lime:0xfff0bc,1.42,bud);
         continue;
       }
       if(young){
         texts.棉铃='棉花的果实。种子在里面发育，种子表面逐渐长出纤维。';
         oval('棉铃',green,add(p,0,.88),.93,1.24,.93,(y,a)=>(1-.26*y)*(.94+.06*cos(a*5)),25);
         continue;
       }
       for(let i=0;i<5;i++){
         const a=i*tau/5,c=around(p,a,.67,.74);
         leaf(p,around(p,a,1.46,.47),.48,.15,'棉铃壳',bark,0,.53,false);
         oval('棉纤维',0xfff8df,c,.72,.91,.71,(y,x)=>1+.04*cos(y*16+x*6),22);
         for(let l=0;l<110;l++){
           const t=rand()*tau,y=rand()*2-1,v=V(.69*cos(t)*sqrt(1-y*y),.88*y,.7*sin(t)*sqrt(1-y*y));
           tube('棉纤维',0xfffff1,[c.clone().addScaledVector(v,.92),add(c.clone().addScaledVector(v,1.12),.062,.052)],.013,.002,3);
         }
       }
     }
   }
 }

 function bloom(){
   const rays={sunflower:[29,0xffbf00,2,1.57],daisy:[25,0xfffcf1,1,1.06],cosmos:[8,0xec5e9b,1,.83],marigold:[21,0xff8a04,6,.47],zinnia:[17,0xd73b82,4,.78]};
   const spec=rays[id],lily=id==='lily',daff=id==='daffodil',lotus=id==='lotus',rose=id==='rose',hib=id==='hibiscus';
   const hub=V(0,2.2,.32),root=V(-.14,-5.6,-.58);
   if(id==='sunflower') texts.管状花='花盘中间密集的小花。受精后，子房发育成我们熟悉的葵花子。';
   if(lotus)texts.雌蕊='许多雌蕊分别嵌在花托里，顶端的柱头接收花粉，子房能发育成小坚果。';
   const stem=daff?'花葶':lotus?'花梗':'茎';
   texts.花葶='从基部抽出的无叶花茎，把花举到叶丛上方。';
   const nodding=id==='poppy'&&bud;
   if(daff&&leavesOnly){
     oval('鳞茎',0xbb803b,add(root,0,-.62),.76,1,.76,y=>1-.28*y);
     for(let i=0;i<9;i++){
       const a=i*tau/9;
       tube('须根',0xd6bc7f,[around(root,a,.19,-1.48),around(root,a,.61,-2.4),around(root,a,.89,-2.7-rand())],.035,.009);
     }
   }
   if(!(leavesOnly&&(daff||lotus))){
     const end=leavesOnly?V(.12,-.59,-.5):hub;
     tube(stem,dry?0xb89b46:green,[root,V(.12,-.8,-.53),end],id==='sunflower'?.236:.122,.136);
     if(nodding){
       const tip=add(hub,1.12,.55);
       tube('花梗',green,[hub,add(hub,.21,.82),add(hub,.78,1.13),tip],.085,.067);
       oval('花蕾',green,add(tip,0,-.62),.52,.76,.54,y=>1-.19*y);
       drawLeaves();
       return;
     }
   }
   function drawLeaves(){
   if(rose){
     texts.皮刺='从枝条表面长出的硬刺，可以减少动物啃食。';
     for(let i=0;i<7;i++){
       const p=mix(root,V(.12,-.8,-.53),i/7),s=i%2?-1:1;
       tube('皮刺',0xb45b38,[p,add(p,.16*s,-.043),add(p,.28*s,-.19)],.096,.003);
     }
   }
   if(lotus){
     const p=V(-1.33,-2.46,-.91);
     tube('叶柄',green,[V(-.49,-5.6,-1),p],.089,.08);
     grid('叶片',0x599445,26,88,(u,v)=>around(p,v*tau,u*(2.7+.12*sin(13*tau*v)),u*u*(.4+.16*sin(tau*7*v))-.81*u*sin(tau*v)),(u,v)=>.92+.14*cos(19*tau*v),true);
     for(let i=0;i<19;i++){
       const a=i*tau/19;
       tube('叶脉',0x9db847,Array.from({length:9},(_,j)=>around(p,a,j*.31,.04+(j*.115)**2*(.4+.16*sin(7*a))-.81*j*.115*sin(a))),.027,.008,6);
     }
   }else if(lily&&leavesOnly&&/^leaves-[0-9]+$/.test(variant)){
     const count=Number(variant.slice(7));
     for(let i=0;i<count;i++){
       const a=i*2.4,p=mix(root,V(.12,-.59,-.5),.08+.88*i/count);
       leaf(p,around(p,a,3-.95*i/count,1),.29,.44,'叶片',i%2?dark:green,0,.22);
     }
   }else for(let i=0;i<(lily?7:4);i++){
     const s=i%2?-1:1,p=daff?root:mix(root,V(.12,-.8,-.53),.12+i*(lily?.143:.212));
     if(rose||['cosmos','marigold'].includes(id))compound(p,s,rose?5:9,1,'复叶',rose?0:2);
     else{
       const start=id==='zinnia'?mix(root,V(.12,-.8,-.53),.18+Math.floor(i/2)*.45):p;
       const end=add(start,s*(daff?1+i*.46:3.44-.22*i),daff?5+i*.3:.86,-.26);
       leaf(start,end,daff||lily?.28:id==='sunflower'?1.08:.68,.44,'叶片',i%2?dark:green,id==='poppy'?5:id==='daisy'||hib?14:0,.34*s);
     }
   }
   }
   drawLeaves();
   if(leavesOnly)return;
   // A tilted floral axis keeps both the face and profile visible.
   const N=V(lily?.57:0,dry?-.52:lotus?.84:opening?.71:.39,lotus?.54:.92).normalize(),U=V(N.z,0,-N.x).normalize(),B=N.clone().cross(U);
   function polar(a,r,y){
     return hub.clone().addScaledVector(U,r*cos(a)).addScaledVector(B,r*sin(a)).addScaledVector(N,y);
   }
   const petal=(key,a,base,length,width,bend,depth,color,frill)=>{
     grid(key,color,20,16,(u,v)=>{
       const e=2*v-1,t=pow(sin(PI*u),lily?.88:.55)*(.59+.64*u),edge=frill*sin(v*PI*7+.71)*u*u;
       const radial=lily?length*(.35*u+.65*u**3):length*u;
       const axial=lily?3.42*sin(PI*.66*u):bend*u+.31*sin(PI*u);
       const unfolding=opening&&key!=='花萼'&&key!=='总苞片';
       const pos=polar(a,base+(unfolding?.57:1)*radial+edge,
         depth+axial+t*e*e*.22+edge+(unfolding?u*(lily?.36:1.58):0));
       const w=width*e*t*(unfolding?.74:1)*(lily?1.23:1);
       if(rose||id==='marigold'){
         pos.addScaledVector(N,-.48*u**6+.18*cos(a*4)*u);
         pos.addScaledVector(U,.31*sin(a)*u*u*e);
       }
       return pos.addScaledVector(U,-w*sin(a)).addScaledVector(B,w*cos(a));
     },(u,v)=>.49+.71*u+.14*sin(PI*v)+.05*cos(tau*8*v));
   };
   const radius=spec?spec[3]:.58;
   if(bud){
     const size=spec?(id==='sunflower'?1.57:1.04):lily?.54:.81;
     const len=lily?3.46:daff?2.21:lotus?2.53:spec?1.45:1.94;
     const tint=rose?0xc4445d:lotus?0xf49eac:hib?0xc84732:lily?0xf7f8d9:daff?0xf9d744:lime;
     const count=spec?16:lily||daff?6:8;
     for(let i=0;i<count;i++){
       const a=i*tau/count;
       grid('花蕾',tint,25,9,(u,v)=>{
         const angle=a+(v-.5)*tau/count;
         const r=size*pow(sin(PI*u),.68)*(1+.084*cos(tau*v+PI))*(1.12-.24*u);
         return polar(angle,r,len*u);
       },(u,v)=>.46+.44*u+.12*sin(PI*v));
       if(!lily&&!daff&&!lotus){
         grid(spec?'总苞片':'花萼',dark,14,6,(u,v)=>{
           const x=u*(spec?.78:.54);
           return polar(a+(v-.5)*tau/count*1.31*(1-u**3),size*pow(sin(PI*x),.68)*(1.25-.24*x)+.08*u,len*x);
         },(u,v)=>.77+.25*sin(PI*v));
       }
     }
     return;
   }
   // Flora of New Zealand, Papaver. Sepals fall as the flower opens.
   if(!lotus&&!daff&&!lily&&id!=='poppy')for(let i=0;i<(spec?17:5);i++){
     const a=i*tau/(spec?17:5);
     petal(spec?'总苞片':'花萼',a,0,radius+.72,.41,-.19,-.14,dark,0);
   }
   if(dry){
     texts.花盘='小花着生在花盘上。花谢后，许多瘦果留在花盘上。';
     tube('花盘',0x986735,[polar(0,0,-.32),polar(0,0,.24)],1.74,2.23,48);
     for(let i=0;i<380;i++){
       const a=i*2.39996,u=sqrt(i/380);
       const q=polar(a,2.12*u,.29+.34*(1-u*u));
       tube('瘦果',i%3?0x392922:0x5f432c,[polar(a,2.12*u,.16),q],.115,.089,8);
       oval('瘦果',0x423029,q,.093,.127,.113,undefined,7,a);
     }
     return;
   }
   const [count,tint,layers]=spec||({rose:[7,0xe63258,7],lily:[6,0xfff8dc,1],lotus:[9,0xf7a6bc,3],hibiscus:[5,0xed2818,1],poppy:[5,0xee2b11,2],daffodil:[6,0xffe64a,1]})[id];
   for(let j=0;j<layers;j++)for(let i=0;i<count;i++){
     const a=i*tau/count+j*.392+(id==='sunflower'?rand()*.09:0);
     const r=spec?radius*.77:0,len=(3.33-r)*(1-.126*j);
     const width=spec?Math.min(1.33,11.4/count):hib||id==='poppy'?1.91:lily?.83:1.12;
     const bend=rose?.39+.36*j:lotus?.45+.62*j:lily?1.18:hib?.33:spec?.09+.15*j:.48;
     petal(spec?'舌状花':lily||daff?'花被片':'花瓣',a,r,len,width*(1-.072*j),bend,.049*j+.03*(i%2),tint,id==='marigold'?.218:hib||id==='poppy'?.142:.052);
   }
   if(spec){
     const n=id==='sunflower'?410:id==='marigold'?34:152;
     const col=opening?0x8c982a:id==='sunflower'?0x733815:gold;
     oval('管状花',col,hub,radius*.95,radius*.92,.36);
     for(let i=0;i<n;i++){
       const a=i*2.39996,u=sqrt(i/n),r=radius*u;
       const q=polar(a,r,.4+.21*(1-u**2)+.06*rand());
       const w=radius*1.04/sqrt(n);
       tube('管状花',opening&&u<.9?0x98a940:id==='sunflower'?(u>.82?0xc9821a:col):0xf3a500,[polar(a,r,0),q],w*.71,w,6);
       oval('管状花',opening&&u<.9?0xa7ac43:id==='sunflower'&&u<.78?0x542512:0xffdb28,q,w*.89,w*.88,w*.8,undefined,5);
     }
   }else if(!rose){
     if(daff){
       texts.副花冠='花被内侧喇叭状的结构，可以引导访花昆虫靠近花蕊。';
       grid('副花冠',0xffaf00,25,78,(u,v)=>polar(v*tau,.55+.44*u**3+.06*cos(v*tau*14),u*2.04+.09*sin(v*tau*11)),u=>.64+.55*u,true);
     }
     if(lotus){
       texts.花托='托住花的各部分，中央嵌有多个心皮。花后逐渐发育成莲蓬。';
       tube('花托',0xe9c330,[hub,polar(0,0,1.46)],.28,.75,36);
       oval('花托',0xf4d345,polar(0,0,1.46),.75,.45,.69);
       for(let i=0;i<15;i++)oval('雌蕊',green,polar(2.4*i,.62*sqrt(i/15),1.99-.18*i/15),.075,.089);
     }else{
       const h=hib?3.57:daff?1.85:lily?3.68:1.26;
       if(hib){
         texts.雄蕊柱='许多花丝在下部连成的筒，围在花柱外，上端着生许多花药。';
         tube('雄蕊柱',0xe94e2b,[hub,polar(0,0,2.91)],.16,.113);
       }
       tube('雌蕊',hib?0xdb1820:lime,[hub,polar(0,0,h)],hib?.074:.11,.07);
       for(let i=0;i<(hib?5:1);i++){
         const q=polar(i*tau/5,hib?.28:0,h+.24);
         tube('雌蕊',hib?0xef3437:lime,[polar(0,0,h-.05),q],.047,.038);
         oval('雌蕊',hib?0xd20e21:lime,q,id==='poppy'?.49:.14,id==='poppy'?.36:.11);
       }
     }
     const n=lily||daff?6:hib?34:64;
     for(let i=0;i<n;i++){
       const a=i*2.4,r=lily?.73:hib?.39:daff?.41:.78+rand()*.43;
       const h=hib?2.17+rand()*.92:lily?3.36+.25*sin(i):daff?1.57:1+rand()*.46;
       const q=polar(a,r,h);
       tube('雄蕊',0xffbc57,[polar(a,0,hib?h-.21:0),q],.032,.022,6);
       oval('雄蕊',lily?0x9b461a:id==='poppy'?0x43202a:0xffb800,q,lily?.086:.085,lily?.29:.106,.076,undefined,9,a);
     }
   }
 }
 function wheat(){
   const t=phase, grain=t===5, heading=t>=3;
   const straw=grain?0xb0ac46:0x74a83b;
   Object.assign(texts,{
     分蘖:'从主茎基部长出的侧枝，有自己的叶片。部分分蘖以后也能抽穗。',
     茎节:'叶片着生的位置。拔节时，节与节之间的茎段开始伸长。',
     旗叶:'麦穗下方最后一片叶，能为正在发育的麦粒制造糖。',
     麦穗:'许多小穗交替排列在穗轴上，小花在这里开放、结实。',
     麦芒:'从外稃伸出的细长结构，绿色时也能进行光合作用。',
     花药:'雄蕊中产生花粉的部分，开花时可从小花中伸出。',
     麦粒:'受精后发育的果实。灌浆时，胚乳逐渐积累淀粉。'
   });
   if(t===0){
     tube('叶鞘',lime,[V(),V(0,1)],.13,.107);
     leaf(V(0,.96),V(.69,4.8,.1),.235,.13,'叶片',0x93c83d,0,.25);
     leaf(V(0,.82),V(-.84,2.61,-.21),.18,.33,'叶片',green,0,.41);
     return;
   }
   const h=t===1?1.5:t===2?6:8;
   const origin=heading?-.65:0;
   tube('茎秆',straw,[V(0,origin),V(0,h)],.154,.096);
   if(!heading)for(const s of [-1,1]){
     const q=V(1.32*s,h*.71,-.37);
     tube('分蘖',0x89ab3b,[V(),mix(V(),q,.46),q],.125,.088);
     for(let i=0;i<3;i++){
       const a=mix(V(),q,1-i*.28);
       leaf(a,add(a,s*(.62+i*1.14),3.1-i*1.52,.37*i),.242,.6+i*.18,'叶片',i===1?green:dark,0,.42);
     }
   }
   for(let i=0;i<3;i++){
     const y=h*(.19+.29*i),s=i%2?-1:1;
     const a=V(0,y);
     tube('叶鞘',straw,[V(0,y-h*.26),a],.169-i*.014,.154-i*.014);
     if(t>=2)oval('茎节',grain?0xc3a34a:dark,V(0,y-h*.26),.182-i*.013,.107);
     const last=heading&&i===2;
     leaf(a,add(a,s*(t===1?2.9-.67*i:3.68-.29*i),t===1?1.44+i*.98:last?1.12:-.72+i*.53,.18*s),
       .31,1.28,last?'旗叶':'叶片',grain&&!i?0xcda755:i===1?green:straw,0,.44*s);
   }
   if(!heading)return;
   const ear=grain?0xcfb55a:0x9abf49;
   const axis=u=>V((grain?.78:.32)*u*u,h+3.42*u,0);
   tube('麦穗',ear,[axis(0),axis(.5),axis(1)],.104,.05);
   for(let i=0;i<19;i++){
     const u=i/19,s=i%2?-1:1,at=axis(u);
     const size=.73+.29*sin(u*PI);
     for(let j=-1;j<=1;j++){
       const a=add(at,s*.204*size,.22,j*.15*size);
       const b=add(at,s*.399*size,.54,j*.32*size);
       oval('麦穗',j===0?ear:grain?0xb3a34a:0x7eaa37,a,.138*size,.345,.123*size,undefined,12,-s*.57);
       tube('麦芒',ear,[add(b,-.086*s,-.13,-j*.055),b,add(b,s*(.24+.2*rand()),1.37+.48*rand(),j*.19)],.019,.002,5);
       if(j===1&&t===4&&i>3&&i<15){
         const end=add(b,.14*s,-.41,.18);
         tube('花药',0xf5dc83,[a,b,end],.012,.008,5);
         oval('花药',0xffbb13,end,.057,.114,.044,undefined,9,s*.28);
       }
       if(grain&&j===1)oval('麦粒',0xe5ca79,add(a,s*.015,.03,.096),.121*size,.224,.092,undefined,14,-s*.53);
     }
   }
 }
 // These observation views use one fixed camera scale per trial.
 function elongation(vine,length,count=6){
   Object.assign(texts,{主蔓:'沿地面伸展的主茎。',新梢:'当季新长出的枝条。',芽:'可继续发育的幼小器官。',叶柄:'连接叶片和茎。'});
   const base=vine?-4:0;
   const end=vine?V(base+length,.17):V(.11*length,sqrt(1-.11**2)*length);
   const start=V(base,vine?.17:0);
   tube(vine?'主蔓':'新梢',vine?green:0x865023,[start,end],.085,.044);
   if(id==='plum'){
     for(let i=1;i<=6;i++){
       const p=start.clone().lerp(end,i/7);
       oval('芽',0x975d33,add(p,i%2?.08:-.08,.05),.077,.14);
     }
     return;
   }
   for(let i=1;i<=count;i++){
     const p=start.clone().lerp(end,i/(count+1)),s=i%2?1:-1;
     const size=Math.min(1,length/4);
     const q=add(p,vine?0:s*.36*size,.34*size,vine?s*.45*size:0);
     tube('叶柄',green,[p,q],.039,.024);
     leaf(q,add(q,(vine?.52:s*1.32)*size,.23*size,(vine?s*1.3:.39)*size),.56*size,.23*size,'叶片',i%2?green:lime,vine?4:0);
   }
 }
 function plumBranch(count,buds){
   const name=buds?'花蕾':'幼果';
   texts[name]=buds?'即将开放的花。':'坐果后开始发育的果实。';
   tube('枝条',bark,[V(-2.9,0),V(-2.7,2),V(3.2,4.6)],.16,.07);
   for(let i=0;i<count;i++){
     const j=i%5,k=Math.floor(i/5),sign=j%2?1:-1;
     const p=V(-2.65+k*.74,2.03+k*.326);
     const q=add(p,(j-2)*.28,sign*(.59+.23*(j%3)),(j-2)*.38);
     tube('果柄',green,[p,q],.033,.025);
     oval(name,buds?0xffefe5:0x93c843,q,buds?.18:.23,buds?.23:.29);
   }
 }
 function cutting(length){
   texts.插条='用来扦插的一段枝条。';
   tube('插条',bark,[V(),V(.08,2.8)],.135,.1);
   for(let j=0;j<4;j++){
     const s=j%2?1:-1,p=V(0,1+j*.48);
     leaf(p,add(p,s*1.38,.57,j*.29-.6),.42,.24,'叶片',j%2?green:lime,8);
   }
   if(!length)return;
   texts.不定根='从插条上长出的根。';
   tube('不定根',0xf2db94,[V(),V(0,-length)],.09,.028);
   for(let j=0;j<10;j++){
     const p=V(0,-length*j/14);
     tube('侧根',0xefd599,[p,add(p,j%2?.43:-.43,-length*.16),add(p,(j%2?1:-1)*(.56+.27*sin(j)),-length*.25)],.044,.009);
   }
 }
 function seedRadish(){
   Object.assign(texts,{侧枝:'从主茎分出的枝。',长角果:'开花后发育的果实，里面有种子。'});
   const ripe=variant==='seed-dry',color=ripe?0xb59248:green;
   for(let i=0;i<8;i++)leaf(V(),V(2*cos(i*2.4),.52,2*sin(i*2.4)),.46,.52,'叶片',color,5);
   const h=variant==='seed-early'?2:8;
   tube('茎',color,[V(),V(0,h)],.11,.038);
   for(let j=1;j<=6;j++){
     const a=j*2.4,p=V(0,h*j/8);
     if(h===2){leaf(p,add(p,cos(a),.5,sin(a)),.29,.15,'叶片',green,3);continue}
     const q=add(p,1.54*cos(a),1.87,1.54*sin(a));
     tube('侧枝',color,[p,q],.054,.026);
     for(let k=0;k<6;k++){
       const b=p.clone().lerp(q,.36+k*.12),c=a+(k%2?1:-1);
       const tip=add(b,.52*cos(c),.61,.52*sin(c));
       tube('长角果',ripe?0xd5ad65:lime,[b,b.clone().lerp(tip,.67),tip],.084,.009);
     }
   }
 }
 if(additions[id])drawGallery(id,mode,{V,add,around,tube,leaf,grid,oval,texts,rand});
 else if(variant?.startsWith('plumbud-')||variant?.startsWith('plumset-')){
   plumBranch(Number(variant.split('-')[1]),variant.startsWith('plumbud-'));
 }else if(variant?.startsWith('cutting-')){
   cutting(Number(variant.split('-')[1]));
 }else if(variant?.startsWith('shoot-')||variant?.startsWith('vine-')){
   const vine=variant.startsWith('vine-');
   elongation(vine,Number(variant.split('-')[1])*(vine?8:6),Number(variant.split('-')[2])||6);
 }else if(variant?.startsWith('seed-'))seedRadish();
 else if(id==='wheat')wheat();
 else if(mode==='sprout')early();
 else if(mode==='rosette'&&id==='rapeseed')rosette();
 else if(['rice','maize','sorghum'].includes(id))cereal();
 else if(['pea','soybean','bean'].includes(id))pods();
 else if(['carrot','radish','potato','peanut'].includes(id))roots();
 else if(id==='lettuce')lettuce();
 else if(['cotton','rapeseed'].includes(id))fieldFlower();
 else if(['sunflower','rose','lily','lotus','hibiscus','daffodil','cosmos','marigold','zinnia','daisy','poppy'].includes(id))bloom();
 else fruit();

 const meshes=[],parts={};
 for(const [name,{p,i,c}] of chunks){
   if(!texts[name])throw Error('Missing part: '+name);
   const geo=new T.BufferGeometry();
   geo.setIndex(i);
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
   geo.computeVertexNormals();geo.computeBoundingBox();
   const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72}));
   mesh.name=name;
   meshes.push(mesh);
   parts[name]={name,info:texts[name]};
 }
 const bounds=new T.Box3();
 for(const m of meshes) bounds.union(m.geometry.boundingBox);
 const ext=bounds.getSize(V());
 const zoomOut=mode==='sprout'?1.34:1;
 const overview={at:bounds.getCenter(V()).toArray(),span:Math.max(ext.y*1.18,ext.z*.8)*zoomOut,width:ext.x*1.17*zoomOut,direction:id==='watermelon'?[.1,.86,1]:additions[id]?[.06,.24,1]:profile?[.06,(id==='cotton'||id==='rapeseed')?1.32:.72,1]:id==='lettuce'?[.07,.8,1]:[.05,.08,1]};
 return {meshes,parts,overview};
}


// Find a visible surface, not the empty centre of a ring or a cluster.
// Cache the pose on first focus. Rank triangles by area and centrality, then
// confirm visibility with the very same intersection test used for hovering.
export function framePart(meshes,name){
 const m=meshes.find(m=>m.name===name),g=m.geometry,idx=g.index.array,pos=g.attributes.position;
 const center=g.boundingBox.getCenter(V()),extent=g.boundingBox.getSize(V()).length();
 const candidates=[],a=V(),b=V(),c=V(),n=V();
 for(let j=0;j<idx.length;j+=3){
   a.fromBufferAttribute(pos,idx[j]);b.fromBufferAttribute(pos,idx[j+1]);c.fromBufferAttribute(pos,idx[j+2]);
   n.crossVectors(b.sub(a),c.sub(a));
   const area=n.length();
   if(area<1e-8)continue;
   const q=a.clone().addScaledVector(b,1/3).addScaledVector(c,1/3);
   const weight=area/(1+14*q.distanceToSquared(center)/(extent*extent));
   candidates.push({q,weight});
 }
 candidates.sort((a,b)=>b.weight-a.weight);
 const ray=new T.Raycaster();
 const detail=['茸毛','油胞','果点','瘦果','芽眼','花丝','柱头','花柱','果瘤','花药','缝合线','皮刺'].includes(name);
 const span=detail?1.52:Math.min(7.6,Math.max(2.7,extent*.8));
 for(const direction of [name==='子叶'?[.08,.83,1]:[.06,.16,1],[.55,.8,1],[-.72,.12,1],[.24,-.78,1],[0,.28,-1],[1,.1,0],[-1,.1,0],[.01,1,.01],[.01,-1,.01]]){
   const dir=V(...direction).normalize();
   const samples=candidates.slice(0,9);
   for(let j=0;j<35;j++)samples.push(candidates[Math.floor(j*candidates.length/35)]);
   for(const {q} of samples){
     ray.set(q.clone().addScaledVector(dir,52),dir.clone().negate());
     const hit=ray.intersectObjects(meshes,false)[0];
     if(hit?.object===m){
       // For stolons the connection to the stem and both growing tips matter.
       const width=name==='匍匐茎'?1.12*(extent+2*hit.point.distanceTo(center)):span*.72;
       return {at:hit.point.toArray(),direction,span,width};
     }
   }
 }
 throw Error('No visible surface: '+name);
}
