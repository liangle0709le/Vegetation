import {savedLocally} from './notebook.js';

// Keep using the controls, journal and citations while the renderer downloads.
// Only the latest selected set of stages may be drawn once it arrives.
export function plotView(root,loading,{single=false}={}){
 const buttons=[...root.querySelectorAll('.beds button')];
 const all=root.querySelector('#allFarm');
 const message=root.querySelector('#plotLoad');
 const retry=root.querySelector('#retryLesson');
 let actual,disposed=false,failed=false,latest=[],focus=-1;
 function pending(wait){
   root.classList.toggle('pendingBeds',wait);
   root.querySelector('.beds').setAttribute('aria-busy',String(wait&&!failed));
   for(const b of buttons)b.disabled=wait;
   all.disabled=wait;
   message.hidden=!wait;
   retry.hidden=!failed;
 }
 pending(true);
 retry.onclick=()=>{
   if(savedLocally()||confirm('重新加载会丢失没有保存的记录。请先下载需要的内容。确定继续吗？'))location.reload();
 };
 // Keep the live import: a late renderer may still display the latest choices.
 const slow=setTimeout(()=>{
   if(disposed||!root.isConnected)return;
   message.textContent='模型加载较慢，可继续操作或重新加载。';
   retry.hidden=false;
 },12000);
 loading.then(module=>{
   clearTimeout(slow);
   if(disposed||!root.isConnected)return;
   if(!module)throw Error('Model module unavailable');
   actual=module.createBeds(root,null,{detailOnFocus:true,single,unit:'田'});
   actual.update(latest);
   if(focus>=0)actual.focus(focus);
   pending(false);
 }).catch(()=>{
   clearTimeout(slow);
   if(disposed||!root.isConnected)return;
   actual?.dispose();actual=null;
   failed=true;pending(true);
   message.textContent='三维模型暂不可用，仍可查看分期依据。';
 });
 return {
   update(models){
     latest=models;
     if(actual){actual.update(models);return}
     buttons.forEach((button,i)=>{
       button.querySelector('span').textContent='ABCD'[i]+' 田 · '+models[i].label;
     });
   },
   focus(index){focus=index;actual?.focus(index)},
   dispose(){disposed=true;clearTimeout(slow);actual?.dispose()}
 };
}
