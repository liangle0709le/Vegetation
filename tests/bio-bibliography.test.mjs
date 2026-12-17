import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {bibliography,citationTrace,citationHeader} from '../scripts/bio-bibliography.mjs';
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
 export {ALL_REFERENCES} from './src/engine/agronomyData';
 export {INSECT_PESTS} from './src/engine/bio/insectsPests';
 export {INSECT_ECO} from './src/engine/bio/insectsEco';
 export {DISEASES} from './src/engine/bio/diseases';
`},bundle:true,write:false,format:'esm',platform:'node'});
const {ALL_REFERENCES:refs,INSECT_ECO,INSECT_PESTS,DISEASES}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const db=bibliography(refs);
test('historical titles, keys and URLs cannot drift under the date-stamped check',()=>{
 for(const attr of ['key','title','url']){
  const changed=refs.map(r=>r.id===18?{...r,[attr]:'edited'}:r);
  assert.throws(()=>bibliography(changed),/citation 18/);
 }
 assert.throws(()=>bibliography([...refs,refs.find(r=>r.id===20)]),/citation 20/);
 for(const citeKeys of [[],[99],[23,23]])assert.throws(()=>citationTrace(db,'生态动物',{key:'x',citeKeys}));
});
test('every legacy citation is traceable and no unreachable page is marked verified',()=>{
 const rows=[];
 for(const [type,data] of [['生态动物',INSECT_ECO],['害虫',INSECT_PESTS],['病害',DISEASES]]){
  for(const record of data){
   const links=citationTrace(db,type,record);
   assert.deepEqual(links.map(x=>x.row[3]),record.citeKeys);
   for(const {row} of links){
    assert.equal(row.length,citationHeader.length);
    assert.ok(row[10]);
    if(!row[7])assert.equal(row[8],'');
    rows.push(row);
   }
  }
 }
 assert.equal(new Set(rows.map(r=>r[0]+r[1])).size,354);
 assert.equal(rows.length,417);
 const mismatch=rows.filter(r=>r[9]==='旧题名未直接覆盖本条');
 assert.equal(mismatch.length,18);
 assert.equal(rows.filter(r=>r[6]==='数据库首页').length,25);
 assert.ok(mismatch.some(r=>r[1]==='pear-ring-rot'&&r[3]===18));
 assert.ok(!mismatch.some(r=>r[1]==='apple-ring-rot'));
 assert.equal(db.get(16).access,'访问返回 404');
 assert.equal(db.get(19).page,'苹果病虫害与防治');
 assert.match(db.get(7).checkedURL,/abstract/);
});
