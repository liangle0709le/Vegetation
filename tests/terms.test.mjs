import assert from 'node:assert/strict';
import test from 'node:test';
import {names,fields,season,period,observation,date} from '../src/atlas/almanac.js';
import {schedules} from '../src/atlas/stages.js';

test('each term covers a continuous civil-date interval with a valid atlas link',()=>{
  assert.equal(new Set(names).size,24);
  for (const field of fields) {
    const cal=season(field);
    let cursor=cal.bounds[0];
    const events=[];
    names.forEach((name,i)=>{
      const page=period(cal,i);
      assert.equal(page.start,cursor);
      assert.ok(page.end-page.start>=13&&page.end-page.start<=16);
      cursor=page.end+1;
      for(const step of page.here){
        assert.ok(step.when>=page.start&&step.when<=page.end);
        events.push(step.when);
      }
      const [key]=observation(page,i);
      assert.ok(schedules[page.crop].stages.some(stage=>stage.key===key));
      assert.ok(!/NaN|undefined/.test(page.text));
    });
    assert.deepEqual(events,cal.events.slice(0,4));
    assert.equal(date(cursor,true),(field.year+1)+'年2月4日');
  }
});
test('wheat sowing moves between terms at Luancheng, while both maize sowings follow harvest by two days',()=>{
  const [a,b]=fields.map(season);
  for (const c of [a,b]){
    assert.equal(c.events[1]-c.events[0],2);
    assert.deepEqual(period(c,8).here.map(s=>s.label),['收小麦','播玉米']);
  }
  assert.equal(names[a.steps[3].term],'秋分');
  assert.equal(names[b.steps[3].term],'寒露');
  assert.equal(date(period(a,21).end,true),'2012年1月5日');
});
test('Yangzhong rice is transplanted, not directly seeded, after wheat',()=>{
  const c=season(fields[2]);
  assert.equal(c.events[1]-c.events[0],12);
  assert.deepEqual(c.steps.map(s=>names[s.term]),['小满','芒种','立冬','小雪']);
  assert.equal(period(c,8).title,'插秧');
  assert.equal(period(c,8).crop,'rice');
});
