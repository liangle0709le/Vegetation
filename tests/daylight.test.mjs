import test from 'node:test';
import assert from 'node:assert/strict';
import {floweringExample,daylightHint} from '../src/school/daylight.js';
import {schedules} from '../src/atlas/stages.js';

test('Dormancy and bud development are not flowering classifications',()=>{
 for(const id of ['apple','pear','peach']){
  assert.equal(floweringExample(id),null);
  const hint=daylightHint(id);
  assert.match(hint.note,/休眠/);
  assert.match(hint.sources[0][1],/^https:\/\/doi\.org\/10\./);
 }
});
test('Flowering examples are sourced, general prompts do not assign a response',()=>{
 for(const id of Object.keys(schedules)){
  const hint=daylightHint(id);
  assert.ok(hint.sources.length>0);
  for(const [title,url] of hint.sources){
   assert.match(title,/摘要|Duration|Ecology/);
   assert.match(url,/^https:\/\/(doi\.org|plantuse\.plantnet\.org|extension\.oregonstate\.edu)\//);
  }
  if(!floweringExample(id))assert.equal(hint.response,undefined);
 }
 assert.equal(floweringExample('apple'),null);
});
test('Do not promote variety-specific findings to a universal class or day threshold',()=>{
 for(const id of ['maize','cucumber']){
  const example=floweringExample(id);
  assert.equal(example.response,null);
  assert.ok(example.sources.length>1);
 }
 assert.match(floweringExample('strawberry').note,/季节性/);
 assert.match(floweringExample('cotton').note,/陆地棉/);
 for(const id of Object.keys(schedules))assert.doesNotMatch(daylightHint(id).note,/\d+\s*小时/);
});

test('Eggplant uses two floras for day neutrality and a separate bud study',()=>{
 const {response,note,sources}=floweringExample('eggplant');
 assert.equal(response,'neutral');
 assert.match(note,/通常.*日长不敏感.*弱光.*花芽形成和开花/);
 assert.deepEqual(sources.map(s=>s[1].split('/').pop()),['Solanum_melongena_(PROSEA)#Ecology','Solanum_melongena_(PROTA)#Ecology','ecb1963.13.141']);
});
