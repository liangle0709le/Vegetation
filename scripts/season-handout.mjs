import fs from 'node:fs'
import {labels} from '../src/atlas/directory.js'
import {tracks,measurement} from '../src/school/fieldTracks.js'
const ids=['peach','persimmon','pumpkin','hibiscus','plum']
let text='<!DOCTYPE html><html lang="zh"><meta charset="utf-8"><title>四田观察 · 同一季的五组实验</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{background:#f5f6ec;color:#173f34;max-width:1020px;margin:auto;padding:3vw;font:16px/1.65 system-ui}article{break-inside:avoid;background:white;padding:2.4vw;margin:26px 0;border-radius:18px}section{display:grid;gap:16px;grid-template-columns:1fr 1fr}img{width:100%;border-radius:12px}figure{margin:0}a{color:#08684e}h2{margin-top:0}summary,figcaption{font-weight:bold}summary{cursor:pointer}small{display:block;margin:14px 0}table{border-collapse:collapse;font-size:14px;width:100%}td,th{text-align:left;padding:6px;border-bottom:1px solid #ddeae0}nav{display:flex;gap:22px;flex-wrap:wrap}@media(max-width:620px){section{display:block}figure{margin:16px auto}}@media print{article{break-before:page}article:first-of-type{break-before:auto}details{display:none}}</style><h1>同一季，五组四田实验</h1><p>点击作物名打开实验。先点「全部同 A」，再只改 B 田的一项条件。拖动滑轨，说说在哪一次观察时看到了差异。重复条件共用记录。</p>'
for(const id of ids){
 const s=tracks[id]
 const fig=t=>'<figure><figcaption>'+s.times[t]+' · '+measurement(id,0,t).metric+'</figcaption><img alt="'+labels[id]+s.times[t]+'四田模型" src="data:image/png;base64,'+fs.readFileSync('checks/'+id+'-v'+(t?1:0)+'.png').toString('base64')+'"></figure>'
 text+='<article><h2><a href="https://liangle0709le.github.io/Vegetation/#lab-track-'+id+'">'+labels[id]+' ↗</a>　'+s.tip+'</h2><p>'+s.fixed+'</p><section>'+fig(0)+fig(s.times.length-1)+'</section><p>'+(s.hints||[s.visual]).join(' ')+'</p><small>'+s.explain+'</small><nav><a href="'+s.url+'">'+s.credit+'</a>'+(s.extraLinks||[]).map(([url,label])=>'<a href="'+url+'">'+label+'</a>').join('')+'</nav><details><summary>核对 '+s.times.length+' 个节点</summary><table><tr><th>时间</th><th>条件</th><th>指标</th><th>结果</th></tr>'
 s.times.forEach((time,t)=>s.rows.forEach((row,i)=>{const b=measurement(id,i,t);text+='<tr><td>'+time+'</td><td>'+b.detail+'</td><td>'+b.metric+'</td><td>'+b.answer+'</td></tr>'}))
 text+='</table></details></article>'
}
fs.writeFileSync('materials/classroom/同季五组四田实验.html',text+'</html>')