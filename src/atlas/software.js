import * as THREE from 'three';

// Browsers with WebGL disabled still get a rotatable model. Orthographic
// projection lets us interpolate depth and light directly in screen space.
export function softwareView(canvas,meshes,picking=false){
  const ctx=canvas.getContext('2d');
  const groups=meshes.map(m=>{
    const {position,normal,color}=m.geometry.attributes;
    const rgb=new Float32Array(position.count*3);
    for(let i=0;i<position.count;i++){
      const light=.53+.55*Math.abs(-.48*normal.getX(i)+.73*normal.getY(i)+.48*normal.getZ(i));
      rgb[i*3]=255*Math.sqrt(color.getX(i)*light);
      rgb[i*3+1]=255*Math.sqrt(color.getY(i)*light);
      rgb[i*3+2]=255*Math.sqrt(color.getZ(i)*light);
    }
    return {mesh:m,rgb,pos:position.array,screen:new Float32Array(position.array.length),idx:m.geometry.index.array};
  });
  const projection=new THREE.Matrix4();
  let frame,depth,w,h,owners;
  // A dithered pixel can show an interior part behind a glass pane.
  // Record the visible surface only for viewers that need pixel picking.
  const codes=picking?new Map(meshes.map((m,i)=>[m,i+1])):null;
  return {
    visibleAt(u,v){
      if(!owners||!(u>=0&&v>=0&&u<1&&v<1))return undefined;
      return meshes[owners[Math.floor(v*h)*w+Math.floor(u*w)]-1];
    },
    setSize(width,height){
      const scale=Math.min(1.5,1150/Math.max(width,height));
      if(w===Math.round(width*scale)&&h===Math.round(height*scale))return;
      canvas.width=w=Math.round(width*scale);canvas.height=h=Math.round(height*scale);
      if(picking)owners=new Uint16Array(w*h);
      frame=ctx.createImageData(w,h);depth=new Float32Array(w*h);
    },
    render(scene,camera){
      camera.updateMatrixWorld();
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      const out=frame.data;
      depth.fill(Infinity);out.fill(0);owners?.fill(0);
      for(const {mesh,rgb,pos,screen:s,idx} of groups){
        if(!mesh.visible)continue;
        mesh.updateMatrixWorld();
        const e=projection.clone().multiply(mesh.matrixWorld).elements;
        const code=codes?.get(mesh);
        const alpha=mesh.material.opacity;
        const clip=mesh.material.clippingPlanes?.[0];
        const selected=mesh.material.emissiveIntensity>0 && mesh.material.emissive.getHex()!==0;
        for(let i=0;i<pos.length;i+=3){
          const x=pos[i],y=pos[i+1],z=pos[i+2];
          s[i]=(1+e[0]*x+e[4]*y+e[8]*z+e[12])*w*.5;
          s[i+1]=(1-e[1]*x-e[5]*y-e[9]*z-e[13])*h*.5;
          s[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
        }
        for(let i=0;i<idx.length;i+=3){
          const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
          const x=s[a],y=s[a+1],bx=s[b],by=s[b+1],cx=s[c],cy=s[c+1];
          const x1=Math.max(0,Math.ceil(Math.min(x,bx,cx))),x2=Math.min(w-1,Math.floor(Math.max(x,bx,cx)));
          if(x1>x2)continue;
          const y1=Math.max(0,Math.ceil(Math.min(y,by,cy))),y2=Math.min(h-1,Math.floor(Math.max(y,by,cy)));
          if(y1>y2)continue;
          const area=(bx-x)*(cy-y)-(by-y)*(cx-x);
          if(!area)continue;
          for(let j=y1;j<=y2;j++)for(let k=x1;k<=x2;k++){
            const u=((k-x)*(cy-y)-(j-y)*(cx-x))/area;
            const v=((j-y)*(bx-x)-(k-x)*(by-y))/area;
            if(u<0||v<0||u+v>1)continue;
            const z=(1-u-v)*s[a+2]+u*s[b+2]+v*s[c+2],p=j*w+k;
            if(z>=depth[p])continue;
            if(clip && pos[a+2]*(1-u-v)+pos[b+2]*u+pos[c+2]*v>clip.constant)continue;
            if(alpha<1 && ((j*19+k*11)%23)/23>alpha)continue;
            depth[p]=z;
            if(owners)owners[p]=code;
            for(let ch=0;ch<3;ch++)out[p*4+ch]=(1-u-v)*rgb[a+ch]+u*rgb[b+ch]+v*rgb[c+ch]+(selected?(ch===0?-90:ch===1?50:72):0);
            out[p*4+3]=255;
          }
        }
      }
      ctx.putImageData(frame,0,0);
    },
  };
}
