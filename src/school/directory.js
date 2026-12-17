import {by,mount} from './common.js';
import {groups,catalog} from './topics.js';

import {tags} from './searchTags.js';

export function directory(){
 mount('roots',`<section class="outing compare">
 <div><h1>专题对照</h1>
 <p>玉米每年都长得一样高吗？</p>
 <ol><li>猜一猜</li><li>拖动滑块</li><li>比株高</li></ol>
 <a class="startHere" href="#history">先比一比玉米 →</a></div></section>
 <div class="shelf"><h2>选个问题</h2>
 <div class="topicSearch"><input id="topicQuery" type="search" maxlength="40" aria-label="查找专题" placeholder="搜作物或问题，如玉米、播种">
 <button id="resetQuery">清空</button></div></div>
 <p id="topicCount" role="status"></p>${catalog(true)}`,'专题对照');
 const query=by('topicQuery'),sections=document.querySelectorAll('.topics section');
 function filter(){
   const words=query.value.trim().split(/\s+/);
   let count=0;
   sections.forEach((section,i)=>{
     const [group,rows]=groups[i];
     section.querySelectorAll('a').forEach((a,j)=>{
       const text=[group,...rows[j].slice(1),tags[rows[j][0]]||''].join(' ');
       a.hidden=!words.every(word=>text.includes(word));
       if(!a.hidden)count++;
     });
     section.hidden=!section.querySelector('a:not([hidden])');
   });
   by('topicCount').textContent=count?`${count} 个专题`:'没找到。点“清空”重新选，或试试“玉米”。';
   by('resetQuery').disabled=!query.value;
 }
 query.value=history.state?.topicQuery||'';
 query.oninput=()=>{
   filter();
   history.replaceState({...history.state,topicQuery:query.value,originLink:null},'');
 };
 by('resetQuery').onclick=()=>{query.value='';query.oninput();query.focus()};
 filter();
}
