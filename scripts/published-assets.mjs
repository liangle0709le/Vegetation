// Only these student-facing assets are copied. Separate audit material,
// unrelated models and developer screenshots never enter the delivery list.
import {createHash} from 'node:crypto';
import {readFile,copyFile,mkdir,stat} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {schedules} from '../src/atlas/stages.js';
import {criterion} from '../src/atlas/criteria.js';
import {groups} from '../src/atlas/directory.js';

import {additions} from '../src/atlas/galleryData.js';
export const photos=[...groups.flat(),...Object.keys(additions)].filter(id=>id!=='wheat').map(id=>'atlas/photos/'+id+'.webp');
export const atlasImages=['atlas/field.jpg','atlas/wheat.png',...photos];
const names=(prefix,ids,suffix)=>ids.split(' ').map(id=>prefix+id+suffix);
const staticFiles=[
 'favicon.svg',...atlasImages,'atlas/crowds/manifest.json',
 ...names('facilities/','geodesic-dome glass multispan-film pc-sheet photovoltaic plastic-arch sawtooth solar shade-net low-tunnel drip raised-bed tomato-cage wick-pot','.json.gz'),
 ...names('draco/','draco_decoder.js draco_decoder.wasm draco_wasm_wrapper.js',''),
 ...names('models/props/','moon sun weather_station wooden_sign','.glb'),
 ...names('models/terrain/','farmland_base sky_dome village_backdrop','.glb'),
 ...names('models/terrain/plots/plot_','dryland geodesic_dome_greenhouse glass_greenhouse greenhouse mulch multispan_film_greenhouse paddy pc_sheet_greenhouse photovoltaic_greenhouse sawtooth_greenhouse solar_greenhouse','.glb'),
 ...names('models/insects/','aphid bee butterfly caterpillar cicada dragonfly firefly ladybug locust longhorn mantis moth rhinobeetle spider stagbeetle','.glb'),
 'textures/canopy_boughs.webp',
 ...['color','normal'].flatMap(k=>names('textures/','bark grass gravel leaves plaster roof soil stone wood','_'+k+'.jpg'))
];

export function fieldAssets(manifest,digest){
 if(manifest.digest!==digest)throw Error('Atlas changed. Run npm run models:crowds');
 const paths=[];
 for(const id of groups.flat())for(const [phase,s] of schedules[id].stages.entries()){
   const file=id+'-'+s.key+'.glb',m=manifest.entries[file];
   if(!m||m.id!==id||m.key!==s.key||m.label!==s.label||m.phase!==phase||
       m.reference!==criterion(id,phase).url||!Number.isSafeInteger(m.bytes)||m.bytes<=0)
     throw Error('Stage, source or size mismatch: '+file);
   paths.push('atlas/crowds/'+file);
 }
 if(new Set(paths).size!==paths.length||paths.length!==Object.keys(manifest.entries).length)
   throw Error('Unexpected or duplicate crowd model');
 return paths;
}

export async function webAssets(root){
 const digest=createHash('sha256');
 for(const file of ['src/atlas/plants.js','src/atlas/fieldShape.js','src/atlas/stages.js','src/atlas/criteria.js','public/atlas/wheat.glb.gz','scripts/crowd-models.mjs']){
   const data=await readFile(join(root,file));
   digest.update(file.endsWith('.gz')?data:data.toString().replaceAll('\r\n','\n'));
 }
 const source=join(root,'public');
 const manifest=JSON.parse(await readFile(join(source,'atlas/crowds/manifest.json'),'utf8'));
 const paths=fieldAssets(manifest,digest.digest('hex'));
 await Promise.all(paths.map(async file=>{
   const info=await stat(join(source,file));
   if(info.size!==manifest.entries[file.split('/').at(-1)].bytes)throw Error('Unexpected model length: '+file);
 }));
 return [...staticFiles,...paths];
}
export async function copyAssets(source,dest,files){
 for(const dir of new Set(files.map(dirname)))await mkdir(join(dest,dir),{recursive:true});
 for(const file of files)await copyFile(join(source,file),join(dest,file));
}

export function checkPublishedFiles(files,assets){
 const allowed=new Set([...assets,'index.html','classic.html','atlas.html','terms.html','facilities.html',
    'atlas/wheat.glb.gz','atlas/wheat-field.glb.gz']);
 const extra=files.map(f=>f.replaceAll('\\','/')).filter(f=>!allowed.has(f)&&!/^assets\/(?:island|toys|study|notebook|cereals)-[\w-]{8}\.webp$/.test(f)&&!/^assets\/[^/]+\.(?:js|css)$/.test(f));
 if(extra.length)throw Error('Unexpected student assets: '+extra.join(', '));
}

export function checkClassTables(files,tableKeys){
 const allowed=new Set(tableKeys.map(k=>k+'.csv'));
 const extra=files.filter(f=>/\.csv$/i.test(f)&&!allowed.has(f));
 if(extra.length)throw Error('Unexpected CSV in classroom output. Build in a clean directory: '+extra.join(', '));
}
