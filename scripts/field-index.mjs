import {labels,groups,categories} from '../src/atlas/directory.js'
import {tracks,trackRows,previous,previousRows} from '../src/school/fieldTracks.js'
import {csvText} from '../src/download.js'
import fs from 'node:fs'
const out='materials/classroom/'
const rows=trackRows()
const archived=Object.keys(previous).flatMap((k,i)=>previousRows(k).slice(i?1:0))
fs.writeFileSync(out+'四田补充研究.csv',csvText(archived))
fs.writeFileSync(out+'四田观测记录.csv',csvText(rows))
const link=(url,title)=>'<a href="'+url+'">'+title+'</a>'
const html=['<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>四田实验 · 观测手册</title><style>body{max-width:960px;margin:auto;padding:20px;background:#fffbef;color:#133f34;font:16px/1.7 system-ui}article{padding:18px;background:white;border:1px solid #c0cdbb;border-radius:20px;margin:12px auto;break-inside:avoid}a{color:#116047;text-underline-offset:4px}nav{display:flex;flex-wrap:wrap;gap:8px 16px}summary{cursor:pointer}h3{margin:0}small{color:#486556}b{background:#ffdf86;padding:2px 6px;border-radius:6px}table{width:100%;border-collapse:collapse;font-size:14px}td,th{border-bottom:1px solid #d6dfd2;padding:6px;text-align:left}tr:nth-child(even){background:#eff6eb}@media print{details{display:block}article{break-inside:auto}}</style><h1>四田实验 · 观测手册</h1><p>40 种作物　｜　588 条记录　｜　点作物名定位，点问题进入线上实验。</p><p>把四田设成同一条件，只改 B 田。先猜结果，再拖动时间轴。每一格代表一次观测或一个事件，格与格之间的天数可以不同。四块田可以重复使用同一组数据。</p><p>株高、主蔓和果实各用自己的比例。李和朱槿分阶段换指标，先看单位再比较。多站点、不同温室及跨季观察可能同时改变多个条件。图中估读标有“约”，未经报告的日期不插值。</p>']
for(const g of groups)html.push('<nav>'+g.map(id=>link('#'+id,labels[id])).join('')+'</nav>')
let count=0
for(const [j,g] of groups.entries()){
 html.push('<h2>'+categories[j]+'</h2>')
 for(const id of g){
  const s=tracks[id],data=rows.filter(r=>r[0]===labels[id])
  count+=data.length
  const heading=labels[id]+' · '+s.tip
  html.push('<article id="'+id+'"><h3>'+link('https://liangle0709le.github.io/Vegetation/#lab-track-'+id,heading+' ↗')+'</h3><p><b>'+s.kind+'</b>　'+s.label+'　｜　'+s.times.length+' 个节点　｜　'+data.length+' 条记录</p><p>'+s.fixed+' '+(s.visual||'')+(s.hints||[]).join(' ')+' '+s.explain+'</p><nav>'+link(s.url,s.credit)+' '+(s.extraLinks||[]).map(([u,t])=>link(u,t)).join(' ')+'</nav><details><summary>逐项核对</summary><table><tr><th>条件</th><th>节点</th><th>指标</th><th>读数</th><th>附注</th></tr>')
  for(const r of data)html.push('<tr><td>'+r[2]+'</td><td>'+r[3]+'</td><td>'+r[4]+'</td><td>'+(s.approx&&typeof r[5]==='number'?'约':'')+r[5]+r[6]+'</td><td>'+r[7]+'</td></tr>')
  html.push('</table></details></article>')
 }
}
if(count!==588)throw Error(count)
fs.writeFileSync(out+'四田实验观测手册.html',html.join('\n')+'</html>')
console.log(count,Object.values(tracks).reduce((n,s)=>n+s.times.length,0))
