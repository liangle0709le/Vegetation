import assert from 'node:assert/strict';
import test from 'node:test';
import {across,context,canopyRows,four,trial,leader,contrast,format,rates,evidence} from '../src/school/canopyData.js';
import {reviewPeak,wheatChecks,wheatScope} from '../scripts/canopy-review.mjs';

test('two seasons, three sites, five KN199 rates, two traits, three measurements with attribution',()=>{
 const [head,...rows]=canopyRows();
 assert.equal(rows.length,180);
 assert.equal(new Set(rows.map(r=>r[6]+':'+r[7])).size,180);
 for(const r of rows){
   assert.equal(r.length,head.length);
   assert.equal(r[2],'KN199');
   assert.equal(r[6],r[4].includes('指数')?2:4);
   assert.ok(Number.isFinite(r[8]));
   assert.match(r[7],/^[DEF]\d+$/);
   assert.match(r[12],/0260379\.s001$/);
   assert.match(r[13],/by\/4.0/);
 }
 assert.throws(()=>trial(2,0));assert.throws(()=>four(trial(0,0),1));
});
test('Xinle counterexample compares treatment means without pairing individual samples',()=>{
 const fields=four(trial(0,1),120);
 assert.deepEqual(fields.map(f=>f.means.map(format)),[['1.52','5659'],['2.48','6456'],['2.54','6633'],['2.66','6574']]);
 assert.equal(leader(fields,0),3);assert.equal(leader(fields,1),2);
 assert.match(contrast(fields[2],fields[3]),/高 0.12.*低 59/);
 assert.deepEqual(fields[2].samples[1],[6789,6678,6433]);
 assert.equal(Math.round(Math.max(...fields[3].samples[1])),6833);
 assert.equal(fields[2].first,'E11');assert.equal(fields[3].last,'E16');
 const choice={season:0,site:1,excluded:120,pair:[2,3],prediction:3};
 assert.match(evidence(choice),/2018–2019.*新乐.*N300.*N240.*显著/);
 assert.equal(evidence({...choice,pair:[0,0]}),'');
 assert.equal(evidence({...choice,prediction:-1}),'');
});
test('all 30 four-plot arrangements preserve original row order, sites and samples',()=>{
 for(const season of [0,1])for(const site of [0,1,2]){
  const all=trial(season,site);
  assert.deepEqual(all.map(f=>f.n),rates);
  for(const excluded of rates){
    const fields=four(all,excluded);
    assert.equal(fields.length,4);
    for(const f of fields){
      assert.notEqual(f.n,excluded);
      assert.ok(f.first.startsWith('DEF'[site]));
      for(const [m,values] of f.samples.entries()){
        assert.equal(values.length,3);
        assert.equal(f.means[m],(values[0]+values[1]+values[2])/3);
      }
    }
    for(const m of [0,1]){
      const winner=fields[leader(fields,m)].means[m];
      // No sole winner may be announced for a tie at classroom precision.
      assert.equal(fields.filter(f=>format(f.means[m],m)===format(winner,m)).length,1);
      assert.equal(winner,Math.max(...fields.map(f=>f.means[m])));
    }
  }
 }
});
test('one published observation at flowering cannot calibrate a season peak',()=>{
 const peak=reviewPeak('wheat',5.8);
 assert.match(peak.note,/5.8.*D41–D43.*6.46.*不能/);
 assert.match(peak.url,/fao.org.*0260379/);
 assert.doesNotMatch(reviewPeak('rice',6.5).note,/KN199/);
 assert.match(reviewPeak('maize',5.5).note,/图 8/);
});

test('Location comparisons preserve season, direction, rounding and paper scope',()=>{
 assert.deepEqual(across(0,240,300).map(r=>r.deltas),[[-0.03,-91],[0.12,-59],[0.03,-1]]);
 for(const s of [0,1])for(const a of rates)for(const b of rates){
   if(a===b){assert.throws(()=>across(s,a,b));continue}
   const forward=across(s,a,b),reverse=across(s,b,a);
   forward.forEach(({x,y,deltas},i)=>{
     assert.deepEqual(deltas,reverse[i].deltas.map(n=>-n));
     assert.equal(context(x,y).includes('论文'),Math.min(a,b)>=180);
   });
 }
});

test('Wheat evidence uses raw yields before converting area and keeps legacy values separate',()=>{
 const rows=wheatChecks({baseYield:520,maxLai:5.8},{baseYield:521});
 assert.equal(rows.length,31);
 assert.deepEqual(rows[1].slice(5,11),['3.17',5.8,'8388.89','559.26',520,521]);
 assert.match(wheatScope('maxLai').note,/1.52 至 6.46/);
 assert.match(wheatScope('baseYield').note,/13%.*kg.*不能标定/);
});
