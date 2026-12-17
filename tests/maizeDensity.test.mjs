import test from 'node:test';
import assert from 'node:assert/strict';
import {rows,peak,difference,evidence,exportRows} from '../src/school/maizeDensity.js';

// agridat/data/carmer.density.txt, WF9xC103. Cross-checked against the
// Rdatasets csv, records 5–8. The data table reports pounds per hill.
test('one hybrid and four harvest totals, converted before rounding',()=>{
 assert.deepEqual(rows.map(r=>[r.count,r.pounds,r.total,r.each]),[
   [2,1.356,615,308],[4,2.03,921,230],[6,1.878,852,142],[8,1.804,818,102]
 ]);
 assert.equal(peak('total').letter,'B');
 assert.equal(peak('each').letter,'A');
 assert.match(difference('total',0,1),/多了 306/);
 assert.match(difference('each',0,1),/少了 78/);
 assert.match(difference('total',1,0),/少了 306/);
 assert.match(evidence(0,1),/1963.*WF9×C103.*每穴产量.*平均每株产量.*agridat/);
 assert.equal(evidence(0,0),'');
});
test('downloaded harvest values keep the original units, provenance and calculation',()=>{
 const [head,...lines]=exportRows();
 assert.equal(lines.length,4);
 for(const row of lines){
  assert.equal(row.length,head.length);assert.equal(row[1],'WF9xC103');
  assert.equal(Math.round(+row[4]*row[7]/row[3]),row[6]);
  assert.match(row[8],/agridat.*carmer.density.txt/);
  assert.match(row[10],/10.2134\/agronj1965/);
  assert.match(row[11],/nist.gov/);
 }
});
