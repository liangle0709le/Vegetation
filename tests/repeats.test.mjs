import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankDesign,initialFields,conditions} from '../src/school/design.js';
import {drawTreatments,pairsOf,compareGroups,compareTrial} from '../src/school/repeats.js';
import {attach,outdated} from '../src/school/labRecords.js';
import {benches,totals} from '../src/school/bloomData.js';

const plan=blankDesign('tomato');
plan.confirmed=true;plan.values.light=['4','4.00','8','08'];
const record=(day,values)=>({day,fields:initialFields(plan).map((f,i)=>({...f,height:values[i]}))});

test('random assignment preserves both values and never replaces a third entry',()=>{
 for(const {key,values} of conditions){
  const p=blankDesign('tomato');p.target=key;
  const [a,b]=values||['0','2'];
  p.values[key]=[a,b,'',''];
  const allocations=new Set();
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)for(let k=0;k<2;k++){
    const random=[i/4,j/3,k/2];
    const row=drawTreatments(p,()=>random.shift());
    assert.deepEqual([...row].sort(),[a,a,b,b].sort());
    allocations.add(row.join(','));
  }
  assert.equal(allocations.size,6);
  assert.deepEqual(p.values[key],[a,b,'','']);
  p.values[key][2]=a;assert.equal(drawTreatments(p),null);
 }
 for(const a of ['25','-3','1.00','','NaN']){
  const p=blankDesign('tomato');p.values.light=[a,'1','',''];assert.equal(drawTreatments(p),null);
 }
 assert.equal(pairsOf([1,2,3,3]),null);
 assert.equal(pairsOf([1,2,1,1]),null);
});

test('same-day comparison uses both marked plants, shows a counterexample and preserves precision',()=>{
 const row=record('2025-01-01',[8,16,13,13]);
 const r=compareTrial(plan,[row],'height');
 assert.deepEqual(r.groups.map(g=>g.mean),[12,13]);
 assert.match(r.summary,/8小时组.*4小时组.*1 厘米/);
 assert.match(r.example,/小于 B（16）/);
 row.fields[0].height='';
 const missing=compareTrial(plan,[row],'height');
 assert.match(missing.problem,/A 田缺测/);assert(!missing.source&&!missing.summary);
 assert.equal(missing.groups[0].mean,null);
 assert.equal(missing.groups[0].count,1);
 const precision=compareGroups(['a','b','b','a'],[0,0.01,0,0],'厘米');
 assert.equal(precision.gap,0.005);
 assert.equal(compareGroups(['a','b','b','a'],[0,0,0,0],'片').gap,0);
});

test('group gain requires all four endpoints and stable conditions, citations follow only relevant values',()=>{
 const logs=[record('2025-02-01',[0,6,2,3]),record('2025-02-02',[null,7,2,3]),record('2025-02-03',[1,4,4,4])];
 const r=compareTrial(plan,logs,'height');
 assert.deepEqual(r.groups.map(g=>g.mean),[-.5,1.5]);
 assert.match(r.summary,/中途有缺测/);
 const d={id:'trial',config:{logs},evidence:[]};attach(d,r.summary,r.source);
 logs[0].fields[1].leaves=3;assert(!outdated(d,0));
 logs[1].fields[1].height=2;assert(!outdated(d,0));
 logs[2].fields[3].height='';assert(outdated(d,0));
 assert.match(compareTrial(plan,logs,'height').problem,/D 田缺测/);
 logs[1].fields[3].condition='changed';
 assert.match(compareTrial(plan,logs,'height').problem,/与方案不一致/);
});

test('two benches per treatment reproduce the eight source records without adding independent units',()=>{
 const means=benches.map(b=>b.plants.reduce((s,p)=>s+p.day,0)/b.plants.length);
 const r=compareGroups(benches.map(b=>b.group),means,'天');
 assert.deepEqual(means,[75.5,98,92.5,122]);
 assert.deepEqual(r.groups.map(g=>g.mean),totals(136).map(g=>g.mean));
 assert.equal(r.gap,20.5);
});

test('replacing a plant permits same-day comparisons but not pooled gains across replacements',()=>{
 const span=[record('2026-01-01',[1,2,3,4]),record('2026-01-02',[1,2,3,4])];
 span[1].fields[1].plantTag='1';
 assert.match(compareTrial(plan,span,'height').problem,/换过植株/);
 assert.match(compareTrial(plan,span.slice(1),'height').summary,/新株 1 号/);
});

const waterPlan=blankDesign('bean');
waterPlan.confirmed=true;waterPlan.target='water';waterPlan.values.water=['40','20','40','20'];
const irrigated=(day,volumes)=>({day,fields:initialFields(waterPlan).map((f,i)=>({...f,height:i+1,poured:volumes[i]}))});
test('water groups preserve assignment, exact half cents and the measurement boundary',()=>{
 const logs=[irrigated('2024-02-28',[0,30,5.01,20]),irrigated('2024-02-29',[20,30,10,20]),irrigated('2024-03-01',[200,0,200,0])];
 const r=compareTrial(waterPlan,logs,'height');
 assert.deepEqual(r.supply.pairs.map(g=>g.mean),[17.505,50]);
 assert.match(r.summary,/共 2 天.*A 田实浇 20.*C 田实浇 15.01.*实际浇得更少/);
 const d={id:'trial',config:{logs},evidence:[]};attach(d,r.summary,r.source);
 logs[2].fields[3].poured=33;assert(!outdated(d,0));
 logs[1].fields[3].poured=0;assert(outdated(d,0));
 const today=compareTrial(waterPlan,logs.slice(-1),'height');
 assert(!today.supply);assert.match(today.summary,/测量后才浇水/);
});
test('missing watering is distinct from zero, equality and overlap',()=>{
 const a=irrigated('2026-02-01',[0,20,40,20]),b=irrigated('2026-02-02',[0,0,0,0]);
 const compare=()=>compareTrial(waterPlan,[a,b],'height').supply;
 assert.match(compare().note,/均值相同/);
 a.fields[2].poured=50;assert.match(compare().note,/单株/);
 a.fields[0].poured=30;assert.match(compare().note,/两株.*更高/);
 a.fields[1].poured='';assert.deepEqual(compare().pairs.map(g=>g.mean),[40,null]);
 assert.match(compare().text,/B 田缺 1 天.*暂不比较/);
 b.day='2026-02-03';assert.deepEqual(compare().pairs.map(g=>g.mean),[null,null]);
});
