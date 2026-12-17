import * as T from 'three';
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const paint=(geometry,color)=>{
 const rgb=new Float32Array(geometry.attributes.position.count*3),tint=new T.Color(color);
 for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
 geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
 return geometry;
};

// One enlarged diagnostic illustration. Local +Z points away from the leaf.
export function bodyParts(type,compact=false){
 if(!['mite','fly','aphid','larva'].includes(type))throw Error('Unknown observation sample');
 const pieces=[],dark=0x35251a;
 function ell(name,x,y,z,a,b,c,color,angle=0,tilt=0){
   const g=new T.SphereGeometry(1,compact?10:24,compact?6:14);
   if(type==='aphid'&&name==='腹部'){
     const pos=g.attributes.position;
     for(let i=0;i<pos.count;i++)pos.setX(i,pos.getX(i)*(1-.23*pos.getY(i)));
   }
   g.scale(a,b,c);g.rotateY(tilt);g.rotateZ(angle);g.translate(x,y,z);
   g.name=name;pieces.push(paint(g,color));
 }
 function line(name,points,r,color){
   const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)),false,'catmullrom',.18);
   const g=new T.TubeGeometry(curve,compact?6:16,r,compact?5:8,false);
   g.name=name;pieces.push(paint(g,color));
 }
 const larva=type==='larva',mite=larva||type==='mite',fly=type==='fly';
 for(const s of [-1,1]){
   const legs=larva?[.89,.04,-.77]:mite?[.92,.35,-.37,-.88]:[.82,0,-.85];
   for(const [i,t] of legs.entries()){
     const dx=(1.18-.16*Math.abs(t))*s;
     // In the insect diagrams all three pairs start on the thorax.
     const y=mite?t*.47:.25+t*.23;
     const z=mite?.22:.25;
     line('足'+(i+1),[[.13*s,y,z],[.46*s,y+t*.15,z+.025],
       [dx*.76,t*.81+.09,.43],[dx,t*1.26,.115],[dx*1.1,t*1.40,.05]],.039,mite?0x7c391a:dark);
   }
 }
 if(mite){
   ell('躯体',0,0,.31,larva?.60:.64,larva?.83:.88,.37,larva?0xe8bc69:0xd97d32);
   ell('口器区',0,larva?.75:.8,.27,.2,.2,.13,larva?0xbc7839:0xa85428);
   for(const s of [-1,1]){
     if(!larva)ell('体侧斑',.33*s,.04,.585,.17,.31,.065,0x663c22);
     ell('眼点',.19*s,larva?.59:.65,.535,.069,.075,.053,0x771a09);
   }
 }else{
   ell('腹部',0,-.46,.4,fly?.25:.55,.68,fly?.21:.43,fly?0xe9b63e:0x9ab939);
   ell('胸部',0,.23,.38,fly?.32:.38,.37,.31,fly?0xefcc70:0x809c2b);
   ell('头部',0,.68,.4,.31,.25,.25,fly?0xf3d27b:0x6a7820);
   for(const s of [-1,1]){
     ell('复眼',.24*s,.75,.51,.084,.086,.082,dark);
     ell('复眼',.246*s,.79,.574,.022,.025,.018,0xeed692);
     line('触角',[[.16*s,.79,.46],[.28*s,1.04,.56],[.61*s,1.40,.46],[.68*s,1.49,.43]],.023,dark);
     if(fly){
       ell('翅',.27*s,-.4,.61,.26,.82,.055,0xdce4d2,s*.16,s*.5);
       ell('翅',.36*s,-.33,.70,.34,.91,.064,0xfffbee,s*.30,s*.54);
     }else{
       line('腹管',[[.33*s,-.64,.63],[.43*s,-.86,.79],[.51*s,-1.02,.88]],.058,0x394420);
     }
   }
 }
 return pieces;
}
