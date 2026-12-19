import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import {CROP_METADATA} from '../src/school/fieldPlan.js';
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const result = await build({
  stdin: {
    contents: "export * as gallery from './gallery.js'; export * from './plantTasks.js'; export * from './plantHunt.js'; export * from './criteria.js'; export * from './catalog.js'; export * from './plants.js'; export * from './stages.js';",
    resolveDir: fileURLToPath(new URL('../src/atlas/', import.meta.url)),
  },
  platform: 'node', bundle: true, format: 'esm', write: false,
});
const { gallery, plantTasks, taskRows, criterion, crops, groups, specimen, framePart, schedules, stageSource } = await import('data:text/javascript;base64,' +
  Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids = groups.flat().filter(id => id !== 'wheat');

test('atlas directory, image files, representative varieties and attribution agree', async () => {
  assert.equal(groups.length, 4);
  assert.deepEqual([...groups.flat()].sort(), Object.keys(crops).sort());
  assert.equal(groups.flat().length, 40);
  assert.deepEqual(Object.keys(CROP_METADATA).sort(),[...groups.flat()].sort());
  for(const id of groups.flat())assert.equal(CROP_METADATA[id].label,crops[id].name);
  for (const id of ids) {
    const {source, cultivar, intro, shape, habit, question} = crops[id];
    for (const url of [source.src, source.doc, source.link, cultivar.url]) {
      assert.equal(new URL(url).protocol, 'https:', id);
    }
    assert(source.license && source.title && cultivar.name && intro && shape && habit && question, id);
    await access(new URL('../public/atlas/photos/' + id + '.webp', import.meta.url));
  }
});

test('each crop has a cited, navigable sequence with pickable anatomy at every stage', () => {
  assert.deepEqual(Object.keys(schedules).sort(), Object.keys(crops).sort());
  let total = 0;
  for(const id of groups.flat()){
    const {initial, stages} = schedules[id];
    assert.equal(new URL(stageSource(id)[0]).protocol, 'https:');
    assert.equal(stages[initial].key, 'full');
    assert(stages.length >= 4 && stages.length <= 7);
    assert.equal(new Set(stages.map(s => s.label)).size, stages.length);
    for (const [index, {key, label, note}] of stages.entries()){
      total++;
      const tag = id + '/' + label;
      assert(label && note, tag);
      if(id === 'wheat' && key === 'full') continue; // Blender asset, tested in browser.
      const {meshes, parts, overview} = specimen(id,index);
      assert(overview.at.every(Number.isFinite) && overview.span > 0, tag);
      assert(meshes.length >= 2, tag);
      if(['sprout','leaf','bud','tillers','stem','head'].includes(key)){
        for(const name of ['果实','荚果','籽粒','花药','瘦果','棉纤维','麦粒'])
          assert(!parts[name], tag + ' premature ' + name);
      }
      if(id==='potato'&&key==='runner'){
        const pose=framePart(meshes,'匍匐茎');
        const box=meshes.find(m=>m.name==='匍匐茎').geometry.boundingBox;
        assert(pose.width>=box.max.x-box.min.x);
      }
      if(id==='poppy'&&['opening','full'].includes(key))assert(!parts['花萼'],tag);
      for(const [stop,part] of plantTasks[id]){
        if(stop!==key)continue;
        assert(parts[part]?.info&&meshes.some(m=>m.name===part),tag+' '+part);
      }
      if (id === 'peanut') {
        assert.equal('果针' in parts, ['peg','young','full'].includes(key));
        assert.equal('荚果' in parts, ['young','full'].includes(key));
      }
      if(id === 'potato') assert.equal('块茎' in parts, ['young','full'].includes(key));
      if(id === 'cotton') assert.equal('棉纤维' in parts, key === 'full');
      if(id === 'maize') assert.equal('花丝' in parts, ['flower','fill','full'].includes(key));
      if(id === 'wheat') {
        assert.equal('麦穗' in parts,index>=3);
        assert.equal('花药' in parts,key==='flower');
        assert.equal('麦粒' in parts,key==='fill');
      }
      for(const m of meshes){
        assert(parts[m.name].info, tag + '/' + m.name);
        assert(m.geometry.attributes.position.array.every(Number.isFinite), tag);
        const pose = framePart(meshes,m.name);
        assert(pose.at.every(Number.isFinite) && pose.span > 0,tag);
      }
      meshes.forEach(m=>{m.geometry.dispose();m.material.dispose()});
    }
  }
  assert.equal(total,224);
});

test('each plot phase links to the supporting page and mirrors its atlas sign',()=>{
 let count=0;
 for(const id of groups.flat()){
   schedules[id].stages.forEach((s,index)=>{
     const c=criterion(id,index);
     assert.equal(c.label,s.label);
     assert.equal(c.note,s.note);
     assert(c.code&&c.note&&c.ref);
     assert.equal(new URL(c.url).hash,'#page='+c.page);
     if(!c.general&&id!=='sorghum')assert(+c.page>=schedules[id].page&&+c.page<schedules[id].page+7);
     count++;
   });
 }
 assert.equal(count,224);
 assert.equal(criterion('peanut',3).code,'66');
 assert.equal(criterion('peanut',4).code,'71');
 assert(criterion('rose',3).general);
 assert(criterion('tomato',4).general);
 assert(!criterion('tomato',5).general);
 assert.equal(criterion('cucumber',5).code,'7');
 assert.equal(criterion('pumpkin',5).code,'8');
});

test('each observation points to a real stop, an identified organ and the matching stage source',()=>{
  const {plantTasks,crops,schedules,groups,criterion}=gallery;
  assert.deepEqual(Object.keys(plantTasks).sort(),Object.keys(crops).sort());
  const rows=taskRows().slice(1);
  assert.equal(rows.length,150);
  for(const id of groups.flat()){
    const tasks=plantTasks[id];
    assert.equal(new Set(tasks.map(r=>r[1])).size,3);
    let prev=-1;
    for(const [i,[key,part,q,hint]] of tasks.entries()){
      const idx=schedules[id].stages.findIndex(s=>s.key===key);
      assert(idx>=0&&idx>=prev,id);
      prev=idx;
      const s=criterion(id,idx),r=rows.shift();
      assert.deepEqual(r.slice(1,6),[crops[id].name,i+1,s.label,q,hint]);
      assert.equal(r[6],({awn:'麦芒',flag:'旗叶',sheath:'叶鞘'})[part]||part);
      assert.deepEqual(r.slice(7,10),[s.section,s.citation,s.url]);
      assert.equal(new URL(r[10]).protocol,'https:');
    }
  }
});

test('three cereals have crop-specific field criteria on the printed BBCH pages',()=>{
 const pages={wheat:[18,19,19,20,21,21,22],rice:[23,24,24,25,26,26,27],maize:[28,29,29,30,30,31]};
 for(const [id,list] of Object.entries(pages)){
   assert.equal(schedules[id].stages.length,list.length);
   list.forEach((p,i)=>{
     const s=criterion(id,i);
     assert.equal(+s.page,p);
     assert.match(s.check.codes,/^\d{2}(、\d{2})*$/);
     assert.ok(s.url.endsWith('#page='+p));
   });
 }
 assert.match(criterion('rice',3).check.text,/重叠/);
 assert.match(criterion('wheat',0).check.text,/胚芽鞘破土/);
 assert.match(criterion('maize',5).check.text,/黑层/);
 assert.match(criterion('sorghum',0).check.text,/幼苗/);
});

test('vegetable checks distinguish crop tables, borrowed sections, harvest and maturity',()=>{
 let n=0;
 for(const id of groups[3]){
   schedules[id].stages.forEach((s,i)=>{
     const ref=criterion(id,i);
     assert.match(ref.check.codes,/^\d{2}(、\d{2})*$/);
     assert.ok(ref.check.text.length>10,id);
     if(ref.general){
       assert.equal(s.key,'young');
       assert.equal(ref.page,'16');
       assert.equal(ref.check.codes,'69');
       assert.match(ref.check.text,/通用表/);
     }
     if(id==='bean'||id==='pumpkin'&&!ref.general){
       assert.match(ref.check.text,/借用/);assert.match(ref.citation,/借用/);
     }
     n++;
   });
 }
 assert.equal(n,53);
 for(const id of ['eggplant','cucumber']){
   const ref=criterion(id,5);
   assert.equal(ref.check.codes,'71');
   assert.match(ref.check.text,/种子/);
 }
 assert.equal(criterion('bean',1).check.codes,'12、13');
 assert.equal(criterion('pea',1).check.codes,'11');
 assert.equal(criterion('lettuce',3).check.codes,'41');
 assert.equal(criterion('radish',3).check.codes,'49');
});

test('fruit observation references distinguish group analogies from crop and general scales',()=>{
 const pages={
  apple:[73,74,75,75,75,76],peach:[77,78,79,79,79,80],citrus:[81,82,83,83,83,84],
  grape:[93,94,94,95,95,95],persimmon:[14,16,16,16,16,17],strawberry:[89,90,91,91,91,92]
 };
 const table={pear:'apple',cherry:'peach',plum:'peach',lemon:'citrus'};
 const borrowed={pear:'西洋梨',cherry:'酸樱桃',plum:'欧洲李'};
 let n=0;
 for(const id of groups[2]){
   for(const [i,p] of pages[table[id]||id].entries()){
     const ref=criterion(id,i);
     assert.equal(+ref.page,p);
     assert.equal(ref.general,id==='persimmon');
     assert.match(ref.check.codes,/^\d{2}(、\d{2})*$/);
     if(borrowed[id]){
       assert.ok(ref.check.text.includes(borrowed[id]));
       assert.match(ref.citation,/借用/);
     }
     n++;
   }
 }
 assert.equal(n,60);
 assert.equal(criterion('grape',2).check.codes,'60、65');
 assert.match(criterion('grape',2).check.text,/花冠脱落/);
 assert.equal(criterion('strawberry',3).check.codes,'71');
 assert.match(criterion('strawberry',3).check.text,/花托/);
 assert.doesNotMatch(criterion('apple',5).note,/果心/);
 assert.match(criterion('apple',5).check.text,/采摘.*食用/);
 assert.match(criterion('lemon',5).check.codes,/83/);
});

test('all 224 atlas stops carry a field check with the correct source family',async()=>{
 const {checkLabel}=await import('../src/atlas/fieldChecks.js');
 let count=0;
 for(const id of groups.flat()){
   for(const [i,s] of schedules[id].stages.entries()){
     const r=criterion(id,i);
     assert.ok(r.check?.text.length>10,id+'/'+s.key);
     const label=checkLabel(r);
     if(id==='sorghum'){
       assert.match(label,/^KSU C687/);
       assert.ok(!label.includes('BBCH'));
       assert.equal(r.page,'3');
       assert.equal(r.code,r.check.codes);
     }else{
       assert.match(label,/^(通用 )?BBCH [0-9]{2}(、[0-9]{2})*$/);
       if(groups[1].includes(id)){
         assert.ok(r.general&&label.startsWith('通用'));
         assert.equal(r.page,i<2?'14':'16');
       }
     }
     count++;
   }
 }
 assert.equal(count,224);
 assert.match(criterion('sorghum',5).check.text,/干重/);
 assert.match(criterion('peanut',3).check.text,/穿入土里/);
 assert.equal(criterion('peanut',4).check.codes,'71');
 assert.match(criterion('potato',2).check.text,/结薯前/);
 assert.match(criterion('sunflower',4).check.text,/中间一圈/);
 assert.match(criterion('rose',4).check.text,/一组花/);
});

test('observation-only plants have selectable, distinct stages and credited photos',async()=>{
 const extra=gallery.groups.flat().filter(id=>!crops[id]);
 assert.equal(extra.length,10);
 for(const id of extra){
  const {source}=gallery.crops[id];
  assert(source.author&&source.license&&source.link&&source.doc);
  await access('public/atlas/photos/'+id+'.webp');
  const {stages,initial}=gallery.schedules[id];
  assert.equal(initial,stages.length-1);
  const signatures=new Set();
  for(const [i,stage] of stages.entries()){
   const {parts,meshes}=specimen(id,i);
   assert.equal(stage.label,gallery.criterion(id,i).label);
   for(const [key,part] of gallery.plantTasks[id])if(key===stage.key)assert(parts[part]?.info);
   for(const m of meshes){
    assert(m.geometry.attributes.position.array.every(Number.isFinite));
    assert(framePart(meshes,m.name).span>0);
   }
   signatures.add(meshes.map(m=>[m.name,m.geometry.boundingBox.max.y]).join('|'));
  }
  assert.equal(signatures.size,stages.length,id);
 }
});
