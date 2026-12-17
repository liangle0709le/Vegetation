import {tagLabel} from './plantTag.js';
import {esc,download,csvFile} from './common.js';
import {dailyPour} from './watering.js';
import {airReport} from './airChecks.js';
import {sightLabel,watchSummary,watchGuide} from './milestone.js';
import {measures,asCSV,seriesFor,stageSummary} from './plotReadings.js';
import {lineChart} from './chart.js';
import {colors} from './data.js';
import './trial.css';

const labels=[...'ABCD'].map(v=>v+' 田');
const planHead=['计划条件',...labels];
const dataHead=['日期','田块','作物','条件','阶段','株高 / 厘米','真叶 / 片'];
const headers=plan=>plan?.watch?[...dataHead,'特征观察']:dataHead;
const rowsFor=(logs,plan)=>logs.flatMap(log=>log.fields.map((f,i)=>[
 log.day,labels[i],f.name+(f.plantTag?'\n'+tagLabel(f):''),f.condition||'未填写',stageSummary(f,f.label),f.height??'未测',f.leaves??'未测',...(plan?.watch?[sightLabel(f)]:[])
]));
function table(header,rows){
 const row=(list,tag)=>'<tr>'+list.map(x=>'<'+tag+'>'+esc(x)+'</'+tag+'>').join('')+'</tr>';
 return '<table><thead>'+row(header,'th')+'</thead><tbody>'+rows.map(r=>row(r,'td')).join('')+'</tbody></table>';
}
function graphs(logs){
 const diagrams=[];
 for(const {key,label,unit} of measures){
   const {series,days,start}=seriesFor(logs,key);
   if(!series.some(line=>line.some(Boolean)))continue;
   const root=document.createElement('div');
   const axis=x=>new Date(start+x*86400000).toISOString().slice(days.at(-1)>300?2:5,10).replaceAll('-','/');
   lineChart(root,{series,unit,labels,lo:0,hi:days.at(-1),xText:axis,points:true,width:680,
     description:'四田'+label+'（'+unit+'）随观察日期的变化'});
   diagrams.push({title:label+'（'+unit+'）',chart:root.firstElementChild});
 }
 return diagrams;
}
const hint='阶段由学生选择，只有勾选核对的阶段标为对照实物。读数由学生填写。圆点表示观察日，缺测、换株、换作物或改变条件时断线。';
function legend(){
 return labels.map((v,i)=>`<b style="color:${colors[i]}">${v}</b>`).join('　');
}
// Standalone, selectable vector image. All text, including long student
// responses, is laid out before sizing the page. Never insert raw HTML input.
export function picture(record,diagrams){
 const {plan,logs}=record.report;
 const items=[];
 const pen=document.createElement('canvas').getContext('2d');
 const ink='#183d32',muted='#436557',width=808,left=32,usable=744;
 const safe=s=>esc(String(s).replace(/[\x00-\x08\x0B-\x1F]/g,' '));
 let y=40;
 function text(x,top,s,size=16,weight=400,color=ink){
   items.push(`<text x="${x}" y="${top}" fill="${color}" font-size="${size}" font-weight="${weight}">${safe(s)}</text>`);
 }
 function wrap(s,w,size){
   pen.font=size+'px "Microsoft YaHei",sans-serif';
   const out=[];let line='';
   for(const c of String(s)){
     if(c==='\n'||(line&&pen.measureText(line+c).width>w)){out.push(line);line=''}
     if(c!=='\n')line+=c;
   }
   out.push(line);return out;
 }
 function section(s){
   y+=18;text(left,y,s,20,700);y+=29;
 }
 function para(s){
   for(const line of wrap(s,usable-15,16)){text(left,y,line);y+=25}
   y+=7;
 }
 function grid(header,rows,widths){
   [header,...rows].forEach((row,i)=>{
     const columns=row.map((v,j)=>wrap(v,widths[j]-18,14));
     const h=15+Math.max(...columns.map(c=>c.length))*21;
     items.push(`<rect x="32" y="${y-16}" width="744" height="${h}" fill="${!i?'#dbead9':i%2?'#f0f5ed':'#ffffff'}"/>`);
     let x=left;
     columns.forEach((lines,j)=>{
       lines.forEach((s,k)=>text(x+7,y+6+k*21,s,14,i?400:700));
       x+=widths[j];
     });
     y+=h;
   });y+=18;
 }
 text(left,y,'数字农田   /   科学探究实验报告',16,600,muted);
 text(598,y,record.date,15,500,muted);y+=48;
 text(left,y,plan?plan.name+' · '+plan.target+'对照':'四田观察',29,700);y+=30;
 section('我的猜想');para(record.guess);
 if(plan){
   section('条件与起点');para('四田同一品种，起始阶段为'+plan.start+'，只改变'+plan.target+'。');
   grid(planHead,plan.rows,[176,142,142,142,142]);
 }
 for(const {chart,title} of diagrams){
   section(title);
   labels.forEach((v,i)=>text(left+i*110,y,v,16,700,colors[i]));y+=12;
   items.push(`<svg x="52" y="${y}" width="700" height="255" viewBox="0 0 680 245" font-size="13" fill="${ink}">${chart.innerHTML}</svg>`);
   y+=280;
 }
 if(diagrams.length)para(hint);
 section('观察证据');record.evidence.forEach((s,j)=>para((j+1)+'. '+s));
 section('我的解释');para(record.finding);section('下一步');para(record.next);
 if(plan?.watch){
   section('追踪 · '+plan.watch.label+' · '+plan.watch.note);
   for(const field of watchSummary(logs).fields)para(field.letter+' 田 · '+field.detail);
   para(watchGuide(logs)+' '+plan.watch.citation);
 }
 if(plan?.water){
   section('测量后每株实际浇水');
   for(const log of logs)para(log.day+' · '+dailyPour(log));
 }
 if(plan?.period){
   section('实测气温（℃） · 按计划时刻排列');
   for(const log of logs){para(log.day);airReport(log,plan.period,plan.targets).forEach(para)}
 }
 section('逐日记录');grid(headers(plan),rowsFor(logs,plan),plan?.watch?[108,56,104,106,89,89,89,103]:[112,58,104,156,96,114,104]);
 para('分期依据见下载的观察表。模型大小不代表实测株高。');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${y+24}" viewBox="0 0 ${width} ${y+24}" font-family="Microsoft YaHei, sans-serif"><title>四田探究报告</title><rect width="100%" height="100%" fill="#fffef8"/>${items.join('')}</svg>`;
}
function potReport(root,{rows,labels,unit,metric,csv,shapes}){
 root.className='fieldReport';
 const series=labels.map((_,i)=>rows.map(r=>r.values[i]==null?null:{x:r.day,y:r.values[i]}));
 root.innerHTML=`<h3>种植观察 · ${esc(csv[0][1])}</h3>
   <p>只改变${esc(csv[1][1])}。保持相同的条件为${esc(csv[2][1])}。</p>
   <div class="savedGraph potGraph"><h3>${metric}（${unit}）</h3>
    ${labels.map((label,i)=>`<b style="color:${colors[i]}">${esc(label)}</b>`).join('　')}<div data-pot-graph></div></div>
   <small>每组跟踪一株。缺测处折线断开，下载表中保留空白。</small>
   <div class="reportTable pots">${table(['第几天',...labels],rows.map(r=>[r.day,...r.values.map(n=>n??'未测')]))}</div>
   ${shapes?`<h3>自选形态 · 图鉴示意</h3><div class="reportTable pots">${table(['第几天',...labels],shapes.days)}</div>
    <small>学生按实物选择，不能从模型大小读株高。来源链接见逐日记录。</small>
    ${shapes.refs.map(([label,note,citation])=>`<p>${esc(label)} · ${esc(note)} · ${esc(citation)}</p>`).join('')}`:''}
   <div class="actions noPrint"><button data-pot-csv>下载逐日记录</button><button data-print-one>打印本份报告</button></div>`;
 lineChart(root.querySelector('[data-pot-graph]'),{series,unit,labels,lo:rows[0].day,hi:rows.at(-1).day,
   xText:x=>x+'天',points:true,width:Math.min(680,root.clientWidth||680),description:'各组自测'+metric+'（'+unit+'）'});
 root.querySelector('[data-pot-csv]').onclick=()=>csvFile('种植观察.csv',csv);
}
export function fieldReport(root,record){
 if(record.report.kind==='sprouts'){
   const {note,rows,refs,cite,csv}=record.report;
   root.className='fieldReport';
   root.innerHTML=`<h3>四田出苗日记 · 自填</h3><p>${esc(note)}</p>
    <p>${esc(cite)}。播种当天记为第 0 天。当天土温只代表测量时刻。</p>
    <div class="reportTable diaryReport">${table(['日期','播后天数',...labels],rows)}</div>
    <h3>资料对照 · 非实测</h3><p>${refs.map((ref,i)=>labels[i]+' '+esc(ref)).join('，')}</p>
    <div class="actions noPrint"><button data-report-csv>下载出苗日记</button><button data-print-one>打印本份报告</button></div>`;
   root.querySelector('[data-report-csv]').onclick=()=>csvFile('四田出苗日记.csv',csv);
   bindPrint(root);return;
 }
 if(record.report.kind==='pots'){
   potReport(root,record.report);
   bindPrint(root);
   return;
 }
 const {plan,logs}=record.report;
 const diagrams=graphs(logs);
 root.className='fieldReport';
 root.innerHTML=`${plan?`<h3>实验方案</h3><p>${esc(plan.name)} · ${esc(plan.start)}起，四田只改${esc(plan.target)}。</p>
   <div class="reportTable">${table(planHead,plan.rows)}</div>`:''}
   ${diagrams.map(({chart,title})=>`<div class="savedGraph"><h3>${title}</h3>${legend()}${chart.outerHTML}</div>`).join('')}
   ${diagrams.length?'<small>'+hint+'</small>':''}
   ${plan?.watch?`<section class="watchReport"><h3>追踪 · ${esc(plan.watch.label)} · ${esc(plan.watch.note)}</h3>
     ${watchSummary(logs).fields.map(f=>`<p>${f.letter} 田 · ${esc(f.detail)}</p>`).join('')}
     <small>${esc(watchGuide(logs))} ${esc(plan.watch.citation)}</small></section>`:''}
   ${plan?.water?`<section class="pourArchive"><h3>测量后每株实际浇水</h3>
     ${logs.map(r=>`<p>${esc(r.day)} · ${esc(dailyPour(r))}</p>`).join('')}</section>`:''}
   ${plan?.period?`<section class="airArchive"><h3>实测气温（℃）</h3><small>按计划时刻排列</small>
     ${logs.map(r=>`<h4>${esc(r.day)}</h4>${airReport(r,plan.period,plan.targets).map(t=>'<p>'+esc(t)+'</p>').join('')}`).join('')}</section>`:''}
   <h3>逐日记录 · ${logs.length} 天</h3>
   <div class="reportTable logTable">${table(headers(plan),rowsFor(logs,plan))}</div>
   <div class="actions noPrint"><button data-picture>下载报告图片</button><button data-report-csv>下载观察表</button><button data-print-one>打印本份报告</button></div>`;
 root.querySelector('[data-picture]').onclick=()=>download('四田科学探究报告.svg',picture(record,diagrams),'image/svg+xml;charset=utf-8');
 root.querySelector('[data-report-csv]').onclick=()=>{
  const rows=asCSV(logs,f=>f,plan?.watch,plan?.period,plan?.water,plan?.targets);
  if(plan){
   rows[0].push('起始阶段','研究条件',...plan.rows.map(r=>r[0]));
   rows.slice(1).forEach((row,i)=>row.push(plan.start,plan.target,...plan.rows.map(r=>r[i%4+1])));
  }
  csvFile('四田观察.csv',rows);
 };
 bindPrint(root);
}
function bindPrint(root){
 root.querySelector('[data-print-one]').onclick=()=>{
   const article=root.closest('article');
   article.classList.add('printing');
   const clear=()=>article.classList.remove('printing');
   window.addEventListener('afterprint',clear,{once:true});
   window.print();
 };
}
