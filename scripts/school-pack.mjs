// Use a new or previously generated output directory. The three pages link by relative name.
import {packWheat} from './wheat-pack.mjs';
import {atlasImages,copyAssets} from './published-assets.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const out=process.argv[2];
if(!out)throw Error('Pass the classroom output directory as the first argument.');
await mkdir(out,{recursive:true});
const compact=process.argv.includes('--compact');
if(compact){
 const assets=join(out,'atlas');
 await copyAssets('public',out,atlasImages);
 const base64=(await packWheat()).toString('base64');
 await writeFile(join(assets,'wheat-data.js'),'globalThis.digitalFarmWheat='+JSON.stringify(base64)+';');
}
for(const [page,file] of [['school','School'],['facility','Facilities'],['atlas','Atlas']]){
 execFileSync(process.execPath,['scripts/'+page+'-offline.mjs',join(out,file+'.html'),...(compact?['--compact']:[])],{stdio:'inherit'});
}
