import * as T from 'three';

// A small, magnified patch, not a new species model. The two samples have
// identical camera, backing and rim. Only the first has a continuous top skin.
export function patch({cut},hole=false){
 const v=(...xyz)=>new T.Vector3(...xyz);
 const point=(x,y,z)=>[x,y,z+.055*x*x+.038*Math.sin(y*3+x)];
 function mesh(name,make,alpha=1){
   const pos=[],colors=[],indices=[];
   function tri(a,b,c,tint){
     const i=pos.length/3,rgb=new T.Color(tint);
     pos.push(...a,...b,...c);
     for(let j=0;j<3;j++)colors.push(rgb.r,rgb.g,rgb.b);
     indices.push(i,i+1,i+2);
   }
   function quad(a,b,c,d,color){tri(a,b,c,color);tri(a,c,d,color)}
   make(quad,tri);
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();
   const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.92,
     transparent:alpha<1,opacity:alpha,depthWrite:alpha===1});
   const m=new T.Mesh(geo,mat);m.name=name;return m;
 }
 const segments=cut?72:144;
 function edge(i,outer,z){
   const t=i*Math.PI/72,x=Math.cos(t),y=Math.sin(t);
   const radius=outer?1/(Math.abs(x)**6+Math.abs(y)**6)**(1/6):
     .43+.055*Math.cos(t*5)+.032*Math.sin(t*9)+.025*Math.sin(t*3);
   return point(radius*x,radius*y,z);
 }
 const part=mesh('叶片组织',q=>{
   for(let i=0;i<segments;i++){
     const a=z=>edge(i,false,z),b=z=>edge(i+1,false,z),c=z=>edge(i,true,z),d=z=>edge(i+1,true,z);
     const top=.16,base=-.16;
     q(a(top),c(top),d(top),b(top),i%7<2?0x699941:0x689643);
     q(a(base),b(base),d(base),c(base),0x87ae59);
     q(a(base),a(top),b(top),b(base),0xc3cf70);
     q(c(base),d(base),d(top),c(top),0x739739);
   }
   if(cut)for(const i of [0,segments]){
     const a=z=>edge(i,false,z),b=z=>edge(i,true,z);
     q(a(-.16),b(-.16),b(.12),a(.12),0xa6c35b);
     q(a(.12),b(.12),b(.16),a(.16),0x467630);
   }
 });
 const extra=[];
 if(!hole){
   extra.push(mesh('保留的上表面',(q,tri)=>{
     for(let i=0;i<segments;i++)tri(point(0,0,.16),edge(i,false,.16),edge(i+1,false,.16),0xdaf095);
   },.59));
   if(cut)extra.push(mesh('上表面切边',q=>{
     const a=edge(0,false,.16)[0],b=edge(72,false,.16)[0];
     for(let j=0;j<32;j++){
       const x=a+(b-a)*j/32,y=a+(b-a)*(j+1)/32;
       q(point(x,0,.12),point(y,0,.12),point(y,0,.16),point(x,0,.16),0x467630);
     }
   }));
 }
 const meshes=[part,...extra],focus=v(0,cut ? .32 : 0,0);
 return {part,extra,meshes,span:2.08,focus,detail:focus,normal:cut?v(0,-1,.47).normalize():v(0,0,1),
   dispose(){for(const m of meshes){m.geometry.dispose();m.material.dispose()}}};
}

