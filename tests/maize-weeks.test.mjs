import {test} from 'node:test';
import assert from 'node:assert/strict';
import {series,windows,sample,change,record,exportHistory} from '../src/school/maizeWeeks.js';
test('all 52 maize observations occur within their labelled calendar week',()=>{
 const [head,...exported]=exportHistory();
 assert.equal(windows.length,13);
 assert.equal(windows[0],'06/04 – 06/10');
 assert.equal(windows.at(-1),'08/27 – 09/02');
 assert.equal(exported.length,52);
 assert.equal(new Set(exported.map(r=>r[7])).size,52);
 for(const [i,{year,points}] of series.entries()){
   assert.equal(points.length,13);assert.equal(year,1875+i);
   points.forEach((p,j)=>{
     assert.equal(Math.floor(p.day/7),j);
     assert(p.cm>0&&p.cm<=200);
     assert.equal(p,sample(i,j));
     const row=exported[i*13+j];
     assert.equal(row.length,head.length);
     assert.deepEqual(row.slice(2,8),[windows[j],p.date,p.cm,p.tassel??'',p.grain??'',p.row]);
     if(j>0)assert.equal(p.row,points[j-1].row+1);
   });
 }
});
test('declines, unequal sampling intervals and missing flower data survive export',()=>{
 assert.match(change(1,4),/06\/28 至 07\/05.*47.5 到 30.*减少 17.5/);
 assert.match(record(1,4),/118、119/);
 assert.match(change(0,2),/相隔 8 天/);
 assert.match(change(2,0),/第一周/);
 assert.equal(sample(0,10).tassel,null);assert.equal(sample(0,10).grain,1.936);
 assert.equal(sample(3,8).tassel,3.104);assert.equal(sample(3,8).grain,null);
});
