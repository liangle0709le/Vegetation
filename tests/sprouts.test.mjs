import test from 'node:test';
import assert from 'node:assert/strict';
import {seedIds} from '../src/school/seedData.js';
import {sign,newDiary,visit,age,dayAt,dateOK,issue,timeline,sproutEvidence,diaryReport} from '../src/school/sproutData.js';
import {attach,archived,outdated,sproutSource,reportText} from '../src/school/labRecords.js';
import {csvText} from '../src/download.js';

const make=()=>({...newDiary(),sown:'2024-02-27'});
function sample(c,n,a='',b=''){
 const day=dayAt(c.sown,n);
 assert(!visit(c,day));
 const log=c.logs.find(r=>r.day===day);
 log.fields[0].seen=a;log.fields[1].seen=b;
 return log;
}
test('the diary copies comparison choices but never a reference day, measured reading or unknown crop',()=>{
 const config={id:'cucumber',temps:[40,10,5,20],day:3};
 const diary=newDiary({config});diary.temps[0]=25;
 assert.equal(config.temps[0],40);
 assert.equal(diary.day,'');assert.equal(diary.id,'cucumber');assert.deepEqual(diary.logs,[]);
 assert.equal(newDiary({config:{...config,id:'pineapple'}}).id,'tomato');
 for(const id of seedIds){
   const s=sign(id);
   assert(s.cite.includes('BBCH 09'));assert(s.url.endsWith('#page='+s.cite.match(/第 (\d+)/)[1]));
   assert(s.feature.includes(id==='maize'?'胚芽鞘':id==='pea'?'幼芽':'子叶'));
 }
});
test('dates count elapsed calendar days across February, reject invalid visits, and sort revisions',()=>{
 const c=make();
 assert.equal(dateOK('2026-02-29'),false);
 assert.equal(dateOK('0000-01-01'),false);
 assert(visit(c,'2024-02-26'));
 assert.equal(dayAt(c.sown,3),'2024-03-01');
 assert.equal(age('2023-12-31','2024-01-01'),1);
 sample(c,6,'yes');sample(c,2,'no');
 visit(c,'2024-03-04');
 assert.equal(c.logs.length,2);
 assert.equal(c.logs.at(-1).fields[0].seen,'yes');
 const r=timeline(c);
 assert.match(r.fields[0].summary,/第 2 天 未见，第 6 天 首次见到/);
 assert.equal(r.fields[0].index,0);
 c.day=dayAt(c.sown,4);
 assert.equal(timeline(c).fields[0].missing,true);
 assert.equal(timeline(c).fields[0].first,undefined);
 assert.equal(timeline(c).fields[0].index,-1);
});
test('observations with overlapping intervals cannot rank emergence, even when one is seen first',()=>{
 const c=make();
 sample(c,3,'no');sample(c,4,'unsure','no');sample(c,5,'','yes');sample(c,6,'yes','');
 assert.match(timeline(c).conclusion,/无法确定/);
 assert(timeline(c).fields[1].missing);
 assert(timeline(c).fields[2].missing);
 assert.equal(timeline(c).fields[2].summary,'未观察');
 assert.equal(timeline(c).fields[1].index,-1);
 c.logs[2].fields[0].seen='no';
 assert.match(timeline(c).conclusion,/无法确定/);
 c.logs[3].fields[0].seen='no';
 assert.match(timeline(c).conclusion,/支持 B 田/);
 c.pair=[2,3];assert(!timeline(c).complete);
});
test('invalid soil readings and backwards checks are flagged, while a real zero stays distinct from missing',()=>{
 const c=make();
 const a=sample(c,1,'yes','no'),b=sample(c,2,'no','yes');
 assert.match(issue(c),/此前已见/);b.fields[0].seen='unsure';
 a.fields[0].temp='0';a.fields[1].temp='-1.5';assert.equal(issue(c),'');
 a.fields[2].temp='=10';assert.match(issue(c),/C 田/);a.fields[2].temp='';
 c.same='=SUM(A1)';const report=diaryReport(c);
 assert.equal(report.csv[1][4],0);
 assert.equal(report.csv[2][4],-1.5);
 assert.equal(report.csv[3][4],'');
 assert.equal(report.csv[3][3],'未观察');
 assert(csvText(report.csv).includes("'=SUM(A1)"));
 assert.equal(report.csv.length,9);
});
test('revising a cited pair invalidates the evidence but preserves a frozen archive',()=>{
 const c=make(),d={id:'sprouts',config:c,evidence:[]};
 sample(c,1,'no','no');const last=sample(c,4,'yes','no');last.fields[0].temp='22.75';
 attach(d,sproutEvidence(c),sproutSource(c));
 const record=archived(d,'2024-03-04',diaryReport(c)),text=reportText(record);
 assert.match(text,/22.75/);
 assert(!outdated(d,0));
 sample(c,7,'yes','yes');assert(!outdated(d,0));
 c.pair=[1,2];last.fields[2].temp='21';assert(!outdated(d,0));
 last.fields[0].seen='no';assert(outdated(d,0));
 last.fields[0].seen='yes';assert(!outdated(d,0));
 c.temps[0]=30;assert(outdated(d,0));c.temps[0]=15;
 c.logs.splice(1,1);assert(outdated(d,0));
 assert.equal(reportText(record),text);
});
