// Use a new or previously generated output directory. The four pages link by relative name.
import {packWheat} from './wheat-pack.mjs';
import {gzipSync} from 'node:zlib';
import {atlasImages,copyAssets} from './published-assets.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const out=process.argv[2];
if(!out)throw Error('Pass the classroom output directory as the first argument.');
await mkdir(out,{recursive:true});
const compact=process.argv.includes('--compact');
execFileSync(process.execPath,['scripts/lesson-tables.mjs',out],{stdio:'inherit'});
if(compact){
 const assets=join(out,'atlas');
 await copyAssets('public',out,atlasImages);
 const marker=gzipSync(await readFile('public/atlas/crowds/wheat-full.glb')).toString('base64');
 await writeFile(join(assets,'wheat-marker.js'),'globalThis.digitalFarmWheatMarker='+JSON.stringify(marker)+';');
 const base64=(await packWheat()).toString('base64');
 await writeFile(join(assets,'wheat-data.js'),'globalThis.digitalFarmWheat='+JSON.stringify(base64)+';');
}
for(const [page,file] of [['school','School'],['terms','Terms'],['facility','Facilities'],['atlas','Atlas']]){
 execFileSync(process.execPath,['scripts/'+page+'-offline.mjs',join(out,file+'.html'),...(compact?['--compact']:[])],{stdio:'inherit'});
}
if(process.argv.includes('--pdf')){
 const {chromium}=await import('playwright');
 const {pathToFileURL}=await import('node:url');
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined});
 try{
   const page=await browser.newPage();
   await page.goto(pathToFileURL(join(out,'School.html')).href+'#sheets');
   await page.waitForSelector('.sheet');
   await page.emulateMedia({media:'print'});
   await page.pdf({path:join(out,'School-workbook.pdf'),preferCSSPageSize:true,printBackground:true,tagged:true});
 }finally{await browser.close()}
 execFileSync(process.execPath,['scripts/phenology-sheet.mjs',out],{stdio:'inherit'});
}
