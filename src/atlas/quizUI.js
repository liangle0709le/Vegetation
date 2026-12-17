export const markup="<style>\n*{box-sizing:border-box}:host,body{background:#f4f4e9;color:#173c30;font:17px/1.7 system-ui,sans-serif;margin:0}\nmain{max-width:680px;margin:auto;padding:18px}\nheader,nav{display:flex;gap:12px;justify-content:space-between;align-items:center}\nheader{font-weight:bold;font-size:15px}progress{width:100%;accent-color:#297b55;margin:12px 0 22px;height:10px}\nsection{background:#fffefa;padding:clamp(16px,4vw,38px);border:1px solid #d7ddc8;border-radius:22px;box-shadow:0 10px 40px #1f4d3110}\nh1{font-size:clamp(22px,4vw,30px);line-height:1.5;margin:12px 0 25px}b{color:#7b5014}\nbutton{font:inherit;cursor:pointer;border-radius:12px;border:1px solid #236b4c;flex:1;padding:11px 6px;color:#164831;background:white;font-weight:bold}\nbutton:hover,button[aria-pressed=true],#next{background:#18563e;color:white}button:disabled{cursor:default}button:focus-visible,a:focus-visible{outline:3px solid #db9022;outline-offset:3px}\n#feedback{border-top:1px solid #dce3d4;padding:15px 0;margin-top:18px}p{margin:6px 0}\na{color:#24664c;font-size:14px;overflow-wrap:anywhere}#next{width:100%;margin-top:10px}\nfooter{color:#546354;font-size:14px;margin:18px auto}ol{padding-left:22px}li{margin:0 0 16px}\n@media(max-width:420px){main{padding:10px}h1{font-size:20px;margin-bottom:14px}section{padding:14px}#feedback{margin-top:10px;padding:10px 0}footer{font-size:12px;margin:10px 0}progress{margin:6px 0 10px}}#close{flex:none;font-size:14px;padding:4px 12px}#inspect{width:100%;padding:7px;font-size:15px;margin:12px auto 0}button[hidden]{display:none}</style>\n<main><header><span>田间辨一辨</span><span id=\"count\"></span><button hidden id=\"close\">关闭</button></header>\n<progress aria-label=\"已答题数\"></progress>\n<section><b id=\"crop\"></b><h1 tabindex=\"-1\"></h1>\n<nav aria-label=\"判断这句话\"><button id=\"yes\">对</button><button id=\"no\">不对</button></nav>\n<div id=\"feedback\" role=\"status\" hidden></div><button id=\"next\" hidden>下一题 →</button></section>\n<footer>先说理由，再做判断。答题可离线进行，查看原文需要联网。</footer></main>\n";
export function startQuiz(root,cards,inspect){
const el=s=>root.querySelector(s),feedback=el('#feedback'),next=el('#next'),title=el('h1');
let round=cards,miss=[],i=0,answered=false;
function node(parent,tag,text){
 const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
}
function explain(parent,c){
 node(parent,'p',c.fact);
 const a=node(parent,'a',c.source.split(' · ')[0]+' ↗');a.title=c.source;a.href=c.url;a.target='_blank';a.rel='noopener noreferrer';
}
function render(){
 if(inspect)el('#close').hidden=false;
 answered=false;next.hidden=feedback.hidden=true;feedback.replaceChildren();
 el('progress').max=round.length;el('progress').value=i;
 el('#count').textContent=(i+1)+' / '+round.length;
 el('#crop').textContent=round[i].name;title.textContent=round[i].prompt;
 el('nav').hidden=false;el('nav').style.display='flex';
 for(const btn of el('nav').children){btn.disabled=false;btn.removeAttribute('aria-pressed')}
 title.focus();
}
function choose(value){
 if(answered)return;
 answered=true;
 const c=round[i],ok=c.answer===value;
 if(!ok)miss.push(c);
 for(const btn of el('nav').children){btn.disabled=true;btn.setAttribute('aria-pressed',String((btn.id==='yes')===value))}
 el('progress').value=i+1;feedback.hidden=next.hidden=false;
 node(feedback,'strong',(ok?'答对了':'再想想')+' · 这句话'+(c.answer?'是对的':'不对'));
 explain(feedback,c);
 if(inspect){
  const b=node(feedback,'button','观察'+c.name+'模型 →');
  b.id='inspect';b.onclick=()=>inspect(c.id);
 }
 next.textContent=i+1===round.length?'看结果':'下一题 →';next.focus();
}
el('#yes').onclick=()=>choose(true);el('#no').onclick=()=>choose(false);
next.onclick=()=>{
 if(i===round.length){round=miss.length?miss:cards;miss=[];i=0;render();return}
 if(++i<round.length){render();return}
 el('nav').style.display='none';el('#crop').textContent='本轮结果';
 title.textContent='答对 '+(i-miss.length)+' / '+i+' 题';title.focus();
 feedback.replaceChildren();
 if(miss.length){
  node(feedback,'strong','再看一遍依据');
  const list=node(feedback,'ol','');
  for(const c of miss){const li=node(list,'li','');node(li,'b',c.name);explain(li,c)}
 }else node(feedback,'p','挑一种作物，试着给同桌讲清楚判断的依据。');
 next.textContent=miss.length?'重做错题':'再来一轮';
};
render();
}
