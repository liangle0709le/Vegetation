import {patch} from './leafPatch.js';
import {healthViewer} from './healthModel.js';
import {references} from './healthData.js';
import {by,link,quiz} from './common.js';
import {addEvidence,put} from './observation.js';

export function exercise(root,d){
 root.innerHTML=`<p>这是两小块甘蓝类蔬菜的叶片示意。切到剖面，沿着上边缘从左往右看。</p>
 <div class="leafTools chips"><button id="flatLeaf">看叶面</button><button id="splitLeaf">看剖面</button></div>
 <div class="cutPair">${['甲','乙'].map((s,i)=>`<div class="scope"><canvas tabindex="0" aria-label="${s}叶，可拖动或用方向键旋转" id="cutLeaf${i}"></canvas><span>${s}</span></div>`).join('')}</div>
 <small>拖动任一幅可同步旋转。厚度和颜色经过放大或简化，方便看清边缘。</small>
 <div id="cutQuestion"></div><div id="cutAnswer" hidden>
 <p>甲还留着一层上表面，像一扇小窗。乙的孔洞贯穿叶片。</p>
 <p>小菜蛾幼虫可以留下窗状痕迹，稍大的幼虫也可能咬出小孔。菜粉蝶幼虫可以留下不规则的大孔。仅凭一个洞，不能认定是哪种虫。</p>
 <div class="actions"><button id="cutSave">记下证据 ＋</button><small id="cutSaved" role="status"></small></div>
 </div><div class="actions">${['windowLeaf','openLeaf'].map((k,i)=>link(references[k][0],['小菜蛾资料','菜粉蝶资料'][i])).join('')}</div>`;
 const view=healthViewer(by('cutLeaf0'),patch);
 function draw(cut){
   const item={id:'section',cut};
   view.load(item,false);view.pair(item,by('cutLeaf1'));view.face('front');
   by('flatLeaf').setAttribute('aria-pressed',String(!cut));
   by('splitLeaf').setAttribute('aria-pressed',String(cut));
 }
 by('flatLeaf').onclick=()=>draw(false);by('splitLeaf').onclick=()=>draw(true);
 const c=d.config;
 by('cutAnswer').hidden=c.cutChoice!==1;
 quiz(by('cutQuestion'),'哪一块叶片的上表面也断开了？',['甲','乙','两块都断了'],1,
  '对。乙中间的空隙一直通到另一面。','点“看剖面”，找找两边之间有没有一条细绿线。',{
   initial:c.cutChoice,onAnswer:i=>{c.cutChoice=i;by('cutAnswer').hidden=i!==1;put('health',d)}
 });
 by('cutSave').onclick=()=>{
   addEvidence(d,'甘蓝类蔬菜叶片模型。甲透光但上表面相连，乙有贯穿叶片的孔洞。还不能凭孔洞认种。加州大学 UC IPM · Damage · '+references.windowLeaf[0]+' '+references.openLeaf[0]);
   by('cutSaved').textContent=by('saved').textContent;by('journal').open=true;
 };
 draw(false);
 return ()=>view.dispose();
}
