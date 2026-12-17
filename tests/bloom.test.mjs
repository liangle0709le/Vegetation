import test from 'node:test';
import assert from 'node:assert/strict';
import {benches,countAt,events,totals,bloomEvidence,bloomRows} from '../src/school/bloomData.js';
import {floweringExample} from '../src/school/daylight.js';
import {criterion} from '../src/atlas/criteria.js';

test('Monty-028DH, two benches per treatment, direct means and exception',()=>{
 assert.deepEqual(benches.map(b=>b.key),['LD1','LD2','SD1','SD2']);
 assert.deepEqual(events,[66,81,85,94,102,104,108,136]);
 assert.deepEqual(totals(81).map(g=>g.mean),[86.75,107.25]);
 assert.deepEqual(countAt(81),[1,0,1,0]);
 assert.match(bloomEvidence(81,false),/延长日照组有 1 株.*自然日照组有 1 株/);
 assert.match(bloomEvidence(136,true),/20.5 天/);
 assert.equal(floweringExample('rapeseed').response,'long');
 assert.equal(criterion('rapeseed',3).key,'flower');
});
test('first flowering is cumulative, never creates new observations between samples',()=>{
 const rows=bloomRows().slice(1);
 assert.equal(new Set(rows.map(r=>r[6])).size,8);
 assert.deepEqual(rows.map(r=>r[6]),[204,98,291,349,550,418,689,791]);
 for(let d=65;d<=136;d++){
  assert.deepEqual(countAt(d),[...'ABCD'].map(l=>rows.filter(r=>r[0]===l&&r[5]<=d).length));
  assert.equal(countAt(d).reduce((a,b)=>a+b),events.filter(x=>x<=d).length);
 }
});
