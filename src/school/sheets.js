import {mount,by} from './common.js';
import {cutaway,sprig} from './art.js';
import {studies,methods,readings,standard} from './data.js';

const lines=n=>'<div class="ruled"></div>'.repeat(n);
const tag=(grade,n)=>`<div class="row label"><b>${sprig} 数字农田　/　${grade}探究单</b><span>姓名　　　　　　　　小组　　　　　</span><strong>${n}</strong></div>`;
const section=(n,s)=>`<h2><b>${n}</b>${s}</h2>`;
export function sheets(){
 const [shoot,length]=studies[0].metrics;
 const wheat=index=>readings(standard,true,index).slice(0,2).map(v=>v.heat.toFixed(1));
 mount('home',`<div class="row wrap lead noPrint"><a href="#teacher">← 教师备课</a><button class="primary" id="print">打印探究单</button></div>
 <section class="sheet">
 ${tag('小学','01')}
 <h1>生菜的根越长，茎叶就越重吗？</h1>
 <p>先用纸遮住下面的表格。看三幅剖面图，找找根周围有什么。</p>
 <div class="sketches">${[1,2,3].map((i,j)=>`<div>${cutaway(i)}<b>${'甲乙丙'[j]}　${methods[i][0]}</b></div>`).join('')}</div>
 ${section(1,'先观察，再猜想')}
 <p>哪一种方法让根悬在空气中？在图中圈出喷头，在营养液流动的地方画一个箭头。</p>
 <p>我猜根总长最大的是　　　　组。我的理由是</p>${lines(1)}
 ${section(2,'读出两项证据')}
 <p>下面是同一温室里同一品种生菜的平均读数。请把每一列最大的数字圈出来。</p>
 <table><thead><tr><th>栽培方法</th><th>根总长（厘米）</th><th>茎叶鲜重（克）</th></tr></thead><tbody>
 ${[1,2,3].map((i,j)=>`<tr><td>${'甲乙丙'[j]}　${methods[i][0]}</td><td>${length.values[i]}</td><td>${shoot.values[i].toFixed(1)}</td></tr>`).join('')}
 </tbody></table>
 <p class="caption">根总长是把所有根和分枝的长度加起来。鲜重是去掉表面水分后称出的重量。</p>
 ${section(3,'用数字说说你的发现')}
 <p>根总长最大的组，茎叶也最重吗？写出两个数字，别忘了单位。</p>${lines(2)}
 <p>如果想知道哪一组更节水，还要测量什么？</p>${lines(1)}
 <p class="credit">资料　Li 等（2018），表 1、表 2，Dasusheng 生菜。DOI 10.3390/horticulturae4040035<br>配套页面　数字农田 → 专题对照 → 栽培方式 → 无土栽培。剖面图仅表示装置结构。</p>
 </section>
 <section class="sheet">
 ${tag('初中','02')}
 <h1>冬小麦早播，积温一定更多吗？</h1>
 <p>假设南京两块田种同一种冬小麦，使用同一份气温记录。A 田在 2023 年 10 月 8 日播种，B 田在 10 月 24 日播种。播种当天算第 1 天。</p>
 ${section(1,'确定变量')}
 <p>我们改变了　　　　　　　　，保持相同的是　　　　　　　　　　　　　　。</p>
 <p>我猜两田都播满 7 天时，积温较多的是　　　　田。理由是</p>${lines(1)}
 ${section(2,'两次比较，结论相同吗？')}
 <p>每天从日均温减去 3.1 ℃，差值小于零时记零。将每天的数逐日相加，得到有效积温。</p>
 <table><thead><tr><th>比较标准</th><th>A 田积温</th><th>B 田积温</th><th>哪田多？多多少？</th></tr></thead><tbody>
 ${[6,29].map(i=>`<tr><td>播后 ${i+1} 天</td><td>${wheat(i)[0]}</td><td>${wheat(i)[1]}</td><td></td></tr>`).join('')}
 <tr><td>都到 11 月 22 日</td>${readings(standard,false,45).slice(0,2).map(v=>`<td>${v.heat.toFixed(1)}</td>`).join('')}<td></td></tr></tbody></table>
 <p class="caption">表中积温单位为 ℃·天。最后一行在同一天截止，两田的播后天数不同。</p>
 <p>到 11 月 22 日，A 田比 B 田多经历了　　　　天。哪些日期只计入了 A 田？</p>${lines(1)}
 ${section(3,'找一个反例')}
 <p>表中哪一行可以推翻“早播的田积温一定更多”？用读数解释你的判断。</p>${lines(2)}
 <p>能凭这张表断定哪块田将来收的麦子更多吗？你还想收集什么证据？</p>${lines(2)}
 <p class="credit">资料　Open-Meteo 提供的 ERA5 南京附近网格逐日均温（CC BY 4.0），按课堂规则计算。<br>基温　Salazar-Gutierrez 等（2013）表 5，AGS2020 播种至抽穗估计值。配套页面　专题对照 → 冬小麦播期。</p>
 </section>`,'课堂探究单');
 by('print').onclick=()=>window.print();
}

