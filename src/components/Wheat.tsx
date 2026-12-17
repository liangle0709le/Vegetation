import { CULTIVARS, WHEAT } from '../engine/cultivars';
import {useState,useEffect} from 'react'
import climate from './nanjing.json'

const source='https://archive-api.open-meteo.com/v1/archive?latitude=32.06&longitude=118.8&start_date=2023-10-08&end_date=2024-02-29&daily=temperature_2m_mean&timezone=Asia%2FShanghai&models=era5'
const colors=['#116850','#aa5108','#2563ab','#88419d']
const terms=['寒露','霜降','立冬','小雪']
const dates=[0,16,31,45] // 2023-10-08, 10-24, 11-08, 11-22
const temps=climate.temperature_2m_mean
const heat=[0]
const cold=[0]
const {tempMin,tempMax,daysRequired}=WHEAT.vernalization
for(const t of temps) {
 heat.push(heat[heat.length-1]+Math.max(0,t-WHEAT.baseTemp))
 cold.push(cold[cold.length-1]+Number(t>=tempMin && t<=tempMax))
}
const date=(i:number)=>climate.time[i].slice(5)
export default function Wheat({close}:{close:()=>void}){
 const [sows,set]=useState(dates)
 const [age,toggle]=useState(false)
 const [day,seek]=useState(0)
 const [playing,play]=useState(false)
 const [guess,predict]=useState('')
 const [reflection,write]=useState('')
 const [lab,edit]=useState(false)
 const [report,finish]=useState(false)
 const max=temps.length-1-(age?Math.max(...sows):0)
 useEffect(()=>{
  if(!playing)return
  if(day>=max){play(false);return}
  const id=setTimeout(()=>seek(day+1),85)
  return ()=>clearTimeout(id)
 },[day,playing,max])
 const value=(s:number,x:number)=>heat[(age?s:0)+x+1]-heat[s]
 const chillDays=(s:number)=>cold[(age?s:0)+day+1]-cold[s]
 const reset=()=>{play(false);seek(0);finish(false);write('')}
 const axis=age?'播后第 '+(day+1)+' 天':climate.time[day]
 const result=sows.map((s,i)=>String.fromCharCode(65+i)+' 田 '+( !age&&day<s?'未播':value(s,day).toFixed(1)+' °C·天，低温 '+chillDays(s)+' 天')).join('，')
 return <div className="fixed inset-0 z-[120] overflow-auto bg-stone-100 text-slate-800">
 <main className="mx-auto max-w-4xl p-4 sm:p-8 space-y-4">
 <button className="float-right underline" onClick={close}>返回首页</button>
 <p className="font-bold text-emerald-800">{lab?'自主实验室':'专题对照'} / 南京 · 2023 年 10 月至 2024 年 2 月</p>
 <h1 className="text-2xl font-bold">冬小麦早播，积累的热量一定更多吗？</h1>
 <p>四块田都选用{CULTIVARS.wheat.name}作冬性小麦示例，使用同一份气温记录，只改变播期。观察热量和低温天数，不推算产量。</p>
 <input className="rounded-xl border w-full p-3" placeholder="先猜一猜，哪块田积温最多？为什么？" value={guess} onChange={e=>predict(e.target.value)}/>
 <section className="rounded-2xl bg-white shadow-sm p-4 space-y-3">
 <div className="flex flex-wrap gap-2 items-center">
 {['同一天','相同播后天数'].map((x,i)=><button key={x} aria-pressed={age===!!i} className={'rounded-lg px-3 py-2 '+(age===!!i?'bg-emerald-800 text-white':'bg-stone-100')} onClick={()=>{play(false);toggle(!!i);seek(Math.min(day,temps.length-1-(i?Math.max(...sows):0)));finish(false)}}>{x}</button>)}
 <strong>{axis}</strong></div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{sows.map((s,i)=><div key={i} className="rounded-xl bg-stone-50 p-2" style={{color:colors[i],borderTop:'4px solid'}}>
 <b>{'ABCD'[i]} 田 · {lab?'自主播期':terms[i]}</b><br/>
 {lab?<input aria-label={'ABCD'[i]+'田播种日'} className="w-full" type="date" min={climate.time[0]} max={climate.time[45]} value={climate.time[s]} onChange={e=>{const j=climate.time.indexOf(e.target.value);if(j>=0&&j<=45){reset();set(sows.map((v,k)=>i===k?j:v))}}}/>:date(s)+' 播种'}
 <div>{!age&&day<s?'尚未播种':date(age?s+day:day)+' · '+value(s,day).toFixed(1)}</div>
 {(age || day>=s) && <div className="text-sm">低温 {chillDays(s)} 天 · {chillDays(s)>=daysRequired?'春化完成':'未达标'}</div>}</div>)}</div>
 <p className="text-sm">日均温在 {tempMin}–{tempMax}℃ 之间记为一个低温日。冬性小麦按累计 {daysRequired} 天完成春化。曲线展示累计有效积温（°C·天）。</p>
 <svg viewBox="0 0 640 175" className="w-full" role="img" aria-label={result}>
 {[0,.5,1].map(r=><g key={r}><path d={'M50 '+(150-135*r)+'h570'} stroke="#ddd"/><text x="0" y={155-135*r}>{Math.round(heat[temps.length]*r)}</text></g>)}
 {sows.map((s,i)=>{const start=age?0:s;if(day<start)return null
 const x=(d:number)=>50+570*d/max,y=(d:number)=>150-135*value(s,d)/heat[temps.length]
 return <g key={i}><polyline fill="none" stroke={colors[i]} strokeWidth="3" points={Array.from({length:day-start+1},(_,k)=>x(k+start)+','+y(k+start)).join(' ')}/><circle r="4" fill={colors[i]} cx={x(day)} cy={y(day)}/></g>})}</svg>
 <div className="flex items-center gap-3"><button className="rounded-xl bg-emerald-800 text-white py-2 px-4" onClick={()=>{if(day===max)seek(0);play(!playing)}}>{playing?'暂停':day===max?'重播':'播放'}</button>
 <input aria-label="观察进度" type="range" className="flex-1 min-w-0 accent-emerald-700" min="0" max={max} value={day} onChange={e=>{play(false);seek(+e.target.value)}}/><button onClick={()=>{play(false);seek(max)}}>看终点</button></div>
 <p className="text-sm">{age?'按播种当天为第 1 天，各田经历的天气不同。':'按日历对齐，晚播的田经历的天数较少。'} 切换视角，比较差距有没有变化。</p></section>
 {!lab?<button className="rounded-xl p-3 bg-emerald-800 text-white" onClick={()=>{edit(true);reset();predict('')}}>复制到自主实验室，改变播期 →</button>:<>
 <textarea className="w-full p-3" placeholder="用两块田的数据解释你的发现。下一次想验证什么？" value={reflection} onChange={e=>write(e.target.value)}/>
 <button disabled={!reflection.trim()||!guess.trim()||!day} className="bg-emerald-800 text-white rounded-xl p-3 disabled:opacity-40" onClick={()=>{play(false);finish(true)}}>生成观察记录</button>
 {report&&<section className="rounded-xl p-4 bg-white"><h2>冬小麦观察记录 · {axis}</h2><p>猜想 · {guess}</p><p>播期 · {sows.map(date).join(' / ')}</p><p>{result}</p><p>反思 · {reflection}</p><button className="underline" onClick={()=>window.print()}>打印当前页面</button></section>}</>}
 <details className="text-sm leading-7"><summary className="cursor-pointer">数据来源与计算方法</summary>
 <p>气温来自 <a className="underline" href={source} target="_blank" rel="noreferrer">Open-Meteo 提供的 ERA5 再分析数据</a>（Hersbach 等，2020，<a className="underline" href="https://doi.org/10.1002/qj.3803">ERA5 论文</a>）。网格 32°N、118.75°E，北京时间日均温，非田间实测。<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
 <p><a className="underline" href={CULTIVARS.wheat.url} target="_blank" rel="noreferrer">代表品种选用依据</a>。冬性小麦春化范围见<a className="underline" href="http://www.hbnxb.net/CN/Y2024/V39/IS1/45" target="_blank" rel="noreferrer">《小麦春化作用研究进展及展望》表 1</a>，40–50 天取中点。日均温超过 {WHEAT.baseTemp}℃ 的部分逐日累加。基温取自 <a className="underline" href="https://ijpp.gau.ac.ir/article_1267_5516bc51d137246e9188c8ee29092420.pdf" target="_blank" rel="noreferrer">Salazar-Gutierrez 等（2013）表 5</a> 所列八个品种播种至抽穗期的最低估计值。低温和积温参数用于课堂比较，未经中麦175本地试验校准。播期为教学设置，不构成种植建议。</p></details>
 </main></div>
}
