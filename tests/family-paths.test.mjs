import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {familyPath,pathHeader} from '../scripts/family-paths.mjs';
const db=JSON.parse(readFileSync(new URL('../scripts/family-paths.json',import.meta.url)));
const review=latin=>familyPath({latin,name:'旧称',family:'原科名'});
test('two taxonomies agree on 20 Latin families, retaining the other five for review',()=>{
 const rows=Object.keys(db).map(review);
 assert.equal(rows.length,25);
 assert.equal(rows.filter(r=>r.state==='科名修订有据').length,20);
 for(const r of rows){
  assert.equal(r.row.length,pathHeader.length);
  assert.equal(r.row[2],'原科名');
  if(r.state==='待核')assert.equal(r.row[9],'');
  else {assert.equal(r.row[5],r.row[9]);assert.equal(r.row[6],r.row[9]);assert.ok(r.row[9])}
 }
 assert.equal(review('Cicindela chinensis').row[9],'Carabidae');
 assert.equal(review('Hyphantria cunea').row[7],'Arctiinae');
 assert.match(review('Icerya purchasi').note,/Monophlebidae.*Margarodidae/);
 assert.match(review('Ricania sublimbata').note,/Ricanula sublimata 的异名/);
 assert.equal(review('Paranthrene regalis').state,'待核');
 assert.equal(review('Unknown'),null);
});
test('refuse mismatched records, ranks, ambiguous paths and broken accepted links',()=>{
 const latin='Ricania sublimbata';
 for(const change of [p=>p.col.match='FUZZY',p=>p.col.accepted.key='broken',p=>p.col.usage.rank='GENUS',
  p=>p.ena[0].scientificName='other',p=>p.ena[0].lineage+='; Braconidae;',p=>p.ena.push(p.ena[0]),
  p=>p.col.path.push({rank:'FAMILY',name:'Otheridae'}),p=>p.ena[0].lineage=p.ena[0].lineage.replace('Ricaniidae','Otheridae')]){
  const p=structuredClone(db[latin]);change(p);
  assert.equal(familyPath({latin},{[latin]:p}).state,'待核');
 }
});
