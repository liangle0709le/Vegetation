import {lessons,chapters} from '../src/guideData.js';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
const out=resolve(process.argv[2]||'handbook');
await mkdir(out,{recursive:true});
const num=n=>String(n).padStart(2,'0');
const part=i=>Object.keys(chapters).find(k=>chapters[k].includes(lessons[i]));
const head=n=>'<div class="top"><b>数字农田　 /　新手教程</b><a href="#start">回目录　 ↑</a><span>'+num(n)+'</span></div>';
const leaves=[];
for(let i=0;i<lessons.length;i+=3){
 const cards=lessons.slice(i,i+3).map(([key,title,,a,b,c,q],j)=>
 '<article id="'+key+'"><h2><b>'+num(i+j+1)+'</b>'+title+'<small>'+part(i+j)+'</small></h2><ol><li>'+a+'</li><li>'+b+'</li><li>'+c+'</li></ol><p><strong>想一想　</strong>'+q+'</p></article>').join('');
 leaves.push('<section>'+head(leaves.length+2)+cards+'</section>');
}
const toc=lessons.map(([id,t],i)=>'<a href="#'+id+'"><b>'+num(i+1)+'</b>'+t+'<span>'+num(2+Math.floor(i/3))+'</span></a>');
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>数字农田 · 新手教程</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#e6ece4;color:#193d30;font:16px/1.75 "Microsoft YaHei",sans-serif}section{background:#fffef9;max-width:793px;margin:20px auto;padding:38px 48px 18px}
.top,h2,nav a{display:flex;align-items:center;gap:14px}.top{padding-bottom:15px;border-bottom:2px solid #25634a;font-size:14px}.top b,.top span{font-weight:bold}.top a,small,nav span{margin-left:auto}
small,.top a,nav span{color:#597466;font-weight:400;font-size:14px}
h1{font-size:39px;line-height:1.25;letter-spacing:.08em;margin:23px 0 10px}h2{margin:0;font-size:22px;line-height:1.4}h2 b{font-size:16px;color:white;background:#24614a;border-radius:50%;width:36px;line-height:36px;text-align:center}
h3{font-size:16px;margin:23px 0 10px}
article{padding:25px 0 23px;border-bottom:1px solid #cbd7cb;break-inside:avoid;scroll-margin-top:12px}
article:last-child{border:none}ol{padding-left:27px;margin:13px 0}li{margin-bottom:5px;padding-left:4px}li::marker{font-weight:bold;color:#277751}p{margin:8px 0 0;padding:9px 14px;background:#f9efd6;border-radius:9px;color:#62440f;font-size:15px}
nav{display:grid;grid-template-columns:1fr 1fr;gap:0 34px}nav a{gap:10px;border-bottom:1px solid #dbe5d9;font-size:14px;line-height:26px}nav b{color:#357e58;font-weight:600;font-size:12px}a{color:inherit;text-decoration:none}a:hover{background:#f3e6c9}
@media screen and (max-width:600px){section{margin:0 auto 10px;padding:16px}nav{display:block}nav a{line-height:40px}h2{flex-wrap:wrap;gap:8px}small{font-size:12px}.top{font-size:12px}h1{font-size:28px}}
@page{size:A4;margin:0}
@media print{body{background:white;-webkit-print-color-adjust:exact}section{max-width:none;margin:0;width:210mm;height:296mm;break-after:page}section:last-child{break-after:auto}section:not(:first-child){display:grid;grid-template-rows:auto repeat(3,1fr)}article{display:flex;flex-direction:column;justify-content:center;padding:10px 0}}
</style><body><section id="start"><div class="top"><b>数字农田　 /　农业小课堂</b><span style="margin-left:auto">01</span></div>
<h1>第一次走进数字农田</h1>
第一次用，先做“四田第一课”。打开任一课程，点页面上方的“新手教程”，读完三步后点“去试试”，金色边框会标出操作位置。首页教程下方还有“教程目录”。
<p><strong>课堂小提示　</strong>模型帮你看形状，读数帮你作比较。自己记录时，没量过就留空，确实量到零才填 0。自由沙盘需打开网页版。</p>
<h3>点标题跳转　 ·　 右侧数字是页码</h3>
<nav><div>${toc.slice(0,Math.ceil(toc.length/2)).join('')}</div><div>${toc.slice(Math.ceil(toc.length/2)).join('')}</div></nav></section>${leaves.join('')}</body></html>`;
const path=resolve(out,'新手教程.html');
await writeFile(path,html);
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined});
try{
 const p=await browser.newPage();
 await p.goto(pathToFileURL(path).href);
 await p.emulateMedia({media:'print'});
 const overflow=await p.locator('section').evaluateAll(ns=>ns.map((n,i)=>[i+1,n.scrollHeight-n.clientHeight]).filter(([,h])=>h>1));
 if(overflow.length)throw Error(JSON.stringify(overflow));
 await p.pdf({path:resolve(out,'新手教程.pdf'),preferCSSPageSize:true,printBackground:true,tagged:true});
 console.log(lessons.length,'tutorials',leaves.length+1,'pages');
}finally{await browser.close()}
