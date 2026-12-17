import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Separate models, centred for the observation lens. +Y is towards the head.
// All dimensions and the egg cluster layout are schematic, not measurements.
const {sin,cos,PI,sqrt}=Math;
const tau=2*PI;
const black=0x211e22,ink=0x15151c,ivory=0xffefcf,amber=0xf38a29,slate=0x394050;
const point=(...p)=>new T.Vector3(...p);
export function ladyModel(stage,compact=false){
 const pieces=new Map();
 function add(key,g,tint){
   const p=g.attributes.position,rgb=new Float32Array(3*p.count);
   const color=new T.Color(tint);
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     const light=.72+.25*Math.sin(z*1.95)+.03*Math.sin(32*y+5*x);
     const glint=key==='鞘翅'&&z>.6?.38*Math.exp(-((x+.34)**2*92+(y-.105)**2*30)):0;
     rgb.set([color.r*light+glint,color.g*light+glint,color.b*light+glint],i*3);
   }
   g.setAttribute('color',new T.BufferAttribute(rgb,3));
   if(!pieces.has(key))pieces.set(key,[]);
   pieces.get(key).push(g);
 }
 function oval(key,color,at,scale,tilt=0,angle=0,n=16){
   if(compact)n=Math.min(n,12);
   const g=new T.SphereGeometry(1,n,Math.max(6,n/2));
   g.scale(...scale);g.rotateX(tilt);g.rotateZ(angle);g.translate(...at);add(key,g,color);
 }
 function curve(key,color,points,r,detail=12){
   const line=new T.CatmullRomCurve3(points.map(p=>point(...p)),false,'centripetal');
   add(key,new T.TubeGeometry(line,compact?Math.min(12,Math.ceil(detail/2)):detail,r,compact?5:7,false),color);
 }
 function skin(key,color,fn,n=36,m=24){
   if(compact){n=Math.max(2,Math.ceil(n*.4));m=Math.ceil(m*.4)}
   const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position;
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)p.setXYZ(j*(n+1)+i,...fn(i/n,j/m));
   g.computeVertexNormals();add(key,g,color);
 }
 function legs(larva){
   for(const side of [-1,1])for(let i=0;i<3;i++){
     const key='足'+(i+1);
     const y=larva?.86-.254*i:.66-.36*i;
     const dy=(larva?.79:.86)*[.52,.06,-.61][i];
     const reach=larva?.88:1.04;
     const a=[side*(larva?.18:.28),y,.24],b=[side*reach*.79,y+dy*.41,.24];
     const c=[side*reach,y+dy*.87,.035],toe=[side*(reach+.09),y+dy,-.015];
     curve(key,black,[a,b],.071,5);
     oval(key,slate,b,[.076,.076,.076],0,0,10);
     curve(key,black,[b,c],.049,5);curve(key,0x53301a,[c,toe],.034,5);
     if(!compact)for(const s of [-1,1])curve(key,black,[toe,[toe[0]+.061*side,toe[1]+s*.034,-.028]],.012,3);
   }
 }
 function leaf(){
   oval('叶片',0x579351,[0,0,-.035],[1.27,1.49,.14],0,0,40);
   const at=(x,y)=>[x,y,-.033+.14*sqrt(Math.max(0,1-(x/1.27)**2-(y/1.49)**2))];
   const rib=(pts,r)=>curve('叶片',0x95b95d,pts.map(([x,y])=>at(x,y)),r);
   rib([[0,-1.47],[0,-.8],[0,0],[0,.8],[0,1.47]],.02);
   for(const s of [-1,1])for(let i=0;i<5;i++){
    const y=-1.12+i*.44,len=.975*sqrt(1-((y+.73)/1.49)**2);
    rib([[0,y],[.42*s*len,y+.18],[.85*s*len,y+.49],[1.03*s*len,y+.73]],.012);
   }
 }
 function egg(){
   leaf();
   for(let i=0;i<12;i++){
     const x=(i%3-1)*.37+(Math.floor(i/3)%2)*.09-.03;
     const y=(Math.floor(i/3)-1.5)*.34+.028*sin(i*3);
     const g=new T.SphereGeometry(1,20,14),p=g.attributes.position;
     for(let j=0;j<p.count;j++){
       const h=p.getY(j),t=.145*(1-.13*h);
       p.setXYZ(j,p.getX(j)*t,.342*h,p.getZ(j)*t);
     }
     g.computeVertexNormals();g.rotateX(1.24+.1*sin(i));g.rotateY(.09*cos(i*3));
     g.translate(x,y,.415);add('卵粒',g,i%3===0?0xfeb92f:0xffd443);
   }
 }
 function larva(){
   legs(true);
   oval('头部',black,[0,1.1,.39],[.276,.24,.2],0,0,24);
   for(const s of [-1,1]){
     curve('头部',black,[[.17*s,1.17,.34],[.165*s,1.36,.32],[.081*s,1.42,.32]],.036);
     oval('头部',0x101014,[s*.20,1.19,.51],[.045,.049,.038]);
   }
   for(let i=0;i<11;i++){
     const thorax=i<3,y=.87-i*.225;
     const x=.055*sin(i*.65),w=thorax?.34+i*.039:.446-.023*(i-3)-.0027*(i-3)**2;
     const z=.31+.048*cos(.47*i);
     const name=thorax?'胸部':'腹部';
     oval(name,slate,[x,y,z],[w,.181,w*.65],0,0,24);
     oval(name,black,[x,y+.045,z+.05],[w*.95,.13,w*.57]);
     for(const side of [-1,1])for(const a of [.37,1.12]){
       const dot=[x+w*sin(a)*side,y,z+w*.62*cos(a)+.038];
       const warm=(i===3||i===6||i===0)&&a>1;
       oval(name,warm?amber:0x44454d,dot,[w*.24,.087,.063],0,0,12);
       for(const dx of [-.035,.035]){
         const vec=point(sin(a)*side,-.43,cos(a)).normalize();
         const cone=new T.ConeGeometry(.027,.104,6);
         cone.applyQuaternion(new T.Quaternion().setFromUnitVectors(point(0,1,0),vec));
         cone.translate(dot[0]+dx+.05*vec.x,dot[1]-.024,dot[2]+.04*vec.z);
         add(name,cone,warm?0xb65924:0x232436);
       }
     }
   }
 }
 function pupa(){
   leaf();
   oval('附着处',0x382820,[0,-.91,.18],[.32,.255,.144]);
   for(let i=0;i<9;i++){
     const y=.65-i*.176,w=[.39,.56,.63,.62,.57,.51,.44,.35,.22][i];
     const z=.18+w*.62;
     oval('蛹体',i%2?0x3a3635:0x242329,[0,y,z],[w,.27,w*.74],0,0,28);
     for(const s of [-1,1]){
       const tone=i===3||i===5?0xe16d23:0xb64b1b;
       oval('蛹体',tone,[s*.69*w,y,z+w*.49],[.23*w,.114,.115*w],0,.17*s);
       oval('蛹体',0x111118,[s*w*.21,y,z+w*.714],[.116*w,.071,.043],0,0,12);
     }
   }
 }
 function adult(){
   legs(false);
   oval('腹部',0x272328,[0,-.24,.321],[.859,1.023,.266],0,0,36);
   if(!compact)for(let i=0;i<5;i++){
     const t=.26+.14*i;
     oval('腹部',i%2?0x201d20:0x2e2929,[0,-.24-t,.32-.201*sqrt(1-t*t)],[.55*sqrt(1-t*t),.108,.078]);
   }
   oval('头部',black,[0,1.036,.383],[.376,.283,.214],0,0,32);
   oval('前胸背板',0x18171c,[0,.777,.466],[.63,.391,.299],0,0,40);
   for(const s of [-1,1]){
     oval('前胸背板',ivory,[s*.425,.864,.62],[.152,.179,.058],0,-s*.26,24);
     oval('头部',ivory,[s*.15,1.196,.518],[.062,.081,.038]);
     oval('头部',0x080709,[s*.312,1.098,.451],[.079,.094,.079]);
     curve('触角',black,[[s*.19,1.186,.392],[s*.39,1.30,.29],[s*.554,1.398,.295]],.021);
     oval('触角',0x472815,[s*.56,1.407,.294],[.045,.075,.038],0,-.87*s);
   }
   // Parametric shell and markings share the same curved surface.
   const shell=(u,v,extra=0)=>{
     const r=sqrt(Math.max(0,1-v*v));
     return [(1+extra)*.868*u*r*(1+.12*v),-.25+v*1.02,
       .355+(.672+extra)*r*sqrt(Math.max(0,1-u*u))];
   };
   for(const s of [-1,1]){
     skin('鞘翅',0xdb2e13,(u,v)=>shell(s*(.006+.994*sin(PI*u/2)),sin(-PI/2+v*2.61)),42,44);
     skin('鞘翅',0x8a2516,(u,v)=>{
       const [x,y,z]=shell(s,sin(-PI/2+v*2.61));
       return [x*(1-.17*u),y,z-.105*u];
     },3,44);
   }
   curve('翅缝',0x481f17,Array.from({length:47},(_,i)=>shell(0,sin(-PI/2+i*2.61/46))),.007,48);
   const mark=(key,color,x,y,rx,ry)=>skin(key,color,(u,v)=>shell(x+rx*u*cos(v*tau),y+ry*u*sin(v*tau),compact?.029:.014),8,36);
   mark('中间斑',ink,0,.609,.214,.158);
   for(const s of [-1,1]){
     mark('鞘翅',ivory,s*.342,.726,.12,.068);
     mark('侧斑',ink,s*.738,.348,.147,.138);
     mark('侧斑',ink,s*.386,-.013,.181,.148);
     mark('侧斑',ink,s*.528,-.553,.212,.166);
   }
 }
 const models={egg,larva,pupa,adult};
 if(!Object.hasOwn(models,stage))throw Error('Unknown lady beetle stage');
 models[stage]();
 return [...pieces].map(([name,parts])=>{
    const geometry=mergeGeometries(parts);
    parts.forEach(g=>g.dispose());geometry.name=name;return geometry;
 });
}
