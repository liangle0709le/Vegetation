// Extract the project's own greenhouse geometry without running its tour or clock.
import {greenhousePlants} from './house-plants.mjs';
import {chromium} from 'playwright';
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import * as THREE from 'three';
const out='public/facilities';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
try{
 for(const file of (await readdir('public/teardowns')).filter(x=>x.endsWith('-greenhouse-teardown.html'))){
  const id=file.split('-greenhouse')[0];
  const page=await browser.newPage();
  page.on('pageerror',err=>console.error(id,err.message));
  const source=await readFile('public/teardowns/'+file,'utf8');
  const hook='e.scene.add(n.root);';
  if(!source.includes(hook))throw Error(file);
  const end=source.lastIndexOf('.updateSun(');
  const fn=source.slice(source.lastIndexOf('let ',end),end).split('=')[1].split('(')[0];
  if(!/^[a-zA-Z_$]+$/.test(fn))throw Error(file);
  const freeze=`const state=${fn}(11.5,{ventOverride:0,blanketOverride:1,shadeOverride:0,coolOverride:0,pvLoadOverride:0,dripOverride:0,ledOverride:0,mistOverride:0,fogOverride:0,boomOverride:0,heatOverride:0,inflateOverride:1,poolOverride:0});
    n.update({phys:state,mode:'solid',visibleSubs:{},timeSec:0,dt:1/30});window.structure=n;return;`;
  await page.setContent(source.replace(hook,()=>hook+freeze));
  await page.waitForFunction(()=>!!window.structure,null,{timeout:4500});
  const data=await page.evaluate(()=>{
    const {root,groups}=window.structure;
    root.updateMatrixWorld(true);
    const shapes=[],parts={},lookup=new Map();
    const round=n=>Math.round(n*100000)/100000;
    for(const [name,group] of Object.entries(groups)){
      const batches=parts[name]=[];
      group.traverse(o=>{
        if(!o.isMesh||!o.visible||!o.material||o.material.opacity<.045)return;
        for(let par=o.parent;par&&par!==group;par=par.parent)if(!par.visible)return;
        const g=o.geometry,m=Array.isArray(o.material)?o.material[0]:o.material;
        if(!g.attributes.position||!m.color)return;
        if(!lookup.has(g)){
          lookup.set(g,shapes.length);
          shapes.push([Array.from(g.attributes.position.array,round),g.index?Array.from(g.index.array):null]);
        }
        const matrices=[],mat=o.matrixWorld.clone();
        if(o.isInstancedMesh){
          for(let i=0;i<o.count;i++){
            o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld);
            matrices.push(mat.elements.map(round));
          }
        }else matrices.push(mat.elements.map(round));
        if(matrices.length)batches.push([lookup.get(g),m.color.getHex(),round(m.opacity),matrices]);
      });
    }
    return {shapes,parts};
  });
  const geo=data.shapes.map(([v])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeBoundingBox();return g});
  let count=0;
  for(const [name,batches] of Object.entries(data.parts)){
    const bounds=new THREE.Box3();
    for(const [shape,,,matrices] of batches)for(const m of matrices){
      bounds.union(geo[shape].boundingBox.clone().applyMatrix4(new THREE.Matrix4().fromArray(m)));
      count++;
    }
    console.log(id,name,batches.length,[...bounds.min.toArray(),...bounds.max.toArray()].map(x=>Math.round(x*10)/10).join(' '));
  }
  data.plants=await greenhousePlants(id);
  const bytes=gzipSync(JSON.stringify(data),{level:9});
  console.log(id,'objects',count,'bytes',bytes.length);
  await writeFile(out+'/'+id+'.json.gz',bytes);
  await page.close();
 }
}finally{await browser.close()}
